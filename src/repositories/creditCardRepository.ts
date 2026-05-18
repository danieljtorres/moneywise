import { eq, desc } from "drizzle-orm";
import { db } from "../db/client";
import { creditCardStatements } from "../db/schema";
import { generateId, nowISO } from "../utils/helpers";

export type CreditCardStatement = {
  id: string;
  debtId: string;
  month: string;           // "YYYY-MM"
  closingDate: string | null;
  dueDate: string | null;
  totalAmount: number;
  minPayment: number | null;
  paidAmount: number;
  paymentStatus: "unpaid" | "partial" | "paid" | "pending";
  pdfName: string | null;
  pdfData: string | null;  // base64
  parsedData: string | null;  // JSON: ParsedStatementData
  notes: string | null;
  createdAt: string;
};

export type NewCreditCardStatement = Omit<CreditCardStatement, "id" | "createdAt" | "paidAmount" | "paymentStatus">;

// ── Queries ──────────────────────────────────────────────────────────────────

export async function getStatementsByDebtId(debtId: string): Promise<CreditCardStatement[]> {
  const rows = await db
    .select()
    .from(creditCardStatements)
    .where(eq(creditCardStatements.debtId, debtId))
    .orderBy(desc(creditCardStatements.month));
  return rows as CreditCardStatement[];
}

export async function getStatementById(id: string): Promise<CreditCardStatement | null> {
  const rows = await db
    .select()
    .from(creditCardStatements)
    .where(eq(creditCardStatements.id, id))
    .limit(1);
  return (rows[0] as CreditCardStatement) ?? null;
}

// ── Mutations ─────────────────────────────────────────────────────────────────

export async function addStatement(data: NewCreditCardStatement): Promise<string> {
  const id = generateId();
  await db.insert(creditCardStatements).values({
    id,
    debtId: data.debtId,
    month: data.month,
    closingDate: data.closingDate ?? null,
    dueDate: data.dueDate ?? null,
    totalAmount: data.totalAmount,
    minPayment: data.minPayment ?? null,
    paidAmount: 0,
    paymentStatus: "unpaid",
    pdfName: data.pdfName ?? null,
    pdfData: data.pdfData ?? null,
    parsedData: data.parsedData ?? null,
    notes: data.notes ?? null,
    createdAt: nowISO(),
  } as any);
  return id;
}

export async function updateStatement(
  id: string,
  data: Partial<Omit<CreditCardStatement, "id" | "debtId" | "createdAt">>
): Promise<void> {
  await db.update(creditCardStatements).set(data as any).where(eq(creditCardStatements.id, id));
}

export async function recordStatementPayment(
  statementId: string,
  amount: number
): Promise<void> {
  const stmt = await getStatementById(statementId);
  if (!stmt) return;
  const newPaid = Math.min(stmt.paidAmount + amount, stmt.totalAmount);
  const status: CreditCardStatement["paymentStatus"] =
    newPaid >= stmt.totalAmount ? "paid" : newPaid > 0 ? "partial" : "unpaid";
  await db
    .update(creditCardStatements)
    .set({ paidAmount: newPaid, paymentStatus: status } as any)
    .where(eq(creditCardStatements.id, statementId));
}

export async function deleteStatement(id: string): Promise<void> {
  await db.delete(creditCardStatements).where(eq(creditCardStatements.id, id));
}
