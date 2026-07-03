package core

type Status string

const (
	StatusPlanned   Status = "previsto"
	StatusConfirmed Status = "confirmado"
	StatusPaid      Status = "pago"
)

type Settings struct {
	SalaryCents  int64  `json:"salaryCents"`
	Payday       int    `json:"payday"`
	ReminderDays int    `json:"reminderDays"`
	IsSetup      bool   `json:"isSetup"`
	DataPath     string `json:"dataPath"`
}

type SettingsInput struct {
	SalaryCents  int64  `json:"salaryCents"`
	Payday       int    `json:"payday"`
	ReminderDays int    `json:"reminderDays"`
	Password     string `json:"password"`
}

type IncomeExtra struct {
	ID          int64  `json:"id"`
	Month       string `json:"month"`
	Description string `json:"description"`
	AmountCents int64  `json:"amountCents"`
	ReceivedOn  string `json:"receivedOn"`
	Status      Status `json:"status"`
	Notes       string `json:"notes"`
}

type IncomeExtraInput IncomeExtra

type FixedExpense struct {
	ID             int64  `json:"id"`
	Name           string `json:"name"`
	Category       string `json:"category"`
	EstimatedCents int64  `json:"estimatedCents"`
	DueDay         int    `json:"dueDay"`
	StartsOn       string `json:"startsOn"`
	EndsOn         string `json:"endsOn"`
	Active         bool   `json:"active"`
	Reminder       bool   `json:"reminder"`
}

type FixedExpenseInput FixedExpense

type FixedExpenseMonthInput struct {
	ExpenseID   int64  `json:"expenseId"`
	Month       string `json:"month"`
	ActualCents int64  `json:"actualCents"`
	Status      Status `json:"status"`
	PaidOn      string `json:"paidOn"`
}

type FixedExpenseMonth struct {
	ExpenseID   int64  `json:"expenseId"`
	Month       string `json:"month"`
	ActualCents int64  `json:"actualCents"`
	HasActual   bool   `json:"hasActual"`
	Status      Status `json:"status"`
	PaidOn      string `json:"paidOn"`
}

type Card struct {
	ID          int64  `json:"id"`
	Name        string `json:"name"`
	Institution string `json:"institution"`
	Color       string `json:"color"`
	DueDay      int    `json:"dueDay"`
	Active      bool   `json:"active"`
}

type CardInput Card

type CardInvoice struct {
	ID          int64  `json:"id"`
	CardID      int64  `json:"cardId"`
	Month       string `json:"month"`
	AmountCents int64  `json:"amountCents"`
	Status      Status `json:"status"`
	PaidOn      string `json:"paidOn"`
	Notes       string `json:"notes"`
}

type CardInvoiceInput CardInvoice

type InstallmentPurchase struct {
	ID               int64  `json:"id"`
	CardID           int64  `json:"cardId"`
	Description      string `json:"description"`
	Category         string `json:"category"`
	TotalCents       int64  `json:"totalCents"`
	InstallmentCents int64  `json:"installmentCents"`
	Installments     int    `json:"installments"`
	FirstMonth       string `json:"firstMonth"`
	Active           bool   `json:"active"`
}

type InstallmentPurchaseInput InstallmentPurchase

type Loan struct {
	ID                int64  `json:"id"`
	Lender            string `json:"lender"`
	Description       string `json:"description"`
	InstallmentCents  int64  `json:"installmentCents"`
	TotalInstallments int    `json:"totalInstallments"`
	FirstMonth        string `json:"firstMonth"`
	DueDay            int    `json:"dueDay"`
	Active            bool   `json:"active"`
	Notes             string `json:"notes"`
}

type LoanInput Loan

type LoanMonthInput struct {
	LoanID int64  `json:"loanId"`
	Month  string `json:"month"`
	Status Status `json:"status"`
	PaidOn string `json:"paidOn"`
}

type OneOffExpense struct {
	ID          int64  `json:"id"`
	Month       string `json:"month"`
	Date        string `json:"date"`
	Description string `json:"description"`
	Category    string `json:"category"`
	AmountCents int64  `json:"amountCents"`
	Status      Status `json:"status"`
	Notes       string `json:"notes"`
}

type OneOffExpenseInput OneOffExpense

type BacklogTask struct {
	ID          int64  `json:"id"`
	Title       string `json:"title"`
	Description string `json:"description"`
	Priority    string `json:"priority"`
	Status      string `json:"status"`
}

type BacklogTaskInput BacklogTask

type SummaryItem struct {
	ID          string `json:"id"`
	SourceID    int64  `json:"sourceId"`
	Kind        string `json:"kind"`
	Title       string `json:"title"`
	Subtitle    string `json:"subtitle"`
	AmountCents int64  `json:"amountCents"`
	DueDate     string `json:"dueDate"`
	Status      Status `json:"status"`
	Estimated   bool   `json:"estimated"`
	Overdue     bool   `json:"overdue"`
}

type MonthlySummary struct {
	Month                 string        `json:"month"`
	IncomeItems           []SummaryItem `json:"incomeItems"`
	ExpenseItems          []SummaryItem `json:"expenseItems"`
	SalaryCents           int64         `json:"salaryCents"`
	ExtraIncomeCents      int64         `json:"extraIncomeCents"`
	TotalIncomeCents      int64         `json:"totalIncomeCents"`
	FixedExpenseCents     int64         `json:"fixedExpenseCents"`
	CardInvoiceCents      int64         `json:"cardInvoiceCents"`
	LoanCents             int64         `json:"loanCents"`
	OneOffExpenseCents    int64         `json:"oneOffExpenseCents"`
	TotalExpenseCents     int64         `json:"totalExpenseCents"`
	FreeBalanceCents      int64         `json:"freeBalanceCents"`
	EstimatedExpenseCents int64         `json:"estimatedExpenseCents"`
	PaidExpenseCents      int64         `json:"paidExpenseCents"`
}

type Alert struct {
	ItemID      string `json:"itemId"`
	Title       string `json:"title"`
	AmountCents int64  `json:"amountCents"`
	DueDate     string `json:"dueDate"`
	DaysLeft    int    `json:"daysLeft"`
	Overdue     bool   `json:"overdue"`
}

type Dashboard struct {
	Settings Settings         `json:"settings"`
	Current  MonthlySummary   `json:"current"`
	Forecast []MonthlySummary `json:"forecast"`
	Alerts   []Alert          `json:"alerts"`
	Backlog  []BacklogTask    `json:"backlog"`
}
