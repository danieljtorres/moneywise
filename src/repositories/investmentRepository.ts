import { eq, desc, and } from "drizzle-orm";
import { db } from "../db/client";
import { investmentInstruments, investmentLots } from "../db/schema";
import {
  InvestmentInstrument,
  InvestmentLot,
  InvestmentPosition,
  Currency,
} from "../models/types";
import { generateId, nowISO } from "../utils/helpers";

// ─── Instruments ──────────────────────────────────────────────────────────────

export async function getAllInstruments(): Promise<InvestmentInstrument[]> {
  const rows = await db.select().from(investmentInstruments).orderBy(investmentInstruments.ticker);
  return rows.map(mapInstrument);
}

export async function getInstrumentById(id: string): Promise<InvestmentInstrument | null> {
  const rows = await db.select().from(investmentInstruments).where(eq(investmentInstruments.id, id));
  return rows.length ? mapInstrument(rows[0]) : null;
}

export async function getInstrumentByTicker(ticker: string): Promise<InvestmentInstrument | null> {
  const rows = await db.select().from(investmentInstruments).where(eq(investmentInstruments.ticker, ticker));
  return rows.length ? mapInstrument(rows[0]) : null;
}

export async function upsertInstrument(
  data: Omit<InvestmentInstrument, "id" | "createdAt">
): Promise<InvestmentInstrument> {
  const existing = await getInstrumentByTicker(data.ticker);
  if (existing) {
    // Update price cache
    await db
      .update(investmentInstruments)
      .set({
        lastPrice: data.lastPrice ?? existing.lastPrice,
        lastPriceDate: data.lastPriceDate ?? existing.lastPriceDate,
        name: data.name,
        shortName: data.shortName,
      })
      .where(eq(investmentInstruments.id, existing.id));
    return { ...existing, ...data };
  }

  const instrument: InvestmentInstrument = {
    ...data,
    id: generateId(),
    createdAt: nowISO(),
  };
  await db.insert(investmentInstruments).values({
    id: instrument.id,
    ticker: instrument.ticker,
    name: instrument.name,
    shortName: instrument.shortName,
    market: instrument.market,
    type: instrument.type,
    currency: instrument.currency,
    lastPrice: instrument.lastPrice,
    lastPriceDate: instrument.lastPriceDate,
    createdAt: instrument.createdAt,
  } as any);
  return instrument;
}

export async function updateInstrumentPrice(
  id: string,
  price: number
): Promise<void> {
  await db
    .update(investmentInstruments)
    .set({ lastPrice: price, lastPriceDate: nowISO().slice(0, 10) } as any)
    .where(eq(investmentInstruments.id, id));
}

// ─── Lots ─────────────────────────────────────────────────────────────────────

export async function getLotsByAccount(accountId: string): Promise<InvestmentLot[]> {
  const rows = await db
    .select()
    .from(investmentLots)
    .where(eq(investmentLots.accountId, accountId))
    .orderBy(desc(investmentLots.date));
  return rows.map(mapLot);
}

export async function getLotsByInstrument(
  accountId: string,
  instrumentId: string
): Promise<InvestmentLot[]> {
  const rows = await db
    .select()
    .from(investmentLots)
    .where(
      and(
        eq(investmentLots.accountId, accountId),
        eq(investmentLots.instrumentId, instrumentId)
      )
    )
    .orderBy(desc(investmentLots.date));
  return rows.map(mapLot);
}

export async function createLot(
  data: Omit<InvestmentLot, "id" | "createdAt">
): Promise<InvestmentLot> {
  const lot: InvestmentLot = {
    ...data,
    id: generateId(),
    createdAt: nowISO(),
  };
  await db.insert(investmentLots).values({
    id: lot.id,
    accountId: lot.accountId,
    instrumentId: lot.instrumentId,
    date: lot.date,
    quantity: lot.quantity,
    pricePerUnit: lot.pricePerUnit,
    currency: lot.currency,
    commission: lot.commission,
    commissionType: lot.commissionType,
    transactionId: lot.transactionId,
    note: lot.note,
    createdAt: lot.createdAt,
  } as any);
  return lot;
}

export async function deleteLot(id: string): Promise<void> {
  await db.delete(investmentLots).where(eq(investmentLots.id, id));
}

export async function getAllLots(): Promise<InvestmentLot[]> {
  const rows = await db.select().from(investmentLots).orderBy(desc(investmentLots.date));
  return rows.map(mapLot);
}

