package main

import (
	"context"
	"fmt"

	"nexumflow/internal/core"
)

type App struct {
	ctx     context.Context
	service *core.Service
}

func NewApp() *App {
	return &App{}
}

func (a *App) startup(ctx context.Context) {
	a.ctx = ctx
	service, err := core.NewService(ctx)
	if err != nil {
		panic(fmt.Errorf("start NexumFlow: %w", err))
	}
	a.service = service
}

func (a *App) IsSetup() (bool, error) {
	return a.service.IsSetup()
}

func (a *App) Setup(password string) error {
	return a.service.Setup(password)
}

func (a *App) Unlock(password string) (bool, error) {
	return a.service.Unlock(password)
}

func (a *App) GetSettings() (core.Settings, error) {
	return a.service.GetSettings()
}

func (a *App) SaveSettings(input core.SettingsInput) error {
	return a.service.SaveSettings(input)
}

func (a *App) GetDashboard(month string) (core.Dashboard, error) {
	return a.service.GetDashboard(month)
}

func (a *App) GetMonthlySummary(month string) (core.MonthlySummary, error) {
	return a.service.GetMonthlySummary(month)
}

func (a *App) GetForecast(startMonth string, months int) ([]core.MonthlySummary, error) {
	return a.service.GetForecast(startMonth, months)
}

func (a *App) ListIncomeExtras(month string) ([]core.IncomeExtra, error) {
	return a.service.ListIncomeExtras(month)
}

func (a *App) SaveIncomeExtra(input core.IncomeExtraInput) error {
	return a.service.SaveIncomeExtra(input)
}

func (a *App) DeleteIncomeExtra(id int64) error {
	return a.service.DeleteIncomeExtra(id)
}

func (a *App) ListFixedExpenses() ([]core.FixedExpense, error) {
	return a.service.ListFixedExpenses()
}

func (a *App) SaveFixedExpense(input core.FixedExpenseInput) error {
	return a.service.SaveFixedExpense(input)
}

func (a *App) SaveFixedExpenseMonth(input core.FixedExpenseMonthInput) error {
	return a.service.SaveFixedExpenseMonth(input)
}

func (a *App) DeleteFixedExpense(id int64) error {
	return a.service.DeleteFixedExpense(id)
}

func (a *App) ListCards() ([]core.Card, error) {
	return a.service.ListCards()
}

func (a *App) SaveCard(input core.CardInput) error {
	return a.service.SaveCard(input)
}

func (a *App) DeleteCard(id int64) error {
	return a.service.DeleteCard(id)
}

func (a *App) DeleteCardInvoice(cardID int64, month string) error {
	return a.service.DeleteCardInvoice(cardID, month)
}

func (a *App) SaveCardInvoice(input core.CardInvoiceInput) error {
	return a.service.SaveCardInvoice(input)
}

func (a *App) ListInstallmentPurchases() ([]core.InstallmentPurchase, error) {
	return a.service.ListInstallmentPurchases()
}

func (a *App) SaveInstallmentPurchase(input core.InstallmentPurchaseInput) error {
	return a.service.SaveInstallmentPurchase(input)
}

func (a *App) DeleteInstallmentPurchase(id int64) error {
	return a.service.DeleteInstallmentPurchase(id)
}

func (a *App) ListLoans() ([]core.Loan, error) {
	return a.service.ListLoans()
}

func (a *App) SaveLoan(input core.LoanInput) error {
	return a.service.SaveLoan(input)
}

func (a *App) SaveLoanMonth(input core.LoanMonthInput) error {
	return a.service.SaveLoanMonth(input)
}

func (a *App) DeleteLoan(id int64) error {
	return a.service.DeleteLoan(id)
}

func (a *App) ListOneOffExpenses(month string) ([]core.OneOffExpense, error) {
	return a.service.ListOneOffExpenses(month)
}

func (a *App) SaveOneOffExpense(input core.OneOffExpenseInput) error {
	return a.service.SaveOneOffExpense(input)
}

func (a *App) DeleteOneOffExpense(id int64) error {
	return a.service.DeleteOneOffExpense(id)
}

func (a *App) ListBacklogTasks() ([]core.BacklogTask, error) {
	return a.service.ListBacklogTasks()
}

func (a *App) SaveBacklogTask(input core.BacklogTaskInput) error {
	return a.service.SaveBacklogTask(input)
}

func (a *App) DeleteBacklogTask(id int64) error {
	return a.service.DeleteBacklogTask(id)
}

func (a *App) ExportBackup() (string, error) {
	return a.service.ExportBackup()
}

func (a *App) ImportBackup() (string, error) {
	return a.service.ImportBackup()
}

func (a *App) ExportMonthCSV(month string) (string, error) {
	return a.service.ExportMonthCSV(month)
}

func (a *App) ResetAllExceptPassword() error {
	return a.service.ResetAllExceptPassword()
}
