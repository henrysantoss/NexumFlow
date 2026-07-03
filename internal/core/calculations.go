package core

import (
	"database/sql"
	"fmt"
	"time"
)

func (s *Service) addFixedExpenses(month string, summary *MonthlySummary) error {
	expenses, err := s.ListFixedExpenses()
	if err != nil {
		return err
	}
	for _, expense := range expenses {
		if !expense.Active || !isMonthInRange(month, expense.StartsOn, expense.EndsOn) {
			continue
		}
		amount := expense.EstimatedCents
		status := StatusPlanned
		paidOn := ""
		estimated := true
		var actual sql.NullInt64
		row := s.db.QueryRowContext(s.ctx, `SELECT actual_cents, status, paid_on FROM fixed_expense_months WHERE expense_id = ? AND month = ?`, expense.ID, month)
		err := row.Scan(&actual, &status, &paidOn)
		if err != nil && err != sql.ErrNoRows {
			return err
		}
		if actual.Valid {
			amount = actual.Int64
			estimated = false
		}
		due, err := dueDate(month, expense.DueDay)
		if err != nil {
			return err
		}
		item := SummaryItem{
			ID:          fmt.Sprintf("fixed:%d:%s", expense.ID, month),
			SourceID:    expense.ID,
			Kind:        "fixed",
			Title:       expense.Name,
			Subtitle:    firstNonEmpty(expense.Category, "Gasto fixo"),
			AmountCents: amount,
			DueDate:     due,
			Status:      validStatus(status),
			Estimated:   estimated,
			Overdue:     isOverdue(due, validStatus(status), time.Now()),
		}
		summary.FixedExpenseCents += amount
		addExpense(summary, item)
	}
	return nil
}

func (s *Service) addCardInvoices(month string, summary *MonthlySummary) error {
	cards, err := s.ListCards()
	if err != nil {
		return err
	}
	purchases, err := s.ListInstallmentPurchases()
	if err != nil {
		return err
	}
	for _, card := range cards {
		if !card.Active {
			continue
		}
		invoice, hasInvoice, err := s.invoiceForCard(card.ID, month)
		if err != nil {
			return err
		}
		amount := int64(0)
		status := StatusPlanned
		estimated := true
		subtitle := "Fatura projetada por parcelas"
		if hasInvoice {
			amount = invoice.AmountCents
			status = invoice.Status
			estimated = false
			subtitle = "Fatura informada"
		} else {
			amount = projectedInstallmentsForCard(purchases, card.ID, month)
		}
		if amount == 0 {
			continue
		}
		due, err := dueDate(month, card.DueDay)
		if err != nil {
			return err
		}
		item := SummaryItem{
			ID:          fmt.Sprintf("card:%d:%s", card.ID, month),
			SourceID:    card.ID,
			Kind:        "card",
			Title:       "Fatura " + card.Name,
			Subtitle:    subtitle,
			AmountCents: amount,
			DueDate:     due,
			Status:      validStatus(status),
			Estimated:   estimated,
			Overdue:     isOverdue(due, validStatus(status), time.Now()),
		}
		summary.CardInvoiceCents += amount
		addExpense(summary, item)
	}
	return nil
}

func projectedInstallmentsForCard(purchases []InstallmentPurchase, cardID int64, month string) int64 {
	total := int64(0)
	for _, purchase := range purchases {
		if !purchase.Active || purchase.CardID != cardID {
			continue
		}
		index, err := monthDistance(purchase.FirstMonth, month)
		if err != nil {
			continue
		}
		if index >= 0 && index < purchase.Installments {
			total += purchase.InstallmentCents
		}
	}
	return total
}

func (s *Service) addLoans(month string, summary *MonthlySummary) error {
	loans, err := s.ListLoans()
	if err != nil {
		return err
	}
	for _, loan := range loans {
		if !loan.Active {
			continue
		}
		index, err := monthDistance(loan.FirstMonth, month)
		if err != nil {
			return err
		}
		if index < 0 || index >= loan.TotalInstallments {
			continue
		}
		status := StatusPlanned
		paidOn := ""
		row := s.db.QueryRowContext(s.ctx, `SELECT status, paid_on FROM loan_months WHERE loan_id = ? AND month = ?`, loan.ID, month)
		err = row.Scan(&status, &paidOn)
		if err != nil && err != sql.ErrNoRows {
			return err
		}
		due, err := dueDate(month, loan.DueDay)
		if err != nil {
			return err
		}
		item := SummaryItem{
			ID:          fmt.Sprintf("loan:%d:%s", loan.ID, month),
			SourceID:    loan.ID,
			Kind:        "loan",
			Title:       loan.Lender,
			Subtitle:    fmt.Sprintf("Parcela %d de %d", index+1, loan.TotalInstallments),
			AmountCents: loan.InstallmentCents,
			DueDate:     due,
			Status:      validStatus(status),
			Estimated:   false,
			Overdue:     isOverdue(due, validStatus(status), time.Now()),
		}
		summary.LoanCents += loan.InstallmentCents
		addExpense(summary, item)
	}
	return nil
}

func (s *Service) addOneOffExpenses(month string, summary *MonthlySummary) error {
	items, err := s.ListOneOffExpenses(month)
	if err != nil {
		return err
	}
	for _, expense := range items {
		due := expense.Date
		if due == "" {
			due = month + "-01"
		}
		item := SummaryItem{
			ID:          fmt.Sprintf("oneoff:%d", expense.ID),
			SourceID:    expense.ID,
			Kind:        "oneoff",
			Title:       expense.Description,
			Subtitle:    firstNonEmpty(expense.Category, "Despesa avulsa"),
			AmountCents: expense.AmountCents,
			DueDate:     due,
			Status:      validStatus(expense.Status),
			Estimated:   false,
			Overdue:     isOverdue(due, validStatus(expense.Status), time.Now()),
		}
		summary.OneOffExpenseCents += expense.AmountCents
		addExpense(summary, item)
	}
	return nil
}

func buildAlerts(summary MonthlySummary, reminderDays int, now time.Time) []Alert {
	alerts := make([]Alert, 0)
	today := dateOnly(now)
	for _, item := range summary.ExpenseItems {
		if item.Status == StatusPaid || item.DueDate == "" {
			continue
		}
		due, err := time.ParseInLocation("2006-01-02", item.DueDate, time.Local)
		if err != nil {
			continue
		}
		days := int(dateOnly(due).Sub(today).Hours() / 24)
		if days <= reminderDays {
			alerts = append(alerts, Alert{
				ItemID:      item.ID,
				Title:       item.Title,
				AmountCents: item.AmountCents,
				DueDate:     item.DueDate,
				DaysLeft:    days,
				Overdue:     days < 0,
			})
		}
	}
	return alerts
}

func isOverdue(date string, status Status, now time.Time) bool {
	if status == StatusPaid || date == "" {
		return false
	}
	due, err := time.ParseInLocation("2006-01-02", date, time.Local)
	if err != nil {
		return false
	}
	return dateOnly(due).Before(dateOnly(now))
}

func dateOnly(t time.Time) time.Time {
	return time.Date(t.Year(), t.Month(), t.Day(), 0, 0, 0, 0, time.Local)
}

func firstNonEmpty(values ...string) string {
	for _, value := range values {
		if value != "" {
			return value
		}
	}
	return ""
}
