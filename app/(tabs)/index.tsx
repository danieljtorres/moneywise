import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import BottomNav from "../../src/components/BottomNav";
import AppIcon, { ACCOUNT_ICON } from "../../src/components/AppIcon";
import { getAllBalances, getAccountAssetBalances, type AssetBalanceEntry } from "../../src/services/balanceService";
import { refreshAssetPrices } from "../../src/services/assetPriceService";
import { getAllTransactions } from "../../src/repositories/transactionRepository";
import { getAllAccounts } from "../../src/repositories/accountRepository";
import { getAllLots, getAllInstruments } from "../../src/repositories/investmentRepository";
import {
  AccountBalance,
  Account,
  Transaction,
  TransactionType,
  InvestmentLot,
  InvestmentInstrument,
} from "../../src/models/types";
import { formatAmount } from "../../src/utils/helpers";
import { shadow } from "../../src/utils/shadow";
import { useTheme } from "../../src/theme/ThemeContext";
import type { AppColors } from "../../src/theme";

const ACCOUNT_TYPE_STYLE: Record<Account["type"], { bg: string; accent: string }> = {
  bank:   { bg: "#0C2444", accent: "#5B9CF6" },  // deep navy    + electric blue
  cash:   { bg: "#07281A", accent: "#00C897" },  // deep forest  + mint brand
  wallet: { bg: "#1A0C3D", accent: "#A78BFA" },  // deep indigo  + soft lavender
  card:   { bg: "#09203C", accent: "#38BDF8" },  // midnight     + sky blue
  broker: { bg: "#251200", accent: "#F59E0B" },  // deep ember   + warm gold
  other:  { bg: "#111920", accent: "#94A3B8" },  // charcoal     + silver
};
type FilterKey = "all" | TransactionType;

type AccountWithAssets = {
  account: Account;
  assets: AssetBalanceEntry[];
  totalUsd: number;
};

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: "all", label: "Todos" },
  { key: "expense", label: "Gastos" },
  { key: "income", label: "Ingresos" },
  { key: "transfer", label: "Transferencias" },
  { key: "exchange", label: "Cambios" },
  { key: "balance_adjustment", label: "Ajustes" },
];

interface ExchangeRate { blue: number; oficial: number }

async function fetchExchangeRate(): Promise<ExchangeRate | null> {
  try {
    const [blueRes, oficialRes] = await Promise.all([
      fetch("https://dolarapi.com/v1/dolares/blue"),
      fetch("https://dolarapi.com/v1/dolares/oficial"),
    ]);
    if (!blueRes.ok || !oficialRes.ok) return null;
    const blue = await blueRes.json();
    const oficial = await oficialRes.json();
    return { blue: blue.venta ?? 0, oficial: oficial.venta ?? 0 };
  } catch { return null; }
}

function txColor(type: TransactionType): string {
  const map: Record<TransactionType, string> = {
    income: "#00C897", expense: "#FF6B6B", transfer: "#4E9AF1",
    exchange: "#FF9F43", balance_adjustment: "#9B59B6",
  };
  return map[type] ?? "#6B7280";
}
function txIcon(type: TransactionType): string {
  const map: Record<TransactionType, string> = {
    income: "↑", expense: "↓", transfer: "⇄", exchange: "⇌", balance_adjustment: "=",
  };
  return map[type] ?? "•";
}
function txLabel(type: TransactionType): string {
  const map: Record<TransactionType, string> = {
    income: "Ingreso", expense: "Gasto", transfer: "Transferencia",
    exchange: "Cambio", balance_adjustment: "Ajuste",
  };
  return map[type] ?? type;
}
function formatDate(iso: string): string {
  try { return new Date(iso).toLocaleDateString("es-AR", { day: "2-digit", month: "short" }); }
  catch { return iso.slice(0, 10); }
}
function todayLabel(): string {
  return new Date().toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" });
}

const cSt = StyleSheet.create({
  card: { borderRadius: 16, padding: 14, marginRight: 10, ...shadow(0.12, 3, 10, 3) },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 },
  accountName: { fontSize: 13, fontWeight: "700", flex: 1, marginRight: 6, color: "#FFFFFF" },
  typeTag: { width: 30, height: 30, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  balance: { fontSize: 18, fontWeight: "800", marginBottom: 2, color: "#FFFFFF" },
  accountOwner: { fontSize: 11, fontWeight: "500", color: "rgba(255,255,255,0.55)" },
  // multi-asset
  assetRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 },
  assetTicker: { fontSize: 11, fontWeight: "700", color: "rgba(255,255,255,0.55)", width: 40 },
  assetAmt: { fontSize: 13, fontWeight: "800", color: "#FFFFFF", textAlign: "right", flex: 1 },
  totalLine: { fontSize: 10, color: "rgba(255,255,255,0.45)", marginTop: 6, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: "rgba(255,255,255,0.12)", paddingTop: 6 },
});

