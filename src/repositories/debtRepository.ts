import { eq, desc, asc } from "drizzle-orm";
import { db } from "../db/client";
import { debts, debtPayments } from "../db/schema";
import type { Debt, DebtPayment, DebtType, DebtStatus, Owner, Currency } from "../models/types";

function rowToDebt(r: typeof debts.$inferSelect): Debt {
  return {
    id: r.id,
    name: r.name,
    type: r.type as DebtType,
    status: r.status as DebtStatus,
    owner: r.owner as Owner,
    currency: r.currency as Currency,
    originalAmount: r.originalAmount,
    currentBalance: r.currentBalance,
    interestRate: r.interestRate ?? undefined,
    installmentsTotal: r.installmentsTotal ?? undefined,
    installmentsPaid: r.installmentsPaid ?? 0,
    installmentAmount: r.installmentAmount ?? undefined,
    startDate: r.startDate,
    endDate: r.endDate ?? undefined,
    nextDueDate: r.nextDueDate ?? undefined,
    linkedAccountId: r.linkedAccountId ?? undefined,
    lender: r.lender ?? undefined,
    indexType: (r.indexType as any) ?? undefined,
    originalIndexValue: r.originalIndexValue ?? undefined,
    principalInIndexUnits: r.principalInIndexUnits ?? undefined,
    notes: r.notes ?? undefined,
    closingDay: r.closingDay ?? undefined,
    dueDay: r.dueDay ?? undefined,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  };
}

export async function getAllDebts(): Promise<Debt[]> {
  const rows = await db.select().from(debts).orderBy(asc(debts.status), desc(debts.createdAt));
  return rows.map(rowToDebt);
}

export async function getActiveDebts(): Promise<Debt[]> {
  const rows = await db
    .select()
    .from(debts)
    .where(eq(debts.status, "active"))
    .orderBy(asc(debts.nextDueDate));
  return rows.map(rowToDebt);
}

export async function getDebtById(id: string): Promise<Debt | null> {
  const rows = await db.select().from(debts).where(eq(debts.id, id));
  return rows[0] ? rowToDebt(rows[0]) : null;
}

export async function createDebt(data: Omit<Debt, "id" | "createdAt" | "updatedAt">): Promise<Debt> {
  const now = new Date().toISOString();
  const id = `debt_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  const row = {
    id,
    name: data.name,
    type: data.type,
    status: data.status,
    owner: data.owner,
    currency: data.currency,
    originalAmount: data.originalAmount,
    currentBalance: data.currentBalance,
    interestRate: data.interestRate ?? null,
    installmentsTotal: data.installmentsTotal ?? null,
    installmentsPaid: data.installmentsPaid ?? 0,
    installmentAmount: data.installmentAmount ?? null,
    startDate: data.startDate,
    endDate: data.endDate ?? null,
    nextDueDate: data.nextDueDate ?? null,
    linkedAccountId: data.linkedAccountId ?? null,
    lender: data.lender ?? null,
    indexType: data.indexType ?? null,
    originalIndexValue: data.originalIndexValue ?? null,
    principalInIndexUnits: data.principalInIndexUnits ?? null,
    notes: data.notes ?? null,
    closingDay: data.closingDay ?? null,
    dueDay: data.dueDay ?? null,
    createdAt: now,
    updatedAt: now,
  };
  await db.insert(debts).values(row);
  return rowToDebt(row as any);
}

export async function updateDebt(id: string, data: Partial<Omit<Debt, "id" | "createdAt">>): Promise<void> {
  const now = new Date().toISOString();
  await db
    .update(debts)
    .set({ ...data, updatedAt: now } as any)
    .where(eq(debts.id, id));
}

export async function deleteDebt(id: string): Promise<void> {
  await db.delete(debtPayments).where(eq(debtPayments.debtId, id));
  await db.delete(debts).where(eq(debts.id, id));
}

export async function addDebtPayment(
  debtId: string,
  amount: number,
  date: string,
  installmentNumber?: number,
  note?: string,
  transactionId?: string
): Promise<DebtPayment> {
  const now = new Date().toISOString();
  const id = `dpmt_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

  const payment = {
    id,
    debtId,
    date,
    amount,
    installmentNumber: installmentNumber ?? null,
    transactionId: transactionId ?? null,
    note: note ?? null,
    createdAt: now,
  };

  await db.insert(debtPayments).values(payment);

  // Update debt balance and installments paid
  const debt = await getDebtById(debtId);
  if (debt) {
    const newBalance = Math.max(0, debt.currentBalance - amount);
    const newInstallmentsPaid = installmentNumber
      ? Math.max(debt.installmentsPaid, installmentNumber)
      : debt.installmentsPaid + 1;
    const newStatus = newBalance <= 0 ? "paid" : debt.status;
    await updateDebt(debtId, {
      currentBalance: newBalance,
      installmentsPaid: newInstallmentsPaid,
      status: newStatus,
    });
  }

  return {
    id,
    debtId,
    date,
    amount,
    installmentNumber,
    transactionId,
    note,
    createdAt: now,
  };
}

export async function getDebtPayments(debtId: string): Promise<DebtPayment[]> {
  const rows = await db
    .select()
    .from(debtPayments)
    .where(eq(debtPayments.debtId, debtId))
    .orderBy(desc(debtPayments.date));
  return rows.map((r) => ({
    id: r.id,
    debtId: r.debtId,
    date: r.date,
    amount: r.amount,
    installmentNumber: r.installmentNumber ?? undefined,
    transactionId: r.transactionId ?? undefined,
    note: r.note ?? undefined,
    createdAt: r.createdAt,
  }));
}

/** Totales de deuda por moneda */
export async function getDebtTotals(): Promise<{ totalARS: number; totalUSD: number }> {
  const all = await getActiveDebts();
  return {
    totalARS: all.filter((d) => d.currency === "ARS").reduce((s, d) => s + d.currentBalance, 0),
    totalUSD: all.filter((d) => d.currency === "USD").reduce((s, d) => s + d.currentBalance, 0),
  };
}
