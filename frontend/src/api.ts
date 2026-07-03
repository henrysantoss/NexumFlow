import type {
  BacklogTask,
  Card,
  Dashboard,
  FixedExpense,
  InstallmentPurchase,
  Loan,
  MonthlySummary,
  Settings
} from './types';

declare global {
  interface Window {
    go?: {
      main?: {
        App?: Record<string, (...args: unknown[]) => Promise<unknown>>;
      };
    };
  }
}

async function call<T>(method: string, ...args: unknown[]): Promise<T> {
  const fn = window.go?.main?.App?.[method];
  if (!fn) {
    throw new Error('Backend Wails indisponível. Rode com wails dev ou abra o executável.');
  }
  return (await fn(...args)) as T;
}

export const api = {
  isSetup: () => call<boolean>('IsSetup'),
  setup: (password: string) => call<void>('Setup', password),
  unlock: (password: string) => call<boolean>('Unlock', password),
  getSettings: () => call<Settings>('GetSettings'),
  saveSettings: (input: unknown) => call<void>('SaveSettings', input),
  getDashboard: (month: string) => call<Dashboard>('GetDashboard', month),
  getMonthlySummary: (month: string) => call<MonthlySummary>('GetMonthlySummary', month),
  getForecast: (month: string, months: number) => call<MonthlySummary[]>('GetForecast', month, months),
  listFixedExpenses: () => call<FixedExpense[]>('ListFixedExpenses'),
  saveFixedExpense: (input: unknown) => call<void>('SaveFixedExpense', input),
  saveFixedExpenseMonth: (input: unknown) => call<void>('SaveFixedExpenseMonth', input),
  listCards: () => call<Card[]>('ListCards'),
  saveCard: (input: unknown) => call<void>('SaveCard', input),
  saveCardInvoice: (input: unknown) => call<void>('SaveCardInvoice', input),
  listInstallmentPurchases: () => call<InstallmentPurchase[]>('ListInstallmentPurchases'),
  saveInstallmentPurchase: (input: unknown) => call<void>('SaveInstallmentPurchase', input),
  listLoans: () => call<Loan[]>('ListLoans'),
  saveLoan: (input: unknown) => call<void>('SaveLoan', input),
  saveLoanMonth: (input: unknown) => call<void>('SaveLoanMonth', input),
  listBacklogTasks: () => call<BacklogTask[]>('ListBacklogTasks'),
  saveBacklogTask: (input: unknown) => call<void>('SaveBacklogTask', input),
  exportBackup: () => call<string>('ExportBackup'),
  importBackup: () => call<string>('ImportBackup'),
  exportMonthCSV: (month: string) => call<string>('ExportMonthCSV', month),
  saveIncomeExtra: (input: unknown) => call<void>('SaveIncomeExtra', input),
  saveOneOffExpense: (input: unknown) => call<void>('SaveOneOffExpense', input)
};

export function centsFromInput(value: FormDataEntryValue | null): number {
  const normalized = String(value ?? '0').replace(/\./g, '').replace(',', '.');
  return Math.round(Number(normalized || 0) * 100);
}

export function currentMonth(): string {
  return new Date().toISOString().slice(0, 7);
}

export function brl(cents: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100);
}

export function monthLabel(month: string): string {
  const [year, value] = month.split('-').map(Number);
  return new Intl.DateTimeFormat('pt-BR', { month: 'short', year: 'numeric' }).format(new Date(year, value - 1, 1));
}
