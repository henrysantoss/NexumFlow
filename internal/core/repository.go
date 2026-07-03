package core

import (
	"database/sql"
	"fmt"
)

func (s *Service) ListIncomeExtras(month string) ([]IncomeExtra, error) {
	rows, err := s.db.QueryContext(s.ctx, `SELECT id, month, description, amount_cents, received_on, status, notes FROM income_extras WHERE month = ? ORDER BY received_on, id`, normalizeMonth(month))
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var items []IncomeExtra
	for rows.Next() {
		var item IncomeExtra
		if err := rows.Scan(&item.ID, &item.Month, &item.Description, &item.AmountCents, &item.ReceivedOn, &item.Status, &item.Notes); err != nil {
			return nil, err
		}
		item.Status = validStatus(item.Status)
		items = append(items, item)
	}
	return items, rows.Err()
}

func (s *Service) SaveIncomeExtra(input IncomeExtraInput) error {
	item := IncomeExtra(input)
	if item.Month == "" || item.Description == "" || item.AmountCents <= 0 {
		return fmt.Errorf("renda extra precisa de mês, descrição e valor")
	}
	item.Status = validStatus(item.Status)
	if item.ID == 0 {
		_, err := s.db.ExecContext(s.ctx, `INSERT INTO income_extras (month, description, amount_cents, received_on, status, notes) VALUES (?, ?, ?, ?, ?, ?)`,
			item.Month, item.Description, item.AmountCents, item.ReceivedOn, item.Status, item.Notes)
		return err
	}
	_, err := s.db.ExecContext(s.ctx, `UPDATE income_extras SET month = ?, description = ?, amount_cents = ?, received_on = ?, status = ?, notes = ? WHERE id = ?`,
		item.Month, item.Description, item.AmountCents, item.ReceivedOn, item.Status, item.Notes, item.ID)
	return err
}

func (s *Service) DeleteIncomeExtra(id int64) error {
	_, err := s.db.ExecContext(s.ctx, `DELETE FROM income_extras WHERE id = ?`, id)
	return err
}

