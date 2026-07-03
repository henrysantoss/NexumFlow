package core

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"database/sql"
	"encoding/csv"
	"encoding/hex"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"strconv"
	"time"

	"github.com/wailsapp/wails/v2/pkg/runtime"
)

type Service struct {
	ctx      context.Context
	db       *sql.DB
	dataPath string
}

func NewService(ctx context.Context) (*Service, error) {
	db, path, err := openDatabase(ctx)
	if err != nil {
		return nil, err
	}
	return &Service{ctx: ctx, db: db, dataPath: path}, nil
}

func (s *Service) IsSetup() (bool, error) {
	settings, err := s.GetSettings()
	if err != nil {
		return false, err
	}
	return settings.IsSetup, nil
}

func (s *Service) Setup(password string) error {
	if len(password) < 4 {
		return fmt.Errorf("a senha precisa ter pelo menos 4 caracteres")
	}
	salt, hash, err := hashPassword(password, "")
	if err != nil {
		return err
	}
	_, err = s.db.ExecContext(s.ctx, `UPDATE settings SET password_salt = ?, password_hash = ?, setup_done = 1 WHERE id = 1`, salt, hash)
	return err
}

func (s *Service) Unlock(password string) (bool, error) {
	var salt, storedHash string
	if err := s.db.QueryRowContext(s.ctx, `SELECT password_salt, password_hash FROM settings WHERE id = 1`).Scan(&salt, &storedHash); err != nil {
		return false, err
	}
	_, hash, err := hashPassword(password, salt)
	if err != nil {
		return false, err
	}
	return hash == storedHash, nil
}

func (s *Service) GetSettings() (Settings, error) {
	var settings Settings
	var setup int
	err := s.db.QueryRowContext(s.ctx, `SELECT salary_cents, payday, reminder_days, setup_done FROM settings WHERE id = 1`).
		Scan(&settings.SalaryCents, &settings.Payday, &settings.ReminderDays, &setup)
	if err != nil {
		return Settings{}, err
	}
	settings.IsSetup = intBool(setup)
	settings.DataPath = s.dataPath
	return settings, nil
}

func (s *Service) SaveSettings(input SettingsInput) error {
	if input.Payday < 1 || input.Payday > 31 {
		return fmt.Errorf("dia de salário inválido")
	}
	if input.ReminderDays < 0 {
		input.ReminderDays = 0
	}
	if input.Password != "" {
		salt, hash, err := hashPassword(input.Password, "")
		if err != nil {
			return err
		}
		_, err = s.db.ExecContext(s.ctx, `UPDATE settings SET salary_cents = ?, payday = ?, reminder_days = ?, password_salt = ?, password_hash = ?, setup_done = 1 WHERE id = 1`,
			input.SalaryCents, input.Payday, input.ReminderDays, salt, hash)
		return err
	}
	_, err := s.db.ExecContext(s.ctx, `UPDATE settings SET salary_cents = ?, payday = ?, reminder_days = ? WHERE id = 1`,
		input.SalaryCents, input.Payday, input.ReminderDays)
	return err
}

func (s *Service) ResetAllExceptPassword() error {
	tx, err := s.db.BeginTx(s.ctx, nil)
	if err != nil {
		return err
	}
	defer func() {
		if err != nil {
			_ = tx.Rollback()
		}
	}()
	statements := []string{
		`DELETE FROM salary_overrides`,
		`DELETE FROM income_extras`,
		`DELETE FROM fixed_expense_months`,
		`DELETE FROM fixed_expenses`,
		`DELETE FROM card_invoices`,
		`DELETE FROM installment_purchases`,
		`DELETE FROM cards`,
		`DELETE FROM loan_months`,
		`DELETE FROM loans`,
		`DELETE FROM one_off_expenses`,
		`DELETE FROM backlog_tasks`,
		`UPDATE settings SET salary_cents = 0, payday = 5, reminder_days = 5 WHERE id = 1`,
	}
	for _, statement := range statements {
		if _, err = tx.ExecContext(s.ctx, statement); err != nil {
			return err
		}
	}
	defaultTasks := []BacklogTask{
		{Title: "Orçamento por categoria", Description: "Criar limites mensais por categoria e alertar quando estiver perto de passar.", Priority: "alta", Status: "futuro"},
		{Title: "Metas de reserva", Description: "Acompanhar objetivos de economia e quanto guardar por mês.", Priority: "media", Status: "futuro"},
		{Title: "Backup automático local", Description: "Criar cópias periódicas em uma pasta escolhida.", Priority: "media", Status: "futuro"},
		{Title: "Alertas com app fechado", Description: "Rodar lembretes por inicialização com Windows ou tarefa agendada.", Priority: "media", Status: "futuro"},
		{Title: "Criptografia do banco", Description: "Proteger o SQLite com senha real e política de recuperação.", Priority: "baixa", Status: "futuro"},
	}
	for _, task := range defaultTasks {
		if _, err = tx.ExecContext(s.ctx, `INSERT INTO backlog_tasks (title, description, priority, status) VALUES (?, ?, ?, ?)`, task.Title, task.Description, task.Priority, task.Status); err != nil {
			return err
		}
	}
	return tx.Commit()
}