function UnifiedAccountCard({ item }: { item: AccountWithAssets }) {
  const style = ACCOUNT_TYPE_STYLE[item.account.type];
  const { hideBalances } = useTheme();
  const isMulti = item.assets.length > 1;
  const primary = item.assets[0];
  const isNeg = !isMulti && (primary?.balance ?? 0) < 0;

  return (
    <TouchableOpacity
      style={[cSt.card, {
        backgroundColor: style.bg,
        width: isMulti ? 175 : 155,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.07)",
      }]}
      onPress={() => router.push(`/modals/account-detail?id=${item.account.id}` as any)}
      activeOpacity={0.82}
    >
      <View style={cSt.cardTop}>
        <Text style={cSt.accountName} numberOfLines={1}>{item.account.name}</Text>
        <View style={[cSt.typeTag, { backgroundColor: style.accent + "22" }]}>
          <AppIcon name={ACCOUNT_ICON[item.account.type]} size={15} color={style.accent} />
        </View>
      </View>

      {isMulti ? (
        <>
          {item.assets.slice(0, 3).map((e) => (
            <View key={e.asset.ticker} style={cSt.assetRow}>
              <Text style={cSt.assetTicker}>{e.asset.ticker}</Text>
              <Text style={cSt.assetAmt} numberOfLines={1}>
                {hideBalances ? "••••" : formatAmount(e.balance, e.asset.ticker)}
              </Text>
            </View>
          ))}
          <Text style={cSt.totalLine}>
            {hideBalances ? "≈ ••••" : `≈ $${item.totalUsd.toLocaleString("en-US", { maximumFractionDigits: 0 })} USD`}
          </Text>
        </>
      ) : (
        <>
          <Text
            style={[cSt.balance, { color: isNeg && !hideBalances ? "#FFADAD" : "#FFFFFF" }]}
            numberOfLines={1}
          >
            {hideBalances ? "••••••" : formatAmount(primary?.balance ?? 0, primary?.asset.ticker ?? item.account.currency)}
          </Text>
          <Text style={cSt.accountOwner}>{item.account.owner}</Text>
        </>
      )}
    </TouchableOpacity>
  );
}

function getAccountLabel(tx: Transaction, accountMap: Record<string, Account>): string | null {
  const from = tx.fromAccountId ? accountMap[tx.fromAccountId]?.name : null;
  const to = tx.toAccountId ? accountMap[tx.toAccountId]?.name : null;
  if (tx.type === "income") return to ? `→ ${to}` : null;
  if (tx.type === "expense") return from ?? null;
  if (tx.type === "transfer" || tx.type === "exchange") {
    if (from && to) return `${from} → ${to}`;
    return from ?? to ?? null;
  }
  return from ?? to ?? null;
}

