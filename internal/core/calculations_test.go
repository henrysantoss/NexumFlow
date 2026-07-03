package core

import (
	"context"
	"database/sql"
	"encoding/json"
	"testing"
	"time"

	_ "modernc.org/sqlite"
)

func newTestService(t *testing.T) *Service {
	t.Helper()
	db, err := sql.Open("sqlite", ":memory:")
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = db.Close() })
	ctx := context.Background()
	if _, err := db.ExecContext(ctx, "PRAGMA foreign_keys = ON"); err != nil {
		t.Fatal(err)
	}
	if err := migrate(ctx, db); err != nil {
		t.Fatal(err)
	}
	return &Service{ctx: ctx, db: db, dataPath: "test.sqlite"}
}

func TestMonthlySummaryUsesActualFixedExpenseWhenConfirmed(t *testing.T) {
	s := newTestService(t)
	if err := s.SaveSettings(SettingsInput{SalaryCents: 500000, Payday: 5, ReminderDays: 5}); err != nil {
		t.Fatal(err)
	}
	if err := s.SaveFixedExpense(FixedExpenseInput{Name: "Luz", Category: "Casa", EstimatedCents: 18000, DueDay: 12, StartsOn: "2026-07", Active: true, Reminder: true}); err != nil {
		t.Fatal(err)
	}
	expenses, err := s.ListFixedExpenses()
	if err != nil {
		t.Fatal(err)
	}
	if err := s.SaveFixedExpenseMonth(FixedExpenseMonthInput{ExpenseID: expenses[0].ID, Month: "2026-07", ActualCents: 22150, Status: StatusConfirmed}); err != nil {
		t.Fatal(err)
	}
	summary, err := s.GetMonthlySummary("2026-07")
	if err != nil {
		t.Fatal(err)
	}
	if summary.FixedExpenseCents != 22150 {
		t.Fatalf("expected actual fixed expense, got %d", summary.FixedExpenseCents)
	}
	if summary.EstimatedExpenseCents != 0 {
		t.Fatalf("confirmed actual value should not be estimated, got %d", summary.EstimatedExpenseCents)
	}
}

func TestMonthlySummaryWithNoEntriesSerializesEmptyListsAsArrays(t *testing.T) {
	s := newTestService(t)
	summary, err := s.GetMonthlySummary("2026-07")
	if err != nil {
		t.Fatal(err)
	}
	payload, err := json.Marshal(summary)
	if err != nil {
		t.Fatal(err)
	}
	if !json.Valid(payload) {
		t.Fatalf("expected valid JSON, got %s", payload)
	}
	var decoded map[string]any
	if err := json.Unmarshal(payload, &decoded); err != nil {
		t.Fatal(err)
	}
	if decoded["incomeItems"] == nil {
		t.Fatalf("incomeItems must be an empty array, got null in %s", payload)
	}
	if decoded["expenseItems"] == nil {
		t.Fatalf("expenseItems must be an empty array, got null in %s", payload)
	}
}

func TestCardInvoiceFallsBackToProjectedInstallments(t *testing.T) {
	s := newTestService(t)
	if err := s.SaveCard(CardInput{Name: "Nubank", Institution: "Nubank", Color: "#820ad1", DueDay: 10, Active: true}); err != nil {
		t.Fatal(err)
	}
	cards, err := s.ListCards()
	if err != nil {
		t.Fatal(err)
	}
	if err := s.SaveInstallmentPurchase(InstallmentPurchaseInput{CardID: cards[0].ID, Description: "Notebook", InstallmentCents: 30000, Installments: 3, FirstMonth: "2026-07", Active: true}); err != nil {
		t.Fatal(err)
	}
	july, err := s.GetMonthlySummary("2026-07")
	if err != nil {
		t.Fatal(err)
	}
	october, err := s.GetMonthlySummary("2026-10")
	if err != nil {
		t.Fatal(err)
	}
	if july.CardInvoiceCents != 30000 {
		t.Fatalf("expected projected installment in July, got %d", july.CardInvoiceCents)
	}
	if october.CardInvoiceCents != 0 {
		t.Fatalf("expected projection to end after 3 months, got %d", october.CardInvoiceCents)
	}
	if err := s.SaveCardInvoice(CardInvoiceInput{CardID: cards[0].ID, Month: "2026-08", AmountCents: 85000, Status: StatusConfirmed}); err != nil {
		t.Fatal(err)
	}
	august, err := s.GetMonthlySummary("2026-08")
	if err != nil {
		t.Fatal(err)
	}
	if august.CardInvoiceCents != 85000 {
		t.Fatalf("explicit invoice should replace projection, got %d", august.CardInvoiceCents)
	}
}

