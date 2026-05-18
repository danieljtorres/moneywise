import { eq, desc, asc } from "drizzle-orm";
import { db } from "../db/client";
import { goals, goalContributions, goalLinkedAccounts } from "../db/schema";
import type { Goal, GoalContribution, GoalType, GoalStatus, Owner, Currency } from "../models/types";
import { generateId, nowISO } from "../utils/helpers";

export interface GoalLinkedAccount {
  id: string;
  goalId: string;
  accountId: string;
  fraction: number;
  createdAt: string;
}

function rowToGoal(r: typeof goals.$inferSelect): Goal {
  return {
    id: r.id,
    name: r.name,
    type: r.type as GoalType,
    status: r.status as GoalStatus,
    owner: r.owner as Owner,
    currency: r.currency as Currency,
    targetAmount: r.targetAmount,
    currentAmount: r.currentAmount,
    deadline: r.deadline ?? undefined,
    linkedAccountId: r.linkedAccountId ?? undefined,
    icon: r.icon ?? undefined,
    color: r.color ?? undefined,
    notes: r.notes ?? undefined,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  };
}

export async function getAllGoals(): Promise<Goal[]> {
  const rows = await db.select().from(goals).orderBy(asc(goals.status), asc(goals.deadline));
  return rows.map(rowToGoal);
}

export async function getActiveGoals(): Promise<Goal[]> {
  const rows = await db
    .select()
    .from(goals)
    .where(eq(goals.status, "in_progress"))
    .orderBy(asc(goals.deadline));
  return rows.map(rowToGoal);
}

export async function getGoalById(id: string): Promise<Goal | null> {
  const rows = await db.select().from(goals).where(eq(goals.id, id));
  return rows[0] ? rowToGoal(rows[0]) : null;
}

export async function createGoal(data: Omit<Goal, "id" | "createdAt" | "updatedAt">): Promise<Goal> {
  const now = new Date().toISOString();
  const id = `goal_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  const row = {
    id,
    name: data.name,
    type: data.type,
    status: data.status,
    owner: data.owner,
    currency: data.currency,
    targetAmount: data.targetAmount,
    currentAmount: data.currentAmount,
    deadline: data.deadline ?? null,
    linkedAccountId: data.linkedAccountId ?? null,
    icon: data.icon ?? null,
    color: data.color ?? null,
    notes: data.notes ?? null,
    createdAt: now,
    updatedAt: now,
  };
  await db.insert(goals).values(row);
  return rowToGoal(row as any);
}

export async function updateGoal(id: string, data: Partial<Omit<Goal, "id" | "createdAt">>): Promise<void> {
  const now = new Date().toISOString();
  await db
    .update(goals)
    .set({ ...data, updatedAt: now } as any)
    .where(eq(goals.id, id));
}

export async function deleteGoal(id: string): Promise<void> {
  await db.delete(goalContributions).where(eq(goalContributions.goalId, id));
  await db.delete(goals).where(eq(goals.id, id));
}

export async function addGoalContribution(
  goalId: string,
  amount: number,
  date: string,
  note?: string,
  transactionId?: string
): Promise<GoalContribution> {
  const now = new Date().toISOString();
  const id = `gcont_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

  const contribution = {
    id,
    goalId,
    date,
    amount,
    transactionId: transactionId ?? null,
    note: note ?? null,
    createdAt: now,
  };

  await db.insert(goalContributions).values(contribution);

  // Update goal current amount
  const goal = await getGoalById(goalId);
  if (goal) {
    const newAmount = goal.currentAmount + amount;
    const newStatus = newAmount >= goal.targetAmount ? "completed" : goal.status;
    await updateGoal(goalId, { currentAmount: newAmount, status: newStatus });
  }

  return {
    id,
    goalId,
    date,
    amount,
    transactionId,
    note,
    createdAt: now,
  };
}

export async function getGoalContributions(goalId: string): Promise<GoalContribution[]> {
  const rows = await db
    .select()
    .from(goalContributions)
    .where(eq(goalContributions.goalId, goalId))
    .orderBy(desc(goalContributions.date));
  return rows.map((r) => ({
    id: r.id,
    goalId: r.goalId,
    date: r.date,
    amount: r.amount,
    transactionId: r.transactionId ?? undefined,
    note: r.note ?? undefined,
    createdAt: r.createdAt,
  }));
}

// ── Goal Linked Accounts ──────────────────────────────────────────────────────

export async function getGoalLinkedAccounts(goalId: string): Promise<GoalLinkedAccount[]> {
  const rows = await db
    .select()
    .from(goalLinkedAccounts)
    .where(eq(goalLinkedAccounts.goalId, goalId));
  return rows.map((r) => ({
    id: r.id,
    goalId: r.goalId,
    accountId: r.accountId,
    fraction: r.fraction,
    createdAt: r.createdAt,
  }));
}

export async function linkAccountToGoal(
  goalId: string,
  accountId: string,
  fraction: number = 1
): Promise<GoalLinkedAccount> {
  const id = generateId();
  const now = nowISO();
  const row = { id, goalId, accountId, fraction, createdAt: now };
  await db.insert(goalLinkedAccounts).values(row as any);
  return row;
}

export async function unlinkAccountFromGoal(id: string): Promise<void> {
  await db.delete(goalLinkedAccounts).where(eq(goalLinkedAccounts.id, id));
}
