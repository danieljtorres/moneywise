import { eq, desc } from "drizzle-orm";
import { db } from "../db/client";
import { accounts } from "../db/schema";
import { Account } from "../models/types";
import { generateId, nowISO } from "../utils/helpers";

const TYPE_ORDER: Record<string, number> = {
  bank: 0,
  wallet: 1,
  cash: 2,
  card: 3,
  other: 4,
  broker: 5,
};

function sortAccounts(list: Account[]): Account[] {
  return list.sort((a, b) => {
    const ta = TYPE_ORDER[a.type] ?? 99;
    const tb = TYPE_ORDER[b.type] ?? 99;
    if (ta !== tb) return ta - tb;
    return a.name.localeCompare(b.name, "es");
  });
}

export async function getAllAccounts(): Promise<Account[]> {
  const rows = await db.select().from(accounts).orderBy(accounts.name);
  return sortAccounts(rows.map(mapRow));
}

export async function getActiveAccounts(): Promise<Account[]> {
  const rows = await db
    .select()
    .from(accounts)
    .where(eq(accounts.isActive, true))
    .orderBy(accounts.name);
  return sortAccounts(rows.map(mapRow));
}

export async function getAccountById(id: string): Promise<Account | null> {
  const rows = await db
    .select()
    .from(accounts)
    .where(eq(accounts.id, id))
    .limit(1);
  return rows.length ? mapRow(rows[0]) : null;
}

export async function createAccount(
  data: Omit<Account, "id" | "createdAt" | "updatedAt">
): Promise<Account> {
  const now = nowISO();
  const account: Account = { ...data, id: generateId(), createdAt: now, updatedAt: now };
  await db.insert(accounts).values({
    ...account,
    isActive: account.isActive ? 1 : 0,
  } as any);
  return account;
}

export async function updateAccount(
  id: string,
  data: Partial<Omit<Account, "id" | "createdAt">>
): Promise<void> {
  await db
    .update(accounts)
    .set({ ...data, updatedAt: nowISO() } as any)
    .where(eq(accounts.id, id));
}

export async function archiveAccount(id: string): Promise<void> {
  await db
    .update(accounts)
    .set({ isActive: false, updatedAt: nowISO() } as any)
    .where(eq(accounts.id, id));
}

export async function deleteAccount(id: string): Promise<void> {
  await db.delete(accounts).where(eq(accounts.id, id));
}

function mapRow(row: typeof accounts.$inferSelect): Account {
  return {
    id: row.id,
    name: row.name,
    owner: row.owner as Account["owner"],
    currency: row.currency as Account["currency"],
    type: row.type as Account["type"],
    initialBalance: row.initialBalance,
    isActive: Boolean(row.isActive),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}
