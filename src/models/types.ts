/** Primary ticker for an account or transaction side. Any supported asset ticker (e.g. "ARS", "USD", "BTC", "USDT"). */
export type Currency = string;
export type Owner = "Daniel" | "Alejandra" | "Shared";
export type AccountType = "bank" | "cash" | "wallet" | "card" | "broker" | "other";
export type TransactionType =
  | "income"
  | "expense"
  | "transfer"
  | "exchange"
  | "balance_adjustment";
export type CategoryType = "income" | "expense";
export type DebtType =
  | "personal_loan"
  | "installment_plan"
  | "mortgage"
  | "car_loan"
  | "mp_loan"
  | "family_loan"
  | "credit_card_statement"
  | "other";
export type DebtStatus = "active" | "paid" | "overdue" | "paused" | "cancelled";
export type GoalType =
  | "compra"
  | "viaje"
  | "casa"
  | "auto"
  | "emergencia"
  | "inversion"
  | "educacion"
  | "otro";
export type GoalStatus = "planned" | "in_progress" | "completed" | "cancelled" | "paused";
export type IndexType = "UVA" | "CER";

export interface Account {
  id: string;
  name: string;
  owner: Owner;
  currency: Currency;
  type: AccountType;
  initialBalance: number;
  institution?: string;
  color?: string;
  icon?: string;
  notes?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  type: CategoryType;
  parentId?: string;
  icon?: string;
  color?: string;
  isFixed?: boolean;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface IncomeSource {
  id: string;
  name: string;
  owner: Owner;
  defaultCurrency: Currency;
  defaultAccountId?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  date: string;
  fromAccountId?: string;
  toAccountId?: string;
  amountFrom?: number;
  amountTo?: number;
  currencyFrom?: Currency;
  currencyTo?: Currency;
  exchangeRate?: number;
  categoryId?: string;
  sourceId?: string;
  note?: string;
  tags?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface TransactionWithDetails extends Transaction {
  fromAccount?: Account;
  toAccount?: Account;
  category?: Category;
  source?: IncomeSource;
}

export interface AccountBalance {
  account: Account;
  balance: number;
}

export interface MonthlySummary {
  month: string; // "YYYY-MM"
  totalIncomeUSD: number;
  totalIncomeARS: number;
  totalExpenseUSD: number;
  totalExpenseARS: number;
  totalAdjustments: number;
  transactions: TransactionWithDetails[];
}

// ── Deudas ───────────────────────────────────────────────────────────────────
export interface Debt {
  id: string;
  name: string;
  type: DebtType;
  status: DebtStatus;
  owner: Owner;
  currency: Currency;
  originalAmount: number;
  currentBalance: number;
  interestRate?: number;
  installmentsTotal?: number;
  installmentsPaid: number;
  installmentAmount?: number;
  startDate: string;
  endDate?: string;
  nextDueDate?: string;
  linkedAccountId?: string;
  lender?: string;
  indexType?: IndexType;
  originalIndexValue?: number;
  principalInIndexUnits?: number;
  notes?: string;
  closingDay?: number;  // habitual closing day-of-month (1-31)
  dueDay?: number;      // habitual due day-of-month (1-31)
  createdAt: string;
  updatedAt: string;
}

export interface DebtPayment {
  id: string;
  debtId: string;
  date: string;
  amount: number;
  installmentNumber?: number;
  transactionId?: string;
  note?: string;
  createdAt: string;
}

// ── Goals ────────────────────────────────────────────────────────────────────
export interface Goal {
  id: string;
  name: string;
  type: GoalType;
  status: GoalStatus;
  owner: Owner;
  currency: Currency;
  targetAmount: number;
  currentAmount: number;
  deadline?: string;
  linkedAccountId?: string;
  icon?: string;
  color?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface GoalContribution {
  id: string;
  goalId: string;
  date: string;
  amount: number;
  transactionId?: string;
  note?: string;
  createdAt: string;
}

// ── Patrimonio ───────────────────────────────────────────────────────────────
export interface PatrimonioSummary {
  totalAssetsARS: number;
  totalAssetsUSD: number;
  totalDebtsARS: number;
  totalDebtsUSD: number;
  netWorthARS: number;
  netWorthUSD: number;
  exchangeRate?: number;
  netWorthEquivUSD?: number;
  netWorthEquivARS?: number;
}

// ── Analytics ────────────────────────────────────────────────────────────────
export interface CategoryExpense {
  categoryId: string;
  categoryName: string;
  categoryColor?: string;
  totalARS: number;
  totalUSD: number;
  count: number;
  percentage: number;
}

// ── Inversiones ──────────────────────────────────────────────────────────────
export type InstrumentMarket = "BYMA" | "NYSE" | "NASDAQ" | "CRYPTO" | "OTHER";
export type InstrumentType =
  | "stock"    // acción
  | "etf"      // ETF
  | "cedear"   // CEDEAR (acciones extranjeras en ARS en BYMA)
  | "bond"     // bono
  | "crypto"   // criptomoneda
  | "fund"     // fondo de inversión
  | "other";

export interface InvestmentInstrument {
  id: string;
  /** Ticker exacto para la API (e.g. "SPY", "GGAL.BA", "BTC-USD") */
  ticker: string;
  /** Nombre largo del instrumento */
  name: string;
  /** Nombre corto para UI */
  shortName: string;
  market: InstrumentMarket;
  type: InstrumentType;
  /** Moneda en que cotiza */
  currency: Currency;
  /** Último precio cacheado */
  lastPrice?: number;
  /** Fecha del último precio cacheado (ISO) */
  lastPriceDate?: string;
  createdAt: string;
}

/** Un lote de compra (o venta, quantity negativa) */
export interface InvestmentLot {
  id: string;
  accountId: string;        // cuenta broker donde está el instrumento
  instrumentId: string;
  date: string;             // fecha de la operación (ISO)
  /** Positivo = compra, negativo = venta */
  quantity: number;
  pricePerUnit: number;
  currency: Currency;
  commission: number;
  commissionType: "flat" | "percent"; // flat = monto fijo, percent = % del total
  /** ID de transacción vinculada (transferencia desde banco) */
  transactionId?: string;
  note?: string;
  createdAt: string;
}

/** Posición calculada (aggregation of lots) */
export interface InvestmentPosition {
  instrument: InvestmentInstrument;
  lots: InvestmentLot[];
  /** Total de unidades en mano */
  totalQuantity: number;
  /** Precio promedio ponderado de compra */
  avgCostPrice: number;
  /** Total invertido (costo base) */
  totalCost: number;
  /** Comisiones totales pagadas */
  totalCommissions: number;
  /** Precio actual (de API o cache) */
  currentPrice?: number;
  /** Valor de mercado actual */
  currentValue?: number;
  /** Ganancia/pérdida no realizada */
  unrealizedPnL?: number;
  /** % ganancia/pérdida */
  unrealizedPnLPct?: number;
  /** Variación diaria (de API) */
  dayChange?: number;
  dayChangePct?: number;
}

/** Cotización en tiempo real de un instrumento */
export interface InstrumentQuote {
  ticker: string;
  price: number;
  currency: string;
  dayChange: number;
  dayChangePct: number;
  high52w?: number;
  low52w?: number;
  marketCap?: number;
  lastUpdated: string;
}

/** Punto de datos histórico */
export interface PricePoint {
  date: string; // ISO date
  price: number;
}
