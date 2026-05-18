/**
 * assetPriceService.ts
 * Fetches and caches prices for tracked currencies and crypto assets.
 *
 * Crypto      → CoinGecko free API (no key, ~30 req/min)
 * FIAT rates  → open.er-api.com (free, no key, daily updates)
 * Cache TTL   → 5 minutes (stored in supported_assets table)
 *
 * Stablecoins (USDT, USDC, DAI) are always pegged to 1 USD — no API needed.
 */

import { db } from "../db/client";
import { sql } from "drizzle-orm";

const CACHE_TTL_MS = 5 * 60 * 1000;
const COINGECKO_BASE = "https://api.coingecko.com/api/v3";
const FIAT_API = "https://open.er-api.com/v6/latest/USD";

export interface CoinSearchResult {
  coingeckoId: string;
  ticker: string;
  name: string;
  thumb: string;
}

// ── Internal helpers ──────────────────────────────────────────────────────────

function isFresh(updatedAt: string | null | undefined): boolean {
  if (!updatedAt) return false;
  return Date.now() - new Date(updatedAt).getTime() < CACHE_TTL_MS;
}

async function getCachedArsRate(): Promise<number | null> {
  const row = await db.get<{ price_ars: number | null; price_updated_at: string | null }>(
    sql`SELECT price_ars, price_updated_at FROM supported_assets WHERE ticker = 'USD'`
  );
  if (row?.price_ars && isFresh(row.price_updated_at)) return row.price_ars;
  return null;
}

// ── FIAT rates ────────────────────────────────────────────────────────────────

async function fetchFiatRates(): Promise<number> {
  try {
    const res = await fetch(FIAT_API, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as { rates: Record<string, number> };
    const arsPerUsd = data.rates["ARS"] ?? 1;
    const now = new Date().toISOString();

    const fiats = await db.all<{ ticker: string }>(
      sql`SELECT ticker FROM supported_assets WHERE type = 'fiat'`
    );
    for (const { ticker } of fiats) {
      if (ticker === "USD") {
        await db.run(sql`
          UPDATE supported_assets SET price_usd = 1, price_ars = ${arsPerUsd}, price_updated_at = ${now}
          WHERE ticker = 'USD'
        `);
      } else {
        const ratesEntry = data.rates[ticker];
        if (ratesEntry) {
          // 1 USD = ratesEntry of that fiat → 1 of that fiat = 1/ratesEntry USD
          const priceUsd = 1 / ratesEntry;
          const priceArs = priceUsd * arsPerUsd;
          await db.run(sql`
            UPDATE supported_assets SET price_usd = ${priceUsd}, price_ars = ${priceArs}, price_updated_at = ${now}
            WHERE ticker = ${ticker}
          `);
        }
      }
    }
    return arsPerUsd;
  } catch (e) {
    console.warn("[assetPriceService] FIAT fetch failed:", e);
    const cached = await getCachedArsRate();
    return cached ?? 1200;
  }
}

// ── Crypto prices ─────────────────────────────────────────────────────────────

async function fetchCryptoPrices(arsPerUsd: number): Promise<void> {
  const cryptos = await db.all<{ ticker: string; coingecko_id: string; type: string }>(
    sql`SELECT ticker, coingecko_id, type FROM supported_assets
        WHERE coingecko_id IS NOT NULL AND is_user_tracked = 1`
  );
  if (!cryptos.length) return;

  const now = new Date().toISOString();

  // Stablecoins: always 1 USD
  for (const sc of cryptos.filter((c) => c.type === "stablecoin")) {
    await db.run(sql`
      UPDATE supported_assets SET price_usd = 1, price_ars = ${arsPerUsd}, price_updated_at = ${now}
      WHERE ticker = ${sc.ticker}
    `);
  }

  const coins = cryptos.filter((c) => c.type === "crypto");
  if (!coins.length) return;

  try {
    const ids = coins.map((c) => c.coingecko_id).join(",");
    const url = `${COINGECKO_BASE}/simple/price?ids=${ids}&vs_currencies=usd`;
    const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as Record<string, { usd: number }>;

    for (const coin of coins) {
      const priceUsd = data[coin.coingecko_id]?.usd;
      if (priceUsd == null) continue;
      const priceArs = priceUsd * arsPerUsd;
      await db.run(sql`
        UPDATE supported_assets SET price_usd = ${priceUsd}, price_ars = ${priceArs}, price_updated_at = ${now}
        WHERE ticker = ${coin.ticker}
      `);
    }
  } catch (e) {
    console.warn("[assetPriceService] CoinGecko fetch failed:", e);
  }
}

// ── Public API ────────────────────────────────────────────────────────────────

/**
 * Refresh all tracked asset prices.
 * Uses cache TTL — safe to call on every app focus.
 */
export async function refreshAssetPrices(): Promise<void> {
  try {
    const usd = await db.get<{ price_updated_at: string | null }>(
      sql`SELECT price_updated_at FROM supported_assets WHERE ticker = 'USD'`
    );
    if (isFresh(usd?.price_updated_at ?? null)) return;
    const arsPerUsd = await fetchFiatRates();
    await fetchCryptoPrices(arsPerUsd);
  } catch (e) {
    console.warn("[assetPriceService] refreshAssetPrices failed:", e);
  }
}

/** Convert amount in given ticker to ARS. */
export async function convertToARS(amount: number, ticker: string): Promise<number> {
  if (ticker === "ARS") return amount;
  const row = await db.get<{ price_ars: number | null; price_usd: number | null }>(
    sql`SELECT price_ars, price_usd FROM supported_assets WHERE ticker = ${ticker}`
  );
  if (row?.price_ars != null) return amount * row.price_ars;
  if (row?.price_usd != null) {
    const arsRate = (await getCachedArsRate()) ?? 1200;
    return amount * row.price_usd * arsRate;
  }
  return amount;
}

/** Convert amount in given ticker to USD. */
export async function convertToUSD(amount: number, ticker: string): Promise<number> {
  if (ticker === "USD" || ticker === "USDT" || ticker === "USDC" || ticker === "DAI") return amount;
  if (ticker === "ARS") {
    const arsRate = (await getCachedArsRate()) ?? 1200;
    return arsRate > 0 ? amount / arsRate : 0;
  }
  const row = await db.get<{ price_usd: number | null }>(
    sql`SELECT price_usd FROM supported_assets WHERE ticker = ${ticker}`
  );
  return row?.price_usd != null ? amount * row.price_usd : 0;
}

/** Get the latest price_usd for a ticker. */
export async function getAssetPriceUSD(ticker: string): Promise<number | null> {
  const row = await db.get<{ price_usd: number | null }>(
    sql`SELECT price_usd FROM supported_assets WHERE ticker = ${ticker}`
  );
  return row?.price_usd ?? null;
}

/**
 * Search CoinGecko for a coin by name or ticker.
 * Used in the "Add crypto" settings screen.
 */
export async function searchCoingecko(query: string): Promise<CoinSearchResult[]> {
  try {
    const url = `${COINGECKO_BASE}/search?query=${encodeURIComponent(query)}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as {
      coins: Array<{ id: string; symbol: string; name: string; thumb: string }>;
    };
    return data.coins.slice(0, 20).map((c) => ({
      coingeckoId: c.id,
      ticker: c.symbol.toUpperCase(),
      name: c.name,
      thumb: c.thumb,
    }));
  } catch (e) {
    console.warn("[assetPriceService] searchCoingecko failed:", e);
    return [];
  }
}