func TestLoanProjectionStopsAfterLastInstallment(t *testing.T) {
	s := newTestService(t)
	if err := s.SaveLoan(LoanInput{Lender: "Banco", InstallmentCents: 45000, TotalInstallments: 2, FirstMonth: "2026-07", DueDay: 20, Active: true}); err != nil {
		t.Fatal(err)
	}
	july, err := s.GetMonthlySummary("2026-07")
	if err != nil {
		t.Fatal(err)
	}
	september, err := s.GetMonthlySummary("2026-09")
	if err != nil {
		t.Fatal(err)
	}
	if july.LoanCents != 45000 {
		t.Fatalf("expected first loan installment, got %d", july.LoanCents)
	}
	if september.LoanCents != 0 {
		t.Fatalf("expected loan to be finished, got %d", september.LoanCents)
	}
}

func TestBuildAlertsIncludesOverdueAndUpcomingItems(t *testing.T) {
	summary := MonthlySummary{ExpenseItems: []SummaryItem{
		{ID: "fixed:1", Title: "Internet", AmountCents: 10000, DueDate: "2026-07-02", Status: StatusConfirmed},
		{ID: "fixed:2", Title: "Aluguel", AmountCents: 90000, DueDate: "2026-07-08", Status: StatusPlanned},
		{ID: "fixed:3", Title: "Pago", AmountCents: 5000, DueDate: "2026-07-03", Status: StatusPaid},
	}}
	now := time.Date(2026, 7, 3, 12, 0, 0, 0, time.Local)
	alerts := buildAlerts(summary, 5, now)
	if len(alerts) != 2 {
		t.Fatalf("expected 2 alerts, got %d", len(alerts))
	}
	if !alerts[0].Overdue || alerts[0].DaysLeft != -1 {
		t.Fatalf("expected first alert overdue, got %+v", alerts[0])
	}
}

func TestResetAllExceptPasswordClearsDataAndKeepsLogin(t *testing.T) {
	s := newTestService(t)
	if err := s.Setup("1234"); err != nil {
		t.Fatal(err)
	}
	if err := s.SaveSettings(SettingsInput{SalaryCents: 500000, Payday: 7, ReminderDays: 9}); err != nil {
		t.Fatal(err)
	}
	if err := s.SaveCard(CardInput{Name: "Teste", DueDay: 10, Active: true}); err != nil {
		t.Fatal(err)
	}
	cards, err := s.ListCards()
	if err != nil {
		t.Fatal(err)
	}
	if err := s.SaveCardInvoice(CardInvoiceInput{CardID: cards[0].ID, Month: "2026-07", AmountCents: 12345, Status: StatusConfirmed}); err != nil {
		t.Fatal(err)
	}
	if err := s.ResetAllExceptPassword(); err != nil {
		t.Fatal(err)
	}
	unlocked, err := s.Unlock("1234")
	if err != nil {
		t.Fatal(err)
	}
	if !unlocked {
		t.Fatal("expected password to keep working after reset")
	}
	settings, err := s.GetSettings()
	if err != nil {
		t.Fatal(err)
	}
	if settings.SalaryCents != 0 || settings.Payday != 5 || settings.ReminderDays != 5 {
		t.Fatalf("expected settings reset with password preserved, got %+v", settings)
	}
	cards, err = s.ListCards()
	if err != nil {
		t.Fatal(err)
	}
	if len(cards) != 0 {
		t.Fatalf("expected cards cleared, got %d", len(cards))
	}
	backlog, err := s.ListBacklogTasks()
	if err != nil {
		t.Fatal(err)
	}
	if len(backlog) == 0 {
		t.Fatal("expected default backlog to be reseeded")
	}
}
