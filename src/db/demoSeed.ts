/**
 * MODO DEMO — Carga 6 meses de datos realistas para visualizar el sistema completo.
 * Solo se activa manualmente desde Configuración → Modo Demo.
 */
import { eq, sql } from "drizzle-orm";
import { db } from "./client";
import {
  accountAssets,
  accounts,
  categories,
  debtPayments,
  debts,
  goalContributions,
  goals,
  incomeSources,
  investmentInstruments,
  investmentLots,
  transactionTags,
  transactions,
} from "./schema";
import { generateId, nowISO } from "../utils/helpers";

const DEMO_MARKER = "__demo_marker__";

// ── Estado del modo demo ────────────────────────────────────────────────────

export async function isDemoLoaded(): Promise<boolean> {
  const rows = await db
    .select()
    .from(transactions)
    .where(eq(transactions.note, DEMO_MARKER))
    .limit(1);
  return rows.length > 0;
}

// ── Cargar datos demo ───────────────────────────────────────────────────────

export async function seedDemoData(): Promise<void> {
  if (await isDemoLoaded()) return;

  const now = nowISO();

  // Leer cuentas, categorías y fuentes existentes
  const allAccounts = await db.select().from(accounts);
  const allCategories = await db.select().from(categories);
  const allSources = await db.select().from(incomeSources);

  const acc: Record<string, string> = {};
  allAccounts.forEach((a) => (acc[a.name] = a.id));

  const cat: Record<string, string> = {};
  allCategories.forEach((c) => (cat[c.name] = c.id));

  const src: Record<string, string> = {};
  allSources.forEach((s) => (src[s.name] = s.id));

  await db.transaction(async (trx) => {
  // ── Actualizar saldos de cuentas ──────────────────────────────────────────
  const balancesDemo: Record<string, number> = {
    "Deel USD": 3200,
    "Wise USD": 1850,
    "Efectivo USD": 320,
    "Efectivo ARS": 92000,
    "Banco Santander ARS": 1340000,
    "Visa Santander": 0,
    "Cuenta Alejandra ARS": 540000,
    "Broker / Inversiones": 0,
  };
  for (const [name, balance] of Object.entries(balancesDemo)) {
    if (acc[name]) {
      await trx
        .update(accounts)
        .set({ initialBalance: balance, updatedAt: now })
        .where(eq(accounts.id, acc[name]));
    }
  }

  // ── Billetera Crypto: inicializar saldos en account_assets ────────────────
  const cryptoWalletId = acc["Billetera Crypto"];
  if (cryptoWalletId) {
    for (const { ticker, balance } of [
      { ticker: "USDT", balance: 500 },
      { ticker: "USDC", balance: 200 },
      { ticker: "ARS",  balance: 50000 },
    ]) {
      await trx.run(
        sql`UPDATE account_assets SET initial_balance = ${balance} WHERE account_id = ${cryptoWalletId} AND ticker = ${ticker}`
      );
    }
  }

  // ── Helper: insertar transacción ─────────────────────────────────────────
  async function tx(data: {
    type: string;
    date: string;
    fromAccountId?: string;
    toAccountId?: string;
    amountFrom?: number;
    amountTo?: number;
    currencyFrom?: string;
    currencyTo?: string;
    exchangeRate?: number;
    categoryId?: string;
    sourceId?: string;
    note?: string;
    tags?: string[];
  }): Promise<string> {
    const id = generateId();
    await trx.insert(transactions).values({
      id,
      type: data.type,
      date: data.date,
      fromAccountId: data.fromAccountId ?? null,
      toAccountId: data.toAccountId ?? null,
      amountFrom: data.amountFrom ?? null,
      amountTo: data.amountTo ?? null,
      currencyFrom: data.currencyFrom ?? null,
      currencyTo: data.currencyTo ?? null,
      exchangeRate: data.exchangeRate ?? null,
      categoryId: data.categoryId ?? null,
      sourceId: data.sourceId ?? null,
      note: data.note ?? null,
      createdAt: now,
      updatedAt: now,
    } as any);
    if (data.tags?.length) {
      for (const tag of data.tags) {
        await trx.insert(transactionTags).values({ transactionId: id, tag } as any);
      }
    }
    return id;
  }

  // ── Shortcuts ────────────────────────────────────────────────────────────
  const A = acc; // accounts
  const C = cat; // categories
  const S = src; // income sources

  // Alias cortos de cuentas
  const deelUSD = A["Deel USD"];
  const wiseUSD = A["Wise USD"];
  const efectivoARS = A["Efectivo ARS"];
  const bancoARS = A["Banco Santander ARS"];
  const aleARS = A["Cuenta Alejandra ARS"];
  const broker = A["Broker / Inversiones"];
  const cryptoWallet = A["Billetera Crypto"];

  // Crear cuenta IOL si no existe
  let iol = acc["IOL / InvertirOnline"];
  if (!iol) {
    iol = generateId();
    await trx.insert(accounts).values({
      id: iol,
      name: "IOL / InvertirOnline",
      owner: "Alejandra",
      currency: "ARS",
      type: "broker",
      initialBalance: 0,
      isActive: true,
      institution: "InvertirOnline",
      createdAt: now,
      updatedAt: now,
    } as any);
  } else {
    // Resetear saldo si ya existía
    await trx.update(accounts).set({ initialBalance: 0, updatedAt: now }).where(eq(accounts.id, iol));
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // NOV 2025
  // ═══════════════════════════════════════════════════════════════════════════

  // Ingresos
  await tx({ type: "income", date: "2025-11-05", toAccountId: aleARS, amountTo: 820000, currencyTo: "ARS", sourceId: S["Sueldo Alejandra"], note: "Sueldo nov 25", tags: ["salario"] });
  await tx({ type: "income", date: "2025-11-14", toAccountId: deelUSD, amountTo: 1450, currencyTo: "USD", sourceId: S["Banco RD"], note: "Pago Deel nov", tags: ["salario"] });
  await tx({ type: "income", date: "2025-11-20", toAccountId: deelUSD, amountTo: 280, currencyTo: "USD", sourceId: S["Trabajo 2"], note: "Trabajo freelance" });

  // Cambio USD→ARS
  await tx({ type: "exchange", date: "2025-11-15", fromAccountId: deelUSD, toAccountId: bancoARS, amountFrom: 300, amountTo: 318000, currencyFrom: "USD", currencyTo: "ARS", exchangeRate: 1060, note: "Cueva nov" });

  // Gastos fijos
  await tx({ type: "expense", date: "2025-11-01", fromAccountId: bancoARS, amountFrom: 480000, currencyFrom: "ARS", categoryId: C["Alquiler"], note: "Alquiler nov", tags: ["fijo"] });
  await tx({ type: "expense", date: "2025-11-05", fromAccountId: bancoARS, amountFrom: 48000, currencyFrom: "ARS", categoryId: C["Expensas"], note: "Expensas nov", tags: ["fijo"] });
  await tx({ type: "expense", date: "2025-11-10", fromAccountId: bancoARS, amountFrom: 16500, currencyFrom: "ARS", categoryId: C["Servicios"], note: "Edesur nov" });
  await tx({ type: "expense", date: "2025-11-10", fromAccountId: bancoARS, amountFrom: 9200, currencyFrom: "ARS", categoryId: C["Servicios"], note: "Fibertel nov", tags: ["fijo"] });
  await tx({ type: "expense", date: "2025-11-05", fromAccountId: bancoARS, amountFrom: 22000, currencyFrom: "ARS", categoryId: C["Deportes"], note: "Cuota gym nov", tags: ["fijo"] });
  await tx({ type: "expense", date: "2025-11-08", fromAccountId: bancoARS, amountFrom: 8500, currencyFrom: "ARS", categoryId: C["Streaming"], note: "Netflix + Spotify" });

  // Gastos variables
  await tx({ type: "expense", date: "2025-11-03", fromAccountId: bancoARS, amountFrom: 38000, currencyFrom: "ARS", categoryId: C["Supermercado"], note: "Coto", tags: ["supermercado"] });
  await tx({ type: "expense", date: "2025-11-14", fromAccountId: bancoARS, amountFrom: 42000, currencyFrom: "ARS", categoryId: C["Supermercado"], note: "Coto", tags: ["supermercado"] });
  await tx({ type: "expense", date: "2025-11-26", fromAccountId: bancoARS, amountFrom: 25000, currencyFrom: "ARS", categoryId: C["Supermercado"], note: "Dia" });
  await tx({ type: "expense", date: "2025-11-08", fromAccountId: bancoARS, amountFrom: 11000, currencyFrom: "ARS", categoryId: C["Delivery"], note: "Pedido sushi" });
  await tx({ type: "expense", date: "2025-11-22", fromAccountId: bancoARS, amountFrom: 11000, currencyFrom: "ARS", categoryId: C["Delivery"], note: "Pizza" });
  await tx({ type: "expense", date: "2025-11-16", fromAccountId: bancoARS, amountFrom: 28000, currencyFrom: "ARS", categoryId: C["Restaurantes"], note: "Aniversario", tags: ["especial"] });
  await tx({ type: "expense", date: "2025-11-23", fromAccountId: bancoARS, amountFrom: 27000, currencyFrom: "ARS", categoryId: C["Restaurantes"], note: "Cena amigos" });
  await tx({ type: "expense", date: "2025-11-07", fromAccountId: bancoARS, amountFrom: 18000, currencyFrom: "ARS", categoryId: C["Deportes"], note: "Pádel x4", tags: ["deporte"] });
  await tx({ type: "expense", date: "2025-11-21", fromAccountId: bancoARS, amountFrom: 17000, currencyFrom: "ARS", categoryId: C["Deportes"], note: "Pádel x4", tags: ["deporte"] });
  await tx({ type: "expense", date: "2025-11-12", fromAccountId: bancoARS, amountFrom: 12000, currencyFrom: "ARS", categoryId: C["Salud"], note: "Meds" });
  await tx({ type: "expense", date: "2025-11-18", fromAccountId: efectivoARS, amountFrom: 8500, currencyFrom: "ARS", categoryId: C["Transporte"], note: "Uber semana" });
  await tx({ type: "expense", date: "2025-11-25", fromAccountId: efectivoARS, amountFrom: 9500, currencyFrom: "ARS", categoryId: C["Transporte"], note: "Uber semana" });
  await tx({ type: "expense", date: "2025-11-29", fromAccountId: bancoARS, amountFrom: 45000, currencyFrom: "ARS", categoryId: C["Entretenimiento"], note: "Cumpleaños amigo", tags: ["salida"] });
  await tx({ type: "expense", date: "2025-11-09", fromAccountId: bancoARS, amountFrom: 9500, currencyFrom: "ARS", categoryId: C["Salud"], note: "OSDE nov", tags: ["fijo"] });

  // Depósito inicial al broker (fondea compra SPY)
  await tx({ type: "transfer", date: "2025-11-15", fromAccountId: deelUSD, toAccountId: broker, amountFrom: 2200, amountTo: 2200, currencyFrom: "USD", currencyTo: "USD", note: "Depósito broker · inicio cartera SPY", tags: ["inversion"] });

  // ═══════════════════════════════════════════════════════════════════════════
  // DIC 2025
  // ═══════════════════════════════════════════════════════════════════════════

  await tx({ type: "income", date: "2025-12-05", toAccountId: aleARS, amountTo: 855000, currencyTo: "ARS", sourceId: S["Sueldo Alejandra"], note: "Sueldo dic 25 + SAC", tags: ["salario"] });
  await tx({ type: "income", date: "2025-12-13", toAccountId: deelUSD, amountTo: 1450, currencyTo: "USD", sourceId: S["Banco RD"], note: "Pago Deel dic", tags: ["salario"] });

  await tx({ type: "exchange", date: "2025-12-16", fromAccountId: deelUSD, toAccountId: bancoARS, amountFrom: 350, amountTo: 380100, currencyFrom: "USD", currencyTo: "ARS", exchangeRate: 1086, note: "Cueva dic" });

  // Gastos fijos dic
  await tx({ type: "expense", date: "2025-12-01", fromAccountId: bancoARS, amountFrom: 495000, currencyFrom: "ARS", categoryId: C["Alquiler"], note: "Alquiler dic", tags: ["fijo"] });
  await tx({ type: "expense", date: "2025-12-05", fromAccountId: bancoARS, amountFrom: 50000, currencyFrom: "ARS", categoryId: C["Expensas"], note: "Expensas dic", tags: ["fijo"] });
  await tx({ type: "expense", date: "2025-12-10", fromAccountId: bancoARS, amountFrom: 22000, currencyFrom: "ARS", categoryId: C["Servicios"], note: "Edesur dic (verano)" });
  await tx({ type: "expense", date: "2025-12-10", fromAccountId: bancoARS, amountFrom: 9200, currencyFrom: "ARS", categoryId: C["Servicios"], note: "Fibertel dic", tags: ["fijo"] });
  await tx({ type: "expense", date: "2025-12-05", fromAccountId: bancoARS, amountFrom: 22000, currencyFrom: "ARS", categoryId: C["Deportes"], note: "Cuota gym dic", tags: ["fijo"] });
  await tx({ type: "expense", date: "2025-12-08", fromAccountId: bancoARS, amountFrom: 13500, currencyFrom: "ARS", categoryId: C["Streaming"], note: "Netflix + Spotify + Disney+" });
  await tx({ type: "expense", date: "2025-12-09", fromAccountId: bancoARS, amountFrom: 9500, currencyFrom: "ARS", categoryId: C["Salud"], note: "OSDE dic", tags: ["fijo"] });

  // Gastos dic (más gastos por fin de año)
  await tx({ type: "expense", date: "2025-12-02", fromAccountId: bancoARS, amountFrom: 42000, currencyFrom: "ARS", categoryId: C["Supermercado"], note: "Coto", tags: ["supermercado"] });
  await tx({ type: "expense", date: "2025-12-12", fromAccountId: bancoARS, amountFrom: 38000, currencyFrom: "ARS", categoryId: C["Supermercado"], note: "Coto navidad", tags: ["supermercado", "navidad"] });
  await tx({ type: "expense", date: "2025-12-20", fromAccountId: bancoARS, amountFrom: 45000, currencyFrom: "ARS", categoryId: C["Supermercado"], note: "Jumbo año nuevo", tags: ["supermercado"] });
  await tx({ type: "expense", date: "2025-12-28", fromAccountId: bancoARS, amountFrom: 20000, currencyFrom: "ARS", categoryId: C["Supermercado"], note: "Dia" });
  await tx({ type: "expense", date: "2025-12-06", fromAccountId: bancoARS, amountFrom: 13000, currencyFrom: "ARS", categoryId: C["Delivery"], note: "Empanadas" });
  await tx({ type: "expense", date: "2025-12-15", fromAccountId: bancoARS, amountFrom: 16000, currencyFrom: "ARS", categoryId: C["Delivery"], note: "Pizza + helado" });
  await tx({ type: "expense", date: "2025-12-27", fromAccountId: bancoARS, amountFrom: 9000, currencyFrom: "ARS", categoryId: C["Delivery"], note: "Delivery" });
  await tx({ type: "expense", date: "2025-12-14", fromAccountId: bancoARS, amountFrom: 38000, currencyFrom: "ARS", categoryId: C["Restaurantes"], note: "Cena navidad familia", tags: ["especial", "navidad"] });
  await tx({ type: "expense", date: "2025-12-24", fromAccountId: bancoARS, amountFrom: 32000, currencyFrom: "ARS", categoryId: C["Restaurantes"], note: "Cena noche buena", tags: ["navidad"] });
  await tx({ type: "expense", date: "2025-12-31", fromAccountId: bancoARS, amountFrom: 25000, currencyFrom: "ARS", categoryId: C["Restaurantes"], note: "Año nuevo", tags: ["especial"] });
  await tx({ type: "expense", date: "2025-12-07", fromAccountId: bancoARS, amountFrom: 18000, currencyFrom: "ARS", categoryId: C["Deportes"], note: "Pádel x4", tags: ["deporte"] });
  await tx({ type: "expense", date: "2025-12-21", fromAccountId: bancoARS, amountFrom: 17000, currencyFrom: "ARS", categoryId: C["Deportes"], note: "Pádel x4", tags: ["deporte"] });
  await tx({ type: "expense", date: "2025-12-08", fromAccountId: bancoARS, amountFrom: 8500, currencyFrom: "ARS", categoryId: C["Salud"], note: "Protector solar + meds" });
  await tx({ type: "expense", date: "2025-12-18", fromAccountId: efectivoARS, amountFrom: 9500, currencyFrom: "ARS", categoryId: C["Transporte"], note: "Uber semana" });
  await tx({ type: "expense", date: "2025-12-28", fromAccountId: efectivoARS, amountFrom: 11000, currencyFrom: "ARS", categoryId: C["Transporte"], note: "Uber fin de año" });
  await tx({ type: "expense", date: "2025-12-19", fromAccountId: bancoARS, amountFrom: 65000, currencyFrom: "ARS", categoryId: C["Entretenimiento"], note: "Regalos navidad", tags: ["navidad", "regalo"] });
  await tx({ type: "expense", date: "2025-12-27", fromAccountId: bancoARS, amountFrom: 55000, currencyFrom: "ARS", categoryId: C["Entretenimiento"], note: "Regalos año nuevo", tags: ["especial"] });

  // Depósito broker diciembre (fondea compra AAPL + QQQ)
  await tx({ type: "transfer", date: "2025-12-08", fromAccountId: deelUSD, toAccountId: broker, amountFrom: 2200, amountTo: 2200, currencyFrom: "USD", currencyTo: "USD", note: "Depósito broker · AAPL + QQQ", tags: ["inversion"] });

  // ═══════════════════════════════════════════════════════════════════════════
  // ENE 2026
  // ═══════════════════════════════════════════════════════════════════════════

  await tx({ type: "income", date: "2026-01-06", toAccountId: aleARS, amountTo: 860000, currencyTo: "ARS", sourceId: S["Sueldo Alejandra"], note: "Sueldo ene 26", tags: ["salario"] });
  await tx({ type: "income", date: "2026-01-14", toAccountId: deelUSD, amountTo: 1450, currencyTo: "USD", sourceId: S["Banco RD"], note: "Pago Deel ene", tags: ["salario"] });
  await tx({ type: "income", date: "2026-01-22", toAccountId: deelUSD, amountTo: 350, currencyTo: "USD", sourceId: S["Trabajo 2"], note: "Proyecto freelance ene" });

  await tx({ type: "exchange", date: "2026-01-17", fromAccountId: deelUSD, toAccountId: bancoARS, amountFrom: 400, amountTo: 452000, currencyFrom: "USD", currencyTo: "ARS", exchangeRate: 1130, note: "Cueva ene" });

  await tx({ type: "expense", date: "2026-01-01", fromAccountId: bancoARS, amountFrom: 495000, currencyFrom: "ARS", categoryId: C["Alquiler"], note: "Alquiler ene", tags: ["fijo"] });
  await tx({ type: "expense", date: "2026-01-05", fromAccountId: bancoARS, amountFrom: 52000, currencyFrom: "ARS", categoryId: C["Expensas"], note: "Expensas ene", tags: ["fijo"] });
  await tx({ type: "expense", date: "2026-01-10", fromAccountId: bancoARS, amountFrom: 28000, currencyFrom: "ARS", categoryId: C["Servicios"], note: "Edesur ene (AC)" });
  await tx({ type: "expense", date: "2026-01-10", fromAccountId: bancoARS, amountFrom: 9200, currencyFrom: "ARS", categoryId: C["Servicios"], note: "Fibertel ene", tags: ["fijo"] });
  await tx({ type: "expense", date: "2026-01-05", fromAccountId: bancoARS, amountFrom: 22000, currencyFrom: "ARS", categoryId: C["Deportes"], note: "Cuota gym ene", tags: ["fijo"] });
  await tx({ type: "expense", date: "2026-01-08", fromAccountId: bancoARS, amountFrom: 14500, currencyFrom: "ARS", categoryId: C["Streaming"], note: "Netflix + Spotify + Disney+" });
  await tx({ type: "expense", date: "2026-01-09", fromAccountId: bancoARS, amountFrom: 10500, currencyFrom: "ARS", categoryId: C["Salud"], note: "OSDE ene", tags: ["fijo"] });

  await tx({ type: "expense", date: "2026-01-03", fromAccountId: bancoARS, amountFrom: 35000, currencyFrom: "ARS", categoryId: C["Supermercado"], note: "Coto", tags: ["supermercado"] });
  await tx({ type: "expense", date: "2026-01-15", fromAccountId: bancoARS, amountFrom: 38000, currencyFrom: "ARS", categoryId: C["Supermercado"], note: "Coto", tags: ["supermercado"] });
  await tx({ type: "expense", date: "2026-01-27", fromAccountId: bancoARS, amountFrom: 25000, currencyFrom: "ARS", categoryId: C["Supermercado"], note: "Dia" });
  await tx({ type: "expense", date: "2026-01-09", fromAccountId: bancoARS, amountFrom: 9000, currencyFrom: "ARS", categoryId: C["Delivery"], note: "Burger" });
  await tx({ type: "expense", date: "2026-01-20", fromAccountId: bancoARS, amountFrom: 9000, currencyFrom: "ARS", categoryId: C["Delivery"], note: "Pizza" });
  await tx({ type: "expense", date: "2026-01-12", fromAccountId: bancoARS, amountFrom: 22000, currencyFrom: "ARS", categoryId: C["Restaurantes"], note: "Almuerzo trabajo" });
  await tx({ type: "expense", date: "2026-01-25", fromAccountId: bancoARS, amountFrom: 20000, currencyFrom: "ARS", categoryId: C["Restaurantes"], note: "Cena pareja" });
  await tx({ type: "expense", date: "2026-01-04", fromAccountId: bancoARS, amountFrom: 20000, currencyFrom: "ARS", categoryId: C["Deportes"], note: "Pádel x4", tags: ["deporte"] });
  await tx({ type: "expense", date: "2026-01-18", fromAccountId: bancoARS, amountFrom: 20000, currencyFrom: "ARS", categoryId: C["Deportes"], note: "Pádel x4", tags: ["deporte"] });
  await tx({ type: "expense", date: "2026-01-13", fromAccountId: bancoARS, amountFrom: 18000, currencyFrom: "ARS", categoryId: C["Salud"], note: "Antihistamínicos + vitaminas" });
  await tx({ type: "expense", date: "2026-01-20", fromAccountId: bancoARS, amountFrom: 45000, currencyFrom: "ARS", categoryId: C["Salud"], note: "Consulta gastro + análisis" });
  await tx({ type: "expense", date: "2026-01-11", fromAccountId: efectivoARS, amountFrom: 11000, currencyFrom: "ARS", categoryId: C["Transporte"], note: "Uber semana" });
  await tx({ type: "expense", date: "2026-01-25", fromAccountId: efectivoARS, amountFrom: 11000, currencyFrom: "ARS", categoryId: C["Transporte"], note: "Uber semana" });
  await tx({ type: "expense", date: "2026-01-18", fromAccountId: bancoARS, amountFrom: 32000, currencyFrom: "ARS", categoryId: C["Entretenimiento"], note: "Cine + restaurant" });

  // Transfer a Alejandra para gastos compartidos
  await tx({ type: "transfer", date: "2026-01-10", fromAccountId: bancoARS, toAccountId: aleARS, amountFrom: 150000, amountTo: 150000, currencyFrom: "ARS", currencyTo: "ARS", note: "Gastos compartidos ene" });

  // Depósito broker enero (fondea compra BTC)
  await tx({ type: "transfer", date: "2026-01-12", fromAccountId: deelUSD, toAccountId: broker, amountFrom: 2050, amountTo: 2050, currencyFrom: "USD", currencyTo: "USD", note: "Depósito broker · Bitcoin", tags: ["inversion"] });

  // ═══════════════════════════════════════════════════════════════════════════
  // FEB 2026
  // ═══════════════════════════════════════════════════════════════════════════

  await tx({ type: "income", date: "2026-02-05", toAccountId: aleARS, amountTo: 890000, currencyTo: "ARS", sourceId: S["Sueldo Alejandra"], note: "Sueldo feb 26", tags: ["salario"] });
  await tx({ type: "income", date: "2026-02-13", toAccountId: deelUSD, amountTo: 1680, currencyTo: "USD", sourceId: S["Banco RD"], note: "Pago Deel feb — aumento", tags: ["salario"] });
  await tx({ type: "income", date: "2026-02-24", toAccountId: deelUSD, amountTo: 280, currencyTo: "USD", sourceId: S["Trabajo 2"], note: "Proyecto freelance feb" });

  await tx({ type: "exchange", date: "2026-02-18", fromAccountId: deelUSD, toAccountId: bancoARS, amountFrom: 300, amountTo: 357000, currencyFrom: "USD", currencyTo: "ARS", exchangeRate: 1190, note: "Cueva feb" });

  await tx({ type: "expense", date: "2026-02-01", fromAccountId: bancoARS, amountFrom: 510000, currencyFrom: "ARS", categoryId: C["Alquiler"], note: "Alquiler feb", tags: ["fijo"] });
  await tx({ type: "expense", date: "2026-02-05", fromAccountId: bancoARS, amountFrom: 53000, currencyFrom: "ARS", categoryId: C["Expensas"], note: "Expensas feb", tags: ["fijo"] });
  await tx({ type: "expense", date: "2026-02-10", fromAccountId: bancoARS, amountFrom: 25000, currencyFrom: "ARS", categoryId: C["Servicios"], note: "Edesur feb" });
  await tx({ type: "expense", date: "2026-02-10", fromAccountId: bancoARS, amountFrom: 9200, currencyFrom: "ARS", categoryId: C["Servicios"], note: "Fibertel feb", tags: ["fijo"] });
  await tx({ type: "expense", date: "2026-02-05", fromAccountId: bancoARS, amountFrom: 25000, currencyFrom: "ARS", categoryId: C["Deportes"], note: "Cuota gym feb", tags: ["fijo"] });
  await tx({ type: "expense", date: "2026-02-08", fromAccountId: bancoARS, amountFrom: 14500, currencyFrom: "ARS", categoryId: C["Streaming"], note: "Netflix + Spotify + Disney+" });
  await tx({ type: "expense", date: "2026-02-09", fromAccountId: bancoARS, amountFrom: 10500, currencyFrom: "ARS", categoryId: C["Salud"], note: "OSDE feb", tags: ["fijo"] });

  await tx({ type: "expense", date: "2026-02-03", fromAccountId: bancoARS, amountFrom: 42000, currencyFrom: "ARS", categoryId: C["Supermercado"], note: "Coto", tags: ["supermercado"] });
  await tx({ type: "expense", date: "2026-02-16", fromAccountId: bancoARS, amountFrom: 40000, currencyFrom: "ARS", categoryId: C["Supermercado"], note: "Coto", tags: ["supermercado"] });
  await tx({ type: "expense", date: "2026-02-27", fromAccountId: bancoARS, amountFrom: 30000, currencyFrom: "ARS", categoryId: C["Supermercado"], note: "Dia" });
  await tx({ type: "expense", date: "2026-02-07", fromAccountId: bancoARS, amountFrom: 12000, currencyFrom: "ARS", categoryId: C["Delivery"], note: "Sushi" });
  await tx({ type: "expense", date: "2026-02-21", fromAccountId: bancoARS, amountFrom: 13000, currencyFrom: "ARS", categoryId: C["Delivery"], note: "Burger" });
  await tx({ type: "expense", date: "2026-02-14", fromAccountId: bancoARS, amountFrom: 38000, currencyFrom: "ARS", categoryId: C["Restaurantes"], note: "San Valentín", tags: ["especial"] });
  await tx({ type: "expense", date: "2026-02-22", fromAccountId: bancoARS, amountFrom: 30000, currencyFrom: "ARS", categoryId: C["Restaurantes"], note: "Cena amigos" });
  await tx({ type: "expense", date: "2026-02-06", fromAccountId: bancoARS, amountFrom: 22000, currencyFrom: "ARS", categoryId: C["Deportes"], note: "Pádel x4", tags: ["deporte"] });
  await tx({ type: "expense", date: "2026-02-20", fromAccountId: bancoARS, amountFrom: 20000, currencyFrom: "ARS", categoryId: C["Deportes"], note: "Pádel x4", tags: ["deporte"] });
  await tx({ type: "expense", date: "2026-02-11", fromAccountId: bancoARS, amountFrom: 9500, currencyFrom: "ARS", categoryId: C["Salud"], note: "Vitaminas" });
  await tx({ type: "expense", date: "2026-02-14", fromAccountId: efectivoARS, amountFrom: 10000, currencyFrom: "ARS", categoryId: C["Transporte"], note: "Uber semana" });
  await tx({ type: "expense", date: "2026-02-26", fromAccountId: efectivoARS, amountFrom: 10000, currencyFrom: "ARS", categoryId: C["Transporte"], note: "Uber semana" });
  await tx({ type: "expense", date: "2026-02-28", fromAccountId: bancoARS, amountFrom: 58000, currencyFrom: "ARS", categoryId: C["Entretenimiento"], note: "Carnaval + salida", tags: ["salida"] });

  // Depósito broker febrero (fondea DCA SPY)
  await tx({ type: "transfer", date: "2026-02-03", fromAccountId: wiseUSD, toAccountId: broker, amountFrom: 1250, amountTo: 1250, currencyFrom: "USD", currencyTo: "USD", note: "Depósito broker · SPY DCA", tags: ["inversion"] });

  // ═══════════════════════════════════════════════════════════════════════════
  // MAR 2026
  // ═══════════════════════════════════════════════════════════════════════════

  await tx({ type: "income", date: "2026-03-05", toAccountId: aleARS, amountTo: 910000, currencyTo: "ARS", sourceId: S["Sueldo Alejandra"], note: "Sueldo mar 26", tags: ["salario"] });
  await tx({ type: "income", date: "2026-03-14", toAccountId: deelUSD, amountTo: 1680, currencyTo: "USD", sourceId: S["Banco RD"], note: "Pago Deel mar", tags: ["salario"] });

  await tx({ type: "exchange", date: "2026-03-17", fromAccountId: deelUSD, toAccountId: bancoARS, amountFrom: 350, amountTo: 441750, currencyFrom: "USD", currencyTo: "ARS", exchangeRate: 1262, note: "Cueva mar" });

  await tx({ type: "expense", date: "2026-03-01", fromAccountId: bancoARS, amountFrom: 520000, currencyFrom: "ARS", categoryId: C["Alquiler"], note: "Alquiler mar", tags: ["fijo"] });
  await tx({ type: "expense", date: "2026-03-05", fromAccountId: bancoARS, amountFrom: 55000, currencyFrom: "ARS", categoryId: C["Expensas"], note: "Expensas mar", tags: ["fijo"] });
  await tx({ type: "expense", date: "2026-03-10", fromAccountId: bancoARS, amountFrom: 18000, currencyFrom: "ARS", categoryId: C["Servicios"], note: "Edesur mar" });
  await tx({ type: "expense", date: "2026-03-10", fromAccountId: bancoARS, amountFrom: 9500, currencyFrom: "ARS", categoryId: C["Servicios"], note: "Fibertel mar", tags: ["fijo"] });
  await tx({ type: "expense", date: "2026-03-05", fromAccountId: bancoARS, amountFrom: 28000, currencyFrom: "ARS", categoryId: C["Deportes"], note: "Cuota gym mar", tags: ["fijo"] });
  await tx({ type: "expense", date: "2026-03-08", fromAccountId: bancoARS, amountFrom: 15500, currencyFrom: "ARS", categoryId: C["Streaming"], note: "Netflix + Spotify" });
  await tx({ type: "expense", date: "2026-03-09", fromAccountId: bancoARS, amountFrom: 11000, currencyFrom: "ARS", categoryId: C["Salud"], note: "OSDE mar", tags: ["fijo"] });

  await tx({ type: "expense", date: "2026-03-03", fromAccountId: bancoARS, amountFrom: 48000, currencyFrom: "ARS", categoryId: C["Supermercado"], note: "Coto", tags: ["supermercado"] });
  await tx({ type: "expense", date: "2026-03-15", fromAccountId: bancoARS, amountFrom: 45000, currencyFrom: "ARS", categoryId: C["Supermercado"], note: "Coto", tags: ["supermercado"] });
  await tx({ type: "expense", date: "2026-03-27", fromAccountId: bancoARS, amountFrom: 32000, currencyFrom: "ARS", categoryId: C["Supermercado"], note: "Dia" });
  await tx({ type: "expense", date: "2026-03-08", fromAccountId: bancoARS, amountFrom: 13000, currencyFrom: "ARS", categoryId: C["Delivery"], note: "Sushi" });
  await tx({ type: "expense", date: "2026-03-24", fromAccountId: bancoARS, amountFrom: 15000, currencyFrom: "ARS", categoryId: C["Delivery"], note: "Empanadas + bebida" });
  await tx({ type: "expense", date: "2026-03-19", fromAccountId: bancoARS, amountFrom: 38000, currencyFrom: "ARS", categoryId: C["Restaurantes"], note: "Cena romántica" });
  await tx({ type: "expense", date: "2026-03-28", fromAccountId: bancoARS, amountFrom: 34000, currencyFrom: "ARS", categoryId: C["Restaurantes"], note: "Almuerzo familia" });
  await tx({ type: "expense", date: "2026-03-07", fromAccountId: bancoARS, amountFrom: 24000, currencyFrom: "ARS", categoryId: C["Deportes"], note: "Pádel x4", tags: ["deporte"] });
  await tx({ type: "expense", date: "2026-03-21", fromAccountId: bancoARS, amountFrom: 21000, currencyFrom: "ARS", categoryId: C["Deportes"], note: "Pádel x4", tags: ["deporte"] });
  await tx({ type: "expense", date: "2026-03-12", fromAccountId: bancoARS, amountFrom: 11000, currencyFrom: "ARS", categoryId: C["Salud"], note: "Alergia primavera" });
  await tx({ type: "expense", date: "2026-03-16", fromAccountId: efectivoARS, amountFrom: 12000, currencyFrom: "ARS", categoryId: C["Transporte"], note: "Uber semana" });
  await tx({ type: "expense", date: "2026-03-29", fromAccountId: efectivoARS, amountFrom: 12000, currencyFrom: "ARS", categoryId: C["Transporte"], note: "Uber semana" });
  await tx({ type: "expense", date: "2026-03-22", fromAccountId: bancoARS, amountFrom: 62000, currencyFrom: "ARS", categoryId: C["Entretenimiento"], note: "Cumpleaños Ale + teatro", tags: ["especial", "salida"] });

  // Depósito broker marzo (fondea promedio AAPL)
  await tx({ type: "transfer", date: "2026-03-10", fromAccountId: deelUSD, toAccountId: broker, amountFrom: 700, amountTo: 700, currencyFrom: "USD", currencyTo: "USD", note: "Depósito broker · AAPL promedio", tags: ["inversion"] });

  // ═══════════════════════════════════════════════════════════════════════════
  // ABR 2026
  // ═══════════════════════════════════════════════════════════════════════════

  await tx({ type: "income", date: "2026-04-05", toAccountId: aleARS, amountTo: 940000, currencyTo: "ARS", sourceId: S["Sueldo Alejandra"], note: "Sueldo abr 26", tags: ["salario"] });
  await tx({ type: "income", date: "2026-04-14", toAccountId: deelUSD, amountTo: 1680, currencyTo: "USD", sourceId: S["Banco RD"], note: "Pago Deel abr", tags: ["salario"] });
  await tx({ type: "income", date: "2026-04-20", toAccountId: deelUSD, amountTo: 400, currencyTo: "USD", sourceId: S["Trabajo 2"], note: "Proyecto freelance abr" });

  await tx({ type: "exchange", date: "2026-04-16", fromAccountId: deelUSD, toAccountId: bancoARS, amountFrom: 300, amountTo: 408000, currencyFrom: "USD", currencyTo: "ARS", exchangeRate: 1360, note: "Cueva abr" });

  await tx({ type: "expense", date: "2026-04-01", fromAccountId: bancoARS, amountFrom: 535000, currencyFrom: "ARS", categoryId: C["Alquiler"], note: "Alquiler abr", tags: ["fijo"] });
  await tx({ type: "expense", date: "2026-04-05", fromAccountId: bancoARS, amountFrom: 57000, currencyFrom: "ARS", categoryId: C["Expensas"], note: "Expensas abr", tags: ["fijo"] });
  await tx({ type: "expense", date: "2026-04-10", fromAccountId: bancoARS, amountFrom: 19500, currencyFrom: "ARS", categoryId: C["Servicios"], note: "Edesur abr" });
  await tx({ type: "expense", date: "2026-04-10", fromAccountId: bancoARS, amountFrom: 9500, currencyFrom: "ARS", categoryId: C["Servicios"], note: "Fibertel abr", tags: ["fijo"] });
  await tx({ type: "expense", date: "2026-04-05", fromAccountId: bancoARS, amountFrom: 28000, currencyFrom: "ARS", categoryId: C["Deportes"], note: "Cuota gym abr", tags: ["fijo"] });
  await tx({ type: "expense", date: "2026-04-08", fromAccountId: bancoARS, amountFrom: 15500, currencyFrom: "ARS", categoryId: C["Streaming"], note: "Netflix + Spotify" });
  await tx({ type: "expense", date: "2026-04-09", fromAccountId: bancoARS, amountFrom: 11500, currencyFrom: "ARS", categoryId: C["Salud"], note: "OSDE abr", tags: ["fijo"] });

  await tx({ type: "expense", date: "2026-04-04", fromAccountId: bancoARS, amountFrom: 50000, currencyFrom: "ARS", categoryId: C["Supermercado"], note: "Coto", tags: ["supermercado"] });
  await tx({ type: "expense", date: "2026-04-16", fromAccountId: bancoARS, amountFrom: 52000, currencyFrom: "ARS", categoryId: C["Supermercado"], note: "Jumbo", tags: ["supermercado"] });
  await tx({ type: "expense", date: "2026-04-28", fromAccountId: bancoARS, amountFrom: 36000, currencyFrom: "ARS", categoryId: C["Supermercado"], note: "Coto" });
  await tx({ type: "expense", date: "2026-04-07", fromAccountId: bancoARS, amountFrom: 15000, currencyFrom: "ARS", categoryId: C["Delivery"], note: "Sushi" });
  await tx({ type: "expense", date: "2026-04-22", fromAccountId: bancoARS, amountFrom: 17000, currencyFrom: "ARS", categoryId: C["Delivery"], note: "Pizza night" });
  await tx({ type: "expense", date: "2026-04-11", fromAccountId: bancoARS, amountFrom: 42000, currencyFrom: "ARS", categoryId: C["Restaurantes"], note: "Cumpleaños Daniel", tags: ["especial"] });
  await tx({ type: "expense", date: "2026-04-19", fromAccountId: bancoARS, amountFrom: 20000, currencyFrom: "ARS", categoryId: C["Restaurantes"], note: "Almuerzo trabajo" });
  await tx({ type: "expense", date: "2026-04-27", fromAccountId: bancoARS, amountFrom: 16000, currencyFrom: "ARS", categoryId: C["Restaurantes"], note: "Cena domingo" });
  await tx({ type: "expense", date: "2026-04-05", fromAccountId: bancoARS, amountFrom: 25000, currencyFrom: "ARS", categoryId: C["Deportes"], note: "Pádel x4", tags: ["deporte"] });
  await tx({ type: "expense", date: "2026-04-19", fromAccountId: bancoARS, amountFrom: 23000, currencyFrom: "ARS", categoryId: C["Deportes"], note: "Pádel x4", tags: ["deporte"] });
  await tx({ type: "expense", date: "2026-04-13", fromAccountId: bancoARS, amountFrom: 14000, currencyFrom: "ARS", categoryId: C["Salud"], note: "Alergia otoño" });
  await tx({ type: "expense", date: "2026-04-15", fromAccountId: efectivoARS, amountFrom: 13000, currencyFrom: "ARS", categoryId: C["Transporte"], note: "Uber semana" });
  await tx({ type: "expense", date: "2026-04-29", fromAccountId: efectivoARS, amountFrom: 13000, currencyFrom: "ARS", categoryId: C["Transporte"], note: "Uber semana" });
  await tx({ type: "expense", date: "2026-04-25", fromAccountId: bancoARS, amountFrom: 68000, currencyFrom: "ARS", categoryId: C["Entretenimiento"], note: "Escapada fin de semana", tags: ["viaje", "salida"] });

  // Transfer gastos compartidos
  await tx({ type: "transfer", date: "2026-04-10", fromAccountId: bancoARS, toAccountId: aleARS, amountFrom: 180000, amountTo: 180000, currencyFrom: "ARS", currencyTo: "ARS", note: "Gastos compartidos abr" });

  // Depósito broker abril (fondea QQQ adicional)
  await tx({ type: "transfer", date: "2026-04-05", fromAccountId: wiseUSD, toAccountId: broker, amountFrom: 530, amountTo: 530, currencyFrom: "USD", currencyTo: "USD", note: "Depósito broker · QQQ", tags: ["inversion"] });

  // Depósito broker mayo (fondea DCA SPY + AAPL)
  await tx({ type: "transfer", date: "2026-05-05", fromAccountId: deelUSD, toAccountId: broker, amountFrom: 1580, amountTo: 1580, currencyFrom: "USD", currencyTo: "USD", note: "Depósito broker · DCA mayo SPY + AAPL", tags: ["inversion"] });

  // ═══════════════════════════════════════════════════════════════════════════
  // MAY 2026 (parcial hasta hoy, 16 may)
  // ═══════════════════════════════════════════════════════════════════════════

  await tx({ type: "income", date: "2026-05-05", toAccountId: aleARS, amountTo: 960000, currencyTo: "ARS", sourceId: S["Sueldo Alejandra"], note: "Sueldo may 26", tags: ["salario"] });
  await tx({ type: "income", date: "2026-05-14", toAccountId: deelUSD, amountTo: 1680, currencyTo: "USD", sourceId: S["Banco RD"], note: "Pago Deel may", tags: ["salario"] });

  await tx({ type: "exchange", date: "2026-05-15", fromAccountId: deelUSD, toAccountId: bancoARS, amountFrom: 200, amountTo: 286000, currencyFrom: "USD", currencyTo: "ARS", exchangeRate: 1430, note: "Cueva may" });

  await tx({ type: "expense", date: "2026-05-01", fromAccountId: bancoARS, amountFrom: 550000, currencyFrom: "ARS", categoryId: C["Alquiler"], note: "Alquiler may", tags: ["fijo"] });
  await tx({ type: "expense", date: "2026-05-05", fromAccountId: bancoARS, amountFrom: 59000, currencyFrom: "ARS", categoryId: C["Expensas"], note: "Expensas may", tags: ["fijo"] });
  await tx({ type: "expense", date: "2026-05-10", fromAccountId: bancoARS, amountFrom: 17500, currencyFrom: "ARS", categoryId: C["Servicios"], note: "Edesur may" });
  await tx({ type: "expense", date: "2026-05-10", fromAccountId: bancoARS, amountFrom: 10000, currencyFrom: "ARS", categoryId: C["Servicios"], note: "Fibertel may", tags: ["fijo"] });
  await tx({ type: "expense", date: "2026-05-05", fromAccountId: bancoARS, amountFrom: 30000, currencyFrom: "ARS", categoryId: C["Deportes"], note: "Cuota gym may", tags: ["fijo"] });
  await tx({ type: "expense", date: "2026-05-08", fromAccountId: bancoARS, amountFrom: 16000, currencyFrom: "ARS", categoryId: C["Streaming"], note: "Netflix + Spotify" });
  await tx({ type: "expense", date: "2026-05-09", fromAccountId: bancoARS, amountFrom: 12000, currencyFrom: "ARS", categoryId: C["Salud"], note: "OSDE may", tags: ["fijo"] });

  await tx({ type: "expense", date: "2026-05-03", fromAccountId: bancoARS, amountFrom: 55000, currencyFrom: "ARS", categoryId: C["Supermercado"], note: "Coto", tags: ["supermercado"] });
  await tx({ type: "expense", date: "2026-05-12", fromAccountId: bancoARS, amountFrom: 52000, currencyFrom: "ARS", categoryId: C["Supermercado"], note: "Coto + Mercado Libre", tags: ["supermercado"] });
  await tx({ type: "expense", date: "2026-05-07", fromAccountId: bancoARS, amountFrom: 14000, currencyFrom: "ARS", categoryId: C["Delivery"], note: "Sushi" });
  await tx({ type: "expense", date: "2026-05-13", fromAccountId: bancoARS, amountFrom: 32000, currencyFrom: "ARS", categoryId: C["Restaurantes"], note: "Día de la madre", tags: ["especial"] });
  await tx({ type: "expense", date: "2026-05-06", fromAccountId: bancoARS, amountFrom: 26000, currencyFrom: "ARS", categoryId: C["Deportes"], note: "Pádel x4", tags: ["deporte"] });
  await tx({ type: "expense", date: "2026-05-11", fromAccountId: efectivoARS, amountFrom: 14000, currencyFrom: "ARS", categoryId: C["Transporte"], note: "Uber semana" });
  await tx({ type: "expense", date: "2026-05-04", fromAccountId: bancoARS, amountFrom: 13000, currencyFrom: "ARS", categoryId: C["Salud"], note: "Vitaminas + alergia" });

  // ═══════════════════════════════════════════════════════════════════════════
  // BILLETERA CRYPTO (multi-activo: USDT / USDC / ARS)
  // ═══════════════════════════════════════════════════════════════════════════
  if (cryptoWallet) {
    // NOV 2025 — Depósito ARS inicial + compra USDT vía P2P
    await tx({ type: "transfer",  date: "2025-11-10", fromAccountId: bancoARS, toAccountId: cryptoWallet, amountFrom: 108000, amountTo: 108000, currencyFrom: "ARS", currencyTo: "ARS", note: "ARS a billetera crypto", tags: ["crypto"] });
    await tx({ type: "income",    date: "2025-11-11", toAccountId: cryptoWallet, amountTo: 100, currencyTo: "USDT", note: "Compra P2P USDT (nov)", tags: ["crypto", "p2p"] });

    // DIC 2025 — Ingreso USDC (staking / P2P)
    await tx({ type: "income",    date: "2025-12-03", toAccountId: cryptoWallet, amountTo: 150, currencyTo: "USDC", note: "P2P venta USDC", tags: ["crypto", "p2p"] });
    await tx({ type: "income",    date: "2025-12-18", toAccountId: cryptoWallet, amountTo: 80,  currencyTo: "USDT", note: "Staking rewards USDT dic", tags: ["crypto"] });

    // ENE 2026 — Depósito ARS + compra USDT
    await tx({ type: "transfer",  date: "2026-01-08", fromAccountId: bancoARS, toAccountId: cryptoWallet, amountFrom: 150000, amountTo: 150000, currencyFrom: "ARS", currencyTo: "ARS", note: "ARS para comprar USDT", tags: ["crypto"] });
    await tx({ type: "income",    date: "2026-01-09", toAccountId: cryptoWallet, amountTo: 120, currencyTo: "USDT", note: "Compra P2P USDT (ene)", tags: ["crypto", "p2p"] });
    await tx({ type: "expense",   date: "2026-01-25", fromAccountId: cryptoWallet, amountFrom: 45, currencyFrom: "USDT", categoryId: C["Servicios"], note: "Servidor VPS (USDT)", tags: ["crypto"] });

    // FEB 2026 — Ingreso USDC + gasto USDT
    await tx({ type: "income",    date: "2026-02-12", toAccountId: cryptoWallet, amountTo: 200, currencyTo: "USDC", note: "P2P USDC — proyecto freelance", tags: ["crypto", "p2p"] });
    await tx({ type: "income",    date: "2026-02-20", toAccountId: cryptoWallet, amountTo: 60,  currencyTo: "USDT", note: "Staking rewards USDT feb", tags: ["crypto"] });

    // MAR 2026 — Compra USDT más grande + gasto ARS en crypto wallet
    await tx({ type: "transfer",  date: "2026-03-05", fromAccountId: bancoARS, toAccountId: cryptoWallet, amountFrom: 200000, amountTo: 200000, currencyFrom: "ARS", currencyTo: "ARS", note: "ARS → billetera crypto (mar)", tags: ["crypto"] });
    await tx({ type: "income",    date: "2026-03-06", toAccountId: cryptoWallet, amountTo: 150, currencyTo: "USDT", note: "Compra P2P USDT (mar)", tags: ["crypto", "p2p"] });
    await tx({ type: "expense",   date: "2026-03-20", fromAccountId: cryptoWallet, amountFrom: 30, currencyFrom: "USDC", categoryId: C["Servicios"], note: "Dominio + hosting anual (USDC)", tags: ["crypto"] });

    // ABR 2026 — Ingreso USDT + expense ARS
    await tx({ type: "income",    date: "2026-04-10", toAccountId: cryptoWallet, amountTo: 100, currencyTo: "USDT", note: "P2P venta USDT (abr)", tags: ["crypto", "p2p"] });
    await tx({ type: "income",    date: "2026-04-22", toAccountId: cryptoWallet, amountTo: 55,  currencyTo: "USDT", note: "Staking rewards USDT abr", tags: ["crypto"] });
    await tx({ type: "expense",   date: "2026-04-28", fromAccountId: cryptoWallet, amountFrom: 85000, currencyFrom: "ARS", categoryId: C["Entretenimiento"], note: "Compra Steam + App Store (ARS crypto)", tags: ["crypto"] });

    // MAY 2026 — Ingreso USDC reciente
    await tx({ type: "income",    date: "2026-05-08", toAccountId: cryptoWallet, amountTo: 120, currencyTo: "USDC", note: "Cobro freelance USDC (may)", tags: ["crypto", "p2p"] });
    await tx({ type: "income",    date: "2026-05-14", toAccountId: cryptoWallet, amountTo: 45,  currencyTo: "USDT", note: "Staking rewards USDT may", tags: ["crypto"] });
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // DEUDAS
  // ═══════════════════════════════════════════════════════════════════════════

  // 1. Préstamo personal Santander — 12 cuotas, 6 pagadas
  const debtSantanderId = generateId();
  await trx.insert(debts).values({
    id: debtSantanderId,
    name: "Préstamo Santander",
    type: "personal_loan",
    status: "active",
    owner: "Daniel",
    currency: "ARS",
    originalAmount: 800000,
    currentBalance: 350000,
    interestRate: 68,
    installmentsTotal: 12,
    installmentsPaid: 6,
    installmentAmount: 72000,
    startDate: "2025-11-01",
    endDate: "2026-10-01",
    nextDueDate: "2026-06-01",
    linkedAccountId: bancoARS,
    lender: "Banco Santander",
    notes: "Préstamo para fondo de emergencia",
    createdAt: now,
    updatedAt: now,
  } as any);

  const debtSantanderPayments = [
    { date: "2025-11-01", amount: 72000, installment: 1 },
    { date: "2025-12-01", amount: 72000, installment: 2 },
    { date: "2026-01-01", amount: 72000, installment: 3 },
    { date: "2026-02-01", amount: 72000, installment: 4 },
    { date: "2026-03-01", amount: 72000, installment: 5 },
    { date: "2026-04-01", amount: 72000, installment: 6 },
  ];
  for (const p of debtSantanderPayments) {
    await trx.insert(debtPayments).values({
      id: generateId(),
      debtId: debtSantanderId,
      date: p.date,
      amount: p.amount,
      installmentNumber: p.installment,
      createdAt: now,
    } as any);
  }

  // 2. Cuotas celular — MP, 6 cuotas, 3 pagadas
  const debtCelularId = generateId();
  await trx.insert(debts).values({
    id: debtCelularId,
    name: "Celular iPhone 16 — MP",
    type: "mp_loan",
    status: "active",
    owner: "Daniel",
    currency: "ARS",
    originalAmount: 180000,
    currentBalance: 90000,
    installmentsTotal: 6,
    installmentsPaid: 3,
    installmentAmount: 30000,
    startDate: "2026-02-01",
    endDate: "2026-07-01",
    nextDueDate: "2026-06-01",
    lender: "Mercado Pago",
    notes: "iPhone 16 en 6 cuotas sin interés",
    createdAt: now,
    updatedAt: now,
  } as any);

  const debtCelularPayments = [
    { date: "2026-02-01", amount: 30000, installment: 1 },
    { date: "2026-03-01", amount: 30000, installment: 2 },
    { date: "2026-04-01", amount: 30000, installment: 3 },
  ];
  for (const p of debtCelularPayments) {
    await trx.insert(debtPayments).values({
      id: generateId(),
      debtId: debtCelularId,
      date: p.date,
      amount: p.amount,
      installmentNumber: p.installment,
      createdAt: now,
    } as any);
  }

  // 3. Deuda familiar USD
  const debtFamiliaId = generateId();
  await trx.insert(debts).values({
    id: debtFamiliaId,
    name: "Préstamo familiar",
    type: "family_loan",
    status: "active",
    owner: "Shared",
    currency: "USD",
    originalAmount: 2000,
    currentBalance: 1500,
    startDate: "2025-09-01",
    lender: "Familia Giménez",
    notes: "Préstamo para refacciones del depto",
    createdAt: now,
    updatedAt: now,
  } as any);

  await trx.insert(debtPayments).values({
    id: generateId(),
    debtId: debtFamiliaId,
    date: "2026-01-15",
    amount: 500,
    note: "Primer pago parcial",
    createdAt: now,
  } as any);

  // 4. Resumen Visa Santander
  const debtVisaId = generateId();
  await trx.insert(debts).values({
    id: debtVisaId,
    name: "Resumen Visa mayo",
    type: "credit_card_statement",
    status: "active",
    owner: "Daniel",
    currency: "ARS",
    originalAmount: 320000,
    currentBalance: 320000,
    startDate: "2026-04-10",
    endDate: "2026-05-10",
    nextDueDate: "2026-06-05",
    lender: "Banco Santander",
    notes: "Vence 5 de junio",
    createdAt: now,
    updatedAt: now,
  } as any);

  // ═══════════════════════════════════════════════════════════════════════════
  // OBJETIVOS (GOALS)
  // ═══════════════════════════════════════════════════════════════════════════

  // 1. Viaje a Europa 2027
  const goalViajeId = generateId();
  await trx.insert(goals).values({
    id: goalViajeId,
    name: "Viaje a Europa",
    type: "viaje",
    status: "in_progress",
    owner: "Shared",
    currency: "USD",
    targetAmount: 6000,
    currentAmount: 1800,
    deadline: "2027-06-01",
    icon: "✈️",
    color: "#3B82F6",
    notes: "2-3 semanas por Europa en verano 2027",
    createdAt: now,
    updatedAt: now,
  } as any);

  const goalViajeContribs = [
    { date: "2025-11-30", amount: 200, note: "Ahorro nov" },
    { date: "2025-12-31", amount: 150, note: "Ahorro dic (mes caro)" },
    { date: "2026-01-31", amount: 300, note: "Ahorro ene (extra trabajo 2)" },
    { date: "2026-02-28", amount: 250, note: "Ahorro feb" },
    { date: "2026-03-31", amount: 400, note: "Ahorro mar (buen mes)" },
    { date: "2026-04-30", amount: 500, note: "Ahorro abr" },
  ];
  for (const c of goalViajeContribs) {
    await trx.insert(goalContributions).values({
      id: generateId(),
      goalId: goalViajeId,
      date: c.date,
      amount: c.amount,
      note: c.note,
      createdAt: now,
    } as any);
  }

  // 2. Fondo de emergencia
  const goalEmergenciaId = generateId();
  await trx.insert(goals).values({
    id: goalEmergenciaId,
    name: "Fondo de emergencia",
    type: "emergencia",
    status: "in_progress",
    owner: "Shared",
    currency: "USD",
    targetAmount: 4000,
    currentAmount: 3100,
    deadline: "2026-12-01",
    icon: "🛡️",
    color: "#00C897",
    notes: "6 meses de gastos básicos en USD",
    createdAt: now,
    updatedAt: now,
  } as any);

  const goalEmergenciaContribs = [
    { date: "2025-11-30", amount: 300, note: "Ahorro nov" },
    { date: "2025-12-31", amount: 200, note: "Ahorro dic" },
    { date: "2026-01-31", amount: 400, note: "Ahorro ene" },
    { date: "2026-02-28", amount: 450, note: "Ahorro feb" },
    { date: "2026-03-31", amount: 500, note: "Ahorro mar" },
    { date: "2026-04-30", amount: 550, note: "Ahorro abr (casi llegamos)" },
    { date: "2026-05-10", amount: 700, note: "Ahorro may — aporte extra" },
  ];
  for (const c of goalEmergenciaContribs) {
    await trx.insert(goalContributions).values({
      id: generateId(),
      goalId: goalEmergenciaId,
      date: c.date,
      amount: c.amount,
      note: c.note,
      createdAt: now,
    } as any);
  }

  // 3. Auto
  const goalAutoId = generateId();
  await trx.insert(goals).values({
    id: goalAutoId,
    name: "Auto nuevo",
    type: "auto",
    status: "in_progress",
    owner: "Daniel",
    currency: "ARS",
    targetAmount: 20000000,
    currentAmount: 3800000,
    deadline: "2028-01-01",
    icon: "🚗",
    color: "#F59E0B",
    notes: "0km, patentado. Plan ahorro en ARS",
    createdAt: now,
    updatedAt: now,
  } as any);

  const goalAutoContribs = [
    { date: "2025-11-30", amount: 400000, note: "Ahorro nov" },
    { date: "2025-12-31", amount: 500000, note: "Ahorro dic + SAC" },
    { date: "2026-01-31", amount: 600000, note: "Ahorro ene" },
    { date: "2026-02-28", amount: 700000, note: "Ahorro feb" },
    { date: "2026-03-31", amount: 800000, note: "Ahorro mar" },
    { date: "2026-04-30", amount: 800000, note: "Ahorro abr" },
  ];
  for (const c of goalAutoContribs) {
    await trx.insert(goalContributions).values({
      id: generateId(),
      goalId: goalAutoId,
      date: c.date,
      amount: c.amount,
      note: c.note,
      createdAt: now,
    } as any);
  }

  // 4. Notebook nueva
  const goalNotebookId = generateId();
  await trx.insert(goals).values({
    id: goalNotebookId,
    name: "Macbook Pro M4",
    type: "compra",
    status: "in_progress",
    owner: "Daniel",
    currency: "ARS",
    targetAmount: 3500000,
    currentAmount: 1400000,
    deadline: "2026-09-01",
    icon: "💻",
    color: "#8B5CF6",
    notes: "Para reemplazar la actual que ya está lenta",
    createdAt: now,
    updatedAt: now,
  } as any);

  const goalNotebookContribs = [
    { date: "2025-12-31", amount: 200000, note: "Ahorro dic" },
    { date: "2026-01-31", amount: 250000, note: "Ahorro ene" },
    { date: "2026-02-28", amount: 300000, note: "Ahorro feb" },
    { date: "2026-03-31", amount: 300000, note: "Ahorro mar" },
    { date: "2026-04-30", amount: 350000, note: "Ahorro abr" },
  ];
  for (const c of goalNotebookContribs) {
    await trx.insert(goalContributions).values({
      id: generateId(),
      goalId: goalNotebookId,
      date: c.date,
      amount: c.amount,
      note: c.note,
      createdAt: now,
    } as any);
  }

  // ── Inversiones (broker account) ─────────────────────────────────────────
  if (broker) {
    // Instrumentos
    const iSPY = generateId();
    const iAAPL = generateId();
    const iQQQ = generateId();
    const iBTC = generateId();

    await trx.insert(investmentInstruments).values([
      { id: iSPY,  ticker: "SPY",     name: "SPDR S&P 500 ETF Trust", shortName: "SPY",  market: "NYSE",   type: "etf",    currency: "USD", lastPrice: 589.40,   lastPriceDate: "2026-05-17", createdAt: now },
      { id: iAAPL, ticker: "AAPL",    name: "Apple Inc.",              shortName: "AAPL", market: "NASDAQ", type: "stock",  currency: "USD", lastPrice: 196.80,   lastPriceDate: "2026-05-17", createdAt: now },
      { id: iQQQ,  ticker: "QQQ",     name: "Invesco QQQ Trust",       shortName: "QQQ",  market: "NASDAQ", type: "etf",    currency: "USD", lastPrice: 483.20,   lastPriceDate: "2026-05-17", createdAt: now },
      { id: iBTC,  ticker: "BTC-USD", name: "Bitcoin USD",             shortName: "BTC",  market: "CRYPTO", type: "crypto", currency: "USD", lastPrice: 104200.00, lastPriceDate: "2026-05-17", createdAt: now },
    ] as any);

    // Lotes de compra (cronológicos — 6 meses)
    const lots = [
      // Nov 2025 — primera compra SPY
      { id: generateId(), accountId: broker, instrumentId: iSPY,  date: "2025-11-20", quantity: 3,    pricePerUnit: 583.20,  currency: "USD", commission: 3.00, commissionType: "flat", note: "Inicio cartera" },
      // Dic 2025 — AAPL + QQQ
      { id: generateId(), accountId: broker, instrumentId: iAAPL, date: "2025-12-10", quantity: 5,    pricePerUnit: 227.40,  currency: "USD", commission: 2.50, commissionType: "flat", note: null },
      { id: generateId(), accountId: broker, instrumentId: iQQQ,  date: "2025-12-20", quantity: 2,    pricePerUnit: 502.80,  currency: "USD", commission: 2.50, commissionType: "flat", note: null },
      // Ene 2026 — Bitcoin
      { id: generateId(), accountId: broker, instrumentId: iBTC,  date: "2026-01-15", quantity: 0.02, pricePerUnit: 97500.00, currency: "USD", commission: 4.00, commissionType: "flat", note: "Crypto diversificación" },
      // Feb 2026 — DCA SPY
      { id: generateId(), accountId: broker, instrumentId: iSPY,  date: "2026-02-05", quantity: 2,    pricePerUnit: 591.60,  currency: "USD", commission: 2.00, commissionType: "flat", note: "DCA mensual" },
      // Mar 2026 — AAPL baja, compro más
      { id: generateId(), accountId: broker, instrumentId: iAAPL, date: "2026-03-12", quantity: 3,    pricePerUnit: 215.80,  currency: "USD", commission: 1.50, commissionType: "flat", note: "Promedio a la baja" },
      // Abr 2026 — QQQ adicional
      { id: generateId(), accountId: broker, instrumentId: iQQQ,  date: "2026-04-08", quantity: 1,    pricePerUnit: 478.20,  currency: "USD", commission: 1.00, commissionType: "flat", note: null },
      // May 2026 — DCA mayo (mes actual)
      { id: generateId(), accountId: broker, instrumentId: iSPY,  date: "2026-05-06", quantity: 2,    pricePerUnit: 586.90,  currency: "USD", commission: 2.00, commissionType: "flat", note: "DCA mayo" },
      { id: generateId(), accountId: broker, instrumentId: iAAPL, date: "2026-05-12", quantity: 2,    pricePerUnit: 194.50,  currency: "USD", commission: 1.50, commissionType: "flat", note: "Compra dip AAPL" },
    ];
    for (const lot of lots) {
      await trx.insert(investmentLots).values({ ...lot, transactionId: null, createdAt: now } as any);
    }
  }

  // ── IOL: broker de acciones argentinas (ARS) ──────────────────────────────
  if (iol) {
    // Instrumentos argentinos
    const iGGAL = generateId();
    const iYPF  = generateId();
    const iMELI = generateId();
    const iPAMP = generateId();

    await trx.insert(investmentInstruments).values([
      { id: iGGAL, ticker: "GGAL",    name: "Grupo Financiero Galicia",  shortName: "GGAL",  market: "BCBA",   type: "stock", currency: "ARS", lastPrice: 7820.00,   lastPriceDate: "2026-05-17", createdAt: now },
      { id: iYPF,  ticker: "YPF",     name: "YPF S.A.",                  shortName: "YPF",   market: "BCBA",   type: "stock", currency: "ARS", lastPrice: 23450.00,  lastPriceDate: "2026-05-17", createdAt: now },
      { id: iMELI, ticker: "MELI",    name: "MercadoLibre CEDEAR",       shortName: "MELI",  market: "BCBA",   type: "cedear", currency: "ARS", lastPrice: 103200.00, lastPriceDate: "2026-05-17", createdAt: now },
      { id: iPAMP, ticker: "PAMP",    name: "Pampa Energía",             shortName: "PAMP",  market: "BCBA",   type: "stock", currency: "ARS", lastPrice: 5540.00,   lastPriceDate: "2026-05-17", createdAt: now },
    ] as any);

    // Depósitos a IOL (Ale deposita desde su cuenta)
    await tx({ type: "transfer", date: "2025-11-22", fromAccountId: aleARS, toAccountId: iol, amountFrom: 310000, amountTo: 310000, currencyFrom: "ARS", currencyTo: "ARS", note: "Depósito IOL · apertura GGAL", tags: ["inversion"] });
    await tx({ type: "transfer", date: "2025-12-11", fromAccountId: aleARS, toAccountId: iol, amountFrom: 580000, amountTo: 580000, currencyFrom: "ARS", currencyTo: "ARS", note: "Depósito IOL · YPF + MELI", tags: ["inversion"] });
    await tx({ type: "transfer", date: "2026-01-13", fromAccountId: bancoARS, toAccountId: iol, amountFrom: 490000, amountTo: 490000, currencyFrom: "ARS", currencyTo: "ARS", note: "Depósito IOL · PAMP + GGAL", tags: ["inversion"] });
    await tx({ type: "transfer", date: "2026-02-06", fromAccountId: aleARS, toAccountId: iol, amountFrom: 300000, amountTo: 300000, currencyFrom: "ARS", currencyTo: "ARS", note: "Depósito IOL · DCA GGAL", tags: ["inversion"] });
    await tx({ type: "transfer", date: "2026-03-11", fromAccountId: bancoARS, toAccountId: iol, amountFrom: 430000, amountTo: 430000, currencyFrom: "ARS", currencyTo: "ARS", note: "Depósito IOL · YPF + MELI", tags: ["inversion"] });
    await tx({ type: "transfer", date: "2026-04-07", fromAccountId: aleARS, toAccountId: iol, amountFrom: 310000, amountTo: 310000, currencyFrom: "ARS", currencyTo: "ARS", note: "Depósito IOL · PAMP adicional", tags: ["inversion"] });
    await tx({ type: "transfer", date: "2026-05-07", fromAccountId: aleARS, toAccountId: iol, amountFrom: 550000, amountTo: 550000, currencyFrom: "ARS", currencyTo: "ARS", note: "Depósito IOL · GGAL + YPF mayo", tags: ["inversion"] });

    // Lotes IOL (cronológicos Nov 2025 – May 2026)
    const iolLots = [
      // Nov 2025 — apertura GGAL
      { id: generateId(), accountId: iol, instrumentId: iGGAL, date: "2025-11-25", quantity: 50,  pricePerUnit: 5800.00,  currency: "ARS", commission: 500, commissionType: "flat", note: "Apertura cartera ARS" },
      // Dic 2025 — YPF + MELI
      { id: generateId(), accountId: iol, instrumentId: iYPF,  date: "2025-12-12", quantity: 20,  pricePerUnit: 17200.00, currency: "ARS", commission: 400, commissionType: "flat", note: null },
      { id: generateId(), accountId: iol, instrumentId: iMELI, date: "2025-12-18", quantity: 3,   pricePerUnit: 69800.00, currency: "ARS", commission: 800, commissionType: "flat", note: "CEDEAR MercadoLibre" },
      // Ene 2026 — PAMP + más GGAL
      { id: generateId(), accountId: iol, instrumentId: iPAMP, date: "2026-01-14", quantity: 80,  pricePerUnit: 3100.00,  currency: "ARS", commission: 300, commissionType: "flat", note: "Energía eléctrica bull" },
      { id: generateId(), accountId: iol, instrumentId: iGGAL, date: "2026-01-20", quantity: 35,  pricePerUnit: 6250.00,  currency: "ARS", commission: 350, commissionType: "flat", note: "GGAL sube — DCA" },
      // Feb 2026 — DCA GGAL
      { id: generateId(), accountId: iol, instrumentId: iGGAL, date: "2026-02-07", quantity: 40,  pricePerUnit: 6820.00,  currency: "ARS", commission: 400, commissionType: "flat", note: "DCA mensual" },
      // Mar 2026 — YPF + MELI
      { id: generateId(), accountId: iol, instrumentId: iYPF,  date: "2026-03-12", quantity: 12,  pricePerUnit: 19600.00, currency: "ARS", commission: 300, commissionType: "flat", note: "Rearme YPF" },
      { id: generateId(), accountId: iol, instrumentId: iMELI, date: "2026-03-19", quantity: 2,   pricePerUnit: 84500.00, currency: "ARS", commission: 600, commissionType: "flat", note: null },
      // Abr 2026 — PAMP adicional
      { id: generateId(), accountId: iol, instrumentId: iPAMP, date: "2026-04-08", quantity: 60,  pricePerUnit: 4850.00,  currency: "ARS", commission: 400, commissionType: "flat", note: "Promedio PAMP" },
      // May 2026 — GGAL + YPF (mes actual)
      { id: generateId(), accountId: iol, instrumentId: iGGAL, date: "2026-05-08", quantity: 45,  pricePerUnit: 7480.00,  currency: "ARS", commission: 500, commissionType: "flat", note: "DCA GGAL mayo" },
      { id: generateId(), accountId: iol, instrumentId: iYPF,  date: "2026-05-13", quantity: 10,  pricePerUnit: 22900.00, currency: "ARS", commission: 350, commissionType: "flat", note: "YPF momentum" },
    ];
    for (const lot of iolLots) {
      await trx.insert(investmentLots).values({ ...lot, transactionId: null, createdAt: now } as any);
    }
  }

  // ── Marcador demo ─────────────────────────────────────────────────────────
  await tx({
    type: "balance_adjustment",
    date: "2025-11-01",
    note: DEMO_MARKER,
    fromAccountId: bancoARS,
    amountFrom: 0,
    currencyFrom: "ARS",
  });
  });

}