func hashPassword(password, salt string) (string, string, error) {
	if salt == "" {
		buf := make([]byte, 16)
		if _, err := rand.Read(buf); err != nil {
			return "", "", err
		}
		salt = hex.EncodeToString(buf)
	}
	sum := sha256.Sum256([]byte(salt + ":" + password))
	return salt, hex.EncodeToString(sum[:]), nil
}

func (s *Service) GetDashboard(month string) (Dashboard, error) {
	month = normalizeMonth(month)
	settings, err := s.GetSettings()
	if err != nil {
		return Dashboard{}, err
	}
	current, err := s.GetMonthlySummary(month)
	if err != nil {
		return Dashboard{}, err
	}
	forecast, err := s.GetForecast(month, 12)
	if err != nil {
		return Dashboard{}, err
	}
	alerts := buildAlerts(current, settings.ReminderDays, time.Now())
	backlog, err := s.ListBacklogTasks()
	if err != nil {
		return Dashboard{}, err
	}
	if len(backlog) > 5 {
		backlog = backlog[:5]
	}
	return Dashboard{Settings: settings, Current: current, Forecast: forecast, Alerts: alerts, Backlog: backlog}, nil
}

func (s *Service) GetForecast(startMonth string, months int) ([]MonthlySummary, error) {
	if months <= 0 {
		months = 12
	}
	if months > 36 {
		months = 36
	}
	result := make([]MonthlySummary, 0, months)
	for i := 0; i < months; i++ {
		month, err := addMonths(startMonth, i)
		if err != nil {
			return nil, err
		}
		summary, err := s.GetMonthlySummary(month)
		if err != nil {
			return nil, err
		}
		result = append(result, summary)
	}
	return result, nil
}

func (s *Service) GetMonthlySummary(month string) (MonthlySummary, error) {
	month = normalizeMonth(month)
	settings, err := s.GetSettings()
	if err != nil {
		return MonthlySummary{}, err
	}
	summary := MonthlySummary{
		Month:        month,
		IncomeItems:  []SummaryItem{},
		ExpenseItems: []SummaryItem{},
	}
	if err := s.addSalary(month, settings, &summary); err != nil {
		return MonthlySummary{}, err
	}
	if err := s.addIncomeExtras(month, &summary); err != nil {
		return MonthlySummary{}, err
	}
	if err := s.addFixedExpenses(month, &summary); err != nil {
		return MonthlySummary{}, err
	}
	if err := s.addCardInvoices(month, &summary); err != nil {
		return MonthlySummary{}, err
	}
	if err := s.addLoans(month, &summary); err != nil {
		return MonthlySummary{}, err
	}
	if err := s.addOneOffExpenses(month, &summary); err != nil {
		return MonthlySummary{}, err
	}
	summary.TotalIncomeCents = summary.SalaryCents + summary.ExtraIncomeCents
	summary.TotalExpenseCents = summary.FixedExpenseCents + summary.CardInvoiceCents + summary.LoanCents + summary.OneOffExpenseCents
	summary.FreeBalanceCents = summary.TotalIncomeCents - summary.TotalExpenseCents
	return summary, nil
}

func (s *Service) addSalary(month string, settings Settings, summary *MonthlySummary) error {
	amount := settings.SalaryCents
	status := StatusConfirmed
	receivedOn, err := dueDate(month, settings.Payday)
	if err != nil {
		return err
	}
	row := s.db.QueryRowContext(s.ctx, `SELECT amount_cents, received_on, status FROM salary_overrides WHERE month = ?`, month)
	err = row.Scan(&amount, &receivedOn, &status)
	if err != nil && err != sql.ErrNoRows {
		return err
	}
	if amount <= 0 {
		return nil
	}
	item := SummaryItem{
		ID:          "salary:" + month,
		Kind:        "salary",
		Title:       "Salário",
		Subtitle:    "Renda fixa mensal",
		AmountCents: amount,
		DueDate:     receivedOn,
		Status:      validStatus(status),
	}
	summary.SalaryCents += amount
	summary.IncomeItems = append(summary.IncomeItems, item)
	return nil
}

