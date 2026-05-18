import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { LineChart } from "react-native-chart-kit";
import { getAccountById } from "../../src/repositories/accountRepository";
import {
  getPositionsByAccount,
  getLotsByAccount,
} from "../../src/repositories/investmentRepository";
import {
  fetchMultipleQuotes,
  fetchPriceHistory,
  fetchQuote,
} from "../../src/services/priceService";
import type {
  Account,
  InvestmentPosition,
  InvestmentLot,
  PricePoint,
} from "../../src/models/types";
import { shadow } from "../../src/utils/shadow";
import { useTheme } from "../../src/theme/ThemeContext";
import type { AppColors } from "../../src/theme";

const { width: SCREEN_W } = Dimensions.get("window");
const CHART_W = Math.min(SCREEN_W - 32, 520);

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmt(n: number, currency = "USD", decimals = 2): string {
  const sym = currency === "ARS" ? "$ " : "U$D ";
  return (
    sym +
    Math.abs(n).toLocaleString("es-AR", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })
  );
}

function fmtPct(n: number): string {
  return (n >= 0 ? "+" : "") + n.toFixed(2) + "%";
}

function fmtQty(n: number): string {
  return n.toLocaleString("es-AR", { minimumFractionDigits: 0, maximumFractionDigits: 6 });
}

function pnlColor(n: number): string {
  return n > 0 ? "#2E7D32" : n < 0 ? "#C62828" : "#607D8B";
}

// Seeded PRNG for deterministic synthetic chart data
function seededRand(seed: number) {
  let s = seed | 0;
  return () => {
    s = Math.imul(s ^ (s >>> 13), s | 0x7fffffff) ^ s;
    return ((s >>> 0) / 0xffffffff);
  };
}

function generateSyntheticHistory(
  ticker: string,
  avgCost: number,
  currentPrice: number,
  range: "1mo" | "3mo" | "6mo" | "1y"
): PricePoint[] {
  const days = range === "1mo" ? 30 : range === "3mo" ? 90 : range === "6mo" ? 180 : 365;
  const points = Math.min(days, 50);
  const seed = ticker.split("").reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 17);
  const rand = seededRand(seed);
  const now = new Date();
  const result: PricePoint[] = [];
  for (let i = 0; i < points; i++) {
    const t = i / (points - 1);
    const smooth = t * t * (3 - 2 * t); // hermite
    const base = avgCost + (currentPrice - avgCost) * smooth;
    const noise = (rand() - 0.5) * 0.06 * base;
    const price = Math.max(base + noise, 0.01);
    const d = new Date(now);
    d.setDate(d.getDate() - Math.round((points - 1 - i) * (days / (points - 1))));
    result.push({ date: d.toISOString().slice(0, 10), price });
  }
  return result;
}