function makeRowStyles(C: AppColors) {
  return StyleSheet.create({
    row: { flexDirection: "row", alignItems: "center", backgroundColor: C.card, borderRadius: 14, padding: 14, marginBottom: 10, ...shadow(0.04, 2, 6, 1) },
    iconCircle: { width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center", marginRight: 12 },
    iconText: { fontSize: 18, fontWeight: "700" },
    info: { flex: 1 },
    txLabel: { fontSize: 14, fontWeight: "700", color: C.text },
    txAccounts: { fontSize: 11, color: C.sub, marginTop: 1 },
    txDate: { fontSize: 12, color: C.sub, marginTop: 2 },
    note: { fontSize: 12, color: C.sub, maxWidth: 80, marginRight: 8 },
    amount: { fontSize: 15, fontWeight: "700" },
  });
}

function TransactionRow({ tx, accountMap }: { tx: Transaction; accountMap: Record<string, Account> }) {
  const { colors: C, hideBalances } = useTheme();
  const rSt = useMemo(() => makeRowStyles(C), [C]);
  const color = txColor(tx.type);
  const amount = tx.amountFrom ?? tx.amountTo ?? 0;
  const currency = tx.currencyFrom ?? tx.currencyTo ?? accountMap[tx.fromAccountId ?? ""]?.currency ?? "";
  const sign = tx.type === "income" ? "+" : tx.type === "expense" ? "-" : "";
  const accountLabel = getAccountLabel(tx, accountMap);
  return (
    <View style={rSt.row}>
      <View style={[rSt.iconCircle, { backgroundColor: color + "22" }]}>
        <Text style={[rSt.iconText, { color }]}>{txIcon(tx.type)}</Text>
      </View>
      <View style={rSt.info}>
        <Text style={rSt.txLabel}>{txLabel(tx.type)}</Text>
        {accountLabel ? <Text style={rSt.txAccounts} numberOfLines={1}>{accountLabel}</Text> : null}
        <Text style={rSt.txDate}>{formatDate(tx.date)}</Text>
      </View>
      {tx.note ? <Text style={rSt.note} numberOfLines={1}>{tx.note}</Text> : null}
      <Text style={[rSt.amount, { color }]}>{hideBalances ? "••••" : `${sign}${formatAmount(amount, currency)}`}</Text>
    </View>
  );
}
// BottomBar replaced by shared BottomNav component

function LotRow({ lot, instrument, accountMap, hideBalances }: { lot: InvestmentLot; instrument?: InvestmentInstrument; accountMap: Record<string, Account>; hideBalances: boolean }) {
  const { colors: C } = useTheme();
  const rSt = useMemo(() => makeRowStyles(C), [C]);
  const isBuy = lot.quantity > 0;
  const color = isBuy ? "#00C897" : "#FF6B6B";
  const qty = Math.abs(lot.quantity);
  const amount = qty * lot.pricePerUnit;
  const ticker = instrument?.ticker ?? "—";
  const typeLabel = isBuy ? "Compra" : "Venta";
  const accountName = accountMap[lot.accountId]?.name ?? null;
  return (
    <View style={rSt.row}>
      <View style={[rSt.iconCircle, { backgroundColor: color + "22" }]}>
        <Text style={[rSt.iconText, { color }]}>{isBuy ? "▲" : "▼"}</Text>
      </View>
      <View style={rSt.info}>
        <Text style={rSt.txLabel}>{ticker} · {typeLabel} {qty % 1 === 0 ? qty.toFixed(0) : qty.toFixed(4)} acc.</Text>
        {accountName ? <Text style={rSt.txAccounts} numberOfLines={1}>{accountName}</Text> : null}
        <Text style={rSt.txDate}>{formatDate(lot.date)}</Text>
      </View>
      {lot.note ? <Text style={rSt.note} numberOfLines={1}>{lot.note}</Text> : null}
      <Text style={[rSt.amount, { color }]}>{hideBalances ? "••••" : `${isBuy ? "+" : "-"}${formatAmount(amount, lot.currency)}`}</Text>
    </View>
  );
}

export default function HomeScreen() {
  const { colors: C, isDark, hideBalances } = useTheme();
  const s = useMemo(() => makeHomeStyles(C), [C]);
  const [activeView, setActiveView] = useState<"liquid" | "invest">("liquid");
  const [balances, setBalances] = useState<AccountBalance[]>([]);
  const [liquidItems, setLiquidItems] = useState<AccountWithAssets[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accountMap, setAccountMap] = useState<Record<string, Account>>({});
  const [lots, setLots] = useState<InvestmentLot[]>([]);
  const [instrumentMap, setInstrumentMap] = useState<Record<string, InvestmentInstrument>>({});
  const [exchangeRate, setExchangeRate] = useState<ExchangeRate | null>(null);
  const [filter, setFilter] = useState<FilterKey>("all");
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  async function load() {
    try {
      await refreshAssetPrices();
      const [bals, txs, accs, allLots, allInst] = await Promise.all([
        getAllBalances(), getAllTransactions(), getAllAccounts(), getAllLots(), getAllInstruments(),
      ]);
      setBalances(bals);
      setTransactions(txs);
      const map: Record<string, Account> = {};
      accs.forEach((a) => (map[a.id] = a));
      setAccountMap(map);
      setLots(allLots);
      const iMap: Record<string, InvestmentInstrument> = {};
      allInst.forEach((i) => (iMap[i.id] = i));
      setInstrumentMap(iMap);

      // Load asset balances for ALL non-broker active accounts (unified carousel)
      const nonBrokerAccs = accs.filter((a) => a.isActive && a.type !== "broker");
      const items = await Promise.all(
        nonBrokerAccs.map(async (account) => {
          const assets = await getAccountAssetBalances(account);
          const totalUsd = assets.reduce((s, e) => s + e.balanceUsd, 0);
          return { account, assets, totalUsd };
        })
      );
      setLiquidItems(items);
    } catch (e) { console.error(e); }
  }

  useFocusEffect(useCallback(() => {
    setLoading(true);
    load().finally(() => setLoading(false));
  }, []));

  useEffect(() => { fetchExchangeRate().then(setExchangeRate); }, []);

  async function onRefresh() {
    setRefreshing(true);
    await Promise.all([load(), fetchExchangeRate().then(setExchangeRate)]);
    setRefreshing(false);
  }

  const arsAccounts = balances.filter((b) => b.account.currency === "ARS" && b.account.type !== "broker");
  const usdAccounts = balances.filter((b) => b.account.currency === "USD" && b.account.type !== "broker");
  const investAccounts = balances.filter((b) => b.account.type === "broker");

  const cryptoTotalUsd = liquidItems
    .filter((i) => i.account.currency !== "ARS" && i.account.currency !== "USD")
    .reduce((s, i) => s + i.totalUsd, 0);
  const totalARS = arsAccounts.reduce((s, b) => s + b.balance, 0);
  const totalUSD = usdAccounts.reduce((s, b) => s + b.balance, 0) + cryptoTotalUsd;
  const totalARSEquiv = exchangeRate ? totalARS + totalUSD * exchangeRate.blue : null;
  const totalUSDEquiv = exchangeRate ? totalUSD + totalARS / exchangeRate.blue : null;
  const filtered = filter === "all" ? transactions : transactions.filter((t) => t.type === filter);

  const monthName = new Date().toLocaleDateString("es-AR", { month: "long", year: "numeric" });
  const cashflow = useMemo(() => {
    const now = new Date();
    const currentYM = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    type Bucket = { incomeARS: number; expenseARS: number; incomeUSD: number; expenseUSD: number };
    const monthly: Record<string, Bucket> = {};
    for (const tx of transactions) {
      if (tx.type !== "income" && tx.type !== "expense") continue;
      const ym = tx.date.slice(0, 7);
      const amount = tx.amountFrom ?? tx.amountTo ?? 0;
      const cur = (tx.currencyFrom ?? tx.currencyTo ?? "ARS").toUpperCase();
      if (!monthly[ym]) monthly[ym] = { incomeARS: 0, expenseARS: 0, incomeUSD: 0, expenseUSD: 0 };
      if (tx.type === "income") {
        if (cur === "USD") monthly[ym].incomeUSD += amount;
        else monthly[ym].incomeARS += amount;
      } else {
        if (cur === "USD") monthly[ym].expenseUSD += amount;
        else monthly[ym].expenseARS += amount;
      }
    }
    const cur = monthly[currentYM] ?? { incomeARS: 0, expenseARS: 0, incomeUSD: 0, expenseUSD: 0 };
    const pastYMs = Object.keys(monthly)
      .filter((ym) => ym < currentYM)
      .sort()
      .slice(-6);
    const monthsCount = pastYMs.length;
    const avg = (key: keyof Bucket) =>
      monthsCount > 0
        ? pastYMs.reduce((sum, ym) => sum + (monthly[ym]?.[key] ?? 0), 0) / monthsCount
        : 0;
    return {
      curIncomeARS: cur.incomeARS,
      curExpenseARS: cur.expenseARS,
      curIncomeUSD: cur.incomeUSD,
      curExpenseUSD: cur.expenseUSD,
      avgIncomeARS: avg("incomeARS"),
      avgExpenseARS: avg("expenseARS"),
      monthsCount,
      hasHistory: monthsCount > 0,
    };
  }, [transactions]);

  const investTotalUSD = investAccounts.filter((b) => b.account.currency === "USD").reduce((s, b) => s + b.balance, 0);
  const investTotalARS = investAccounts.filter((b) => b.account.currency === "ARS").reduce((s, b) => s + b.balance, 0);
  const investEquivARS = exchangeRate ? investTotalARS + investTotalUSD * exchangeRate.blue : null;
  const investEquivUSD = exchangeRate ? investTotalUSD + investTotalARS / exchangeRate.blue : null;

  const investCashflow = useMemo(() => {
    const now = new Date();
    const currentYM = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    type CurBucket = { USD: number; ARS: number };
    const monthly: Record<string, CurBucket> = {};
    for (const lot of lots) {
      if (lot.quantity <= 0) continue;
      const ym = lot.date.slice(0, 7);
      if (!monthly[ym]) monthly[ym] = { USD: 0, ARS: 0 };
      const cur = lot.currency as "USD" | "ARS";
      monthly[ym][cur] += lot.quantity * lot.pricePerUnit;
    }
    const cur = monthly[currentYM] ?? { USD: 0, ARS: 0 };
    const pastYMs = Object.keys(monthly).filter((ym) => ym < currentYM).sort().slice(-6);
    const mc = pastYMs.length;
    const avgUSD = mc > 0 ? pastYMs.reduce((s, ym) => s + (monthly[ym]?.USD ?? 0), 0) / mc : 0;
    const avgARS = mc > 0 ? pastYMs.reduce((s, ym) => s + (monthly[ym]?.ARS ?? 0), 0) / mc : 0;
    return { curUSD: cur.USD, curARS: cur.ARS, avgUSD, avgARS, monthsCount: mc };
  }, [lots]);

  return (
    <SafeAreaView style={s.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor={C.headerBg} />

      {/* ── Sticky header ── */}
      <View style={s.header}>
        <View style={s.headerLeft}>
          <Text style={s.headerTitle}>Mis Finanzas</Text>
          <Text style={s.headerDate}>{todayLabel()}</Text>
        </View>
        <TouchableOpacity
          onPress={() => router.push("/modals/settings" as any)}
          style={{ padding: 6, marginTop: 2 }}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <AppIcon name="settings" size={22} color="rgba(255,255,255,0.65)" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={s.scroll}
        contentContainerStyle={s.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.accent} colors={[C.accent]} />}
        showsVerticalScrollIndicator={false}
      >
        {/* View tab switcher */}
        <View style={s.viewTabsRow}>
          <TouchableOpacity
            style={[s.viewTab, activeView === "liquid" && s.viewTabActive]}
            onPress={() => setActiveView("liquid")}
          >
            <Text style={[s.viewTabText, activeView === "liquid" && s.viewTabTextActive]}>Activos Líquidos</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[s.viewTab, activeView === "invest" && s.viewTabActive]}
            onPress={() => setActiveView("invest")}
          >
            <Text style={[s.viewTabText, activeView === "invest" && s.viewTabTextActive]}>Inversiones</Text>
          </TouchableOpacity>
        </View>

        {activeView === "liquid" ? (
          <>
            {/* Account rows: ARS + USD (no broker) */}
            {loading ? (
              <View style={s.loadingRow}><ActivityIndicator color="#FFFFFF" /></View>
            ) : liquidItems.length === 0 ? (
              <View style={s.emptyCards}>
                <Text style={s.emptyCardsText}>
                  No tenés cuentas.{" "}
                  <Text style={s.emptyCardsLink} onPress={() => router.push("/modals/new-account" as any)}>Crear una</Text>
                </Text>
              </View>
            ) : (
              <View style={s.accountRows}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.rowCards}>
                  {liquidItems.map((item) => (
                    <UnifiedAccountCard key={item.account.id} item={item} />
                  ))}
                </ScrollView>
              </View>
            )}

            {/* Totals card */}
            <View style={s.totalsCard}>
              <Text style={s.totalsLabel}>Balance líquido</Text>
              <View style={s.totalsRow}>
                <View style={[s.totalItem, s.totalItemPrimary]}>
                  <Text style={s.totalCurrency}>ARS</Text>
                  <Text style={[s.totalAmount, s.totalAmountPrimary]}>{hideBalances ? "••••••" : formatAmount(totalARS, "")}</Text>
                </View>
                <View style={s.totalDivider} />
                <View style={s.totalItem}>
                  <Text style={s.totalCurrency}>USD</Text>
                  <Text style={s.totalAmount}>{hideBalances ? "••••••" : formatAmount(totalUSD, "")}</Text>
                </View>
              </View>
              {totalARSEquiv !== null && (
                <Text style={s.totalEquiv}>{hideBalances ? "≈ •••••• · ≈ ••••••" : `≈ ${formatAmount(totalARSEquiv, "ARS")} · ≈ ${formatAmount(totalUSDEquiv ?? 0, "USD")} en blue`}</Text>
              )}
              <View style={s.ratePill}>
                {exchangeRate ? (
                  <Text style={s.rateText}>
                    Blue ${exchangeRate.blue.toLocaleString("es-AR")} · Oficial ${exchangeRate.oficial.toLocaleString("es-AR")}
                  </Text>
                ) : (
                  <Text style={s.rateText}>Cargando cotización…</Text>
                )}
              </View>
            </View>

            {/* Cashflow card */}
            <View style={s.cashCard}>
              <Text style={s.cashTitle}>Flujo · {monthName}</Text>
              <View style={s.cashGrid}>
                <View style={s.cashCell}>
                  <Text style={s.cashCellLabel}>↑ Ingresos del mes</Text>
                  <Text style={[s.cashCellValue, { color: "#00C897" }]}>
                    {hideBalances ? "••••" : formatAmount(cashflow.curIncomeARS, "ARS")}
                  </Text>
                  {cashflow.curIncomeUSD > 0 && !hideBalances && (
                    <Text style={s.cashCellSub}>+{formatAmount(cashflow.curIncomeUSD, "USD")}</Text>
                  )}
                </View>
                <View style={s.cashDivider} />
                <View style={s.cashCell}>
                  <Text style={s.cashCellLabel}>↓ Egresos del mes</Text>
                  <Text style={[s.cashCellValue, { color: "#FF6B6B" }]}>
                    {hideBalances ? "••••" : formatAmount(cashflow.curExpenseARS, "ARS")}
                  </Text>
                  {cashflow.curExpenseUSD > 0 && !hideBalances && (
                    <Text style={s.cashCellSub}>-{formatAmount(cashflow.curExpenseUSD, "USD")}</Text>
                  )}
                </View>
              </View>
              {cashflow.hasHistory && (
                <>
                  <View style={s.cashSep} />
                  <View style={s.cashGrid}>
                    <View style={s.cashCell}>
                      <Text style={s.cashCellLabel}>~ Prom. ingresos</Text>
                      <Text style={[s.cashCellValue, { color: C.text, fontSize: 14 }]}>
                        {hideBalances ? "••••" : formatAmount(Math.round(cashflow.avgIncomeARS), "ARS")}
                      </Text>
                    </View>
                    <View style={s.cashDivider} />
                    <View style={s.cashCell}>
                      <Text style={s.cashCellLabel}>~ Prom. egresos</Text>
                      <Text style={[s.cashCellValue, { color: C.text, fontSize: 14 }]}>
                        {hideBalances ? "••••" : formatAmount(Math.round(cashflow.avgExpenseARS), "ARS")}
                      </Text>
                    </View>
                  </View>
                  <Text style={s.cashHistoryNote}>
                    Promedio sobre los últimos {cashflow.monthsCount} mes{cashflow.monthsCount !== 1 ? "es" : ""}
                  </Text>
                </>
              )}
            </View>

            {/* Filter pills */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filterRow}>
              {FILTERS.map((f) => (
                <TouchableOpacity key={f.key} style={[s.pill, filter === f.key && s.pillActive]} onPress={() => setFilter(f.key)}>
                  <Text style={[s.pillText, filter === f.key && s.pillTextActive]}>{f.label}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Transaction list */}
            <View style={s.txSection}>
              <View style={s.txSectionHeader}>
                <Text style={s.sectionTitle}>
                  {filter === "all" ? "Movimientos recientes" : FILTERS.find((f) => f.key === filter)?.label}
                </Text>
                <TouchableOpacity onPress={() => router.push("/modals/transactions" as any)}>
                  <Text style={s.seeAllBtn}>Ver todos →</Text>
                </TouchableOpacity>
              </View>
              {loading ? (
                <ActivityIndicator color={C.accent} style={{ marginTop: 20 }} />
              ) : filtered.length === 0 ? (
                <View style={s.emptyTx}>
                  <View style={[s.emptyTxIcon, { borderColor: C.accent + "30", backgroundColor: C.accent + "0D" }]}>
                    <Text style={{ fontSize: 26, color: C.accent }}>↕</Text>
                  </View>
                  <Text style={[s.emptyTxTitle, { color: C.text }]}>Sin movimientos aún</Text>
                  <Text style={[s.emptyTxSub, { color: C.sub }]}>
                    {"Cada registro es un paso hacia\nentender tu situación financiera."}
                  </Text>
                  <TouchableOpacity
                    style={[s.emptyTxCta, { backgroundColor: C.accent }]}
                    onPress={() => router.push("/modals/new-transaction" as any)}
                    activeOpacity={0.85}
                  >
                    <Text style={s.emptyTxCtaText}>+ Registrar movimiento</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <>
                  {filtered.slice(0, 15).map((tx) => <TransactionRow key={tx.id} tx={tx} accountMap={accountMap} />)}
                  {filtered.length > 15 && (
                    <TouchableOpacity style={s.moreTxBtn} onPress={() => router.push("/modals/transactions" as any)}>
                      <Text style={s.moreTxText}>Ver {filtered.length - 15} movimientos más →</Text>
                    </TouchableOpacity>
                  )}
                </>
              )}
            </View>
          </>
        ) : (
          <>
            {/* Broker account cards */}
            {loading ? (
              <View style={s.loadingRow}><ActivityIndicator color="#FFFFFF" /></View>
            ) : investAccounts.length === 0 ? (
              <View style={s.emptyCards}>
                <Text style={s.emptyCardsText}>No tenés cuentas de inversión.</Text>
              </View>
            ) : (
              <View style={s.accountRows}>
                <View style={s.accountRow}>
                  <Text style={s.rowLabel}>Cuentas broker</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.rowCards}>
                    {investAccounts.map((item) => {
                      const style = ACCOUNT_TYPE_STYLE[item.account.type];
                      return (
                        <TouchableOpacity
                          key={item.account.id}
                          style={[cSt.card, {
                            backgroundColor: style.bg,
                            width: 155,
                            borderWidth: 1,
                            borderColor: "rgba(255,255,255,0.07)",
                          }]}
                          onPress={() => router.push(`/modals/account-detail?id=${item.account.id}` as any)}
                          activeOpacity={0.82}
                        >
                          <View style={cSt.cardTop}>
                            <Text style={cSt.accountName} numberOfLines={1}>{item.account.name}</Text>
                            <View style={[cSt.typeTag, { backgroundColor: style.accent + "22" }]}>
                              <AppIcon name={ACCOUNT_ICON[item.account.type]} size={15} color={style.accent} />
                            </View>
                          </View>
                          <Text style={cSt.balance} numberOfLines={1}>
                            {hideBalances ? "••••••" : formatAmount(item.balance, item.account.currency)}
                          </Text>
                          <Text style={cSt.accountOwner}>{item.account.owner}</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              </View>
            )}

            {/* Investment balance card */}
            <View style={s.totalsCard}>
              <Text style={s.totalsLabel}>Portafolio total</Text>
              <View style={s.totalsRow}>
                {investTotalUSD > 0 && (
                  <View style={s.totalItem}>
                    <Text style={s.totalCurrency}>USD</Text>
                    <Text style={s.totalAmount}>{hideBalances ? "••••••" : formatAmount(investTotalUSD, "")}</Text>
                  </View>
                )}
                {investTotalUSD > 0 && investTotalARS > 0 && <View style={s.totalDivider} />}
                {investTotalARS > 0 && (
                  <View style={s.totalItem}>
                    <Text style={s.totalCurrency}>ARS</Text>
                    <Text style={s.totalAmount}>{hideBalances ? "••••••" : formatAmount(investTotalARS, "")}</Text>
                  </View>
                )}
              </View>
              {investEquivARS !== null && (
                <Text style={s.totalEquiv}>
                  {hideBalances ? "≈ •••••• · ≈ ••••••" : `≈ ${formatAmount(investEquivARS, "ARS")} · ≈ ${formatAmount(investEquivUSD ?? 0, "USD")} en blue`}
                </Text>
              )}
              <View style={s.ratePill}>
                {exchangeRate ? (
                  <Text style={s.rateText}>
                    Blue ${exchangeRate.blue.toLocaleString("es-AR")} · Oficial ${exchangeRate.oficial.toLocaleString("es-AR")}
                  </Text>
                ) : (
                  <Text style={s.rateText}>Cargando cotización…</Text>
                )}
              </View>
            </View>

            {/* Investment cashflow card */}
            <View style={s.cashCard}>
              <Text style={s.cashTitle}>Flujo de inversión · {monthName}</Text>
              <View style={s.cashGrid}>
                <View style={s.cashCell}>
                  <Text style={s.cashCellLabel}>↑ Este mes</Text>
                  {investCashflow.curUSD > 0 && (
                    <Text style={[s.cashCellValue, { color: "#00C897" }]}>
                      {hideBalances ? "••••" : formatAmount(investCashflow.curUSD, "USD")}
                    </Text>
                  )}
                  {investCashflow.curARS > 0 && (
                    <Text style={[s.cashCellValue, { color: "#00C897", fontSize: 14 }]}>
                      {hideBalances ? "••••" : formatAmount(investCashflow.curARS, "ARS")}
                    </Text>
                  )}
                  {investCashflow.curUSD === 0 && investCashflow.curARS === 0 && (
                    <Text style={[s.cashCellValue, { color: C.sub, fontSize: 14 }]}>Sin compras</Text>
                  )}
                </View>
                {investCashflow.monthsCount > 0 && (
                  <>
                    <View style={s.cashDivider} />
                    <View style={s.cashCell}>
                      <Text style={s.cashCellLabel}>~ Prom. mensual</Text>
                      {investCashflow.avgUSD > 0 && (
                        <Text style={[s.cashCellValue, { color: C.text, fontSize: 14 }]}>
                          {hideBalances ? "••••" : formatAmount(Math.round(investCashflow.avgUSD), "USD")}
                        </Text>
                      )}
                      {investCashflow.avgARS > 0 && (
                        <Text style={[s.cashCellValue, { color: C.text, fontSize: 13 }]}>
                          {hideBalances ? "••••" : formatAmount(Math.round(investCashflow.avgARS), "ARS")}
                        </Text>
                      )}
                    </View>
                  </>
                )}
              </View>
              {investCashflow.monthsCount > 0 && (
                <Text style={s.cashHistoryNote}>
                  Promedio sobre los últimos {investCashflow.monthsCount} mes{investCashflow.monthsCount !== 1 ? "es" : ""}
                </Text>
              )}
            </View>

            {/* Lot movements */}
            <View style={s.txSection}>
              <View style={s.txSectionHeader}>
                <Text style={s.sectionTitle}>Operaciones</Text>
              </View>
              {loading ? (
                <ActivityIndicator color={C.accent} style={{ marginTop: 20 }} />
              ) : lots.length === 0 ? (
                <View style={s.emptyTx}><Text style={s.emptyTxText}>No hay operaciones de inversión.</Text></View>
              ) : (
                lots.slice(0, 20).map((lot) => (
                  <LotRow key={lot.id} lot={lot} instrument={instrumentMap[lot.instrumentId]} accountMap={accountMap} hideBalances={hideBalances} />
                ))
              )}
            </View>
          </>
        )}
      </ScrollView>

      <BottomNav activeTab="home" />
    </SafeAreaView>
  );
}

function makeHomeStyles(C: AppColors) {
  return StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: C.headerBg, paddingTop: Platform.OS === "android" ? (StatusBar.currentHeight ?? 0) : 0 },
  scroll: { flex: 1, backgroundColor: C.bg },
  scrollContent: { paddingBottom: 32 },
  header: { backgroundColor: C.headerBg, paddingHorizontal: 24, paddingTop: 20, paddingBottom: 14, flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  headerLeft: { flex: 1 },
  headerTitle: { color: "#FFFFFF", fontSize: 26, fontWeight: "800" },
  headerDate: { color: "rgba(255,255,255,0.55)", fontSize: 13, marginTop: 2, textTransform: "capitalize" },
  viewTabsRow: { backgroundColor: C.headerBg, flexDirection: "row", paddingHorizontal: 20, paddingBottom: 16, gap: 10 },
  viewTab: { flex: 1, paddingVertical: 9, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.12)", alignItems: "center" },
  viewTabActive: { backgroundColor: C.accent },
  viewTabText: { fontSize: 13, fontWeight: "700", color: "rgba(255,255,255,0.6)" },
  viewTabTextActive: { color: "#FFFFFF" },
  loadingRow: { height: 120, backgroundColor: C.headerBg, alignItems: "center", justifyContent: "center" },
  accountRows: { backgroundColor: C.headerBg, paddingBottom: 32, paddingTop: 4 },
  accountRow: { marginBottom: 10 },
  rowLabel: { color: "rgba(255,255,255,0.55)", fontSize: 11, fontWeight: "700", letterSpacing: 0.8, textTransform: "uppercase", paddingHorizontal: 24, marginBottom: 8 },
  rowCards: { paddingHorizontal: 24 },
  emptyCards: { height: 100, backgroundColor: C.headerBg, alignItems: "center", justifyContent: "center", paddingBottom: 16 },
  emptyCardsText: { color: "rgba(255,255,255,0.65)", fontSize: 14 },
  emptyCardsLink: { color: C.accent, fontWeight: "700" },
  totalsCard: { backgroundColor: C.card, borderRadius: 24, marginHorizontal: 20, marginTop: -16, padding: 20, ...shadow(0.08, 4, 16, 4), marginBottom: 20, borderWidth: 1, borderColor: C.border },
  totalsLabel: { fontSize: 10, fontWeight: "700", color: C.sub, textTransform: "uppercase", letterSpacing: 1.2, marginBottom: 14 },
  totalsRow: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
  totalItem: { flex: 1, alignItems: "center" },
  totalItemPrimary: { alignItems: "flex-start", paddingLeft: 4 },
  totalDivider: { width: StyleSheet.hairlineWidth, height: 52, backgroundColor: C.border, marginHorizontal: 8 },
  totalCurrency: { fontSize: 11, fontWeight: "700", color: C.accent, letterSpacing: 1.2, marginBottom: 3, textTransform: "uppercase" },
  totalAmount: { fontSize: 26, fontWeight: "800", color: C.text },
  totalAmountPrimary: { fontSize: 32, letterSpacing: -0.5 },
  totalEquiv: { textAlign: "center", fontSize: 12, color: C.sub, marginBottom: 10, marginTop: 2 },
  ratePill: { backgroundColor: C.accentDim, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7, alignSelf: "center" },
  rateText: { fontSize: 12, color: C.accent, fontWeight: "600" },
  filterRow: { paddingHorizontal: 20, paddingBottom: 12, gap: 8 },
  pill: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: C.card, borderWidth: 1, borderColor: C.border },
  pillActive: { backgroundColor: C.accent, borderColor: C.accent },
  pillText: { fontSize: 13, fontWeight: "600", color: C.sub },
  pillTextActive: { color: "#FFFFFF" },
  txSection: { paddingHorizontal: 20 },
  txSectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 },
  sectionTitle: { fontSize: 17, fontWeight: "700", color: C.text },
  seeAllBtn: { fontSize: 13, fontWeight: "600", color: C.accent },
  emptyTx: { alignItems: "center", paddingVertical: 48, paddingHorizontal: 20 },
  emptyTxText: { color: C.sub, fontSize: 14 },
  emptyTxIcon: { width: 64, height: 64, borderRadius: 32, alignItems: "center", justifyContent: "center", marginBottom: 18, borderWidth: 1.5 },
  emptyTxTitle: { fontSize: 17, fontWeight: "700", marginBottom: 8 },
  emptyTxSub: { fontSize: 13, textAlign: "center", lineHeight: 20, marginBottom: 28 },
  emptyTxCta: { borderRadius: 24, paddingHorizontal: 22, paddingVertical: 11 },
  emptyTxCtaText: { color: "#064E3B", fontWeight: "700", fontSize: 14 },
  moreTxBtn: { paddingVertical: 14, alignItems: "center", borderRadius: 12, backgroundColor: C.accentDim, marginTop: 4, marginBottom: 8 },
  moreTxText: { color: C.accent, fontWeight: "700", fontSize: 14 },
  cashCard: { backgroundColor: C.card, borderRadius: 20, marginHorizontal: 20, marginBottom: 20, padding: 18, ...shadow(0.05, 2, 10, 2) },
  cashTitle: { fontSize: 11, fontWeight: "700", color: C.sub, textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 14 },
  cashGrid: { flexDirection: "row", alignItems: "center" },
  cashCell: { flex: 1, alignItems: "center" },
  cashDivider: { width: 1, height: 40, backgroundColor: C.border, marginHorizontal: 8 },
  cashCellLabel: { fontSize: 11, color: C.sub, fontWeight: "600", marginBottom: 4 },
  cashCellValue: { fontSize: 18, fontWeight: "800" },
  cashCellSub: { fontSize: 11, color: C.sub, marginTop: 2 },
  cashSep: { height: 1, backgroundColor: C.border, marginVertical: 14 },
  cashHistoryNote: { textAlign: "center", fontSize: 11, color: C.sub, marginTop: 8, fontStyle: "italic" },
  });
}
