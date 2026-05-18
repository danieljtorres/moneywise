import { eq } from "drizzle-orm";
import { db } from "../db/client";
import { incomeSources } from "../db/schema";
import { IncomeSource } from "../models/types";
import { generateId, nowISO } from "../utils/helpers";

export async function getActiveSources(): Promise<IncomeSource[]> {
  const rows = await db
    .select()
    .from(incomeSources)
    .where(eq(incomeSources.isActive, true))
    .orderBy(incomeSources.name);
  return rows.map(mapRow);
}

export async function getAllSources(): Promise<IncomeSource[]> {
  const rows = await db.select().from(incomeSources).orderBy(incomeSources.name);
  return rows.map(mapRow);
}

export async function createSource(
  data: Omit<IncomeSource, "id" | "createdAt" | "updatedAt">
): Promise<IncomeSource> {
  const now = nowISO();
  const source: IncomeSource = { ...data, id: generateId(), createdAt: now, updatedAt: now };
  await db.insert(incomeSources).values(source as any);
  return source;
}

export async function updateSource(
  id: string,
  data: Partial<Omit<IncomeSource, "id" | "createdAt">>
): Promise<void> {
  await db
    .update(incomeSources)
    .set({ ...data, updatedAt: nowISO() } as any)
    .where(eq(incomeSources.id, id));
}

export async function deleteSource(id: string): Promise<void> {
  await db.delete(incomeSources).where(eq(incomeSources.id, id));
}

function mapRow(row: typeof incomeSources.$inferSelect): IncomeSource {
  return {
    id: row.id,
    name: row.name,
    owner: row.owner as IncomeSource["owner"],
    defaultCurrency: row.defaultCurrency as IncomeSource["defaultCurrency"],
    defaultAccountId: row.defaultAccountId ?? undefined,
    isActive: Boolean(row.isActive),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}
