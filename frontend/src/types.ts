export type Status = 'previsto' | 'confirmado' | 'pago';

export type Settings = {
  salaryCents: number;
  payday: number;
  reminderDays: number;
  isSetup: boolean;
  dataPath: string;
};

export type SummaryItem = {
  id: string;
  sourceId: number;
  kind: string;
  title: string;
  subtitle: string;
  amountCents: number;
  dueDate: string;
  status: Status;
  estimated: boolean;
  overdue: boolean;
};

export type MonthlySummary = {
  month: string;
  incomeItems: SummaryItem[];
  expenseItems: SummaryItem[];
  salaryCents: number;
  extraIncomeCents: number;
  totalIncomeCents: number;
  fixedExpenseCents: number;
  cardInvoiceCents: number;
  loanCents: number;
  oneOffExpenseCents: number;
  totalExpenseCents: number;
  freeBalanceCents: number;
  estimatedExpenseCents: number;
  paidExpenseCents: number;
};

export type Alert = {
  itemId: string;
  title: string;
  amountCents: number;
  dueDate: string;
  daysLeft: number;
  overdue: boolean;
};

export type BacklogTask = {
  id: number;
  title: string;
  description: string;
  priority: string;
  status: string;
};

export type Dashboard = {
  settings: Settings;
  current: MonthlySummary;
  forecast: MonthlySummary[];
  alerts: Alert[];
  backlog: BacklogTask[];
};

export type FixedExpense = {
  id: number;
  name: string;
  category: string;
  estimatedCents: number;
  dueDay: number;
  startsOn: string;
  endsOn: string;
  active: boolean;
  reminder: boolean;
};

export type Card = {
  id: number;
  name: string;
  institution: string;
  color: string;
  dueDay: number;
  active: boolean;
};

export type InstallmentPurchase = {
  id: number;
  cardId: number;
  description: string;
  category: string;
  totalCents: number;
  installmentCents: number;
  installments: number;
  firstMonth: string;
  active: boolean;
};

export type Loan = {
  id: number;
  lender: string;
  description: string;
  installmentCents: number;
  totalInstallments: number;
  firstMonth: string;
  dueDay: number;
  active: boolean;
  notes: string;
};
