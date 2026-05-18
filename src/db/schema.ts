import { sqliteTable, text, real, integer } from "drizzle-orm/sqlite-core";

// ── Holders (titulares) ─────────────────────────────────────────────────────
export const holders = sqliteTable("holders", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  color: text("color"), // optional hex color
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const accounts = sqliteTable("accounts", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  owner: text("owner").notNull(), // "Daniel" | "Alejandra" | "Shared"
  currency: text("currency").notNull(), // "USD" | "ARS"
  type: text("type").notNull(), // "bank" | "cash" | "wallet" | "card" | "broker" | "other"
  initialBalance: real("initial_balance").notNull().default(0),
  institution: text("institution"), // banco, billetera, broker name
  color: text("color"), // hex color for card
  icon: text("icon"), // emoji icon
  notes: text("notes"),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const categories = sqliteTable("categories", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  type: text("type").notNull(), // "income" | "expense"
  parentId: text("parent_id"),
  icon: text("icon"),
  color: text("color"),
  isFixed: integer("is_fixed", { mode: "boolean" }).notNull().default(false),
  isArchived: integer("is_archived", { mode: "boolean" })
    .notNull()
    .default(false),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const incomeSources = sqliteTable("income_sources", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  owner: text("owner").notNull(), // "Daniel" | "Alejandra" | "Shared"
  defaultCurrency: text("default_currency").notNull(),
  defaultAccountId: text("default_account_id"),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const transactions = sqliteTable("transactions", {
  id: text("id").primaryKey(),
  type: text("type").notNull(), // "income" | "expense" | "transfer" | "exchange" | "balance_adjustment"
  date: text("date").notNull(),

  fromAccountId: text("from_account_id"),
  toAccountId: text("to_account_id"),

  amountFrom: real("amount_from"),
  amountTo: real("amount_to"),

  currencyFrom: text("currency_from"),
  currencyTo: text("currency_to"),

  exchangeRate: real("exchange_rate"),

  categoryId: text("category_id"),
  sourceId: text("source_id"),

  note: text("note"),

  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const transactionTags = sqliteTable("transaction_tags", {
  transactionId: text("transaction_id").notNull(),
  tag: text("tag").notNull(),
});

// ── Deudas ─────────────────────────────────────────────────────────────────
// Incluye: préstamos personales, cuotas, hipotecas, deudas UVA/CER, MercadoPago Cuotas, tarjetas diferidas
export const debts = sqliteTable("debts", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  // "personal_loan" | "installment_plan" | "mortgage" | "car_loan" | "mp_loan" | "family_loan" | "credit_card_statement" | "other"
  type: text("type").notNull(),
  // "active" | "paid" | "overdue" | "paused" | "cancelled"
  status: text("status").notNull().default("active"),
  // "Daniel" | "Alejandra" | "Shared"
  owner: text("owner").notNull(),
  currency: text("currency").notNull(), // "ARS" | "USD"
  originalAmount: real("original_amount").notNull(),
  currentBalance: real("current_balance").notNull(),
  interestRate: real("interest_rate"), // tasa nominal anual %
  installmentsTotal: integer("installments_total"),
  installmentsPaid: integer("installments_paid").notNull().default(0),
  installmentAmount: real("installment_amount"),
  startDate: text("start_date").notNull(),
  endDate: text("end_date"),
  nextDueDate: text("next_due_date"),
  linkedAccountId: text("linked_account_id"), // cuenta de débito automático
  lender: text("lender"), // banco, persona, app
  // Indexación (UVA, CER)
  indexType: text("index_type"), // "UVA" | "CER" | null
  originalIndexValue: real("original_index_value"),
  principalInIndexUnits: real("principal_in_index_units"),
  notes: text("notes"),
  closingDay: integer("closing_day"),   // habitual closing day-of-month (1-31) for credit cards
  dueDay: integer("due_day"),           // habitual due day-of-month (1-31) for credit cards
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

// ── Objetivos / Goals ───────────────────────────────────────────────────────
export const goals = sqliteTable("goals", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  // "compra" | "viaje" | "casa" | "auto" | "emergencia" | "inversion" | "educacion" | "otro"
  type: text("type").notNull(),
  // "planned" | "in_progress" | "completed" | "cancelled" | "paused"
  status: text("status").notNull().default("in_progress"),
  owner: text("owner").notNull(), // "Daniel" | "Alejandra" | "Shared"
  currency: text("currency").notNull(),
  targetAmount: real("target_amount").notNull(),
  currentAmount: real("current_amount").notNull().default(0),
  deadline: text("deadline"),
  linkedAccountId: text("linked_account_id"),
  icon: text("icon"), // emoji
  color: text("color"), // hex
  notes: text("notes"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

// ── Deuda Pagos (ledger de abonos de deudas) ────────────────────────────────
export const debtPayments = sqliteTable("debt_payments", {
  id: text("id").primaryKey(),
  debtId: text("debt_id").notNull(),
  date: text("date").notNull(),
  amount: real("amount").notNull(),
  installmentNumber: integer("installment_number"),
  transactionId: text("transaction_id"), // optional link to transaction
  note: text("note"),
  createdAt: text("created_at").notNull(),
});

// ── Goal Linked Accounts ────────────────────────────────────────────────────
// Links accounts/broker positions to a goal so progress is tracked automatically
export const goalLinkedAccounts = sqliteTable("goal_linked_accounts", {
  id: text("id").primaryKey(),
  goalId: text("goal_id").notNull(),
  accountId: text("account_id").notNull(),
  fraction: real("fraction").notNull().default(1), // portion of balance to count (0-1)
  createdAt: text("created_at").notNull(),
});

// ── Goal Contributions (aportes manuales a objetivos) ───────────────────────
export const goalContributions = sqliteTable("goal_contributions", {
  id: text("id").primaryKey(),
  goalId: text("goal_id").notNull(),
  date: text("date").notNull(),
  amount: real("amount").notNull(),
  transactionId: text("transaction_id"),
  note: text("note"),
  createdAt: text("created_at").notNull(),
});

// ── Inversiones ─────────────────────────────────────────────────────────────
export const investmentInstruments = sqliteTable("investment_instruments", {
  id: text("id").primaryKey(),
  ticker: text("ticker").notNull(),        // "SPY", "GGAL.BA", "BTC-USD"
  name: text("name").notNull(),
  shortName: text("short_name").notNull(),
  market: text("market").notNull(),         // "BYMA"|"NYSE"|"NASDAQ"|"CRYPTO"|"OTHER"
  type: text("type").notNull(),             // "stock"|"etf"|"cedear"|"bond"|"crypto"|"fund"|"other"
  currency: text("currency").notNull(),     // "ARS"|"USD"
  lastPrice: real("last_price"),
  lastPriceDate: text("last_price_date"),
  createdAt: text("created_at").notNull(),
});

export const investmentLots = sqliteTable("investment_lots", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  instrumentId: text("instrument_id").notNull(),
  date: text("date").notNull(),
  quantity: real("quantity").notNull(),       // positivo=compra, negativo=venta
  pricePerUnit: real("price_per_unit").notNull(),
  currency: text("currency").notNull(),
  commission: real("commission").notNull().default(0),
  commissionType: text("commission_type").notNull().default("flat"), // "flat"|"percent"
  transactionId: text("transaction_id"),
  note: text("note"),
  createdAt: text("created_at").notNull(),
});

// ── Activos soportados (catálogo global de divisas y cryptos) ────────────────
// "fiat" = moneda fiat clásica, "stablecoin" = crypto 1:1 con USD, "crypto" = precio variable
export const supportedAssets = sqliteTable("supported_assets", {
  ticker: text("ticker").primaryKey(),          // "USD", "ARS", "BTC", "USDT"
  name: text("name").notNull(),                 // "US Dollar", "Bitcoin"
  type: text("type").notNull(),                 // "fiat" | "crypto" | "stablecoin"
  coingeckoId: text("coingecko_id"),            // para crypto: "bitcoin", "ethereum"
  decimals: integer("decimals").notNull().default(2), // decimales a mostrar (8 para BTC)
  symbol: text("symbol"),                       // "$", "€", "₿"
  flagEmoji: text("flag_emoji"),                // 🇺🇸, 🇦🇷 (fiat only)
  isUserTracked: integer("is_user_tracked", { mode: "boolean" }).notNull().default(false),
  priceUsd: real("price_usd"),                  // precio en USD (null para USD mismo)
  priceArs: real("price_ars"),                  // precio en ARS
  priceUpdatedAt: text("price_updated_at"),     // ISO timestamp
});

// ── Assets por cuenta (qué activos/divisas maneja cada cuenta) ───────────────
export const accountAssets = sqliteTable("account_assets", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  ticker: text("ticker").notNull(),             // referencia a supported_assets.ticker
  initialBalance: real("initial_balance").notNull().default(0),
  createdAt: text("created_at").notNull(),
});

// ── Resúmenes de Tarjeta de Crédito ─────────────────────────────────────────
// Un resumen por mes por tarjeta. El PDF del banco se guarda como base64.
export const creditCardStatements = sqliteTable("credit_card_statements", {
  id: text("id").primaryKey(),
  debtId: text("debt_id").notNull(),            // FK → debts.id
  month: text("month").notNull(),               // "YYYY-MM" (periodo del resumen)
  closingDate: text("closing_date"),            // fecha de cierre del resumen
  dueDate: text("due_date"),                    // fecha de vencimiento del pago
  totalAmount: real("total_amount").notNull().default(0),  // total a pagar
  minPayment: real("min_payment"),              // pago mínimo
  paidAmount: real("paid_amount").notNull().default(0),    // total pagado
  // "unpaid" | "partial" | "paid"
  paymentStatus: text("payment_status").notNull().default("unpaid"),
  pdfName: text("pdf_name"),                   // nombre del archivo PDF
  pdfData: text("pdf_data"),                   // PDF codificado en base64
  parsedData: text("parsed_data"),             // JSON: ParsedStatementData (auto-parseado del PDF)
  notes: text("notes"),
  createdAt: text("created_at").notNull(),
});
