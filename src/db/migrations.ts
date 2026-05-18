import { db } from "./client";
import { accounts, categories, incomeSources, transactions, transactionTags, debts, goals, debtPayments, goalContributions, goalLinkedAccounts, investmentInstruments, investmentLots, holders, supportedAssets, accountAssets } from "./schema";
import { sql } from "drizzle-orm";

export async function runMigrations() {
  // ── Holders (titulares) ──────────────────────────────────────────────────
  await db.run(sql`
    CREATE TABLE IF NOT EXISTS holders (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      color TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);
  // Seed default holders if table is empty
  const holderCount = await db.get<{ cnt: number }>(sql`SELECT COUNT(*) as cnt FROM holders`);
  if ((holderCount?.cnt ?? 0) === 0) {
    const now = new Date().toISOString();
    await db.run(sql`INSERT INTO holders (id, name, color, is_active, created_at, updated_at) VALUES ('holder-daniel', 'Daniel', '#00C897', 1, ${now}, ${now})`);
    await db.run(sql`INSERT INTO holders (id, name, color, is_active, created_at, updated_at) VALUES ('holder-alejandra', 'Alejandra', '#3B82F6', 1, ${now}, ${now})`);
    await db.run(sql`INSERT INTO holders (id, name, color, is_active, created_at, updated_at) VALUES ('holder-shared', 'Shared', '#F59E0B', 1, ${now}, ${now})`);
  }
  await db.run(sql`
    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      owner TEXT NOT NULL,
      currency TEXT NOT NULL,
      type TEXT NOT NULL,
      initial_balance REAL NOT NULL DEFAULT 0,
      institution TEXT,
      color TEXT,
      icon TEXT,
      notes TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);

  await db.run(sql`
    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      parent_id TEXT,
      icon TEXT,
      color TEXT,
      is_fixed INTEGER NOT NULL DEFAULT 0,
      is_archived INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (parent_id) REFERENCES categories(id)
    )
  `);

  await db.run(sql`
    CREATE TABLE IF NOT EXISTS income_sources (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      owner TEXT NOT NULL,
      default_currency TEXT NOT NULL,
      default_account_id TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (default_account_id) REFERENCES accounts(id)
    )
  `);

  await db.run(sql`
    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      date TEXT NOT NULL,
      from_account_id TEXT,
      to_account_id TEXT,
      amount_from REAL,
      amount_to REAL,
      currency_from TEXT,
      currency_to TEXT,
      exchange_rate REAL,
      category_id TEXT,
      source_id TEXT,
      note TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (from_account_id) REFERENCES accounts(id),
      FOREIGN KEY (to_account_id) REFERENCES accounts(id),
      FOREIGN KEY (category_id) REFERENCES categories(id),
      FOREIGN KEY (source_id) REFERENCES income_sources(id)
    )
  `);

  await db.run(sql`
    CREATE TABLE IF NOT EXISTS transaction_tags (
      transaction_id TEXT NOT NULL,
      tag TEXT NOT NULL,
      PRIMARY KEY (transaction_id, tag),
      FOREIGN KEY (transaction_id) REFERENCES transactions(id)
    )
  `);

  // Migrate existing accounts table to add new columns (safe — idempotent)
  try { await db.run(sql`ALTER TABLE accounts ADD COLUMN institution TEXT`); } catch {}
  try { await db.run(sql`ALTER TABLE accounts ADD COLUMN color TEXT`); } catch {}
  try { await db.run(sql`ALTER TABLE accounts ADD COLUMN icon TEXT`); } catch {}
  try { await db.run(sql`ALTER TABLE accounts ADD COLUMN notes TEXT`); } catch {}

  // ── Deudas ─────────────────────────────────────────────────────────────
  await db.run(sql`
    CREATE TABLE IF NOT EXISTS debts (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      owner TEXT NOT NULL,
      currency TEXT NOT NULL,
      original_amount REAL NOT NULL,
      current_balance REAL NOT NULL,
      interest_rate REAL,
      installments_total INTEGER,
      installments_paid INTEGER NOT NULL DEFAULT 0,
      installment_amount REAL,
      start_date TEXT NOT NULL,
      end_date TEXT,
      next_due_date TEXT,
      linked_account_id TEXT,
      lender TEXT,
      index_type TEXT,
      original_index_value REAL,
      principal_in_index_units REAL,
      notes TEXT,
      closing_day INTEGER,
      due_day INTEGER,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (linked_account_id) REFERENCES accounts(id)
    )
  `);

  // Add closing_day/due_day to existing debts tables (idempotent)
  try { await db.run(sql`ALTER TABLE debts ADD COLUMN closing_day INTEGER`); } catch (_) {}
  try { await db.run(sql`ALTER TABLE debts ADD COLUMN due_day INTEGER`); } catch (_) {}

  // ── Objetivos ───────────────────────────────────────────────────────────
  await db.run(sql`
    CREATE TABLE IF NOT EXISTS goals (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'in_progress',
      owner TEXT NOT NULL,
      currency TEXT NOT NULL,
      target_amount REAL NOT NULL,
      current_amount REAL NOT NULL DEFAULT 0,
      deadline TEXT,
      linked_account_id TEXT,
      icon TEXT,
      color TEXT,
      notes TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (linked_account_id) REFERENCES accounts(id)
    )
  `);

  // ── Debt Payments ───────────────────────────────────────────────────────
  await db.run(sql`
    CREATE TABLE IF NOT EXISTS debt_payments (
      id TEXT PRIMARY KEY,
      debt_id TEXT NOT NULL,
      date TEXT NOT NULL,
      amount REAL NOT NULL,
      installment_number INTEGER,
      transaction_id TEXT,
      note TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (debt_id) REFERENCES debts(id)
    )
  `);

  // ── Goal Contributions ──────────────────────────────────────────────────
  await db.run(sql`
    CREATE TABLE IF NOT EXISTS goal_contributions (
      id TEXT PRIMARY KEY,
      goal_id TEXT NOT NULL,
      date TEXT NOT NULL,
      amount REAL NOT NULL,
      transaction_id TEXT,
      note TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (goal_id) REFERENCES goals(id)
    )
  `);
  // ── Inversiones ─────────────────────────────────────────────────────────────
  await db.run(sql`
    CREATE TABLE IF NOT EXISTS investment_instruments (
      id TEXT PRIMARY KEY,
      ticker TEXT NOT NULL,
      name TEXT NOT NULL,
      short_name TEXT NOT NULL,
      market TEXT NOT NULL,
      type TEXT NOT NULL,
      currency TEXT NOT NULL,
      last_price REAL,
      last_price_date TEXT,
      created_at TEXT NOT NULL
    )
  `);

  await db.run(sql`
    CREATE TABLE IF NOT EXISTS investment_lots (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL,
      instrument_id TEXT NOT NULL,
      date TEXT NOT NULL,
      quantity REAL NOT NULL,
      price_per_unit REAL NOT NULL,
      currency TEXT NOT NULL,
      commission REAL NOT NULL DEFAULT 0,
      commission_type TEXT NOT NULL DEFAULT 'flat',
      transaction_id TEXT,
      note TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (account_id) REFERENCES accounts(id),
      FOREIGN KEY (instrument_id) REFERENCES investment_instruments(id)
    )
  `);

  // ── Goal Linked Accounts ────────────────────────────────────────────────
  await db.run(sql`
    CREATE TABLE IF NOT EXISTS goal_linked_accounts (
      id TEXT PRIMARY KEY,
      goal_id TEXT NOT NULL,
      account_id TEXT NOT NULL,
      fraction REAL NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      FOREIGN KEY (goal_id) REFERENCES goals(id),
      FOREIGN KEY (account_id) REFERENCES accounts(id)
    )
  `);

  // ── Supported Assets (catálogo global de divisas y cryptos) ─────────────
  await db.run(sql`
    CREATE TABLE IF NOT EXISTS supported_assets (
      ticker TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      coingecko_id TEXT,
      decimals INTEGER NOT NULL DEFAULT 2,
      symbol TEXT,
      flag_emoji TEXT,
      is_user_tracked INTEGER NOT NULL DEFAULT 0,
      price_usd REAL,
      price_ars REAL,
      price_updated_at TEXT
    )
  `);

  // Seed default FIAT + stablecoins if empty
  const assetCount = await db.get<{ cnt: number }>(sql`SELECT COUNT(*) as cnt FROM supported_assets`);
  if ((assetCount?.cnt ?? 0) === 0) {
    const defaultAssets = [
      // FIAT
      { ticker: "ARS", name: "Peso Argentino",  type: "fiat",       symbol: "$",  flagEmoji: "🇦🇷", decimals: 2, priceUsd: null, coingeckoId: null },
      { ticker: "USD", name: "Dólar Americano", type: "fiat",       symbol: "$",  flagEmoji: "🇺🇸", decimals: 2, priceUsd: 1,    coingeckoId: null },
      { ticker: "EUR", name: "Euro",            type: "fiat",       symbol: "€",  flagEmoji: "🇪🇺", decimals: 2, priceUsd: null, coingeckoId: null },
      { ticker: "GBP", name: "Libra Esterlina", type: "fiat",       symbol: "£",  flagEmoji: "🇬🇧", decimals: 2, priceUsd: null, coingeckoId: null },
      { ticker: "BRL", name: "Real Brasileño",  type: "fiat",       symbol: "R$", flagEmoji: "🇧🇷", decimals: 2, priceUsd: null, coingeckoId: null },
      { ticker: "CLP", name: "Peso Chileno",    type: "fiat",       symbol: "$",  flagEmoji: "🇨🇱", decimals: 0, priceUsd: null, coingeckoId: null },
      { ticker: "UYU", name: "Peso Uruguayo",   type: "fiat",       symbol: "$",  flagEmoji: "🇺🇾", decimals: 2, priceUsd: null, coingeckoId: null },
      { ticker: "MXN", name: "Peso Mexicano",   type: "fiat",       symbol: "$",  flagEmoji: "🇲🇽", decimals: 2, priceUsd: null, coingeckoId: null },
      // Stablecoins (1:1 USD)
      { ticker: "USDT", name: "Tether",         type: "stablecoin", symbol: "₮",  flagEmoji: null, decimals: 2, priceUsd: 1, coingeckoId: "tether" },
      { ticker: "USDC", name: "USD Coin",       type: "stablecoin", symbol: "$",  flagEmoji: null, decimals: 2, priceUsd: 1, coingeckoId: "usd-coin" },
      { ticker: "DAI",  name: "Dai",            type: "stablecoin", symbol: "◈",  flagEmoji: null, decimals: 2, priceUsd: 1, coingeckoId: "dai" },
    ];
    for (const a of defaultAssets) {
      await db.run(sql`
        INSERT OR IGNORE INTO supported_assets
          (ticker, name, type, coingecko_id, decimals, symbol, flag_emoji, is_user_tracked, price_usd)
        VALUES
          (${a.ticker}, ${a.name}, ${a.type}, ${a.coingeckoId}, ${a.decimals}, ${a.symbol}, ${a.flagEmoji}, 1, ${a.priceUsd})
      `);
    }
  }

  // ── Account Assets (qué activos maneja cada cuenta) ─────────────────────
  await db.run(sql`
    CREATE TABLE IF NOT EXISTS account_assets (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL,
      ticker TEXT NOT NULL,
      initial_balance REAL NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (account_id) REFERENCES accounts(id),
      FOREIGN KEY (ticker) REFERENCES supported_assets(ticker),
      UNIQUE(account_id, ticker)
    )
  `);

  // ── Resúmenes de tarjeta de crédito ─────────────────────────────────────
  await db.run(sql`
    CREATE TABLE IF NOT EXISTS credit_card_statements (
      id TEXT PRIMARY KEY,
      debt_id TEXT NOT NULL,
      month TEXT NOT NULL,
      closing_date TEXT,
      due_date TEXT,
      total_amount REAL NOT NULL DEFAULT 0,
      min_payment REAL,
      paid_amount REAL NOT NULL DEFAULT 0,
      payment_status TEXT NOT NULL DEFAULT 'unpaid',
      pdf_name TEXT,
      pdf_data TEXT,
      parsed_data TEXT,
      notes TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (debt_id) REFERENCES debts(id) ON DELETE CASCADE
    )
  `);

  // Add parsed_data column to existing credit_card_statements tables (idempotent)
  try {
    await db.run(sql`ALTER TABLE credit_card_statements ADD COLUMN parsed_data TEXT`);
  } catch (_) { /* column already exists */ }

  // Migrate existing accounts: create account_assets row for their current currency
  const existingAccounts = await db.all<{ id: string; currency: string; initial_balance: number }>(
    sql`SELECT id, currency, initial_balance FROM accounts`
  );
  for (const acc of existingAccounts) {
    const existing = await db.get<{ cnt: number }>(
      sql`SELECT COUNT(*) as cnt FROM account_assets WHERE account_id = ${acc.id} AND ticker = ${acc.currency}`
    );
    if ((existing?.cnt ?? 0) === 0) {
      const assetId = `aa_${acc.id}_${acc.currency}`;
      const now = new Date().toISOString();
      await db.run(sql`
        INSERT OR IGNORE INTO account_assets (id, account_id, ticker, initial_balance, created_at)
        VALUES (${assetId}, ${acc.id}, ${acc.currency}, ${acc.initial_balance}, ${now})
      `);
    }
  }
}
