import { db } from "./client";
import {
  accounts,
  debtPayments,
  debts,
  goalContributions,
  goals,
  investmentInstruments,
  investmentLots,
  transactionTags,
  transactions,
} from "./schema";

/**
 * Limpia todos los datos transaccionales (movimientos, deudas, metas, inversiones).
 * Mantiene intactas las cuentas, categorías y fuentes de ingreso.
 */
export async function clearTransactionalData(): Promise<void> {
  await db.delete(transactionTags);
  await db.delete(transactions);
  await db.delete(debtPayments);
  await db.delete(goalContributions);
  await db.delete(debts);
  await db.delete(goals);
  await db.delete(investmentLots);
  await db.delete(investmentInstruments);
}

/**
 * Resetea los saldos de todas las cuentas a 0.
 */
export async function resetAccountBalances(): Promise<void> {
  const now = new Date().toISOString();
  await db.update(accounts).set({ initialBalance: 0, updatedAt: now });
}
