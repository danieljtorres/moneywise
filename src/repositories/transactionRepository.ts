import { eq, and, desc } from "drizzle-orm";
import { db } from "../db/client";
import { transactions, transactionTags } from "../db/schema";
import { Transaction } from "../models/types";
import { generateId, nowISO } from "../utils/helpers";

export async function getAllTransactions(): Promise<Transaction[]> {
  const rows = await db
    .select()
    .from(transactions)
    .orderBy(desc(transactions.date));
  return Promise.all(rows.map(enrichWithTags));
}

export async function getTransactionsByMonth(
  yearMonth: string // "YYYY-MM"
): Promise<Transaction[]> {
  const rows = await db
    .select()
    .from(transactions)
    .where(
      // SQLite: date starts with "YYYY-MM"
      eq(
        db.run.bind(db) as any,
        yearMonth
      )
    )
    .orderBy(desc(transactions.date));
  // Filter in JS since drizzle sqlite doesn't have startsWith out of the box
  const allRows = await db
    .select()
    .from(transactions)
    .orderBy(desc(transactions.date));
  const filtered = allRows.filter((r) => r.date.startsWith(yearMonth));
  return Promise.all(filtered.map(async (r) => enrichWithTags(r)));
}

export async function getTransactionsByAccount(
  accountId: string
): Promise<Transaction[]> {
  const allRows = await db
    .select()
    .from(transactions)
    .orderBy(desc(transactions.date));
  const filtered = allRows.filter(
    (r) => r.fromAccountId === accountId || r.toAccountId === accountId
  );
  return Promise.all(filtered.map(async (r) => enrichWithTags(r)));
}

export async function getTransactionById(
  id: string
): Promise<Transaction | null> {
  const rows = await db
    .select()
    .from(transactions)
    .where(eq(transactions.id, id))
    .limit(1);
  if (!rows.length) return null;
  return enrichWithTags(rows[0]);
}

export async function createTransaction(
  data: Omit<Transaction, "id" | "createdAt" | "updatedAt">
): Promise<Transaction> {
  const now = nowISO();
  const tx: Transaction = {
    ...data,
    id: generateId(),
    createdAt: now,
    updatedAt: now,
  };
  const { tags, ...rest } = tx;
  await db.insert(transactions).values(rest as any);
  if (tags && tags.length) {
    await db.insert(transactionTags).values(
      tags.map((tag) => ({ transactionId: tx.id, tag }))
    );
  }
  return tx;
}

export async function updateTransaction(
  id: string,
  data: Partial<Omit<Transaction, "id" | "createdAt">>
): Promise<void> {
  const { tags, ...rest } = data;
  await db
    .update(transactions)
    .set({ ...rest, updatedAt: nowISO() } as any)
    .where(eq(transactions.id, id));
  if (tags !== undefined) {
    await db
      .delete(transactionTags)
      .where(eq(transactionTags.transactionId, id));
    if (tags.length) {
      await db.insert(transactionTags).values(
        tags.map((tag) => ({ transactionId: id, tag }))
      );
    }
  }
}

export async function deleteTransaction(id: string): Promise<void> {
  await db
    .delete(transactionTags)
    .where(eq(transactionTags.transactionId, id));
  await db.delete(transactions).where(eq(transactions.id, id));
}

async function enrichWithTags(
  row: typeof transactions.$inferSelect
): Promise<Transaction> {
  const tags = await db
    .select()
    .from(transactionTags)
    .where(eq(transactionTags.transactionId, row.id));
  return {
    id: row.id,
    type: row.type as Transaction["type"],
    date: row.date,
    fromAccountId: row.fromAccountId ?? undefined,
    toAccountId: row.toAccountId ?? undefined,
    amountFrom: row.amountFrom ?? undefined,
    amountTo: row.amountTo ?? undefined,
    currencyFrom: row.currencyFrom as Transaction["currencyFrom"],
    currencyTo: row.currencyTo as Transaction["currencyTo"],
    exchangeRate: row.exchangeRate ?? undefined,
    categoryId: row.categoryId ?? undefined,
    sourceId: row.sourceId ?? undefined,
    note: row.note ?? undefined,
    tags: tags.map((t) => t.tag),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}
