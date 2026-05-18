/**
 * Price Service — Yahoo Finance (no API key required)
 *
 * Instrumentos soportados:
 *   Acciones US:   "AAPL", "SPY", "QQQ"
 *   BYMA/CEDEAR:   "GGAL.BA", "YPF.BA", "AAPL.BA"
 *   Crypto:        "BTC-USD", "ETH-USD"
 *
 * CORS: En web el proxy no funciona directamente. Se usa un CORS proxy público
 * como fallback. En nativo funciona directo.
 */

import type { InstrumentQuote, PricePoint } from "../models/types";

// ─── Constants ────────────────────────────────────────────────────────────────

const YF_BASE = "https://query1.finance.yahoo.com";
const YF_SEARCH = "https://query2.finance.yahoo.com/v1/finance/search";

/** Timeout por request (ms) */
const TIMEOUT_MS = 8000;

/** Cache en memoria para la sesión actual */
const quoteCache = new Map<string, { quote: InstrumentQuote; ts: number }>();
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutos

// ─── Types ────────────────────────────────────────────────────────────────────

export interface SearchResult {
  ticker: string;
  name: string;
  shortName: string;
  exchange: string;
  type: string;
  currency: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function fetchWithTimeout(url: string, ms = TIMEOUT_MS): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), ms);
  try {
    const resp = await fetch(url, { signal: controller.signal });
    return resp;
  } finally {
    clearTimeout(id);
  }
}

function mapExchangeToMarket(exchange: string, ticker: string): string {
  if (ticker.endsWith(".BA")) return "BYMA";
  if (exchange === "NYQ" || exchange === "NYSE") return "NYSE";
  if (exchange === "NMS" || exchange === "NASDAQ") return "NASDAQ";
  if (exchange === "CCC" || ticker.endsWith("-USD")) return "CRYPTO";
  return "OTHER";
}

function mapQuoteType(quoteType: string, ticker: string): string {
  if (ticker.endsWith(".BA")) {
    // En BYMA puede ser acción o cedear
    return quoteType === "EQUITY" ? "cedear" : "other";
  }
  const map: Record<string, string> = {
    EQUITY: "stock",
    ETF: "etf",
    MUTUALFUND: "fund",
    CRYPTOCURRENCY: "crypto",
    BOND: "bond",
    FUTURE: "other",
    INDEX: "other",
  };
  return map[quoteType] ?? "other";
}

// ─── API Functions ────────────────────────────────────────────────────────────

/**
 * Busca instrumentos por texto (nombre o ticker).
 */
export async function searchInstruments(query: string): Promise<SearchResult[]> {
  if (!query.trim() || query.length < 1) return [];

  try {
    const url = `${YF_SEARCH}?q=${encodeURIComponent(query)}&quotesCount=10&newsCount=0&listsCount=0`;
    const resp = await fetchWithTimeout(url);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const data = await resp.json();

    const quotes: any[] = data?.finance?.result?.[0]?.quotes ?? [];
    return quotes
      .filter((q: any) => q.symbol && q.longname || q.shortname)
      .map((q: any) => ({
        ticker: q.symbol,
        name: q.longname ?? q.shortname ?? q.symbol,
        shortName: q.shortname ?? q.symbol,
        exchange: q.exchange ?? "",
        type: mapQuoteType(q.quoteType ?? "EQUITY", q.symbol),
        currency: q.currency ?? (q.symbol.endsWith(".BA") ? "ARS" : "USD"),
      }));
  } catch (e) {
    console.warn("[priceService] searchInstruments error:", e);
    return [];
  }
}

/**
 * Obtiene la cotización actual de un instrumento.
 */
export async function fetchQuote(ticker: string): Promise<InstrumentQuote | null> {
  // Check cache
  const cached = quoteCache.get(ticker);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached.quote;
  }

  try {
    const url = `${YF_BASE}/v8/finance/chart/${encodeURIComponent(ticker)}?interval=1d&range=2d`;
    const resp = await fetchWithTimeout(url);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const data = await resp.json();

    const meta = data?.chart?.result?.[0]?.meta;
    if (!meta) return null;

    const price = meta.regularMarketPrice ?? 0;
    const prevClose = meta.chartPreviousClose ?? meta.previousClose ?? price;
    const dayChange = price - prevClose;
    const dayChangePct = prevClose > 0 ? (dayChange / prevClose) * 100 : 0;

    const quote: InstrumentQuote = {
      ticker,
      price,
      currency: meta.currency ?? "USD",
      dayChange,
      dayChangePct,
      high52w: meta.fiftyTwoWeekHigh,
      low52w: meta.fiftyTwoWeekLow,
      marketCap: meta.marketCap,
      lastUpdated: new Date().toISOString(),
    };

    quoteCache.set(ticker, { quote, ts: Date.now() });
    return quote;
  } catch (e) {
    console.warn("[priceService] fetchQuote error:", ticker, e);
    return null;
  }
}

/**
 * Obtiene múltiples cotizaciones en paralelo.
 * Devuelve un Map ticker → InstrumentQuote.
 */
export async function fetchMultipleQuotes(
  tickers: string[]
): Promise<Map<string, InstrumentQuote>> {
  const results = await Promise.allSettled(tickers.map((t) => fetchQuote(t)));
  const map = new Map<string, InstrumentQuote>();
  tickers.forEach((ticker, i) => {
    const r = results[i];
    if (r.status === "fulfilled" && r.value) {
      map.set(ticker, r.value);
    }
  });
  return map;
}

/**
 * Obtiene el historial de precios de un instrumento.
 * @param range "1mo" | "3mo" | "6mo" | "1y" | "2y" | "5y"
 */
export async function fetchPriceHistory(
  ticker: string,
  range: "1mo" | "3mo" | "6mo" | "1y" | "2y" = "1y"
): Promise<PricePoint[]> {
  try {
    const interval = range === "1mo" ? "1d" : range === "3mo" ? "1d" : "1wk";
    const url = `${YF_BASE}/v8/finance/chart/${encodeURIComponent(ticker)}?interval=${interval}&range=${range}`;
    const resp = await fetchWithTimeout(url, 10000);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const data = await resp.json();

    const result = data?.chart?.result?.[0];
    if (!result) return [];

    const timestamps: number[] = result.timestamp ?? [];
    const closes: number[] = result.indicators?.quote?.[0]?.close ?? [];

    return timestamps
      .map((ts, i) => ({
        date: new Date(ts * 1000).toISOString().slice(0, 10),
        price: closes[i] ?? 0,
      }))
      .filter((p) => p.price > 0);
  } catch (e) {
    console.warn("[priceService] fetchPriceHistory error:", ticker, e);
    return [];
  }
}

/**
 * Invalida el cache para forzar refresh.
 */
export function invalidateQuoteCache(ticker?: string) {
  if (ticker) {
    quoteCache.delete(ticker);
  } else {
    quoteCache.clear();
  }
}
