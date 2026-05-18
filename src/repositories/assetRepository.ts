/**
 * assetRepository.ts
 * CRUD for supported_assets and account_assets tables.
 */

import { db } from "../db/client";
import { sql } from "drizzle-orm";
import { generateId, nowISO } from "../utils/helpers";

export type AssetType = "fiat" | "stablecoin" | "crypto";

export interface SupportedAsset {
  ticker: string;
  name: string;
  type: AssetType;
  coingeckoId?: string;
  decimals: number;
  symbol?: string;
  flagEmoji?: string;
  isUserTracked: boolean;
  priceUsd?: number;
  priceArs?: number;
  priceUpdatedAt?: string;
}

export interface AccountAsset {
  id: string;
  accountId: string;
  ticker: string;
  initialBalance: number;
  createdAt: string;
  // Joined from supported_assets:
  name?: string;
  type?: AssetType;
  symbol?: string;
  decimals?: number;
  priceUsd?: number;
  priceArs?: number;
}

// ── Supported Assets ──────────────────────────────────────────────────────────

export async function getAllSupportedAssets(): Promise<SupportedAsset[]> {
  const rows = await db.all<any>(
    sql`SELECT * FROM supported_assets ORDER BY type ASC, ticker ASC`
  );
  return rows.map(rowToAsset);
}

export async function getUserTrackedAssets(): Promise<SupportedAsset[]> {
  const rows = await db.all<any>(
    sql`SELECT * FROM supported_assets WHERE is_user_tracked = 1 ORDER BY type ASC, ticker ASC`
  );
  return rows.map(rowToAsset);
}

export async function getSupportedAsset(ticker: string): Promise<SupportedAsset | null> {
  const row = await db.get<any>(
    sql`SELECT * FROM supported_assets WHERE ticker = ${ticker}`
  );
  return row ? rowToAsset(row) : null;
}

/** Add a user-configured crypto (from CoinGecko search). */
export async function addUserCrypto(
  ticker: string,
  name: string,
  coingeckoId: string,
  decimals = 8
): Promise<void> {
  await db.run(sql`
    INSERT OR REPLACE INTO supported_assets
      (ticker, name, type, coingecko_id, decimals, is_user_tracked)
    VALUES
      (${ticker.toUpperCase()}, ${name}, 'crypto', ${coingeckoId}, ${decimals}, 1)
  `);
}

/** Remove a user-added crypto (only if no account_assets use it). */
export async function removeUserCrypto(ticker: string): Promise<boolean> {
  const usage = await db.get<{ cnt: number }>(
    sql`SELECT COUNT(*) as cnt FROM account_assets WHERE ticker = ${ticker}`
  );
  if ((usage?.cnt ?? 0) > 0) return false; // still in use
  await db.run(sql`DELETE FROM supported_assets WHERE ticker = ${ticker} AND type = 'crypto'`);
  return true;
}

/** Toggle is_user_tracked for a built-in asset (fiat/stablecoin). */
export async function setAssetTracked(ticker: string, tracked: boolean): Promise<void> {
  await db.run(sql`
    UPDATE supported_assets SET is_user_tracked = ${tracked ? 1 : 0} WHERE ticker = ${ticker}
  `);
}

function rowToAsset(r: any): SupportedAsset {
  return {
    ticker: r.ticker,
    name: r.name,
    type: r.type as AssetType,
    coingeckoId: r.coingecko_id ?? r.coingeckoId ?? undefined,
    decimals: r.decimals ?? 2,
    symbol: r.symbol ?? undefined,
    flagEmoji: r.flag_emoji ?? r.flagEmoji ?? undefined,
    isUserTracked: Boolean(r.is_user_tracked ?? r.isUserTracked),
    priceUsd: r.price_usd ?? r.priceUsd ?? undefined,
    priceArs: r.price_ars ?? r.priceArs ?? undefined,
    priceUpdatedAt: r.price_updated_at ?? r.priceUpdatedAt ?? undefined,
  };
}

// ── Account Assets ────────────────────────────────────────────────────────────

/** Get all asset entries for an account, joined with price data. */
export async function getAccountAssets(accountId: string): Promise<AccountAsset[]> {
  const rows = await db.all<any>(sql`
    SELECT
      aa.id, aa.account_id, aa.ticker, aa.initial_balance, aa.created_at,
      sa.name, sa.type, sa.symbol, sa.decimals, sa.price_usd, sa.price_ars
    FROM account_assets aa
    LEFT JOIN supported_assets sa ON sa.ticker = aa.ticker
    WHERE aa.account_id = ${accountId}
    ORDER BY aa.created_at ASC
  `);
  return rows.map(rowToAccountAsset);
}

/** Get account assets for multiple accounts at once. */
export async function getAccountAssetsForAccounts(
  accountIds: string[]
): Promise<Record<string, AccountAsset[]>> {
  if (!accountIds.length) return {};
  const placeholders = accountIds.map(() => "?").join(",");
  // Use raw SQL with template literal for IN clause
  const rows = await db.all<any>(sql`
    SELECT
      aa.id, aa.account_id, aa.ticker, aa.initial_balance, aa.created_at,
      sa.name, sa.type, sa.symbol, sa.decimals, sa.price_usd, sa.price_ars
    FROM account_assets aa
    LEFT JOIN supported_assets sa ON sa.ticker = aa.ticker
    WHERE aa.account_id IN (${sql.raw(accountIds.map((id) => `'${id.replace(/'/g, "''")}'`).join(","))})
    ORDER BY aa.account_id, aa.created_at ASC
  `);
  const result: Record<string, AccountAsset[]> = {};
  for (const row of rows) {
    const accId = row.account_id;
    if (!result[accId]) result[accId] = [];
    result[accId].push(rowToAccountAsset(row));
  }
  return result;
}

/** Add an asset to an account. No-op if already exists. */
export async function addAccountAsset(
  accountId: string,
  ticker: string,
  initialBalance = 0
): Promise<void> {
  const id = generateId();
  const now = nowISO();
  await db.run(sql`
    INSERT OR IGNORE INTO account_assets (id, account_id, ticker, initial_balance, created_at)
    VALUES (${id}, ${accountId}, ${ticker}, ${initialBalance}, ${now})
  `);
}

/** Remove an asset from an account. */
export async function removeAccountAsset(accountId: string, ticker: string): Promise<void> {
  await db.run(sql`
    DELETE FROM account_assets WHERE account_id = ${accountId} AND ticker = ${ticker}
  `);
}

/** Update the initial balance of an asset in an account. */
export async function updateAccountAsset(
  accountId: string,
  ticker: string,
  initialBalance: number
): Promise<void> {
  await db.run(sql`
    UPDATE account_assets SET initial_balance = ${initialBalance}
    WHERE account_id = ${accountId} AND ticker = ${ticker}
  `);
}

function rowToAccountAsset(r: any): AccountAsset {
  return {
    id: r.id,
    accountId: r.account_id ?? r.accountId,
    ticker: r.ticker,
    initialBalance: r.initial_balance ?? r.initialBalance ?? 0,
    createdAt: r.created_at ?? r.createdAt ?? "",
    name: r.name ?? undefined,
    type: r.type ?? undefined,
    symbol: r.symbol ?? undefined,
    decimals: r.decimals ?? 2,
    priceUsd: r.price_usd ?? r.priceUsd ?? undefined,
    priceArs: r.price_ars ?? r.priceArs ?? undefined,
  };
}