function makeStyles(C: AppColors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: C.bg },

    // Header
    header: {
      backgroundColor: C.headerBg,
      paddingTop: Platform.OS === "ios" ? 56 : (StatusBar.currentHeight ?? 0) + 20,
      paddingBottom: 0,
      paddingHorizontal: 20,
    },
    headerTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingBottom: 16 },
    backBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
    backIcon: { color: "#FFF", fontSize: 30, lineHeight: 34 },
    headerTitle: { color: "#FFF", fontSize: 18, fontWeight: "700" },
    headerActions: { flexDirection: "row", gap: 8 },
    buyBtn: {
      backgroundColor: "rgba(255,255,255,0.2)",
      borderRadius: 20,
      paddingHorizontal: 14,
      paddingVertical: 7,
    },
    buyBtnText: { color: "#FFF", fontWeight: "700", fontSize: 13 },

    // Summary bar (inside header)
    summaryBar: {
      backgroundColor: "rgba(0,0,0,0.25)",
      marginHorizontal: -20,
      paddingHorizontal: 20,
      paddingVertical: 16,
      gap: 4,
    },
    summaryLabel: { color: "rgba(255,255,255,0.6)", fontSize: 12 },
    summaryValue: { color: "#FFF", fontSize: 28, fontWeight: "800" },
    summaryRow: { flexDirection: "row", gap: 20, marginTop: 6 },
    summaryMeta: { gap: 2 },
    summaryMetaLabel: { color: "rgba(255,255,255,0.5)", fontSize: 11 },
    summaryMetaValue: { color: "rgba(255,255,255,0.9)", fontSize: 14, fontWeight: "600" },
    pnlPositive: { color: "#69F0AE" },
    pnlNegative: { color: "#FF5252" },
    refreshingIndicator: { paddingVertical: 4 },

    // Tab bar
    tabBar: {
      flexDirection: "row",
      backgroundColor: C.card,
      borderRadius: 0,
      borderBottomWidth: 1,
      borderBottomColor: C.border,
    },
    tab: { flex: 1, paddingVertical: 12, alignItems: "center", borderBottomWidth: 2, borderBottomColor: "transparent" },
    tabActive: { borderBottomColor: C.accent },
    tabText: { fontSize: 13, fontWeight: "600", color: C.sub },
    tabTextActive: { color: C.accent },

    // Content
    scroll: { flex: 1 },
    scrollContent: { padding: 16, paddingBottom: 40 },

    // Position card
    posCard: {
      backgroundColor: C.card,
      borderRadius: 16,
      marginBottom: 10,
      ...shadow(0.05, 2, 6, 2),
      overflow: "hidden",
    },
    posHeader: {
      flexDirection: "row",
      alignItems: "center",
      padding: 14,
      gap: 12,
    },
    posTickerBadge: {
      width: 44,
      height: 44,
      borderRadius: 12,
      backgroundColor: C.headerBg + "22",
      alignItems: "center",
      justifyContent: "center",
    },
    posTicker: { fontSize: 13, fontWeight: "800", color: C.headerBg },
    posInfo: { flex: 1 },
    posName: { fontSize: 15, fontWeight: "700", color: C.text },
    posQty: { fontSize: 12, color: C.sub, marginTop: 2 },
    posRight: { alignItems: "flex-end", gap: 3 },
    posValue: { fontSize: 16, fontWeight: "700", color: C.text },
    posPnl: { fontSize: 13, fontWeight: "600" },

    // Position detail row
    posStats: {
      flexDirection: "row",
      paddingHorizontal: 14,
      paddingBottom: 14,
      gap: 0,
    },
    posStat: { flex: 1, gap: 2 },
    posStatBorder: { borderLeftWidth: 1, borderLeftColor: C.border, paddingLeft: 12 },
    posStatLabel: { fontSize: 11, color: C.sub },
    posStatValue: { fontSize: 13, fontWeight: "600", color: C.text },

    // Day change pill
    dayPill: {
      borderRadius: 8,
      paddingHorizontal: 7,
      paddingVertical: 2,
      alignSelf: "flex-end",
    },
    dayPillText: { fontSize: 11, fontWeight: "700", color: "#FFF" },

    // Empty state
    emptyWrap: { alignItems: "center", paddingVertical: 60, gap: 12 },
    emptyIcon: { fontSize: 48 },
    emptyTitle: { fontSize: 17, fontWeight: "700", color: C.text },
    emptyText: { fontSize: 14, color: C.sub, textAlign: "center", lineHeight: 20, maxWidth: 260 },
    emptyBtn: {
      backgroundColor: C.accent,
      borderRadius: 12,
      paddingHorizontal: 24,
      paddingVertical: 12,
      marginTop: 8,
    },
    emptyBtnText: { color: "#FFF", fontWeight: "700", fontSize: 15 },

    // History lot row
    lotRow: {
      backgroundColor: C.card,
      borderRadius: 12,
      marginBottom: 8,
      padding: 14,
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      ...shadow(0.04, 1, 4, 1),
    },
    lotIcon: {
      width: 36,
      height: 36,
      borderRadius: 10,
      alignItems: "center",
      justifyContent: "center",
    },
    lotIconText: { fontSize: 16, color: "#FFF", fontWeight: "700" },
    lotInfo: { flex: 1, gap: 2 },
    lotTicker: { fontSize: 14, fontWeight: "700", color: C.text },
    lotMeta: { fontSize: 12, color: C.sub },
    lotRight: { alignItems: "flex-end", gap: 3 },
    lotAmount: { fontSize: 15, fontWeight: "700", color: C.text },
    lotDate: { fontSize: 11, color: C.sub },

    // Chart card
    chartCard: {
      backgroundColor: C.card,
      borderRadius: 16,
      padding: 16,
      marginBottom: 14,
      ...shadow(0.05, 2, 6, 1),
      overflow: "hidden",
    },
    chartTitle: { fontSize: 14, fontWeight: "700", color: C.text, marginBottom: 4 },
    chartSub: { fontSize: 12, color: C.sub, marginBottom: 12 },
    chartRangeRow: { flexDirection: "row", gap: 6, marginBottom: 12 },
    rangeBtn: {
      flex: 1,
      paddingVertical: 6,
      borderRadius: 8,
      backgroundColor: C.bg,
      alignItems: "center",
      borderWidth: 1,
      borderColor: C.border,
    },
    rangeBtnActive: { backgroundColor: C.accent, borderColor: C.accent },
    rangeText: { fontSize: 12, fontWeight: "600", color: C.sub },
    rangeTextActive: { color: "#0A3D2E" },

    // Instrument chip selector
    instrumentChipRow: { flexDirection: "row", gap: 8, marginBottom: 10 },
    instrumentChip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 20,
      borderWidth: 1.5,
      borderColor: C.border,
      backgroundColor: C.card,
    },
    instrumentChipDot: { width: 8, height: 8, borderRadius: 4 },
    instrumentChipText: { fontSize: 12, fontWeight: "600", color: C.sub },
    instrumentChipTextActive: { color: C.text, fontWeight: "700" },

    // Stat cards row
    statRow: { flexDirection: "row", gap: 10, marginBottom: 14 },
    statCard: {
      flex: 1,
      backgroundColor: C.card,
      borderRadius: 14,
      padding: 14,
      ...shadow(0.04, 1, 4, 1),
    },
    statLabel: { fontSize: 11, color: C.sub, fontWeight: "600", marginBottom: 4 },
    statValue: { fontSize: 16, fontWeight: "700", color: C.text },
    statSub: { fontSize: 11, color: C.sub, marginTop: 2 },

    // Allocation bar
    allocBar: { flexDirection: "row", height: 8, borderRadius: 4, overflow: "hidden", marginTop: 12, marginBottom: 4 },
    allocItem: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 8 },
    allocDot: { width: 10, height: 10, borderRadius: 5 },
    allocLabel: { flex: 1, fontSize: 13, color: C.text },
    allocPct: { fontSize: 13, fontWeight: "700", color: C.text },
    allocValue: { fontSize: 12, color: C.sub },
  });
}

