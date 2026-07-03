export namespace core {
	
	export class Alert {
	    itemId: string;
	    title: string;
	    amountCents: number;
	    dueDate: string;
	    daysLeft: number;
	    overdue: boolean;
	
	    static createFrom(source: any = {}) {
	        return new Alert(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.itemId = source["itemId"];
	        this.title = source["title"];
	        this.amountCents = source["amountCents"];
	        this.dueDate = source["dueDate"];
	        this.daysLeft = source["daysLeft"];
	        this.overdue = source["overdue"];
	    }
	}
	export class BacklogTask {
	    id: number;
	    title: string;
	    description: string;
	    priority: string;
	    status: string;
	
	    static createFrom(source: any = {}) {
	        return new BacklogTask(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.title = source["title"];
	        this.description = source["description"];
	        this.priority = source["priority"];
	        this.status = source["status"];
	    }
	}
	export class BacklogTaskInput {
	    id: number;
	    title: string;
	    description: string;
	    priority: string;
	    status: string;
	
	    static createFrom(source: any = {}) {
	        return new BacklogTaskInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.title = source["title"];
	        this.description = source["description"];
	        this.priority = source["priority"];
	        this.status = source["status"];
	    }
	}
	export class Card {
	    id: number;
	    name: string;
	    institution: string;
	    color: string;
	    dueDay: number;
	    active: boolean;
	
	    static createFrom(source: any = {}) {
	        return new Card(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.name = source["name"];
	        this.institution = source["institution"];
	        this.color = source["color"];
	        this.dueDay = source["dueDay"];
	        this.active = source["active"];
	    }
	}
	export class CardInput {
	    id: number;
	    name: string;
	    institution: string;
	    color: string;
	    dueDay: number;
	    active: boolean;
	
	    static createFrom(source: any = {}) {
	        return new CardInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.name = source["name"];
	        this.institution = source["institution"];
	        this.color = source["color"];
	        this.dueDay = source["dueDay"];
	        this.active = source["active"];
	    }
	}
	export class CardInvoiceInput {
	    id: number;
	    cardId: number;
	    month: string;
	    amountCents: number;
	    status: string;
	    paidOn: string;
	    notes: string;
	
	    static createFrom(source: any = {}) {
	        return new CardInvoiceInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.cardId = source["cardId"];
	        this.month = source["month"];
	        this.amountCents = source["amountCents"];
	        this.status = source["status"];
	        this.paidOn = source["paidOn"];
	        this.notes = source["notes"];
	    }
	}
	export class SummaryItem {
	    id: string;
	    sourceId: number;
	    kind: string;
	    title: string;
	    subtitle: string;
	    amountCents: number;
	    dueDate: string;
	    status: string;
	    estimated: boolean;
	    overdue: boolean;
	
	    static createFrom(source: any = {}) {
	        return new SummaryItem(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.sourceId = source["sourceId"];
	        this.kind = source["kind"];
	        this.title = source["title"];
	        this.subtitle = source["subtitle"];
	        this.amountCents = source["amountCents"];
	        this.dueDate = source["dueDate"];
	        this.status = source["status"];
	        this.estimated = source["estimated"];
	        this.overdue = source["overdue"];
	    }
	}
	export class MonthlySummary {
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
	
	    static createFrom(source: any = {}) {
	        return new MonthlySummary(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.month = source["month"];
	        this.incomeItems = this.convertValues(source["incomeItems"], SummaryItem);
	        this.expenseItems = this.convertValues(source["expenseItems"], SummaryItem);
	        this.salaryCents = source["salaryCents"];
	        this.extraIncomeCents = source["extraIncomeCents"];
	        this.totalIncomeCents = source["totalIncomeCents"];
	        this.fixedExpenseCents = source["fixedExpenseCents"];
	        this.cardInvoiceCents = source["cardInvoiceCents"];
	        this.loanCents = source["loanCents"];
	        this.oneOffExpenseCents = source["oneOffExpenseCents"];
	        this.totalExpenseCents = source["totalExpenseCents"];
	        this.freeBalanceCents = source["freeBalanceCents"];
	        this.estimatedExpenseCents = source["estimatedExpenseCents"];
	        this.paidExpenseCents = source["paidExpenseCents"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class Settings {
	    salaryCents: number;
	    payday: number;
	    reminderDays: number;
	    isSetup: boolean;
	    dataPath: string;
	
	    static createFrom(source: any = {}) {
	        return new Settings(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.salaryCents = source["salaryCents"];
	        this.payday = source["payday"];
	        this.reminderDays = source["reminderDays"];
	        this.isSetup = source["isSetup"];
	        this.dataPath = source["dataPath"];
	    }
	}
	export class Dashboard {
	    settings: Settings;
	    current: MonthlySummary;
	    forecast: MonthlySummary[];
	    alerts: Alert[];
	    backlog: BacklogTask[];
	
	    static createFrom(source: any = {}) {
	        return new Dashboard(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.settings = this.convertValues(source["settings"], Settings);
	        this.current = this.convertValues(source["current"], MonthlySummary);
	        this.forecast = this.convertValues(source["forecast"], MonthlySummary);
	        this.alerts = this.convertValues(source["alerts"], Alert);
	        this.backlog = this.convertValues(source["backlog"], BacklogTask);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class FixedExpense {
	    id: number;
	    name: string;
	    category: string;
	    estimatedCents: number;
	    dueDay: number;
	    startsOn: string;
	    endsOn: string;
	    active: boolean;
	    reminder: boolean;
	
	    static createFrom(source: any = {}) {
	        return new FixedExpense(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.name = source["name"];
	        this.category = source["category"];
	        this.estimatedCents = source["estimatedCents"];
	        this.dueDay = source["dueDay"];
	        this.startsOn = source["startsOn"];
	        this.endsOn = source["endsOn"];
	        this.active = source["active"];
	        this.reminder = source["reminder"];
	    }
	}
	export class FixedExpenseInput {
	    id: number;
	    name: string;
	    category: string;
	    estimatedCents: number;
	    dueDay: number;
	    startsOn: string;
	    endsOn: string;
	    active: boolean;
	    reminder: boolean;
	
	    static createFrom(source: any = {}) {
	        return new FixedExpenseInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.name = source["name"];
	        this.category = source["category"];
	        this.estimatedCents = source["estimatedCents"];
	        this.dueDay = source["dueDay"];
	        this.startsOn = source["startsOn"];
	        this.endsOn = source["endsOn"];
	        this.active = source["active"];
	        this.reminder = source["reminder"];
	    }
	}
	export class FixedExpenseMonthInput {
	    expenseId: number;
	    month: string;
	    actualCents: number;
	    status: string;
	    paidOn: string;
	
	    static createFrom(source: any = {}) {
	        return new FixedExpenseMonthInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.expenseId = source["expenseId"];
	        this.month = source["month"];
	        this.actualCents = source["actualCents"];
	        this.status = source["status"];
	        this.paidOn = source["paidOn"];
	    }
	}
	export class IncomeExtra {
	    id: number;
	    month: string;
	    description: string;
	    amountCents: number;
	    receivedOn: string;
	    status: string;
	    notes: string;
	
	    static createFrom(source: any = {}) {
	        return new IncomeExtra(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.month = source["month"];
	        this.description = source["description"];
	        this.amountCents = source["amountCents"];
	        this.receivedOn = source["receivedOn"];
	        this.status = source["status"];
	        this.notes = source["notes"];
	    }
	}
	export class IncomeExtraInput {
	    id: number;
	    month: string;
	    description: string;
	    amountCents: number;
	    receivedOn: string;
	    status: string;
	    notes: string;
	
	    static createFrom(source: any = {}) {
	        return new IncomeExtraInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.month = source["month"];
	        this.description = source["description"];
	        this.amountCents = source["amountCents"];
	        this.receivedOn = source["receivedOn"];
	        this.status = source["status"];
	        this.notes = source["notes"];
	    }
	}
	export class InstallmentPurchase {
	    id: number;
	    cardId: number;
	    description: string;
	    category: string;
	    totalCents: number;
	    installmentCents: number;
	    installments: number;
	    firstMonth: string;
	    active: boolean;
	
	    static createFrom(source: any = {}) {
	        return new InstallmentPurchase(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.cardId = source["cardId"];
	        this.description = source["description"];
	        this.category = source["category"];
	        this.totalCents = source["totalCents"];
	        this.installmentCents = source["installmentCents"];
	        this.installments = source["installments"];
	        this.firstMonth = source["firstMonth"];
	        this.active = source["active"];
	    }
	}
	export class InstallmentPurchaseInput {
	    id: number;
	    cardId: number;
	    description: string;
	    category: string;
	    totalCents: number;
	    installmentCents: number;
	    installments: number;
	    firstMonth: string;
	    active: boolean;
	
	    static createFrom(source: any = {}) {
	        return new InstallmentPurchaseInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.cardId = source["cardId"];
	        this.description = source["description"];
	        this.category = source["category"];
	        this.totalCents = source["totalCents"];
	        this.installmentCents = source["installmentCents"];
	        this.installments = source["installments"];
	        this.firstMonth = source["firstMonth"];
	        this.active = source["active"];
	    }
	}
	export class Loan {
	    id: number;
	    lender: string;
	    description: string;
	    installmentCents: number;
	    totalInstallments: number;
	    firstMonth: string;
	    dueDay: number;
	    active: boolean;
	    notes: string;
	
	    static createFrom(source: any = {}) {
	        return new Loan(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.lender = source["lender"];
	        this.description = source["description"];
	        this.installmentCents = source["installmentCents"];
	        this.totalInstallments = source["totalInstallments"];
	        this.firstMonth = source["firstMonth"];
	        this.dueDay = source["dueDay"];
	        this.active = source["active"];
	        this.notes = source["notes"];
	    }
	}
	export class LoanInput {
	    id: number;
	    lender: string;
	    description: string;
	    installmentCents: number;
	    totalInstallments: number;
	    firstMonth: string;
	    dueDay: number;
	    active: boolean;
	    notes: string;
	
	    static createFrom(source: any = {}) {
	        return new LoanInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.lender = source["lender"];
	        this.description = source["description"];
	        this.installmentCents = source["installmentCents"];
	        this.totalInstallments = source["totalInstallments"];
	        this.firstMonth = source["firstMonth"];
	        this.dueDay = source["dueDay"];
	        this.active = source["active"];
	        this.notes = source["notes"];
	    }
	}
	export class LoanMonthInput {
	    loanId: number;
	    month: string;
	    status: string;
	    paidOn: string;
	
	    static createFrom(source: any = {}) {
	        return new LoanMonthInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.loanId = source["loanId"];
	        this.month = source["month"];
	        this.status = source["status"];
	        this.paidOn = source["paidOn"];
	    }
	}
	
	export class OneOffExpense {
	    id: number;
	    month: string;
	    date: string;
	    description: string;
	    category: string;
	    amountCents: number;
	    status: string;
	    notes: string;
	
	    static createFrom(source: any = {}) {
	        return new OneOffExpense(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.month = source["month"];
	        this.date = source["date"];
	        this.description = source["description"];
	        this.category = source["category"];
	        this.amountCents = source["amountCents"];
	        this.status = source["status"];
	        this.notes = source["notes"];
	    }
	}
	export class OneOffExpenseInput {
	    id: number;
	    month: string;
	    date: string;
	    description: string;
	    category: string;
	    amountCents: number;
	    status: string;
	    notes: string;
	
	    static createFrom(source: any = {}) {
	        return new OneOffExpenseInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.month = source["month"];
	        this.date = source["date"];
	        this.description = source["description"];
	        this.category = source["category"];
	        this.amountCents = source["amountCents"];
	        this.status = source["status"];
	        this.notes = source["notes"];
	    }
	}
	
	export class SettingsInput {
	    salaryCents: number;
	    payday: number;
	    reminderDays: number;
	    password: string;
	
	    static createFrom(source: any = {}) {
	        return new SettingsInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.salaryCents = source["salaryCents"];
	        this.payday = source["payday"];
	        this.reminderDays = source["reminderDays"];
	        this.password = source["password"];
	    }
	}

}