func (s *Service) ListFixedExpenses() ([]FixedExpense, error) {
	rows, err := s.db.QueryContext(s.ctx, `SELECT id, name, category, estimated_cents, due_day, starts_on, ends_on, active, reminder FROM fixed_expenses ORDER BY active DESC, due_day, name`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var items []FixedExpense
	for rows.Next() {
		var item FixedExpense
		var active, reminder int
		if err := rows.Scan(&item.ID, &item.Name, &item.Category, &item.EstimatedCents, &item.DueDay, &item.StartsOn, &item.EndsOn, &active, &reminder); err != nil {
			return nil, err
		}
		item.Active = intBool(active)
		item.Reminder = intBool(reminder)
		items = append(items, item)
	}
	return items, rows.Err()
}

func (s *Service) SaveFixedExpense(input FixedExpenseInput) error {
	item := FixedExpense(input)
	if item.Name == "" || item.EstimatedCents <= 0 || item.DueDay < 1 || item.DueDay > 31 || item.StartsOn == "" {
		return fmt.Errorf("gasto fixo precisa de nome, valor previsto, vencimento e mês inicial")
	}
	if item.ID == 0 {
		_, err := s.db.ExecContext(s.ctx, `INSERT INTO fixed_expenses (name, category, estimated_cents, due_day, starts_on, ends_on, active, reminder) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
			item.Name, item.Category, item.EstimatedCents, item.DueDay, item.StartsOn, item.EndsOn, boolInt(item.Active), boolInt(item.Reminder))
		return err
	}
	_, err := s.db.ExecContext(s.ctx, `UPDATE fixed_expenses SET name = ?, category = ?, estimated_cents = ?, due_day = ?, starts_on = ?, ends_on = ?, active = ?, reminder = ? WHERE id = ?`,
		item.Name, item.Category, item.EstimatedCents, item.DueDay, item.StartsOn, item.EndsOn, boolInt(item.Active), boolInt(item.Reminder), item.ID)
	return err
}

func (s *Service) SaveFixedExpenseMonth(input FixedExpenseMonthInput) error {
	input.Status = validStatus(input.Status)
	_, err := s.db.ExecContext(s.ctx, `INSERT INTO fixed_expense_months (expense_id, month, actual_cents, status, paid_on) VALUES (?, ?, ?, ?, ?)
		ON CONFLICT(expense_id, month) DO UPDATE SET actual_cents = excluded.actual_cents, status = excluded.status, paid_on = excluded.paid_on`,
		input.ExpenseID, input.Month, input.ActualCents, input.Status, input.PaidOn)
	return err
}

func (s *Service) DeleteFixedExpense(id int64) error {
	_, err := s.db.ExecContext(s.ctx, `DELETE FROM fixed_expenses WHERE id = ?`, id)
	return err
}

func (s *Service) ListCards() ([]Card, error) {
	rows, err := s.db.QueryContext(s.ctx, `SELECT id, name, institution, color, due_day, active FROM cards ORDER BY active DESC, due_day, name`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var items []Card
	for rows.Next() {
		var item Card
		var active int
		if err := rows.Scan(&item.ID, &item.Name, &item.Institution, &item.Color, &item.DueDay, &active); err != nil {
			return nil, err
		}
		item.Active = intBool(active)
		items = append(items, item)
	}
	return items, rows.Err()
}

func (s *Service) SaveCard(input CardInput) error {
	item := Card(input)
	if item.Name == "" || item.DueDay < 1 || item.DueDay > 31 {
		return fmt.Errorf("cartão precisa de nome e dia de vencimento")
	}
	if item.Color == "" {
		item.Color = "#2563eb"
	}
	if item.ID == 0 {
		_, err := s.db.ExecContext(s.ctx, `INSERT INTO cards (name, institution, color, due_day, active) VALUES (?, ?, ?, ?, ?)`,
			item.Name, item.Institution, item.Color, item.DueDay, boolInt(item.Active))
		return err
	}
	_, err := s.db.ExecContext(s.ctx, `UPDATE cards SET name = ?, institution = ?, color = ?, due_day = ?, active = ? WHERE id = ?`,
		item.Name, item.Institution, item.Color, item.DueDay, boolInt(item.Active), item.ID)
	return err
}

func (s *Service) DeleteCard(id int64) error {
	_, err := s.db.ExecContext(s.ctx, `DELETE FROM cards WHERE id = ?`, id)
	return err
}

func (s *Service) DeleteCardInvoice(cardID int64, month string) error {
	_, err := s.db.ExecContext(s.ctx, `DELETE FROM card_invoices WHERE card_id = ? AND month = ?`, cardID, normalizeMonth(month))
	return err
}

func (s *Service) SaveCardInvoice(input CardInvoiceInput) error {
	item := CardInvoice(input)
	if item.CardID == 0 || item.Month == "" || item.AmountCents < 0 {
		return fmt.Errorf("fatura precisa de cartão, mês e valor")
	}
	item.Status = validStatus(item.Status)
	_, err := s.db.ExecContext(s.ctx, `INSERT INTO card_invoices (card_id, month, amount_cents, status, paid_on, notes) VALUES (?, ?, ?, ?, ?, ?)
		ON CONFLICT(card_id, month) DO UPDATE SET amount_cents = excluded.amount_cents, status = excluded.status, paid_on = excluded.paid_on, notes = excluded.notes`,
		item.CardID, item.Month, item.AmountCents, item.Status, item.PaidOn, item.Notes)
	return err
}

func (s *Service) invoiceForCard(cardID int64, month string) (CardInvoice, bool, error) {
	var item CardInvoice
	err := s.db.QueryRowContext(s.ctx, `SELECT id, card_id, month, amount_cents, status, paid_on, notes FROM card_invoices WHERE card_id = ? AND month = ?`, cardID, month).
		Scan(&item.ID, &item.CardID, &item.Month, &item.AmountCents, &item.Status, &item.PaidOn, &item.Notes)
	if err == sql.ErrNoRows {
		return CardInvoice{}, false, nil
	}
	if err != nil {
		return CardInvoice{}, false, err
	}
	item.Status = validStatus(item.Status)
	return item, true, nil
}

func (s *Service) ListInstallmentPurchases() ([]InstallmentPurchase, error) {
	rows, err := s.db.QueryContext(s.ctx, `SELECT id, card_id, description, category, total_cents, installment_cents, installments, first_month, active FROM installment_purchases ORDER BY active DESC, first_month DESC, id DESC`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var items []InstallmentPurchase
	for rows.Next() {
		var item InstallmentPurchase
		var active int
		if err := rows.Scan(&item.ID, &item.CardID, &item.Description, &item.Category, &item.TotalCents, &item.InstallmentCents, &item.Installments, &item.FirstMonth, &active); err != nil {
			return nil, err
		}
		item.Active = intBool(active)
		items = append(items, item)
	}
	return items, rows.Err()
}

func (s *Service) SaveInstallmentPurchase(input InstallmentPurchaseInput) error {
	item := InstallmentPurchase(input)
	if item.CardID == 0 || item.Description == "" || item.InstallmentCents <= 0 || item.Installments <= 0 || item.FirstMonth == "" {
		return fmt.Errorf("compra parcelada precisa de cartão, descrição, valor da parcela, parcelas e mês inicial")
	}
	if item.TotalCents <= 0 {
		item.TotalCents = item.InstallmentCents * int64(item.Installments)
	}
	if item.ID == 0 {
		_, err := s.db.ExecContext(s.ctx, `INSERT INTO installment_purchases (card_id, description, category, total_cents, installment_cents, installments, first_month, active) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
			item.CardID, item.Description, item.Category, item.TotalCents, item.InstallmentCents, item.Installments, item.FirstMonth, boolInt(item.Active))
		return err
	}
	_, err := s.db.ExecContext(s.ctx, `UPDATE installment_purchases SET card_id = ?, description = ?, category = ?, total_cents = ?, installment_cents = ?, installments = ?, first_month = ?, active = ? WHERE id = ?`,
		item.CardID, item.Description, item.Category, item.TotalCents, item.InstallmentCents, item.Installments, item.FirstMonth, boolInt(item.Active), item.ID)
	return err
}

func (s *Service) DeleteInstallmentPurchase(id int64) error {
	_, err := s.db.ExecContext(s.ctx, `DELETE FROM installment_purchases WHERE id = ?`, id)
	return err
}