// ─── Tab types ────────────────────────────────────────────────────────────────

type Tab = "portfolio" | "history" | "performance";
type HistoryRange = "1mo" | "3mo" | "6mo" | "1y";

// ─── Position Card ────────────────────────────────────────────────────────────

function PositionCard({
  position,
  s,
  C,
}: {
  position: InvestmentPosition;
  s: ReturnType<typeof makeStyles>;
  C: AppColors;
}) {
  const pnl = position.unrealizedPnL ?? 0;
  const pnlPct = position.unrealizedPnLPct ?? 0;
  const hasPrice = position.currentPrice != null;

  // Color palette for ticker badges
  const COLORS = ["#1565C0", "#2E7D32", "#6A1B9A", "#BF6000", "#0277BD", "#37474F", "#880E4F", "#1B5E20"];
  const color = COLORS[position.instrument.ticker.charCodeAt(0) % COLORS.length];

  return (
    <View style={s.posCard}>
      <View style={s.posHeader}>
        <View style={[s.posTickerBadge, { backgroundColor: color + "22" }]}>
          <Text style={[s.posTicker, { color }]}>
            {position.instrument.ticker.replace(".BA", "").slice(0, 4)}
          </Text>
        </View>

        <View style={s.posInfo}>
          <Text style={s.posName} numberOfLines={1}>{position.instrument.shortName}</Text>
          <Text style={s.posQty}>
            {fmtQty(position.totalQuantity)} unid · Avg {fmt(position.avgCostPrice, position.instrument.currency, 2)}
          </Text>
        </View>

        <View style={s.posRight}>
          <Text style={s.posValue}>
            {hasPrice ? fmt(position.currentValue!, position.instrument.currency) : "—"}
          </Text>
          {hasPrice && (
            <Text style={[s.posPnl, { color: pnlColor(pnl) }]}>
              {pnl >= 0 ? "+" : ""}{fmt(pnl, position.instrument.currency)} ({fmtPct(pnlPct)})
            </Text>
          )}
        </View>
      </View>

      {/* Stats row */}
      <View style={s.posStats}>
        <View style={s.posStat}>
          <Text style={s.posStatLabel}>Precio actual</Text>
          <Text style={s.posStatValue}>
            {hasPrice ? fmt(position.currentPrice!, position.instrument.currency) : "—"}
          </Text>
        </View>
        <View style={[s.posStat, s.posStatBorder]}>
          <Text style={s.posStatLabel}>Invertido</Text>
          <Text style={s.posStatValue}>{fmt(position.totalCost, position.instrument.currency)}</Text>
        </View>
        <View style={[s.posStat, s.posStatBorder]}>
          <Text style={s.posStatLabel}>Mercado</Text>
          <Text style={s.posStatValue}>{position.instrument.market}</Text>
        </View>
      </View>
    </View>
  );
}

