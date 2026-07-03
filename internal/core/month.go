package core

import (
	"fmt"
	"time"
)

const monthLayout = "2006-01"

func normalizeMonth(month string) string {
	if month == "" {
		return time.Now().Format(monthLayout)
	}
	return month
}

func parseMonth(month string) (time.Time, error) {
	t, err := time.Parse(monthLayout, normalizeMonth(month))
	if err != nil {
		return time.Time{}, fmt.Errorf("month must use YYYY-MM: %w", err)
	}
	return t, nil
}

func addMonths(month string, n int) (string, error) {
	t, err := parseMonth(month)
	if err != nil {
		return "", err
	}
	return t.AddDate(0, n, 0).Format(monthLayout), nil
}

func monthDistance(fromMonth, toMonth string) (int, error) {
	from, err := parseMonth(fromMonth)
	if err != nil {
		return 0, err
	}
	to, err := parseMonth(toMonth)
	if err != nil {
		return 0, err
	}
	return (to.Year()-from.Year())*12 + int(to.Month()-from.Month()), nil
}

func dueDate(month string, day int) (string, error) {
	t, err := parseMonth(month)
	if err != nil {
		return "", err
	}
	if day < 1 {
		day = 1
	}
	last := time.Date(t.Year(), t.Month()+1, 0, 0, 0, 0, 0, time.Local).Day()
	if day > last {
		day = last
	}
	return time.Date(t.Year(), t.Month(), day, 0, 0, 0, 0, time.Local).Format("2006-01-02"), nil
}

func isMonthInRange(month, startsOn, endsOn string) bool {
	month = normalizeMonth(month)
	if startsOn != "" && month < startsOn {
		return false
	}
	if endsOn != "" && month > endsOn {
		return false
	}
	return true
}

func validStatus(status Status) Status {
	switch status {
	case StatusPlanned, StatusConfirmed, StatusPaid:
		return status
	default:
		return StatusPlanned
	}
}
