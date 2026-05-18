import { eq } from "drizzle-orm";
import { db } from "../db/client";
import { categories } from "../db/schema";
import { Category } from "../models/types";
import { generateId, nowISO } from "../utils/helpers";

export async function getAllCategories(): Promise<Category[]> {
  const rows = await db
    .select()
    .from(categories)
    .where(eq(categories.isArchived, false))
    .orderBy(categories.name);
  return rows.map(mapRow);
}

export async function getAllCategoriesWithArchived(): Promise<Category[]> {
  const rows = await db.select().from(categories).orderBy(categories.name);
  return rows.map(mapRow);
}

export async function getCategoryById(id: string): Promise<Category | null> {
  const rows = await db
    .select()
    .from(categories)
    .where(eq(categories.id, id))
    .limit(1);
  return rows.length ? mapRow(rows[0]) : null;
}

export async function createCategory(
  data: Omit<Category, "id" | "createdAt" | "updatedAt">
): Promise<Category> {
  const now = nowISO();
  const category: Category = { ...data, id: generateId(), createdAt: now, updatedAt: now };
  await db.insert(categories).values(category as any);
  return category;
}

export async function updateCategory(
  id: string,
  data: Partial<Omit<Category, "id" | "createdAt">>
): Promise<void> {
  await db
    .update(categories)
    .set({ ...data, updatedAt: nowISO() } as any)
    .where(eq(categories.id, id));
}

export async function archiveCategory(id: string): Promise<void> {
  await db
    .update(categories)
    .set({ isArchived: true, updatedAt: nowISO() } as any)
    .where(eq(categories.id, id));
}

function mapRow(row: typeof categories.$inferSelect): Category {
  return {
    id: row.id,
    name: row.name,
    type: row.type as Category["type"],
    parentId: row.parentId ?? undefined,
    icon: row.icon ?? undefined,
    color: row.color ?? undefined,
    isFixed: Boolean(row.isFixed),
    isArchived: Boolean(row.isArchived),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}