// ─── Lot Row ──────────────────────────────────────────────────────────────────

function LotRow({
  lot,
  ticker,
  s,
}: {
  lot: InvestmentLot & { ticker?: string };
  ticker: string;
  s: ReturnType<typeof makeStyles>;
}) {
  const isBuy = lot.quantity > 0;
  const total = lot.pricePerUnit * Math.abs(lot.quantity);

  return (
    <View style={s.lotRow}>
      <View style={[s.lotIcon, { backgroundColor: isBuy ? "#1565C0" : "#C62828" }]}>
        <Text style={s.lotIconText}>{isBuy ? "↓" : "↑"}</Text>
      </View>
      <View style={s.lotInfo}>
        <Text style={s.lotTicker}>{ticker} · {isBuy ? "Compra" : "Venta"}</Text>
        <Text style={s.lotMeta}>
          {fmtQty(Math.abs(lot.quantity))} × {fmt(lot.pricePerUnit, lot.currency, 2)}
          {lot.commission > 0 ? ` · Comisión: ${lot.commissionType === "percent" ? lot.commission + "%" : fmt(lot.commission, lot.currency)}` : ""}
        </Text>
        {lot.note ? <Text style={s.lotMeta} numberOfLines={1}>{lot.note}</Text> : null}
      </View>
      <View style={s.lotRight}>
        <Text style={s.lotAmount}>{fmt(total, lot.currency)}</Text>
        <Text style={s.lotDate}>{lot.date}</Text>
      </View>
    </View>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function BrokerDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors: C } = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);

  const [account, setAccount] = useState<Account | null>(null);
  const [positions, setPositions] = useState<InvestmentPosition[]>([]);
  const [allLots, setAllLots] = useState<InvestmentLot[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [pricesLoading, setPricesLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<Tab>("portfolio");
  const [historyRange, setHistoryRange] = useState<HistoryRange>("1mo");
  const [historyTicker, setHistoryTicker] = useState<string>("");
  const [priceHistory, setPriceHistory] = useState<PricePoint[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  // ── Load data ──

  const loadData = useCallback(
    async (showRefresh = false) => {
      if (!id) return;
      if (showRefresh) setRefreshing(true);
      try {
        const [acc, pos, lots] = await Promise.all([
          getAccountById(id),
          getPositionsByAccount(id),
          getLotsByAccount(id),
        ]);
        setAccount(acc);
        setPositions(pos);
        setAllLots(lots);
        if (pos.length > 0 && !historyTicker) {
          setHistoryTicker(pos[0].instrument.ticker);
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [id, historyTicker]
  );

  useEffect(() => {
    loadData();
  }, [id]);

  // ── Refresh prices from API ──

  async function refreshPrices() {
    if (!positions.length) return;
    setPricesLoading(true);
    try {
      const tickers = positions.map((p) => p.instrument.ticker);
      const quotes = await fetchMultipleQuotes(tickers);

      setPositions((prev) =>
        prev.map((pos) => {
          const q = quotes.get(pos.instrument.ticker);
          if (!q) return pos;
          const currentPrice = q.price;
          const currentValue = currentPrice * pos.totalQuantity;
          const unrealizedPnL = currentValue - pos.totalCost;
          const unrealizedPnLPct = (unrealizedPnL / pos.totalCost) * 100;
          return {
            ...pos,
            currentPrice,
            currentValue,
            unrealizedPnL,
            unrealizedPnLPct,
            dayChange: q.dayChange,
            dayChangePct: q.dayChangePct,
          };
        })
      );
    } finally {
      setPricesLoading(false);
    }
  }

  useEffect(() => {
    if (positions.length > 0) {
      refreshPrices();
    }
  }, [positions.length]);

  // ── Load price history ──

  useEffect(() => {
    if (!historyTicker || activeTab !== "performance") return;
    setHistoryLoading(true);
    fetchPriceHistory(historyTicker, historyRange)
      .then(setPriceHistory)
      .finally(() => setHistoryLoading(false));
  }, [historyTicker, historyRange, activeTab]);

  // ── Computed totals ──

  const totalCost = positions.reduce((s, p) => s + p.totalCost, 0);
  const totalValue = positions.reduce((s, p) => s + (p.currentValue ?? p.totalCost), 0);
  const totalPnL = totalValue - totalCost;
  const totalPnLPct = totalCost > 0 ? (totalPnL / totalCost) * 100 : 0;
  const currency = account?.currency ?? "USD";

  // ── Chart config ──

  const chartConfig = useMemo(
    () => ({
      backgroundGradientFrom: C.card,
      backgroundGradientTo: C.card,
      decimalPlaces: 0,
      color: (opacity = 1) => `rgba(0, 200, 151, ${opacity})`,
      labelColor: () => C.sub,
      style: { borderRadius: 12 },
      propsForDots: { r: "3", strokeWidth: "2", stroke: "#00C897" },
      propsForBackgroundLines: { stroke: C.border, strokeWidth: 1 },
    }),
    [C]
  );

  // ── Allocation data ──

  const totalForAlloc = positions.reduce((s, p) => s + (p.currentValue ?? p.totalCost), 0);
  const ALLOC_COLORS = ["#1565C0", "#2E7D32", "#6A1B9A", "#BF6000", "#0277BD", "#37474F", "#880E4F", "#1B5E20", "#01579B", "#BF360C"];

  // ── Render tabs ──

  function renderPortfolio() {
    if (!positions.length) {
      return (
        <View style={s.emptyWrap}>
          <Text style={s.emptyIcon}>📈</Text>
          <Text style={s.emptyTitle}>Cartera vacía</Text>
          <Text style={s.emptyText}>
            Registrá tu primera compra para ver el seguimiento de tu portafolio en tiempo real.
          </Text>
          <TouchableOpacity
            style={s.emptyBtn}
            onPress={() => router.push({ pathname: "/modals/new-investment-buy", params: { accountId: id } } as any)}
          >
            <Text style={s.emptyBtnText}>+ Registrar compra</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <>
        {/* Stats row */}
        <View style={s.statRow}>
          <View style={s.statCard}>
            <Text style={s.statLabel}>INVERTIDO</Text>
            <Text style={s.statValue}>{fmt(totalCost, currency)}</Text>
            <Text style={s.statSub}>{positions.length} posición{positions.length !== 1 ? "es" : ""}</Text>
          </View>
          <View style={s.statCard}>
            <Text style={s.statLabel}>GANANCIA/PÉRDIDA</Text>
            <Text style={[s.statValue, { color: pnlColor(totalPnL) }]}>
              {totalPnL >= 0 ? "+" : ""}{fmt(totalPnL, currency)}
            </Text>
            <Text style={[s.statSub, { color: pnlColor(totalPnL) }]}>{fmtPct(totalPnLPct)}</Text>
          </View>
        </View>

        {/* Allocation */}
        {totalForAlloc > 0 && (
          <View style={s.chartCard}>
            <Text style={s.chartTitle}>Distribución de cartera</Text>
            <View style={s.allocBar}>
              {positions.map((p, i) => {
                const pct = ((p.currentValue ?? p.totalCost) / totalForAlloc) * 100;
                return (
                  <View
                    key={p.instrument.id}
                    style={{ flex: pct, backgroundColor: ALLOC_COLORS[i % ALLOC_COLORS.length] }}
                  />
                );
              })}
            </View>
            {positions.map((p, i) => {
              const val = p.currentValue ?? p.totalCost;
              const pct = (val / totalForAlloc) * 100;
              return (
                <View key={p.instrument.id} style={s.allocItem}>
                  <View style={[s.allocDot, { backgroundColor: ALLOC_COLORS[i % ALLOC_COLORS.length] }]} />
                  <Text style={s.allocLabel}>{p.instrument.shortName}</Text>
                  <Text style={s.allocPct}>{pct.toFixed(1)}%</Text>
                  <Text style={s.allocValue}>{fmt(val, currency)}</Text>
                </View>
              );
            })}
          </View>
        )}

        {/* Positions */}
        {positions.map((pos) => (
          <PositionCard key={pos.instrument.id} position={pos} s={s} C={C} />
        ))}
      </>
    );
  }

  function renderHistory() {
    if (!allLots.length) {
      return (
        <View style={s.emptyWrap}>
          <Text style={s.emptyIcon}>📋</Text>
          <Text style={s.emptyTitle}>Sin operaciones</Text>
          <Text style={s.emptyText}>Las compras y ventas que registres aparecerán aquí.</Text>
        </View>
      );
    }

    // Build ticker map
    const tickerMap = new Map(positions.map((p) => [p.instrument.id, p.instrument.ticker]));

    return (
      <>
        {allLots.map((lot) => (
          <LotRow
            key={lot.id}
            lot={lot}
            ticker={tickerMap.get(lot.instrumentId) ?? "—"}
            s={s}
          />
        ))}
      </>
    );
  }

  function renderPerformance() {
    const selectedPos = positions.find((p) => p.instrument.ticker === historyTicker);

    const effectiveHistory: PricePoint[] =
      priceHistory.length > 0
        ? priceHistory
        : selectedPos
        ? generateSyntheticHistory(
            selectedPos.instrument.ticker,
            selectedPos.avgCostPrice,
            selectedPos.currentPrice ?? selectedPos.avgCostPrice,
            historyRange
          )
        : [];

    const isSynthetic = priceHistory.length === 0 && effectiveHistory.length > 0;

    return (
      <>
        {/* Instrument selector — horizontal scroll with colored chips */}
        {positions.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginBottom: 10 }}
            contentContainerStyle={{ gap: 8 }}
          >
            {positions.map((pos, i) => {
              const ticker = pos.instrument.ticker;
              const color = ALLOC_COLORS[i % ALLOC_COLORS.length];
              const active = historyTicker === ticker;
              return (
                <TouchableOpacity
                  key={ticker}
                  style={[
                    s.instrumentChip,
                    active && { borderColor: color, backgroundColor: color + "22" },
                  ]}
                  onPress={() => setHistoryTicker(ticker)}
                >
                  <View style={[s.instrumentChipDot, { backgroundColor: color }]} />
                  <Text style={[s.instrumentChipText, active && s.instrumentChipTextActive]}>
                    {ticker.replace(".BA", "")}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        {/* Range selector */}
        <View style={s.chartRangeRow}>
          {(["1mo", "3mo", "6mo", "1y"] as HistoryRange[]).map((r) => (
            <TouchableOpacity
              key={r}
              style={[s.rangeBtn, historyRange === r && s.rangeBtnActive]}
              onPress={() => setHistoryRange(r)}
            >
              <Text style={[s.rangeText, historyRange === r && s.rangeTextActive]}>
                {r === "1mo" ? "1M" : r === "3mo" ? "3M" : r === "6mo" ? "6M" : "1A"}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {historyLoading ? (
          <View style={{ alignItems: "center", paddingVertical: 40 }}>
            <ActivityIndicator color={C.accent} />
            <Text style={[s.chartSub, { marginTop: 8 }]}>Cargando historial de precios...</Text>
          </View>
        ) : effectiveHistory.length > 0 ? (
          <View style={s.chartCard}>
            <Text style={s.chartTitle}>{historyTicker} — Precio histórico</Text>
            {selectedPos && (
              <Text style={s.chartSub}>
                Avg compra: {fmt(selectedPos.avgCostPrice, selectedPos.instrument.currency, 2)} ·{" "}
                Actual: {selectedPos.currentPrice ? fmt(selectedPos.currentPrice, selectedPos.instrument.currency, 2) : "—"}
                {isSynthetic ? "  • estimado" : ""}
              </Text>
            )}
            <LineChart
              data={{
                labels: effectiveHistory
                  .filter((_, i) => i % Math.ceil(effectiveHistory.length / 6) === 0)
                  .map((p) => p.date.slice(5)),
                datasets: [{ data: effectiveHistory.map((p) => p.price) }],
              }}
              width={CHART_W}
              height={200}
              chartConfig={chartConfig}
              bezier
              style={{ borderRadius: 12 }}
              withInnerLines={false}
              withOuterLines={false}
              withShadow={false}
            />
          </View>
        ) : (
          <View style={s.emptyWrap}>
            <Text style={s.emptyIcon}>📊</Text>
            <Text style={s.emptyText}>Agregá posiciones para ver el rendimiento.</Text>
          </View>
        )}

        {/* Performance stats */}
        {positions.length > 0 && (
          <>
            <View style={s.statRow}>
              <View style={s.statCard}>
                <Text style={s.statLabel}>MEJOR POSICIÓN</Text>
                {(() => {
                  const best = [...positions].sort(
                    (a, b) => (b.unrealizedPnLPct ?? 0) - (a.unrealizedPnLPct ?? 0)
                  )[0];
                  return (
                    <>
                      <Text style={s.statValue}>{best.instrument.ticker.replace(".BA", "")}</Text>
                      <Text style={[s.statSub, { color: "#2E7D32" }]}>
                        {best.unrealizedPnLPct != null ? fmtPct(best.unrealizedPnLPct) : "—"}
                      </Text>
                    </>
                  );
                })()}
              </View>
              <View style={s.statCard}>
                <Text style={s.statLabel}>PEOR POSICIÓN</Text>
                {(() => {
                  const worst = [...positions].sort(
                    (a, b) => (a.unrealizedPnLPct ?? 0) - (b.unrealizedPnLPct ?? 0)
                  )[0];
                  return (
                    <>
                      <Text style={s.statValue}>{worst.instrument.ticker.replace(".BA", "")}</Text>
                      <Text style={[s.statSub, { color: "#C62828" }]}>
                        {worst.unrealizedPnLPct != null ? fmtPct(worst.unrealizedPnLPct) : "—"}
                      </Text>
                    </>
                  );
                })()}
              </View>
            </View>

            <View style={s.statRow}>
              <View style={s.statCard}>
                <Text style={s.statLabel}>TOTAL COMISIONES</Text>
                <Text style={s.statValue}>
                  {fmt(positions.reduce((s, p) => s + p.totalCommissions, 0), currency)}
                </Text>
              </View>
              <View style={s.statCard}>
                <Text style={s.statLabel}>RETORNO TOTAL</Text>
                <Text style={[s.statValue, { color: pnlColor(totalPnL) }]}>
                  {fmtPct(totalPnLPct)}
                </Text>
                <Text style={s.statSub}>{positions.reduce((s, p) => s + p.lots.length, 0)} operaciones</Text>
              </View>
            </View>
          </>
        )}
      </>
    );
  }

  // ── Main render ──

  if (loading) {
    return (
      <View style={[s.container, { justifyContent: "center", alignItems: "center" }]}>
        <ActivityIndicator size="large" color={C.accent} />
      </View>
    );
  }

  const pnlIsPositive = totalPnL >= 0;

  return (
    <View style={s.container}>
      <StatusBar barStyle="light-content" backgroundColor={C.headerBg} />

      {/* Header */}
      <View style={s.header}>
        <View style={s.headerTop}>
          <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
            <Text style={s.backIcon}>‹</Text>
          </TouchableOpacity>
          <Text style={s.headerTitle}>{account?.name ?? "Broker"}</Text>
          <View style={s.headerActions}>
            <TouchableOpacity
              style={[s.buyBtn, { backgroundColor: "rgba(198,40,40,0.8)" }]}
              onPress={() =>
                router.push({ pathname: "/modals/new-investment-sell", params: { accountId: id } } as any)
              }
            >
              <Text style={s.buyBtnText}>Vender</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={s.buyBtn}
              onPress={() =>
                router.push({ pathname: "/modals/new-investment-buy", params: { accountId: id } } as any)
              }
            >
              <Text style={s.buyBtnText}>+ Comprar</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Summary */}
        <View style={s.summaryBar}>
          <Text style={s.summaryLabel}>Valor de cartera</Text>
          <Text style={s.summaryValue}>{fmt(totalValue, currency)}</Text>
          <View style={s.summaryRow}>
            <View style={s.summaryMeta}>
              <Text style={s.summaryMetaLabel}>Invertido</Text>
              <Text style={s.summaryMetaValue}>{fmt(totalCost, currency)}</Text>
            </View>
            <View style={s.summaryMeta}>
              <Text style={s.summaryMetaLabel}>Ganancia/Pérdida</Text>
              <Text style={[s.summaryMetaValue, pnlIsPositive ? s.pnlPositive : s.pnlNegative]}>
                {totalPnL >= 0 ? "+" : ""}{fmt(totalPnL, currency)} ({fmtPct(totalPnLPct)})
              </Text>
            </View>
            {pricesLoading && (
              <ActivityIndicator size="small" color="rgba(255,255,255,0.6)" style={s.refreshingIndicator} />
            )}
          </View>
        </View>
      </View>

      {/* Tab bar */}
      <View style={s.tabBar}>
        {([
          { key: "portfolio", label: "Cartera" },
          { key: "history", label: "Historial" },
          { key: "performance", label: "Rendimiento" },
        ] as { key: Tab; label: string }[]).map(({ key, label }) => (
          <TouchableOpacity
            key={key}
            style={[s.tab, activeTab === key && s.tabActive]}
            onPress={() => setActiveTab(key)}
          >
            <Text style={[s.tabText, activeTab === key && s.tabTextActive]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Content */}
      <ScrollView
        style={s.scroll}
        contentContainerStyle={s.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadData(true).then(refreshPrices)}
            tintColor={C.accent}
          />
        }
      >
        {activeTab === "portfolio" && renderPortfolio()}
        {activeTab === "history" && renderHistory()}
        {activeTab === "performance" && renderPerformance()}
      </ScrollView>
    </View>
  );
}
