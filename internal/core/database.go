package core

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"strings"

	_ "modernc.org/sqlite"
)

const appDirName = "NexumFlow"

func defaultDataPath() (string, error) {
	base, err := os.UserConfigDir()
	if err != nil {
		return "", fmt.Errorf("find user config dir: %w", err)
	}
	dir := filepath.Join(base, appDirName)
	if err := os.MkdirAll(dir, 0o700); err != nil {
		return "", fmt.Errorf("create data dir: %w", err)
	}
	return filepath.Join(dir, "nexumflow.sqlite"), nil
}

func openDatabase(ctx context.Context) (*sql.DB, string, error) {
	path, err := defaultDataPath()
	if err != nil {
		return nil, "", err
	}
	db, err := sql.Open("sqlite", path)
	if err != nil {
		return nil, "", fmt.Errorf("open sqlite: %w", err)
	}
	db.SetMaxOpenConns(1)
	if _, err := db.ExecContext(ctx, "PRAGMA foreign_keys = ON"); err != nil {
		_ = db.Close()
		return nil, "", err
	}
	if _, err := db.ExecContext(ctx, "PRAGMA journal_mode = WAL"); err != nil {
		_ = db.Close()
		return nil, "", err
	}
	if err := migrate(ctx, db); err != nil {
		_ = db.Close()
		return nil, "", err
	}
	return db, path, nil
}

