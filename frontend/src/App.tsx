import {
  AlertTriangle,
  Bell,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  ClipboardList,
  CreditCard,
  Database,
  Landmark,
  LayoutDashboard,
  Lock,
  PiggyBank,
  Plus,
  RotateCcw,
  Save,
  Settings as SettingsIcon,
  Trash2,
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

function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function shiftMonth(month: string, offset: number): string {
  const [year, value] = month.split('-').map(Number);
  const date = new Date(year, value - 1 + offset, 1);
  return monthKey(date);
}

function monthWindow(month: string): string[] {
  return [-2, -1, 0, 1, 2].map((offset) => shiftMonth(month, offset));
}

function confirmAction(message: string): boolean {
  return window.confirm(message);
}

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

  const visibleMonths = useMemo(() => monthWindow(month), [month]);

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
          <div className="month-switcher" aria-label="Selecionar mês financeiro">
            <button className="icon-button" onClick={() => setMonth(shiftMonth(month, -1))} aria-label="Mês anterior">
              <ChevronLeft size={18} />
            </button>
            <div className="month-strip">
              {visibleMonths.map((visibleMonth) => (
                <button
                  key={visibleMonth}
                  className={visibleMonth === month ? 'month-chip active' : 'month-chip'}
                  onClick={() => setMonth(visibleMonth)}
                >
                  {monthLabel(visibleMonth)}
                </button>
              ))}
            </div>
            <button className="icon-button" onClick={() => setMonth(shiftMonth(month, 1))} aria-label="Próximo mês">
              <ChevronRight size={18} />
            </button>
            <button className="today-button" onClick={() => setMonth(currentMonth())}>Hoje</button>
          </div>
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

  async function deleteItem(item: SummaryItem) {
    if (item.kind === 'salary') {
      return;
    }
    if (item.kind === 'card' && item.estimated) {
      window.alert('Esta fatura foi projetada por compras parceladas. Exclua a compra parcelada na tela Cartões.');
      return;
    }
    if (!confirmAction(`Excluir "${item.title}"?`)) {
      return;
    }
    if (item.kind === 'extra') {
      await run(() => api.deleteIncomeExtra(item.sourceId), 'Renda extra excluída.');
    }
    if (item.kind === 'fixed') {
      await run(() => api.deleteFixedExpense(item.sourceId), 'Gasto fixo excluído.');
    }
    if (item.kind === 'card') {
      await run(() => api.deleteCardInvoice(item.sourceId, month), 'Fatura excluída.');
    }
    if (item.kind === 'loan') {
      await run(() => api.deleteLoan(item.sourceId), 'Empréstimo excluído.');
    }
    if (item.kind === 'oneoff') {
      await run(() => api.deleteOneOffExpense(item.sourceId), 'Despesa avulsa excluída.');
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
        <ItemList items={summary.incomeItems} onDelete={deleteItem} />
      </Panel>
      <Panel title="Compromissos do mês">
        <ItemList items={summary.expenseItems} onPaid={markPaid} onDelete={deleteItem} />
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

  async function deleteCard(card: Card) {
    if (!confirmAction(`Excluir o cartão "${card.name}" e suas faturas/parcelamentos?`)) {
      return;
    }
    await run(() => api.deleteCard(card.id), 'Cartão excluído.');
  }

  async function deletePurchase(purchase: InstallmentPurchase) {
    if (!confirmAction(`Excluir a compra parcelada "${purchase.description}"?`)) {
      return;
    }
    await run(() => api.deleteInstallmentPurchase(purchase.id), 'Compra parcelada excluída.');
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
              <button className="ghost danger-text" onClick={() => void deleteCard(card)}>
                <Trash2 size={16} /> Excluir
              </button>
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
              <button className="icon-button danger-icon" onClick={() => void deletePurchase(purchase)} aria-label={`Excluir ${purchase.description}`}>
                <Trash2 size={16} />
              </button>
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

  async function deleteLoan(loan: Loan) {
    if (!confirmAction(`Excluir o empréstimo "${loan.lender}"?`)) {
      return;
    }
    await run(() => api.deleteLoan(loan.id), 'Empréstimo excluído.');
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
              <button className="icon-button danger-icon" onClick={() => void deleteLoan(loan)} aria-label={`Excluir ${loan.lender}`}>
                <Trash2 size={16} />
              </button>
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

  async function deleteTask(task: BacklogTask) {
    if (!confirmAction(`Excluir a tarefa "${task.title}"?`)) {
      return;
    }
    await run(() => api.deleteBacklogTask(task.id), 'Tarefa excluída.');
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
              <button className="icon-button danger-icon" onClick={() => void deleteTask(task)} aria-label={`Excluir ${task.title}`}>
                <Trash2 size={16} />
              </button>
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

  async function resetData() {
    const confirmed = confirmAction('Resetar todos os dados do NexumFlow? Isso apaga salário, extras, gastos, cartões, faturas, parcelamentos, empréstimos, despesas e backlog. A senha local será mantida.');
    if (!confirmed) {
      return;
    }
    await run(api.resetAllExceptPassword, 'Dados resetados. A senha foi mantida.');
  }

  return (
    <div className="settings-layout">
      <Panel title="Renda, vencimentos e segurança">
        <p className="panel-description">Esses valores são usados como padrão para montar cada mês financeiro. Você pode mudar a senha preenchendo o campo de nova senha; se deixar vazio, a senha atual continua igual.</p>
        <form className="settings-form" onSubmit={saveSettings}>
          <label className="field-with-help">
            Salário mensal
            <MoneyInput name="salary" placeholder="Ex: 3500,00" defaultValue={(dashboard.settings.salaryCents / 100).toFixed(2)} />
            <span>Valor fixo que entra automaticamente em todo mês.</span>
          </label>
          <label className="field-with-help">
            Dia do salário
            <input name="payday" type="number" min={1} max={31} defaultValue={dashboard.settings.payday} />
            <span>Usado para mostrar quando a renda fixa entra no mês.</span>
          </label>
          <label className="field-with-help">
            Avisar com quantos dias
            <input name="reminderDays" type="number" min={0} defaultValue={dashboard.settings.reminderDays} />
            <span>Itens vencendo nesse prazo aparecem no painel de alertas.</span>
          </label>
          <label className="field-with-help">
            Nova senha local
            <input name="password" type="password" placeholder="Deixe vazio para manter a atual" />
            <span>Protege a abertura do app. O banco não é criptografado nesta versão.</span>
          </label>
          <button className="primary"><Save size={16} />Salvar ajustes</button>
        </form>
      </Panel>
      <Panel title="Banco de dados">
        <p className="panel-description">Arquivo SQLite usado pelo aplicativo neste computador.</p>
        <p className="muted">{dashboard.settings.dataPath}</p>
      </Panel>
      <Panel title="Resetar dados">
        <div className="danger-zone">
          <div>
            <strong>Apagar tudo menos a senha</strong>
            <p>Remove todos os cadastros e lançamentos de teste: salário, extras, fixos, cartões, faturas, parcelamentos, empréstimos, despesas e backlog. A senha local continua funcionando.</p>
          </div>
          <button className="danger" onClick={() => void resetData()}>
            <RotateCcw size={16} /> Resetar dados
          </button>
        </div>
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

function ItemList({
  items,
  onPaid,
  onDelete
}: {
  items: SummaryItem[] | null | undefined;
  onPaid?: (item: SummaryItem) => Promise<void>;
  onDelete?: (item: SummaryItem) => Promise<void>;
}) {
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
          {onDelete && item.kind !== 'salary' && (
            <button className="icon-button danger-icon" onClick={() => void onDelete(item)} aria-label={`Excluir ${item.title}`}>
              <Trash2 size={16} />
            </button>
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
