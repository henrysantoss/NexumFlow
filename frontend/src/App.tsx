import {
  AlertTriangle,
  Bell,
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  ClipboardList,
  CreditCard,
  Database,
  Landmark,
  LayoutDashboard,
  Lock,
  PiggyBank,
  Plus,
  Save,
  Settings as SettingsIcon,
  WalletCards
} from 'lucide-react';
import { FormEvent, ReactNode, useEffect, useMemo, useState } from 'react';
import {
  Area,
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { api, brl, centsFromInput, currentMonth, monthLabel } from './api';
import type { BacklogTask, Card, Dashboard, FixedExpense, InstallmentPurchase, Loan, MonthlySummary, Status, SummaryItem } from './types';

type Tab = 'dashboard' | 'month' | 'cards' | 'loans' | 'forecast' | 'backlog' | 'backup' | 'settings';

const statusOptions: Status[] = ['previsto', 'confirmado', 'pago'];
const today = () => new Date().toISOString().slice(0, 10);

export default function App() {
  const [booting, setBooting] = useState(true);
  const [locked, setLocked] = useState(true);
  const [setupRequired, setSetupRequired] = useState(false);
  const [password, setPassword] = useState('');
  const [month, setMonth] = useState(currentMonth());
  const [tab, setTab] = useState<Tab>('dashboard');
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [fixedExpenses, setFixedExpenses] = useState<FixedExpense[]>([]);
  const [cards, setCards] = useState<Card[]>([]);
  const [purchases, setPurchases] = useState<InstallmentPurchase[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [backlog, setBacklog] = useState<BacklogTask[]>([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .isSetup()
      .then((isSetup) => {
        setSetupRequired(!isSetup);
        setLocked(true);
      })
      .catch((err) => setError(String(err.message ?? err)))
      .finally(() => setBooting(false));
  }, []);

  useEffect(() => {
    if (!locked) {
      void loadAll();
    }
  }, [locked, month]);

  async function loadAll() {
    try {
      setError('');
      const [dash, fixed, cardList, purchaseList, loanList, taskList] = await Promise.all([
        api.getDashboard(month),
        api.listFixedExpenses(),
        api.listCards(),
        api.listInstallmentPurchases(),
        api.listLoans(),
        api.listBacklogTasks()
      ]);
      setDashboard(dash);
      setFixedExpenses(fixed ?? []);
      setCards(cardList ?? []);
      setPurchases(purchaseList ?? []);
      setLoans(loanList ?? []);
      setBacklog(taskList ?? []);
    } catch (err) {
      setError(String((err as Error).message ?? err));
    }
  }

  async function authenticate(event: FormEvent) {
    event.preventDefault();
    try {
      setError('');
      if (setupRequired) {
        await api.setup(password);
        setSetupRequired(false);
        setLocked(false);
      } else {
        const ok = await api.unlock(password);
        if (!ok) {
          setError('Senha incorreta.');
          return;
        }
        setLocked(false);
      }
      setPassword('');
    } catch (err) {
      setError(String((err as Error).message ?? err));
    }
  }

  async function run(action: () => Promise<unknown>, success = 'Salvo.') {
    try {
      setError('');
      setMessage('');
      await action();
      setMessage(success);
      await loadAll();
    } catch (err) {
      setError(String((err as Error).message ?? err));
    }
  }

  if (booting) {
    return <Splash text="Carregando NexumFlow..." />;
  }

  if (locked) {
    return (
      <main className="auth-shell">
        <section className="auth-panel">
          <div className="brand-mark">
            <PiggyBank size={30} />
          </div>
          <h1>NexumFlow</h1>
          <p>{setupRequired ? 'Crie a senha local para proteger a abertura do app.' : 'Digite sua senha local para continuar.'}</p>
          <form onSubmit={authenticate} className="stack">
            <label>
              Senha
              <input autoFocus type="password" value={password} minLength={4} onChange={(event) => setPassword(event.target.value)} />
            </label>
            <button className="primary" type="submit">
              <Lock size={18} />
              {setupRequired ? 'Criar senha' : 'Entrar'}
            </button>
          </form>
          {error && <Notice tone="danger">{error}</Notice>}
        </section>
      </main>
    );
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-mark">
            <PiggyBank size={24} />
          </div>
          <div>
            <strong>NexumFlow</strong>
            <span>Finanças pessoais</span>
          </div>
        </div>
        <nav>
          <NavButton icon={<LayoutDashboard />} label="Dashboard" active={tab === 'dashboard'} onClick={() => setTab('dashboard')} />
          <NavButton icon={<CalendarDays />} label="Mês" active={tab === 'month'} onClick={() => setTab('month')} />
          <NavButton icon={<CreditCard />} label="Cartões" active={tab === 'cards'} onClick={() => setTab('cards')} />
          <NavButton icon={<Landmark />} label="Empréstimos" active={tab === 'loans'} onClick={() => setTab('loans')} />
          <NavButton icon={<PiggyBank />} label="Projeção" active={tab === 'forecast'} onClick={() => setTab('forecast')} />
          <NavButton icon={<ClipboardList />} label="Backlog" active={tab === 'backlog'} onClick={() => setTab('backlog')} />
          <NavButton icon={<Database />} label="Backup" active={tab === 'backup'} onClick={() => setTab('backup')} />
          <NavButton icon={<SettingsIcon />} label="Ajustes" active={tab === 'settings'} onClick={() => setTab('settings')} />
        </nav>
      </aside>

      <section className="content">
        <header className="topbar">
          <div>
            <span className="eyebrow">Mês financeiro</span>
            <h1>{monthLabel(month)}</h1>
          </div>
          <input type="month" value={month} onChange={(event) => setMonth(event.target.value)} />
        </header>
        {message && <Notice tone="success">{message}</Notice>}
        {error && <Notice tone="danger">{error}</Notice>}
        {!dashboard && !error && <Splash text="Carregando dados..." />}
        {dashboard && tab === 'dashboard' && <DashboardScreen dashboard={dashboard} />}
        {dashboard && tab === 'month' && <MonthScreen summary={dashboard.current} month={month} run={run} />}
        {dashboard && tab === 'cards' && <CardsScreen month={month} cards={cards} purchases={purchases} run={run} />}
        {dashboard && tab === 'loans' && <LoansScreen loans={loans} run={run} />}
        {dashboard && tab === 'forecast' && <ForecastScreen forecast={dashboard.forecast} />}
        {dashboard && tab === 'backlog' && <BacklogScreen backlog={backlog} run={run} />}
        {dashboard && tab === 'backup' && <BackupScreen month={month} run={run} />}
        {dashboard && tab === 'settings' && <SettingsScreen dashboard={dashboard} run={run} />}
      </section>
    </main>
  );
}

function DashboardScreen({ dashboard }: { dashboard: Dashboard }) {
  const current = dashboard.current;
  const alerts = dashboard.alerts ?? [];
  const pie = [
    { name: 'Fixos', value: current.fixedExpenseCents, color: '#2563eb' },
    { name: 'Faturas', value: current.cardInvoiceCents, color: '#7c3aed' },
    { name: 'Empréstimos', value: current.loanCents, color: '#ef4444' },
    { name: 'Avulsos', value: current.oneOffExpenseCents, color: '#f59e0b' }
  ].filter((item) => item.value > 0);
  return (
    <div className="page-grid">
      <section className="hero-panel">
        <div>
          <span className="eyebrow">Sobra livre estimada</span>
          <strong className={current.freeBalanceCents >= 0 ? 'balance-positive' : 'balance-negative'}>{brl(current.freeBalanceCents)}</strong>
        </div>
        <p>
          Entram {brl(current.totalIncomeCents)} e saem {brl(current.totalExpenseCents)} neste mês.
        </p>
      </section>
      <div className="stats-grid">
        <Stat icon={<CircleDollarSign />} label="Receitas" value={brl(current.totalIncomeCents)} />
        <Stat icon={<WalletCards />} label="Despesas" value={brl(current.totalExpenseCents)} />
        <Stat icon={<CheckCircle2 />} label="Já pago" value={brl(current.paidExpenseCents)} />
        <Stat icon={<AlertTriangle />} label="Estimado" value={brl(current.estimatedExpenseCents)} />
      </div>
      <Panel title="Composição do mês">
        <div className="chart">
          <ResponsiveContainer>
            <PieChart>
              <Pie data={pie} dataKey="value" nameKey="name" innerRadius={60} outerRadius={96} paddingAngle={3}>
                {pie.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip formatter={(value) => brl(Number(value))} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </Panel>
      <Panel title="Alertas">
        <div className="list">
          {alerts.length === 0 && <Empty text="Nada vencendo agora." />}
          {alerts.map((alert) => (
            <div className={alert.overdue ? 'row danger-row' : 'row'} key={alert.itemId}>
              <Bell size={18} />
              <div>
                <strong>{alert.title}</strong>
                <span>{alert.overdue ? `${Math.abs(alert.daysLeft)} dia(s) atrasado` : `vence em ${alert.daysLeft} dia(s)`}</span>
              </div>
              <b>{brl(alert.amountCents)}</b>
            </div>
          ))}
        </div>
      </Panel>
      <Panel title="Próximos meses">
        <ForecastChart forecast={dashboard.forecast} />
      </Panel>
    </div>
  );
}

function MonthScreen({ summary, month, run }: { summary: MonthlySummary; month: string; run: Runner }) {
  async function saveExtra(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    await run(() =>
      api.saveIncomeExtra({
        month,
        description: data.get('description'),
        amountCents: centsFromInput(data.get('amount')),
        receivedOn: data.get('receivedOn') || today(),
        status: data.get('status')
      })
    );
    event.currentTarget.reset();
  }

  async function saveFixed(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    await run(() =>
      api.saveFixedExpense({
        name: data.get('name'),
        category: data.get('category'),
        estimatedCents: centsFromInput(data.get('amount')),
        dueDay: Number(data.get('dueDay')),
        startsOn: month,
        active: true,
        reminder: true
      })
    );
    event.currentTarget.reset();
  }

  async function saveOneOff(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    await run(() =>
      api.saveOneOffExpense({
        month,
        date: data.get('date') || today(),
        description: data.get('description'),
        category: data.get('category'),
        amountCents: centsFromInput(data.get('amount')),
        status: data.get('status')
      })
    );
    event.currentTarget.reset();
  }

  async function markPaid(item: SummaryItem) {
    const paidOn = today();
    if (item.kind === 'fixed') {
      await run(() => api.saveFixedExpenseMonth({ expenseId: item.sourceId, month, actualCents: item.amountCents, status: 'pago', paidOn }), 'Marcado como pago.');
    }
    if (item.kind === 'card') {
      await run(() => api.saveCardInvoice({ cardId: item.sourceId, month, amountCents: item.amountCents, status: 'pago', paidOn }), 'Marcado como pago.');
    }
    if (item.kind === 'loan') {
      await run(() => api.saveLoanMonth({ loanId: item.sourceId, month, status: 'pago', paidOn }), 'Marcado como pago.');
    }
  }

  return (
    <div className="page-grid">
      <div className="stats-grid">
        <Stat label="Receitas" value={brl(summary.totalIncomeCents)} />
        <Stat label="Despesas" value={brl(summary.totalExpenseCents)} />
        <Stat label="Sobra" value={brl(summary.freeBalanceCents)} />
        <Stat label="Estimado" value={brl(summary.estimatedExpenseCents)} />
      </div>
      <Panel title="Entradas">
        <ItemList items={summary.incomeItems} />
      </Panel>
      <Panel title="Compromissos do mês">
        <ItemList items={summary.expenseItems} onPaid={markPaid} />
      </Panel>
      <Panel title="Adicionar renda extra">
        <FormGrid onSubmit={saveExtra}>
          <input name="description" placeholder="Décimo terceiro, saque aniversário..." required />
          <MoneyInput name="amount" />
          <input name="receivedOn" type="date" />
          <StatusSelect />
          <button className="primary"><Plus size={16} />Adicionar</button>
        </FormGrid>
      </Panel>
      <Panel title="Adicionar gasto fixo">
        <FormGrid onSubmit={saveFixed}>
          <input name="name" placeholder="Aluguel, internet, luz..." required />
          <input name="category" placeholder="Categoria" />
          <MoneyInput name="amount" />
          <input name="dueDay" type="number" min={1} max={31} placeholder="Dia" required />
          <button className="primary"><Plus size={16} />Adicionar</button>
        </FormGrid>
      </Panel>
      <Panel title="Adicionar despesa avulsa">
        <FormGrid onSubmit={saveOneOff}>
          <input name="description" placeholder="Pix, farmácia, manutenção..." required />
          <input name="category" placeholder="Categoria" />
          <MoneyInput name="amount" />
          <input name="date" type="date" />
          <StatusSelect />
          <button className="primary"><Plus size={16} />Adicionar</button>
        </FormGrid>
      </Panel>
    </div>
  );
}

function CardsScreen({ month, cards, purchases, run }: { month: string; cards: Card[]; purchases: InstallmentPurchase[]; run: Runner }) {
  async function saveCard(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    await run(() =>
      api.saveCard({
        name: data.get('name'),
        institution: data.get('institution'),
        color: data.get('color') || '#2563eb',
        dueDay: Number(data.get('dueDay')),
        active: true
      })
    );
    event.currentTarget.reset();
  }

  async function saveInvoice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    await run(() =>
      api.saveCardInvoice({
        cardId: Number(data.get('cardId')),
        month,
        amountCents: centsFromInput(data.get('amount')),
        status: data.get('status')
      })
    );
    event.currentTarget.reset();
  }

  async function savePurchase(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const installmentCents = centsFromInput(data.get('installment'));
    const installments = Number(data.get('installments'));
    await run(() =>
      api.saveInstallmentPurchase({
        cardId: Number(data.get('cardId')),
        description: data.get('description'),
        category: data.get('category'),
        installmentCents,
        installments,
        totalCents: installmentCents * installments,
        firstMonth: data.get('firstMonth') || month,
        active: true
      })
    );
    event.currentTarget.reset();
  }

  return (
    <div className="page-grid">
      <Panel title="Cartões cadastrados">
        <div className="card-grid">
          {cards.map((card) => (
            <div className="bank-card" style={{ borderColor: card.color }} key={card.id}>
              <span style={{ background: card.color }} />
              <strong>{card.name}</strong>
              <small>{card.institution || 'Instituição personalizada'} • vence dia {card.dueDay}</small>
            </div>
          ))}
          {cards.length === 0 && <Empty text="Cadastre seu primeiro cartão." />}
        </div>
      </Panel>
      <Panel title="Novo cartão">
        <FormGrid onSubmit={saveCard}>
          <input name="name" placeholder="Cartão X" required />
          <select name="institution">
            <option>Nubank</option>
            <option>Mercado Pago</option>
            <option>Banco do Brasil</option>
            <option>Itaú</option>
            <option>Inter</option>
            <option>Outro</option>
          </select>
          <input name="color" type="color" defaultValue="#2563eb" />
          <input name="dueDay" type="number" min={1} max={31} placeholder="Vence dia" required />
          <button className="primary"><Plus size={16} />Adicionar</button>
        </FormGrid>
      </Panel>
      <Panel title={`Fatura de ${monthLabel(month)}`}>
        <FormGrid onSubmit={saveInvoice}>
          <CardSelect cards={cards} />
          <MoneyInput name="amount" />
          <StatusSelect />
          <button className="primary"><Save size={16} />Salvar fatura</button>
        </FormGrid>
      </Panel>
      <Panel title="Compra parcelada">
        <FormGrid onSubmit={savePurchase}>
          <CardSelect cards={cards} />
          <input name="description" placeholder="Compra" required />
          <input name="category" placeholder="Categoria" />
          <MoneyInput name="installment" placeholder="Valor da parcela" />
          <input name="installments" type="number" min={1} placeholder="Parcelas" required />
          <input name="firstMonth" type="month" defaultValue={month} />
          <button className="primary"><Plus size={16} />Adicionar</button>
        </FormGrid>
      </Panel>
      <Panel title="Parcelamentos ativos">
        <div className="list">
          {purchases.map((purchase) => (
            <div className="row" key={purchase.id}>
              <CreditCard size={18} />
              <div>
                <strong>{purchase.description}</strong>
                <span>{purchase.installments}x de {brl(purchase.installmentCents)} desde {monthLabel(purchase.firstMonth)}</span>
              </div>
              <b>{brl(purchase.totalCents)}</b>
            </div>
          ))}
          {purchases.length === 0 && <Empty text="Nenhuma compra parcelada." />}
        </div>
      </Panel>
    </div>
  );
}

function LoansScreen({ loans, run }: { loans: Loan[]; run: Runner }) {
  async function saveLoan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    await run(() =>
      api.saveLoan({
        lender: data.get('lender'),
        description: data.get('description'),
        installmentCents: centsFromInput(data.get('installment')),
        totalInstallments: Number(data.get('installments')),
        firstMonth: data.get('firstMonth'),
        dueDay: Number(data.get('dueDay')),
        active: true,
        notes: data.get('notes')
      })
    );
    event.currentTarget.reset();
  }
  return (
    <div className="page-grid">
      <Panel title="Novo empréstimo">
        <FormGrid onSubmit={saveLoan}>
          <input name="lender" placeholder="Banco/credor" required />
          <input name="description" placeholder="Descrição" />
          <MoneyInput name="installment" placeholder="Valor da parcela" />
          <input name="installments" type="number" min={1} placeholder="Total de parcelas" required />
          <input name="firstMonth" type="month" defaultValue={currentMonth()} required />
          <input name="dueDay" type="number" min={1} max={31} placeholder="Vence dia" required />
          <input name="notes" placeholder="Observações" />
          <button className="primary"><Plus size={16} />Adicionar</button>
        </FormGrid>
      </Panel>
      <Panel title="Empréstimos">
        <div className="list">
          {loans.map((loan) => (
            <div className="row" key={loan.id}>
              <Landmark size={18} />
              <div>
                <strong>{loan.lender}</strong>
                <span>{loan.totalInstallments}x de {brl(loan.installmentCents)} • vence dia {loan.dueDay}</span>
              </div>
              <b>{loan.active ? 'Ativo' : 'Encerrado'}</b>
            </div>
          ))}
          {loans.length === 0 && <Empty text="Nenhum empréstimo cadastrado." />}
        </div>
      </Panel>
    </div>
  );
}

function ForecastScreen({ forecast }: { forecast: MonthlySummary[] }) {
  return (
    <div className="page-grid">
      <Panel title="Projeção de 12 meses">
        <ForecastChart forecast={forecast} />
      </Panel>
      <Panel title="Detalhe mês a mês">
        <div className="table">
          <div className="table-head">
            <span>Mês</span><span>Entradas</span><span>Saídas</span><span>Sobra</span>
          </div>
          {forecast.map((item) => (
            <div className="table-row" key={item.month}>
              <span>{monthLabel(item.month)}</span>
              <span>{brl(item.totalIncomeCents)}</span>
              <span>{brl(item.totalExpenseCents)}</span>
              <strong className={item.freeBalanceCents >= 0 ? 'balance-positive' : 'balance-negative'}>{brl(item.freeBalanceCents)}</strong>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

function BacklogScreen({ backlog, run }: { backlog: BacklogTask[]; run: Runner }) {
  async function saveTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    await run(() =>
      api.saveBacklogTask({
        title: data.get('title'),
        description: data.get('description'),
        priority: data.get('priority'),
        status: data.get('status')
      })
    );
    event.currentTarget.reset();
  }
  return (
    <div className="page-grid">
      <Panel title="Nova tarefa futura">
        <FormGrid onSubmit={saveTask}>
          <input name="title" placeholder="Título" required />
          <input name="description" placeholder="Descrição" />
          <select name="priority"><option value="alta">Alta</option><option value="media">Média</option><option value="baixa">Baixa</option></select>
          <select name="status"><option value="aberta">Aberta</option><option value="futuro">Futuro</option><option value="feito">Feito</option></select>
          <button className="primary"><Plus size={16} />Adicionar</button>
        </FormGrid>
      </Panel>
      <Panel title="Backlog do produto">
        <div className="list">
          {backlog.map((task) => (
            <div className="row" key={task.id}>
              <ClipboardList size={18} />
              <div>
                <strong>{task.title}</strong>
                <span>{task.description}</span>
              </div>
              <b>{task.priority}</b>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

function BackupScreen({ month, run }: { month: string; run: Runner }) {
  return (
    <div className="page-grid">
      <Panel title="Backup manual">
        <div className="action-grid">
          <button className="primary" onClick={() => void run(api.exportBackup, 'Backup exportado.')}>
            <Database size={18} /> Exportar SQLite
          </button>
          <button onClick={() => void run(api.importBackup, 'Backup importado.')}>
            <Database size={18} /> Importar SQLite
          </button>
          <button onClick={() => void run(() => api.exportMonthCSV(month), 'CSV exportado.')}>
            <ClipboardList size={18} /> Exportar mês em CSV
          </button>
        </div>
      </Panel>
    </div>
  );
}

function SettingsScreen({ dashboard, run }: { dashboard: Dashboard; run: Runner }) {
  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    await run(() =>
      api.saveSettings({
        salaryCents: centsFromInput(data.get('salary')),
        payday: Number(data.get('payday')),
        reminderDays: Number(data.get('reminderDays')),
        password: data.get('password')
      })
    );
  }
  return (
    <div className="page-grid">
      <Panel title="Renda e alertas">
        <FormGrid onSubmit={saveSettings}>
          <MoneyInput name="salary" placeholder="Salário mensal" defaultValue={(dashboard.settings.salaryCents / 100).toFixed(2)} />
          <input name="payday" type="number" min={1} max={31} defaultValue={dashboard.settings.payday} />
          <input name="reminderDays" type="number" min={0} defaultValue={dashboard.settings.reminderDays} />
          <input name="password" type="password" placeholder="Nova senha local (opcional)" />
          <button className="primary"><Save size={16} />Salvar ajustes</button>
        </FormGrid>
      </Panel>
      <Panel title="Banco de dados">
        <p className="muted">{dashboard.settings.dataPath}</p>
      </Panel>
    </div>
  );
}

type Runner = (action: () => Promise<unknown>, success?: string) => Promise<void>;

function ForecastChart({ forecast }: { forecast: MonthlySummary[] }) {
  const data = (forecast ?? []).map((item) => ({
    month: monthLabel(item.month),
    entradas: item.totalIncomeCents,
    saidas: item.totalExpenseCents,
    sobra: item.freeBalanceCents
  }));
  return (
    <div className="chart wide-chart">
      <ResponsiveContainer>
        <ComposedChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#dbe3ef" />
          <XAxis dataKey="month" tickLine={false} axisLine={false} />
          <YAxis tickFormatter={(value) => brl(Number(value)).replace(',00', '')} tickLine={false} axisLine={false} />
          <Tooltip formatter={(value) => brl(Number(value))} />
          <Area type="monotone" dataKey="sobra" stroke="#0f766e" fill="#99f6e4" />
          <Bar dataKey="saidas" fill="#bfdbfe" />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

function ItemList({ items, onPaid }: { items: SummaryItem[] | null | undefined; onPaid?: (item: SummaryItem) => Promise<void> }) {
  const safeItems = items ?? [];
  if (safeItems.length === 0) {
    return <Empty text="Nada cadastrado para este mês." />;
  }
  return (
    <div className="list">
      {safeItems.map((item) => (
        <div className={item.overdue ? 'row danger-row' : 'row'} key={item.id}>
          <StatusDot status={item.status} />
          <div>
            <strong>{item.title}</strong>
            <span>{item.subtitle} {item.estimated ? '• estimado' : ''} {item.dueDate ? `• ${item.dueDate}` : ''}</span>
          </div>
          <b>{brl(item.amountCents)}</b>
          {onPaid && item.status !== 'pago' && ['fixed', 'card', 'loan'].includes(item.kind) && (
            <button className="ghost" onClick={() => void onPaid(item)}>Pago</button>
          )}
        </div>
      ))}
    </div>
  );
}

function StatusDot({ status }: { status: Status }) {
  return <span className={`status-dot ${status}`} />;
}

function Stat({ icon, label, value }: { icon?: ReactNode; label: string; value: string }) {
  return (
    <div className="stat">
      {icon && <span>{icon}</span>}
      <small>{label}</small>
      <strong>{value}</strong>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="panel">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

function NavButton({ icon, label, active, onClick }: { icon: ReactNode; label: string; active: boolean; onClick: () => void }) {
  return (
    <button className={active ? 'nav-button active' : 'nav-button'} onClick={onClick}>
      {icon}
      {label}
    </button>
  );
}

function Notice({ tone, children }: { tone: 'success' | 'danger'; children: ReactNode }) {
  return <div className={`notice ${tone}`}>{children}</div>;
}

function Empty({ text }: { text: string }) {
  return <p className="empty">{text}</p>;
}

function Splash({ text }: { text: string }) {
  return <div className="splash">{text}</div>;
}

function FormGrid({ children, onSubmit }: { children: ReactNode; onSubmit: (event: FormEvent<HTMLFormElement>) => void }) {
  return <form className="form-grid" onSubmit={onSubmit}>{children}</form>;
}

function MoneyInput({ name, placeholder = 'Valor', defaultValue }: { name: string; placeholder?: string; defaultValue?: string }) {
  return <input name={name} inputMode="decimal" placeholder={placeholder} defaultValue={defaultValue} required />;
}

function StatusSelect() {
  return (
    <select name="status" defaultValue="confirmado">
      {statusOptions.map((status) => (
        <option key={status} value={status}>{status}</option>
      ))}
    </select>
  );
}

function CardSelect({ cards }: { cards: Card[] }) {
  return (
    <select name="cardId" required>
      <option value="">Cartão</option>
      {cards.map((card) => (
        <option key={card.id} value={card.id}>{card.name}</option>
      ))}
    </select>
  );
}