// ─── Positions (calculated) ───────────────────────────────────────────────────

/**
 * Calcula las posiciones abiertas de una cuenta broker.
 * Agrupa los lotes por instrumento y calcula precio promedio ponderado.
 */
export async function getPositionsByAccount(
  accountId: string
): Promise<InvestmentPosition[]> {
  const lots = await getLotsByAccount(accountId);
  if (!lots.length) return [];

  // Get all unique instrument IDs
  const instrumentIds = [...new Set(lots.map((l) => l.instrumentId))];

  // Fetch instruments
  const instrumentMap = new Map<string, InvestmentInstrument>();
  for (const iid of instrumentIds) {
    const inst = await getInstrumentById(iid);
    if (inst) instrumentMap.set(iid, inst);
  }

  // Group lots by instrument
  const grouped = new Map<string, InvestmentLot[]>();
  for (const lot of lots) {
    if (!grouped.has(lot.instrumentId)) grouped.set(lot.instrumentId, []);
    grouped.get(lot.instrumentId)!.push(lot);
  }

  const positions: InvestmentPosition[] = [];

  for (const [instrumentId, iLots] of grouped.entries()) {
    const instrument = instrumentMap.get(instrumentId);
    if (!instrument) continue;

    // FIFO-style: calculate total quantity and weighted avg cost
    let totalQuantity = 0;
    let totalCostBasis = 0;
    let totalCommissions = 0;

    for (const lot of iLots) {
      totalQuantity += lot.quantity;
      if (lot.quantity > 0) {
        // Buy lot
        const commissionCost =
          lot.commissionType === "percent"
            ? (lot.pricePerUnit * lot.quantity * lot.commission) / 100
            : lot.commission;
        totalCostBasis += lot.pricePerUnit * lot.quantity + commissionCost;
        totalCommissions += commissionCost;
      } else {
        // Sell lot — reduce cost basis proportionally
        const sellRatio = Math.abs(lot.quantity) / (totalQuantity - lot.quantity);
        totalCostBasis -= totalCostBasis * sellRatio;
      }
    }

    if (totalQuantity <= 0) continue; // position fully closed

    const avgCostPrice = totalQuantity > 0 ? totalCostBasis / totalQuantity : 0;
    const currentPrice = instrument.lastPrice;
    const currentValue = currentPrice != null ? currentPrice * totalQuantity : undefined;
    const unrealizedPnL = currentValue != null ? currentValue - totalCostBasis : undefined;
    const unrealizedPnLPct =
      unrealizedPnL != null && totalCostBasis > 0
        ? (unrealizedPnL / totalCostBasis) * 100
        : undefined;

    positions.push({
      instrument,
      lots: iLots,
      totalQuantity,
      avgCostPrice,
      totalCost: totalCostBasis,
      totalCommissions,
      currentPrice,
      currentValue,
      unrealizedPnL,
      unrealizedPnLPct,
    });
  }

  // Sort by current value desc
  return positions.sort(
    (a, b) => (b.currentValue ?? b.totalCost) - (a.currentValue ?? a.totalCost)
  );
}

// ─── Mappers ──────────────────────────────────────────────────────────────────

function mapInstrument(row: any): InvestmentInstrument {
  return {
    id: row.id,
    ticker: row.ticker,
    name: row.name,
    shortName: row.shortName ?? row.short_name ?? row.ticker,
    market: row.market,
    type: row.type,
    currency: row.currency as Currency,
    lastPrice: row.lastPrice ?? row.last_price ?? undefined,
    lastPriceDate: row.lastPriceDate ?? row.last_price_date ?? undefined,
    createdAt: row.createdAt ?? row.created_at,
  };
}

function mapLot(row: any): InvestmentLot {
  return {
    id: row.id,
    accountId: row.accountId ?? row.account_id,
    instrumentId: row.instrumentId ?? row.instrument_id,
    date: row.date,
    quantity: row.quantity,
    pricePerUnit: row.pricePerUnit ?? row.price_per_unit,
    currency: row.currency as Currency,
    commission: row.commission ?? 0,
    commissionType: (row.commissionType ?? row.commission_type ?? "flat") as "flat" | "percent",
    transactionId: row.transactionId ?? row.transaction_id ?? undefined,
    note: row.note ?? undefined,
    createdAt: row.createdAt ?? row.created_at,
  };
}