func (s *Service) addIncomeExtras(month string, summary *MonthlySummary) error {
	extras, err := s.ListIncomeExtras(month)
	if err != nil {
		return err
	}
	for _, extra := range extras {
		item := SummaryItem{
			ID:          fmt.Sprintf("extra:%d", extra.ID),
			SourceID:    extra.ID,
			Kind:        "extra",
			Title:       extra.Description,
			Subtitle:    "Renda extra",
			AmountCents: extra.AmountCents,
			DueDate:     extra.ReceivedOn,
			Status:      validStatus(extra.Status),
		}
		summary.ExtraIncomeCents += extra.AmountCents
		summary.IncomeItems = append(summary.IncomeItems, item)
	}
	return nil
}

func addExpense(summary *MonthlySummary, item SummaryItem) {
	if item.Status == StatusPaid {
		summary.PaidExpenseCents += item.AmountCents
	}
	if item.Estimated {
		summary.EstimatedExpenseCents += item.AmountCents
	}
	summary.ExpenseItems = append(summary.ExpenseItems, item)
}

func (s *Service) ExportBackup() (string, error) {
	defaultName := "nexumflow-backup-" + time.Now().Format("20060102-150405") + ".sqlite"
	path, err := runtime.SaveFileDialog(s.ctx, runtime.SaveDialogOptions{
		Title:           "Salvar backup do NexumFlow",
		DefaultFilename: defaultName,
		Filters: []runtime.FileFilter{
			{DisplayName: "SQLite database (*.sqlite)", Pattern: "*.sqlite"},
		},
	})
	if err != nil || path == "" {
		return path, err
	}
	if err := copyFile(s.dataPath, path); err != nil {
		return "", err
	}
	return path, nil
}

func (s *Service) ImportBackup() (string, error) {
	path, err := runtime.OpenFileDialog(s.ctx, runtime.OpenDialogOptions{
		Title: "Importar backup do NexumFlow",
		Filters: []runtime.FileFilter{
			{DisplayName: "SQLite database (*.sqlite)", Pattern: "*.sqlite"},
		},
	})
	if err != nil || path == "" {
		return path, err
	}
	if err := s.db.Close(); err != nil {
		return "", err
	}
	if err := copyFile(path, s.dataPath); err != nil {
		return "", err
	}
	db, dbPath, err := openDatabase(s.ctx)
	if err != nil {
		return "", err
	}
	s.db = db
	s.dataPath = dbPath
	return path, nil
}

func (s *Service) ExportMonthCSV(month string) (string, error) {
	month = normalizeMonth(month)
	summary, err := s.GetMonthlySummary(month)
	if err != nil {
		return "", err
	}
	defaultName := "nexumflow-" + month + ".csv"
	path, err := runtime.SaveFileDialog(s.ctx, runtime.SaveDialogOptions{
		Title:           "Exportar mês em CSV",
		DefaultFilename: defaultName,
		Filters: []runtime.FileFilter{
			{DisplayName: "CSV (*.csv)", Pattern: "*.csv"},
		},
	})
	if err != nil || path == "" {
		return path, err
	}
	file, err := os.Create(path)
	if err != nil {
		return "", err
	}
	defer file.Close()
	writer := csv.NewWriter(file)
	defer writer.Flush()
	if err := writer.Write([]string{"tipo", "titulo", "categoria", "valor_centavos", "vencimento", "status", "estimado"}); err != nil {
		return "", err
	}
	for _, item := range summary.IncomeItems {
		if err := writer.Write([]string{"entrada", item.Title, item.Subtitle, strconv.FormatInt(item.AmountCents, 10), item.DueDate, string(item.Status), strconv.FormatBool(item.Estimated)}); err != nil {
			return "", err
		}
	}
	for _, item := range summary.ExpenseItems {
		if err := writer.Write([]string{item.Kind, item.Title, item.Subtitle, strconv.FormatInt(item.AmountCents, 10), item.DueDate, string(item.Status), strconv.FormatBool(item.Estimated)}); err != nil {
			return "", err
		}
	}
	return path, nil
}

func copyFile(source, destination string) error {
	if err := os.MkdirAll(filepath.Dir(destination), 0o700); err != nil {
		return err
	}
	in, err := os.Open(source)
	if err != nil {
		return err
	}
	defer in.Close()
	out, err := os.Create(destination)
	if err != nil {
		return err
	}
	defer out.Close()
	if _, err := io.Copy(out, in); err != nil {
		return err
	}
	return out.Sync()
}
