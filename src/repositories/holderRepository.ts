import { eq, and } from "drizzle-orm";
import { db } from "../db/client";
import { holders, accounts, incomeSources, debts, goals } from "../db/schema";
import { generateId, nowISO } from "../utils/helpers";
import { sql } from "drizzle-orm";

export interface Holder {
  id: string;
  name: string;
  color?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

function mapRow(r: typeof holders.$inferSelect): Holder {
  return {
    id: r.id,
    name: r.name,
    color: r.color ?? undefined,
    isActive: Boolean(r.isActive),
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  };
}

export async function getAllHolders(): Promise<Holder[]> {
  const rows = await db.select().from(holders).orderBy(holders.name);
  return rows.map(mapRow);
}

export async function getActiveHolders(): Promise<Holder[]> {
  const rows = await db
    .select()
    .from(holders)
    .where(eq(holders.isActive, true))
    .orderBy(holders.name);
  return rows.map(mapRow);
}

export async function createHolder(
  data: Omit<Holder, "id" | "createdAt" | "updatedAt">
): Promise<Holder> {
  const now = nowISO();
  const holder: Holder = {
    ...data,
    id: generateId(),
    createdAt: now,
    updatedAt: now,
  };
  await db.insert(holders).values({
    id: holder.id,
    name: holder.name,
    color: holder.color ?? null,
    isActive: holder.isActive,
    createdAt: holder.createdAt,
    updatedAt: holder.updatedAt,
  } as any);
  return holder;
}

export async function updateHolder(
  id: string,
  data: Partial<Omit<Holder, "id" | "createdAt">>
): Promise<void> {
  await db
    .update(holders)
    .set({ ...data, updatedAt: nowISO() } as any)
    .where(eq(holders.id, id));
}

export async function deleteHolder(id: string): Promise<{ ok: boolean; reason?: string }> {
  const holderRows = await db.select().from(holders).where(eq(holders.id, id));
  if (!holderRows.length) return { ok: false, reason: "Titular no encontrado." };
  const holderName = holderRows[0].name;

  // Check usage across owner-bearing tables
  const [accs, srcs, dbs, gls] = await Promise.all([
    db.select().from(accounts).where(eq(accounts.owner, holderName)),
    db.select().from(incomeSources).where(eq(incomeSources.owner, holderName)),
    db.select().from(debts).where(eq(debts.owner, holderName)),
    db.select().from(goals).where(eq(goals.owner, holderName)),
  ]);
  const count = accs.length + srcs.length + dbs.length + gls.length;
  if (count > 0) {
    return { ok: false, reason: `No se puede eliminar: hay ${count} registro(s) asociados a "${holderName}".` };
  }
  await db.delete(holders).where(eq(holders.id, id));
  return { ok: true };
}
