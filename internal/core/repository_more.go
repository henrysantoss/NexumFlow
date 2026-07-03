package core

import "fmt"

func (s *Service) ListLoans() ([]Loan, error) {
	rows, err := s.db.QueryContext(s.ctx, `SELECT id, lender, description, installment_cents, total_installments, first_month, due_day, active, notes FROM loans ORDER BY active DESC, due_day, lender`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var items []Loan
	for rows.Next() {
		var item Loan
		var active int
		if err := rows.Scan(&item.ID, &item.Lender, &item.Description, &item.InstallmentCents, &item.TotalInstallments, &item.FirstMonth, &item.DueDay, &active, &item.Notes); err != nil {
			return nil, err
		}
		item.Active = intBool(active)
		items = append(items, item)
	}
	return items, rows.Err()
}

func (s *Service) SaveLoan(input LoanInput) error {
	item := Loan(input)
	if item.Lender == "" || item.InstallmentCents <= 0 || item.TotalInstallments <= 0 || item.FirstMonth == "" || item.DueDay < 1 || item.DueDay > 31 {
		return fmt.Errorf("empréstimo precisa de credor, parcela, total de parcelas, mês inicial e vencimento")
	}
	if item.ID == 0 {
		_, err := s.db.ExecContext(s.ctx, `INSERT INTO loans (lender, description, installment_cents, total_installments, first_month, due_day, active, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
			item.Lender, item.Description, item.InstallmentCents, item.TotalInstallments, item.FirstMonth, item.DueDay, boolInt(item.Active), item.Notes)
		return err
	}
	_, err := s.db.ExecContext(s.ctx, `UPDATE loans SET lender = ?, description = ?, installment_cents = ?, total_installments = ?, first_month = ?, due_day = ?, active = ?, notes = ? WHERE id = ?`,
		item.Lender, item.Description, item.InstallmentCents, item.TotalInstallments, item.FirstMonth, item.DueDay, boolInt(item.Active), item.Notes, item.ID)
	return err
}

func (s *Service) SaveLoanMonth(input LoanMonthInput) error {
	input.Status = validStatus(input.Status)
	_, err := s.db.ExecContext(s.ctx, `INSERT INTO loan_months (loan_id, month, status, paid_on) VALUES (?, ?, ?, ?)
		ON CONFLICT(loan_id, month) DO UPDATE SET status = excluded.status, paid_on = excluded.paid_on`,
		input.LoanID, input.Month, input.Status, input.PaidOn)
	return err
}

func (s *Service) DeleteLoan(id int64) error {
	_, err := s.db.ExecContext(s.ctx, `DELETE FROM loans WHERE id = ?`, id)
	return err
}

func (s *Service) ListOneOffExpenses(month string) ([]OneOffExpense, error) {
	rows, err := s.db.QueryContext(s.ctx, `SELECT id, month, date, description, category, amount_cents, status, notes FROM one_off_expenses WHERE month = ? ORDER BY date, id`, normalizeMonth(month))
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var items []OneOffExpense
	for rows.Next() {
		var item OneOffExpense
		if err := rows.Scan(&item.ID, &item.Month, &item.Date, &item.Description, &item.Category, &item.AmountCents, &item.Status, &item.Notes); err != nil {
			return nil, err
		}
		item.Status = validStatus(item.Status)
		items = append(items, item)
	}
	return items, rows.Err()
}

func (s *Service) SaveOneOffExpense(input OneOffExpenseInput) error {
	item := OneOffExpense(input)
	if item.Month == "" || item.Description == "" || item.AmountCents <= 0 {
		return fmt.Errorf("despesa avulsa precisa de mês, descrição e valor")
	}
	item.Status = validStatus(item.Status)
	if item.ID == 0 {
		_, err := s.db.ExecContext(s.ctx, `INSERT INTO one_off_expenses (month, date, description, category, amount_cents, status, notes) VALUES (?, ?, ?, ?, ?, ?, ?)`,
			item.Month, item.Date, item.Description, item.Category, item.AmountCents, item.Status, item.Notes)
		return err
	}
	_, err := s.db.ExecContext(s.ctx, `UPDATE one_off_expenses SET month = ?, date = ?, description = ?, category = ?, amount_cents = ?, status = ?, notes = ? WHERE id = ?`,
		item.Month, item.Date, item.Description, item.Category, item.AmountCents, item.Status, item.Notes, item.ID)
	return err
}

func (s *Service) DeleteOneOffExpense(id int64) error {
	_, err := s.db.ExecContext(s.ctx, `DELETE FROM one_off_expenses WHERE id = ?`, id)
	return err
}

func (s *Service) ListBacklogTasks() ([]BacklogTask, error) {
	rows, err := s.db.QueryContext(s.ctx, `SELECT id, title, description, priority, status FROM backlog_tasks ORDER BY CASE priority WHEN 'alta' THEN 0 WHEN 'media' THEN 1 ELSE 2 END, id`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var items []BacklogTask
	for rows.Next() {
		var item BacklogTask
		if err := rows.Scan(&item.ID, &item.Title, &item.Description, &item.Priority, &item.Status); err != nil {
			return nil, err
		}
		items = append(items, item)
	}
	return items, rows.Err()
}

func (s *Service) SaveBacklogTask(input BacklogTaskInput) error {
	item := BacklogTask(input)
	if item.Title == "" {
		return fmt.Errorf("tarefa precisa de título")
	}
	if item.Priority == "" {
		item.Priority = "media"
	}
	if item.Status == "" {
		item.Status = "aberta"
	}
	if item.ID == 0 {
		_, err := s.db.ExecContext(s.ctx, `INSERT INTO backlog_tasks (title, description, priority, status) VALUES (?, ?, ?, ?)`,
			item.Title, item.Description, item.Priority, item.Status)
		return err
	}
	_, err := s.db.ExecContext(s.ctx, `UPDATE backlog_tasks SET title = ?, description = ?, priority = ?, status = ? WHERE id = ?`,
		item.Title, item.Description, item.Priority, item.Status, item.ID)
	return err
}

func (s *Service) DeleteBacklogTask(id int64) error {
	_, err := s.db.ExecContext(s.ctx, `DELETE FROM backlog_tasks WHERE id = ?`, id)
	return err
}
