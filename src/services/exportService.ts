import * as FileSystem from "expo-file-system";
import * as Sharing from "expo-sharing";
import { getTransactionsByMonth } from "../repositories/transactionRepository";
import { getAccountById } from "../repositories/accountRepository";
import { getCategoryById } from "../repositories/categoryRepository";
import { getAllBalances, calculateBalance } from "./balanceService";
import { getAllAccounts } from "../repositories/accountRepository";
import { TransactionWithDetails } from "../models/types";

export async function buildMonthlyReport(yearMonth: string) {
  const txs = await getTransactionsByMonth(yearMonth);

  const enriched: TransactionWithDetails[] = await Promise.all(
    txs.map(async (tx) => ({
      ...tx,
      fromAccount: tx.fromAccountId
        ? (await getAccountById(tx.fromAccountId)) ?? undefined
        : undefined,
      toAccount: tx.toAccountId
        ? (await getAccountById(tx.toAccountId)) ?? undefined
        : undefined,
      category: tx.categoryId
        ? (await getCategoryById(tx.categoryId)) ?? undefined
        : undefined,
    }))
  );

  return enriched;
}

export async function exportMarkdown(yearMonth: string): Promise<void> {
  const txs = await buildMonthlyReport(yearMonth);
  const allAccounts = await getAllAccounts();

  const incomes = txs.filter((t) => t.type === "income");
  const expenses = txs.filter((t) => t.type === "expense");
  const exchanges = txs.filter((t) => t.type === "exchange");
  const adjustments = txs.filter((t) => t.type === "balance_adjustment");

  const balances = await Promise.all(
    allAccounts.filter((a) => a.isActive).map(async (a) => ({
      account: a,
      balance: await calculateBalance(a),
    }))
  );

  let md = `# Reporte financiero - ${yearMonth}\n\n`;

  md += `## Saldos finales estimados\n\n`;
  md += `| Cuenta | Moneda | Saldo |\n|---|---:|---:|\n`;
  for (const { account, balance } of balances) {
    md += `| ${account.name} | ${account.currency} | ${balance.toLocaleString("es-AR")} |\n`;
  }

  md += `\n## Ingresos\n\n`;
  md += `| Fuente | Cuenta destino | Moneda | Monto |\n|---|---|---:|---:|\n`;
  for (const tx of incomes) {
    md += `| ${tx.source?.name ?? "-"} | ${tx.toAccount?.name ?? "-"} | ${tx.currencyTo ?? "-"} | ${tx.amountTo?.toLocaleString("es-AR") ?? "-"} |\n`;
  }

  md += `\n## Cambios de divisa\n\n`;
  md += `| Fecha | Origen | Destino | Monto origen | Monto recibido | Tasa |\n|---|---|---|---:|---:|---:|\n`;
  for (const tx of exchanges) {
    md += `| ${tx.date} | ${tx.fromAccount?.name ?? "-"} | ${tx.toAccount?.name ?? "-"} | ${tx.amountFrom} ${tx.currencyFrom} | ${tx.amountTo} ${tx.currencyTo} | ${tx.exchangeRate} |\n`;
  }

  md += `\n## Gastos\n\n`;
  md += `| Fecha | Cuenta | Categoría | Monto | Nota |\n|---|---|---|---:|---|\n`;
  for (const tx of expenses) {
    md += `| ${tx.date} | ${tx.fromAccount?.name ?? "-"} | ${tx.category?.name ?? "-"} | ${tx.amountFrom?.toLocaleString("es-AR")} ${tx.currencyFrom} | ${tx.note ?? ""} |\n`;
  }

  if (adjustments.length) {
    md += `\n## Ajustes de saldo\n\n`;
    md += `| Fecha | Cuenta | Diferencia | Motivo |\n|---|---|---:|---|\n`;
    for (const tx of adjustments) {
      md += `| ${tx.date} | ${tx.toAccount?.name ?? "-"} | ${tx.amountTo?.toLocaleString("es-AR")} | ${tx.note ?? ""} |\n`;
    }
  }

  const path = `${FileSystem.documentDirectory}reporte-${yearMonth}.md`;
  await FileSystem.writeAsStringAsync(path, md, {
    encoding: FileSystem.EncodingType.UTF8,
  });
  await Sharing.shareAsync(path);
}

export async function exportJSON(yearMonth: string): Promise<void> {
  const txs = await buildMonthlyReport(yearMonth);
  const json = JSON.stringify({ month: yearMonth, transactions: txs }, null, 2);
  const path = `${FileSystem.documentDirectory}reporte-${yearMonth}.json`;
  await FileSystem.writeAsStringAsync(path, json, {
    encoding: FileSystem.EncodingType.UTF8,
  });
  await Sharing.shareAsync(path);
}
