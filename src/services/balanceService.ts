import { db } from "../db/client";
import { transactions } from "../db/schema";
import { Account, AccountBalance, Transaction } from "../models/types";
import { getAllAccounts, getActiveAccounts } from "../repositories/accountRepository";
import { getAccountAssets, type AccountAsset } from "../repositories/assetRepository";
import { convertToUSD, convertToARS } from "./assetPriceService";

/**
 * Calculate balance for a specific asset within an account.
 * Uses currency_from / currency_to on transactions to filter by asset.
 */
export async function calculateAssetBalance(
  account: Account,
  ticker: string,
  initialBalance: number
): Promise<number> {
  const all = await db.select().from(transactions);

  let balance = initialBalance;

  for (const tx of all) {
    switch (tx.type) {
      case "income":
        if (tx.toAccountId === account.id && tx.currencyTo === ticker && tx.amountTo != null)
          balance += tx.amountTo;
        break;
      case "expense":
        if (tx.fromAccountId === account.id && tx.currencyFrom === ticker && tx.amountFrom != null)
          balance -= tx.amountFrom;
        break;
      case "transfer":
        if (tx.fromAccountId === account.id && tx.currencyFrom === ticker && tx.amountFrom != null)
          balance -= tx.amountFrom;
        if (tx.toAccountId === account.id && tx.currencyTo === ticker && tx.amountTo != null)
          balance += tx.amountTo;
        break;
      case "exchange":
        if (tx.fromAccountId === account.id && tx.currencyFrom === ticker && tx.amountFrom != null)
          balance -= tx.amountFrom;
        if (tx.toAccountId === account.id && tx.currencyTo === ticker && tx.amountTo != null)
          balance += tx.amountTo;
        break;
      case "balance_adjustment":
        if (tx.toAccountId === account.id && tx.currencyTo === ticker && tx.amountTo != null)
          balance += tx.amountTo;
        break;
    }
  }

  return balance;
}

/**
 * Legacy: calculate balance for the account's primary currency.
 * Kept for backward compat with screens that haven't been updated yet.
 */
export async function calculateBalance(account: Account): Promise<number> {
  const assets = await getAccountAssets(account.id);
  if (assets.length === 0) {
    // Fallback: use account.currency as the only asset with initialBalance
    return calculateAssetBalance(account, account.currency, account.initialBalance);
  }
  // Return balance of the primary asset (first / matching account.currency)
  const primary = assets.find((a) => a.ticker === account.currency) ?? assets[0];
  return calculateAssetBalance(account, primary.ticker, primary.initialBalance);
}

export interface AssetBalanceEntry {
  asset: AccountAsset;
  balance: number;
  balanceUsd: number;
  balanceArs: number;
}

/** Get all asset balances for an account, with USD and ARS conversion. */
export async function getAccountAssetBalances(account: Account): Promise<AssetBalanceEntry[]> {
  const assets = await getAccountAssets(account.id);
  const results: AssetBalanceEntry[] = [];

  for (const asset of assets) {
    const balance = await calculateAssetBalance(account, asset.ticker, asset.initialBalance);
    const balanceUsd = await convertToUSD(balance, asset.ticker);
    const balanceArs = await convertToARS(balance, asset.ticker);
    results.push({ asset, balance, balanceUsd, balanceArs });
  }

  return results;
}

/** Total account value in USD (sum of all assets). */
export async function getAccountTotalUSD(account: Account): Promise<number> {
  const entries = await getAccountAssetBalances(account);
  return entries.reduce((sum, e) => sum + e.balanceUsd, 0);
}

/** Total account value in ARS (sum of all assets). */
export async function getAccountTotalARS(account: Account): Promise<number> {
  const entries = await getAccountAssetBalances(account);
  return entries.reduce((sum, e) => sum + e.balanceArs, 0);
}

export async function getAllBalances(): Promise<AccountBalance[]> {
  const accounts = await getActiveAccounts();
  return Promise.all(
    accounts.map(async (account) => ({
      account,
      balance: await calculateBalance(account),
    }))
  );
}

export async function getAllBalancesIncludingArchived(): Promise<AccountBalance[]> {
  const accounts = await getAllAccounts();
  return Promise.all(
    accounts.map(async (account) => ({
      account,
      balance: await calculateBalance(account),
    }))
  );
}