func migrate(ctx context.Context, db *sql.DB) error {
	statements := []string{
		`CREATE TABLE IF NOT EXISTS settings (
			id INTEGER PRIMARY KEY CHECK (id = 1),
			salary_cents INTEGER NOT NULL DEFAULT 0,
			payday INTEGER NOT NULL DEFAULT 5,
			reminder_days INTEGER NOT NULL DEFAULT 5,
			password_hash TEXT NOT NULL DEFAULT '',
			password_salt TEXT NOT NULL DEFAULT '',
			setup_done INTEGER NOT NULL DEFAULT 0
		)`,
		`INSERT OR IGNORE INTO settings (id) VALUES (1)`,
		`CREATE TABLE IF NOT EXISTS salary_overrides (
			month TEXT PRIMARY KEY,
			amount_cents INTEGER NOT NULL,
			received_on TEXT NOT NULL DEFAULT '',
			status TEXT NOT NULL DEFAULT 'confirmado'
		)`,
		`CREATE TABLE IF NOT EXISTS income_extras (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			month TEXT NOT NULL,
			description TEXT NOT NULL,
			amount_cents INTEGER NOT NULL,
			received_on TEXT NOT NULL DEFAULT '',
			status TEXT NOT NULL DEFAULT 'confirmado',
			notes TEXT NOT NULL DEFAULT ''
		)`,
		`CREATE TABLE IF NOT EXISTS fixed_expenses (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			name TEXT NOT NULL,
			category TEXT NOT NULL DEFAULT '',
			estimated_cents INTEGER NOT NULL,
			due_day INTEGER NOT NULL,
			starts_on TEXT NOT NULL,
			ends_on TEXT NOT NULL DEFAULT '',
			active INTEGER NOT NULL DEFAULT 1,
			reminder INTEGER NOT NULL DEFAULT 1
		)`,
		`CREATE TABLE IF NOT EXISTS fixed_expense_months (
			expense_id INTEGER NOT NULL,
			month TEXT NOT NULL,
			actual_cents INTEGER,
			status TEXT NOT NULL DEFAULT 'previsto',
			paid_on TEXT NOT NULL DEFAULT '',
			PRIMARY KEY (expense_id, month),
			FOREIGN KEY (expense_id) REFERENCES fixed_expenses(id) ON DELETE CASCADE
		)`,
		`CREATE TABLE IF NOT EXISTS cards (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			name TEXT NOT NULL,
			institution TEXT NOT NULL DEFAULT '',
			color TEXT NOT NULL DEFAULT '#2563eb',
			due_day INTEGER NOT NULL,
			active INTEGER NOT NULL DEFAULT 1
		)`,
		`CREATE TABLE IF NOT EXISTS card_invoices (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			card_id INTEGER NOT NULL,
			month TEXT NOT NULL,
			amount_cents INTEGER NOT NULL,
			status TEXT NOT NULL DEFAULT 'previsto',
			paid_on TEXT NOT NULL DEFAULT '',
			notes TEXT NOT NULL DEFAULT '',
			UNIQUE (card_id, month),
			FOREIGN KEY (card_id) REFERENCES cards(id) ON DELETE CASCADE
		)`,
		`CREATE TABLE IF NOT EXISTS installment_purchases (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			card_id INTEGER NOT NULL,
			description TEXT NOT NULL,
			category TEXT NOT NULL DEFAULT '',
			total_cents INTEGER NOT NULL,
			installment_cents INTEGER NOT NULL,
			installments INTEGER NOT NULL,
			first_month TEXT NOT NULL,
			active INTEGER NOT NULL DEFAULT 1,
			FOREIGN KEY (card_id) REFERENCES cards(id) ON DELETE CASCADE
		)`,
		`CREATE TABLE IF NOT EXISTS loans (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			lender TEXT NOT NULL,
			description TEXT NOT NULL DEFAULT '',
			installment_cents INTEGER NOT NULL,
			total_installments INTEGER NOT NULL,
			first_month TEXT NOT NULL,
			due_day INTEGER NOT NULL,
			active INTEGER NOT NULL DEFAULT 1,
			notes TEXT NOT NULL DEFAULT ''
		)`,
		`CREATE TABLE IF NOT EXISTS loan_months (
			loan_id INTEGER NOT NULL,
			month TEXT NOT NULL,
			status TEXT NOT NULL DEFAULT 'previsto',
			paid_on TEXT NOT NULL DEFAULT '',
			PRIMARY KEY (loan_id, month),
			FOREIGN KEY (loan_id) REFERENCES loans(id) ON DELETE CASCADE
		)`,
		`CREATE TABLE IF NOT EXISTS one_off_expenses (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			month TEXT NOT NULL,
			date TEXT NOT NULL DEFAULT '',
			description TEXT NOT NULL,
			category TEXT NOT NULL DEFAULT '',
			amount_cents INTEGER NOT NULL,
			status TEXT NOT NULL DEFAULT 'confirmado',
			notes TEXT NOT NULL DEFAULT ''
		)`,
		`CREATE TABLE IF NOT EXISTS backlog_tasks (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			title TEXT NOT NULL,
			description TEXT NOT NULL DEFAULT '',
			priority TEXT NOT NULL DEFAULT 'media',
			status TEXT NOT NULL DEFAULT 'aberta'
		)`,
		`INSERT INTO backlog_tasks (title, description, priority, status)
		 SELECT 'Orçamento por categoria', 'Criar limites mensais por categoria e alertar quando estiver perto de passar.', 'alta', 'futuro'
		 WHERE NOT EXISTS (SELECT 1 FROM backlog_tasks)`,
		`INSERT INTO backlog_tasks (title, description, priority, status)
		 SELECT 'Metas de reserva', 'Acompanhar objetivos de economia e quanto guardar por mês.', 'media', 'futuro'
		 WHERE (SELECT COUNT(*) FROM backlog_tasks) = 1`,
		`INSERT INTO backlog_tasks (title, description, priority, status)
		 SELECT 'Backup automático local', 'Criar cópias periódicas em uma pasta escolhida.', 'media', 'futuro'
		 WHERE (SELECT COUNT(*) FROM backlog_tasks) = 2`,
		`INSERT INTO backlog_tasks (title, description, priority, status)
		 SELECT 'Alertas com app fechado', 'Rodar lembretes por inicialização com Windows ou tarefa agendada.', 'media', 'futuro'
		 WHERE (SELECT COUNT(*) FROM backlog_tasks) = 3`,
		`INSERT INTO backlog_tasks (title, description, priority, status)
		 SELECT 'Criptografia do banco', 'Proteger o SQLite com senha real e política de recuperação.', 'baixa', 'futuro'
		 WHERE (SELECT COUNT(*) FROM backlog_tasks) = 4`,
	}

	tx, err := db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer func() {
		if err != nil {
			_ = tx.Rollback()
		}
	}()
	for _, statement := range statements {
		if _, err = tx.ExecContext(ctx, statement); err != nil {
			return fmt.Errorf("migrate %q: %w", trimSQL(statement), err)
		}
	}
	return tx.Commit()
}

func trimSQL(statement string) string {
	statement = strings.Join(strings.Fields(statement), " ")
	if len(statement) > 80 {
		return statement[:80] + "..."
	}
	return statement
}

func boolInt(value bool) int {
	if value {
		return 1
	}
	return 0
}

func intBool(value int) bool {
	return value != 0
}

func ignoreNoRows(err error) error {
	if errors.Is(err, sql.ErrNoRows) {
		return nil
	}
	return err
}
