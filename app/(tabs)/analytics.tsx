import React, { useCallback, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Dimensions,
  Platform,
  StatusBar,
} from "react-native";
import { useFocusEffect } from "expo-router";
import { BarChart, LineChart, PieChart } from "react-native-chart-kit";
import { getAllTransactions } from "../../src/repositories/transactionRepository";
import { getAllCategories } from "../../src/repositories/categoryRepository";
import { getAllAccounts } from "../../src/repositories/accountRepository";
import { getAllDebts } from "../../src/repositories/debtRepository";
import { calculateBalance } from "../../src/services/balanceService";
import { getAllLots, getAllInstruments } from "../../src/repositories/investmentRepository";
import type { Transaction, Category, Account, Debt, InvestmentLot, InvestmentInstrument } from "../../src/models/types";
import { formatAmount } from "../../src/utils/helpers";
import { shadow } from "../../src/utils/shadow";
import BottomNav from "../../src/components/BottomNav";
import AppIcon, { AppIconName } from "../../src/components/AppIcon";
import { useTheme } from "../../src/theme/ThemeContext";
import type { AppColors } from "../../src/theme";

const { width: SCREEN_W } = Dimensions.get("window");
const CHART_W = Math.min(SCREEN_W - 32, 520);

function makeChartConfig(C: AppColors) {
  return {
    backgroundGradientFrom: C.card,
    backgroundGradientTo: C.card,
    decimalPlaces: 0,
    color: (opacity = 1) => `rgba(0, 200, 151, ${opacity})`,
    labelColor: (opacity = 1) => C.sub + Math.round(opacity * 255).toString(16).padStart(2, "0"),
    style: { borderRadius: 16 },
    propsForDots: { r: "4", strokeWidth: "2", stroke: "#00C897" },
    propsForBackgroundLines: { stroke: C.border, strokeWidth: 1 },
  };
}

function makeStyles(C: AppColors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: C.headerBg, paddingTop: Platform.OS === "android" ? (StatusBar.currentHeight ?? 0) : 0 },
    header: { backgroundColor: C.headerBg, paddingTop: 20, paddingBottom: 20, paddingHorizontal: 24 },
    headerTitle: { color: "#FFF", fontSize: 26, fontWeight: "800" },
    headerSub: { color: "rgba(255,255,255,0.55)", fontSize: 13, marginTop: 2 },
    scroll: { padding: 16 },
    periodRow: { flexDirection: "row", gap: 8, marginBottom: 14 },
    periodBtn: { flex: 1, paddingVertical: 8, borderRadius: 10, backgroundColor: C.card, borderWidth: 1, borderColor: C.border, alignItems: "center" },
    periodBtnActive: { backgroundColor: C.accent, borderColor: C.accent },
    periodText: { color: C.sub, fontWeight: "600", fontSize: 12 },
    periodTextActive: { color: "#0A3D2E" },
    tabBar: { flexDirection: "row", backgroundColor: C.bg, borderRadius: 14, padding: 4, marginBottom: 16, gap: 8, ...shadow(0.05, 2, 6, 1) },
    tabBtn: { flex: 1, alignItems: "center", paddingVertical: 10, borderRadius: 12, gap: 3, backgroundColor: C.card, borderWidth: 1.5, borderColor: C.border },
    tabBtnActive: { backgroundColor: C.accent, borderColor: C.accent },
    tabLabel: { fontSize: 10, color: C.sub, fontWeight: "600" },
    tabLabelActive: { color: "#0A3D2E" },
    statsRow: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 16 },
    statCard: { backgroundColor: C.card, borderRadius: 14, padding: 14, flex: 1, minWidth: 120, ...shadow(0.05, 2, 6, 1) },
    statLabel: { color: C.sub, fontSize: 11, fontWeight: "600", marginBottom: 4 },
    statValue: { fontSize: 16, fontWeight: "700", color: C.text },
    statSub: { color: C.sub, fontSize: 11, marginTop: 2 },
    chartCard: { backgroundColor: C.card, borderRadius: 16, padding: 16, marginBottom: 14, ...shadow(0.05, 2, 6, 1), overflow: "hidden" },
    chart: { borderRadius: 12, marginTop: 8 },
    sectionHeader: { marginBottom: 4 },
    sectionTitle: { fontSize: 14, fontWeight: "700", color: C.text },
    sectionSub: { fontSize: 11, color: C.sub, marginTop: 2 },
    chartToggle: { flexDirection: "row", gap: 8, marginBottom: 14 },
    chartToggleBtn: { flex: 1, paddingVertical: 10, borderRadius: 12, backgroundColor: C.card, borderWidth: 1, borderColor: C.border, alignItems: "center" },
    chartToggleBtnActive: { backgroundColor: C.accent, borderColor: C.accent },
    chartToggleTxt: { color: C.sub, fontWeight: "600", fontSize: 13 },
    chartToggleTxtActive: { color: "#0A3D2E" },
    emptyChart: { alignItems: "center", paddingVertical: 32 },
    emptyChartText: { color: C.sub, fontSize: 13 },
    catListRow: { flexDirection: "row", alignItems: "center", paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.border },
    catDot: { width: 10, height: 10, borderRadius: 5, marginRight: 10 },
    catListName: { flex: 1, fontSize: 13, fontWeight: "500", color: C.text },
    catListPct: { fontSize: 12, color: C.sub, marginRight: 10, minWidth: 36, textAlign: "right" },
    catListAmount: { fontSize: 13, fontWeight: "700", color: C.text, minWidth: 80, textAlign: "right" },
    debtListRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.border, gap: 10 },
    debtListLeft: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10 },
    miniBarBg: { height: 4, backgroundColor: C.border, borderRadius: 2, marginTop: 4, overflow: "hidden" },
    miniBarFill: { height: 4, borderRadius: 2 },
    dashRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.border },
    dashName: { fontSize: 13, color: C.text, flex: 1 },
    dashAmount: { fontSize: 13, fontWeight: "600" },
    dashTotal: { marginTop: 8, borderTopWidth: 2, borderTopColor: C.border, borderBottomWidth: 0 },
    dashTotalLabel: { fontSize: 14, fontWeight: "700", color: C.text, flex: 1 },
    dashTotalAmount: { fontSize: 17, fontWeight: "800" },
  });
}

const CAT_COLORS = [
  "#00C897", "#3B82F6", "#8B5CF6", "#F59E0B", "#EF4444",
  "#EC4899", "#14B8A6", "#F97316", "#84CC16", "#6366F1",
  "#0EA5E9", "#A3E635", "#FB923C", "#C084FC", "#38BDF8",
];
type TabKey = "gastos" | "ingresos" | "deudas" | "patrimonio";
type PeriodKey = "1M" | "3M" | "6M" | "12M";

const PERIODS: { key: PeriodKey; label: string; months: number }[] = [
  { key: "1M", label: "1 mes", months: 1 },
  { key: "3M", label: "3 meses", months: 3 },
  { key: "6M", label: "6 meses", months: 6 },
  { key: "12M", label: "12 meses", months: 12 },
];

const TABS: { key: TabKey; label: string; icon: AppIconName }[] = [
  { key: "gastos",     label: "Gastos",     icon: "arrow-down" },
  { key: "ingresos",  label: "Ingresos",   icon: "arrow-up" },
  { key: "deudas",    label: "Deudas",     icon: "shield" },
  { key: "patrimonio",label: "Patrimonio", icon: "trending-up" },
];

const MONTHS_ES_SHORT = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

// ── Helpers ──────────────────────────────────────────────────────────────────

function getMonthKeys(months: number): string[] {
  const result: string[] = [];
  const d = new Date();
  for (let i = months - 1; i >= 0; i--) {
    const t = new Date(d.getFullYear(), d.getMonth() - i, 1);
    result.push(`${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}`);
  }
  return result;
}

function monthShortLabel(key: string): string {
  const [, m] = key.split("-");
  return MONTHS_ES_SHORT[parseInt(m) - 1];
}

function filterTxsByPeriod(txs: Transaction[], months: number): Transaction[] {
  const cutoff = new Date();
  cutoff.setMonth(cutoff.getMonth() - months);
  return txs.filter((t) => new Date(t.date) >= cutoff);
}

function expensesByMonth(txs: Transaction[], monthKeys: string[]): number[] {
  return monthKeys.map((mk) =>
    txs
      .filter((t) => t.type === "expense" && t.date.startsWith(mk) && t.currencyFrom === "ARS")
      .reduce((s, t) => s + (t.amountFrom ?? 0), 0)
  );
}

function incomeByMonth(txs: Transaction[], monthKeys: string[]): number[] {
  return monthKeys.map((mk) =>
    txs
      .filter((t) => t.type === "income" && t.date.startsWith(mk) && t.currencyTo === "ARS")
      .reduce((s, t) => s + (t.amountTo ?? 0), 0)
  );
}

interface PieSlice { name: string; population: number; color: string; legendFontColor: string; legendFontSize: number }

function expensePieData(txs: Transaction[], catMap: Record<string, Category>, subColor: string): PieSlice[] {
  const grouped: Record<string, number> = {};
  txs.filter((t) => t.type === "expense" && t.currencyFrom === "ARS").forEach((t) => {
    const key = t.categoryId ?? "__sin_categoria__";
    grouped[key] = (grouped[key] ?? 0) + (t.amountFrom ?? 0);
  });
  const total = Object.values(grouped).reduce((s, v) => s + v, 0);
  if (total === 0) return [];
  return Object.entries(grouped).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([id, amount], idx) => ({
    name: catMap[id]?.name ?? "Sin categoría",
    population: Math.round((amount / total) * 100),
    color: catMap[id]?.color ?? CAT_COLORS[idx % CAT_COLORS.length],
    legendFontColor: subColor,
    legendFontSize: 12,
  }));
}

function incomePieData(txs: Transaction[], catMap: Record<string, Category>, subColor: string): PieSlice[] {
  const grouped: Record<string, number> = {};
  txs.filter((t) => t.type === "income" && t.currencyTo === "ARS").forEach((t) => {
    const key = t.categoryId ?? "__otro__";
    grouped[key] = (grouped[key] ?? 0) + (t.amountTo ?? 0);
  });
  const total = Object.values(grouped).reduce((s, v) => s + v, 0);
  if (total === 0) return [];
  return Object.entries(grouped).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([id, amount], idx) => ({
    name: catMap[id]?.name ?? "Ingresos",
    population: Math.round((amount / total) * 100),
    color: CAT_COLORS[idx % CAT_COLORS.length],
    legendFontColor: subColor,
    legendFontSize: 12,
  }));
}

function debtPieData(debts: Debt[], subColor: string): PieSlice[] {
  const active = debts.filter((d) => d.status === "active" || d.status === "overdue").filter((d) => d.currency === "ARS");
  const total = active.reduce((s, d) => s + d.currentBalance, 0);
  if (total === 0) return [];
  return active.sort((a, b) => b.currentBalance - a.currentBalance).slice(0, 6).map((d, idx) => ({
    name: d.name.length > 14 ? d.name.slice(0, 13) + "…" : d.name,
    population: Math.round((d.currentBalance / total) * 100),
    color: CAT_COLORS[idx % CAT_COLORS.length],
    legendFontColor: subColor,
    legendFontSize: 12,
  }));
}

function savingsByMonth(txs: Transaction[], monthKeys: string[]): number[] {
  return monthKeys.map((mk) => {
    const inc = txs.filter((t) => t.type === "income" && t.date.startsWith(mk) && t.currencyTo === "ARS").reduce((s, t) => s + (t.amountTo ?? 0), 0);
    const exp = txs.filter((t) => t.type === "expense" && t.date.startsWith(mk) && t.currencyFrom === "ARS").reduce((s, t) => s + (t.amountFrom ?? 0), 0);
    return inc - exp;
  });
}

// ── Sub-componentes ───────────────────────────────────────────────────────────

function SectionTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  const { colors: C } = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);
  return (
    <View style={s.sectionHeader}>
      <Text style={s.sectionTitle}>{title}</Text>
      {subtitle && <Text style={s.sectionSub}>{subtitle}</Text>}
    </View>
  );
}

function EmptyChart({ message }: { message: string }) {
  const { colors: C } = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);
  return (
    <View style={s.emptyChart}>
      <View style={{ marginBottom: 12, opacity: 0.45 }}>
        <AppIcon name="chart-bar" size={38} color={C.sub} />
      </View>
      <Text style={s.emptyChartText}>{message}</Text>
    </View>
  );
}

function StatCard({ label, value, color, sub }: { label: string; value: string; color?: string; sub?: string }) {
  const { colors: C } = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);
  return (
    <View style={s.statCard}>
      <Text style={s.statLabel}>{label}</Text>
      <Text style={[s.statValue, color ? { color } : {}]}>{value}</Text>
      {sub && <Text style={s.statSub}>{sub}</Text>}
    </View>
  );
}

// ── Tab: Gastos ───────────────────────────────────────────────────────────────

function GastosTab({ txs, catMap }: { txs: Transaction[]; catMap: Record<string, Category> }) {
  const { colors: C } = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);
  const CHART_CONFIG = useMemo(() => makeChartConfig(C), [C]);
  const [chartType, setChartType] = useState<"pie" | "bar">("pie");
  const monthKeys = getMonthKeys(6);
  const expMonths = expensesByMonth(txs, monthKeys);
  const totalARS = txs.filter((t) => t.type === "expense" && t.currencyFrom === "ARS").reduce((s, t) => s + (t.amountFrom ?? 0), 0);
  const totalUSD = txs.filter((t) => t.type === "expense" && t.currencyFrom === "USD").reduce((s, t) => s + (t.amountFrom ?? 0), 0);
  const pieData = expensePieData(txs, catMap, C.sub);

  const grouped: Record<string, number> = {};
  txs.filter((t) => t.type === "expense" && t.currencyFrom === "ARS").forEach((t) => {
    const k = catMap[t.categoryId ?? ""]?.name ?? "Sin categoría";
    grouped[k] = (grouped[k] ?? 0) + (t.amountFrom ?? 0);
  });
  const topCat = Object.entries(grouped).sort((a, b) => b[1] - a[1])[0];

  return (
    <View>
      <View style={s.statsRow}>
        <StatCard label="Total ARS" value={formatAmount(totalARS, "ARS")} color={C.red} />
        {totalUSD > 0 && <StatCard label="Total USD" value={formatAmount(totalUSD, "USD")} color={C.red} />}
        <StatCard label="Movimientos" value={String(txs.filter((t) => t.type === "expense").length)} />
        {topCat && <StatCard label="Mayor gasto" value={topCat[0]} sub={formatAmount(topCat[1], "ARS")} />}
      </View>

      <View style={s.chartToggle}>
        <TouchableOpacity style={[s.chartToggleBtn, chartType === "pie" && s.chartToggleBtnActive]} onPress={() => setChartType("pie")}>
          <Text style={[s.chartToggleTxt, chartType === "pie" && s.chartToggleTxtActive]}>🥧 Torta</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[s.chartToggleBtn, chartType === "bar" && s.chartToggleBtnActive]} onPress={() => setChartType("bar")}>
          <Text style={[s.chartToggleTxt, chartType === "bar" && s.chartToggleTxtActive]}>📊 Barras</Text>
        </TouchableOpacity>
      </View>

      {chartType === "pie" && (
        <View style={s.chartCard}>
          <SectionTitle title="Gastos por categoría" subtitle="% del total en ARS" />
          {pieData.length > 0 ? (
            <PieChart data={pieData} width={CHART_W} height={200} chartConfig={CHART_CONFIG} accessor="population" backgroundColor="transparent" paddingLeft="8" absolute={false} />
          ) : <EmptyChart message="Sin gastos en ARS en este período" />}
        </View>
      )}

      {chartType === "bar" && (
        <View style={s.chartCard}>
          <SectionTitle title="Gastos mensuales (ARS)" />
          {expMonths.some((v) => v > 0) ? (
            <BarChart
              data={{ labels: monthKeys.map(monthShortLabel), datasets: [{ data: expMonths.map((v) => Math.round(v)) }] }}
              width={CHART_W} height={220}
              chartConfig={{ ...CHART_CONFIG, color: (opacity = 1) => `rgba(229,57,53,${opacity})` }}
              style={s.chart} yAxisLabel="" yAxisSuffix="" showValuesOnTopOfBars={false} fromZero
            />
          ) : <EmptyChart message="Sin datos de gastos en ARS" />}
        </View>
      )}

      {Object.keys(grouped).length > 0 && (
        <View style={s.chartCard}>
          <SectionTitle title="Detalle por categoría" />
          {Object.entries(grouped).sort((a, b) => b[1] - a[1]).map(([name, amount], idx) => (
            <View key={name} style={s.catListRow}>
              <View style={[s.catDot, { backgroundColor: CAT_COLORS[idx % CAT_COLORS.length] }]} />
              <Text style={s.catListName} numberOfLines={1}>{name}</Text>
              <Text style={s.catListPct}>{totalARS > 0 ? Math.round((amount / totalARS) * 100) : 0}%</Text>
              <Text style={s.catListAmount}>{formatAmount(amount, "ARS")}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

// ── Tab: Ingresos ─────────────────────────────────────────────────────────────

function IngresosTab({ txs, catMap }: { txs: Transaction[]; catMap: Record<string, Category> }) {
  const { colors: C } = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);
  const CHART_CONFIG = useMemo(() => makeChartConfig(C), [C]);
  const [chartType, setChartType] = useState<"line" | "pie">("line");
  const monthKeys = getMonthKeys(6);
  const incMonths = incomeByMonth(txs, monthKeys);
  const expMonths = expensesByMonth(txs, monthKeys);
  const savings = savingsByMonth(txs, monthKeys);
  const totalARS = txs.filter((t) => t.type === "income" && t.currencyTo === "ARS").reduce((s, t) => s + (t.amountTo ?? 0), 0);
  const totalUSD = txs.filter((t) => t.type === "income" && t.currencyTo === "USD").reduce((s, t) => s + (t.amountTo ?? 0), 0);
  const pieData = incomePieData(txs, catMap, C.sub);
  const nonZeroSavings = savings.filter((v) => v !== 0);
  const avgSaving = nonZeroSavings.length > 0 ? nonZeroSavings.reduce((s, v) => s + v, 0) / nonZeroSavings.length : 0;

  return (
    <View>
      <View style={s.statsRow}>
        <StatCard label="Total ARS" value={formatAmount(totalARS, "ARS")} color={C.accent} />
        {totalUSD > 0 && <StatCard label="Total USD" value={formatAmount(totalUSD, "USD")} color={C.accent} />}
        <StatCard label="Ahorro promedio" value={formatAmount(Math.abs(avgSaving), "ARS")} color={avgSaving >= 0 ? C.accent : C.red} sub={avgSaving >= 0 ? "por mes" : "déficit"} />
      </View>

      <View style={s.chartToggle}>
        <TouchableOpacity style={[s.chartToggleBtn, chartType === "line" && s.chartToggleBtnActive]} onPress={() => setChartType("line")}>
          <Text style={[s.chartToggleTxt, chartType === "line" && s.chartToggleTxtActive]}>↑↓ Ing. vs Gasto</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[s.chartToggleBtn, chartType === "pie" && s.chartToggleBtnActive]} onPress={() => setChartType("pie")}>
          <Text style={[s.chartToggleTxt, chartType === "pie" && s.chartToggleTxtActive]}>◎ Distribución</Text>
        </TouchableOpacity>
      </View>

      {chartType === "line" && (
        <View style={s.chartCard}>
          <SectionTitle title="Ingresos vs Gastos (ARS)" />
          {incMonths.some((v) => v > 0) || expMonths.some((v) => v > 0) ? (
            <LineChart
              data={{
                labels: monthKeys.map(monthShortLabel),
                datasets: [
                  { data: incMonths.map((v) => Math.round(v)), color: (op = 1) => `rgba(0,200,151,${op})`, strokeWidth: 2 },
                  { data: expMonths.map((v) => Math.round(v)), color: (op = 1) => `rgba(229,57,53,${op})`, strokeWidth: 2 },
                ],
                legend: ["Ingresos", "Gastos"],
              }}
              width={CHART_W} height={220} chartConfig={CHART_CONFIG} style={s.chart} bezier fromZero withDots={false}
            />
          ) : <EmptyChart message="Sin datos de ingresos en ARS" />}
        </View>
      )}

      {chartType === "pie" && (
        <View style={s.chartCard}>
          <SectionTitle title="Distribución de ingresos" subtitle="% del total en ARS" />
          {pieData.length > 0 ? (
            <PieChart data={pieData} width={CHART_W} height={200} chartConfig={CHART_CONFIG} accessor="population" backgroundColor="transparent" paddingLeft="8" absolute={false} />
          ) : <EmptyChart message="Sin ingresos en ARS en este período" />}
        </View>
      )}

      {savings.some((v) => v !== 0) && (
        <View style={s.chartCard}>
          <SectionTitle title="Ahorro mensual (ARS)" subtitle="Ingresos − Gastos por mes" />
          <LineChart
            data={{ labels: monthKeys.map(monthShortLabel), datasets: [{ data: savings.map((v) => Math.round(v)) }] }}
            width={CHART_W} height={200}
            chartConfig={{ ...CHART_CONFIG, color: (opacity = 1) => avgSaving >= 0 ? `rgba(0,200,151,${opacity})` : `rgba(229,57,53,${opacity})` }}
            style={s.chart} bezier fromZero={false} withDots={false}
          />
        </View>
      )}
    </View>
  );
}

// ── Tab: Deudas ───────────────────────────────────────────────────────────────

function DeudasTab({ debts }: { debts: Debt[] }) {
  const { colors: C } = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);
  const CHART_CONFIG = useMemo(() => makeChartConfig(C), [C]);
  const active = debts.filter((d) => d.status === "active" || d.status === "overdue");
  const totalARS = active.filter((d) => d.currency === "ARS").reduce((s, d) => s + d.currentBalance, 0);
  const totalUSD = active.filter((d) => d.currency === "USD").reduce((s, d) => s + d.currentBalance, 0);
  const totalOriginalARS = active.filter((d) => d.currency === "ARS").reduce((s, d) => s + d.originalAmount, 0);
  const paidARS = totalOriginalARS - totalARS;
  const pct = totalOriginalARS > 0 ? paidARS / totalOriginalARS : 0;
  const pieData = debtPieData(debts, C.sub);
  const barData = active.filter((d) => d.currency === "ARS").sort((a, b) => b.currentBalance - a.currentBalance).slice(0, 6);

  return (
    <View>
      <View style={s.statsRow}>
        {totalARS > 0 && <StatCard label="Deuda ARS" value={formatAmount(totalARS, "ARS")} color={C.red} />}
        {totalUSD > 0 && <StatCard label="Deuda USD" value={formatAmount(totalUSD, "USD")} color={C.red} />}
        <StatCard label="Pagado" value={`${Math.round(pct * 100)}%`} color={C.accent} sub="del total ARS" />
        <StatCard label="Activas" value={String(active.length)} />
      </View>

      {pieData.length > 0 ? (
        <View style={s.chartCard}>
          <SectionTitle title="Distribución de deudas" subtitle="% del total en ARS" />
          <PieChart data={pieData} width={CHART_W} height={200} chartConfig={CHART_CONFIG} accessor="population" backgroundColor="transparent" paddingLeft="8" absolute={false} />
        </View>
      ) : <View style={s.chartCard}><EmptyChart message="Sin deudas activas en ARS" /></View>}

      {barData.length > 0 && (
        <View style={s.chartCard}>
          <SectionTitle title="Saldo por deuda (ARS)" />
          <BarChart
            data={{ labels: barData.map((d) => d.name.slice(0, 8)), datasets: [{ data: barData.map((d) => Math.round(d.currentBalance)) }] }}
            width={CHART_W} height={220}
            chartConfig={{ ...CHART_CONFIG, color: (opacity = 1) => `rgba(229,57,53,${opacity})` }}
            style={s.chart} yAxisLabel="" yAxisSuffix="" showValuesOnTopOfBars={false} fromZero
          />
        </View>
      )}

      {active.length > 0 && (
        <View style={s.chartCard}>
          <SectionTitle title="Detalle de deudas activas" />
          {active.map((d, idx) => {
            const pctPaid = d.originalAmount > 0 ? (d.originalAmount - d.currentBalance) / d.originalAmount : 0;
            return (
              <View key={d.id} style={s.debtListRow}>
                <View style={s.debtListLeft}>
                  <View style={[s.catDot, { backgroundColor: CAT_COLORS[idx % CAT_COLORS.length] }]} />
                  <View style={{ flex: 1 }}>
                    <Text style={s.catListName} numberOfLines={1}>{d.name}</Text>
                    <View style={s.miniBarBg}>
                      <View style={[s.miniBarFill, { width: `${pctPaid * 100}%` as any, backgroundColor: CAT_COLORS[idx % CAT_COLORS.length] }]} />
                    </View>
                  </View>
                </View>
                <Text style={s.catListAmount}>{formatAmount(d.currentBalance, d.currency)}</Text>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

// ── Tab: Patrimonio ───────────────────────────────────────────────────────────

function PatrimonioTab({ accounts, debts, balanceMap, lots, instrumentMap, txs }: { accounts: Account[]; debts: Debt[]; balanceMap: Record<string, number>; lots: InvestmentLot[]; instrumentMap: Record<string, InvestmentInstrument>; txs: Transaction[] }) {
  const { colors: C } = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);
  const CHART_CONFIG = useMemo(() => makeChartConfig(C), [C]);

  const activeAcc = accounts.filter((a) => a.isActive);
  const liquidAcc = activeAcc.filter((a) => a.type !== "broker");
  const brokerAcc = activeAcc.filter((a) => a.type === "broker");

  // ── Líquido ──
  const liquidARS = liquidAcc.filter((a) => a.currency === "ARS").reduce((s, a) => s + (balanceMap[a.id] ?? 0), 0);
  const liquidUSD = liquidAcc.filter((a) => a.currency === "USD").reduce((s, a) => s + (balanceMap[a.id] ?? 0), 0);
  const totalDebtsARS = debts.filter((d) => d.currency === "ARS" && d.status === "active").reduce((s, d) => s + d.currentBalance, 0);
  const totalDebtsUSD = debts.filter((d) => d.currency === "USD" && d.status === "active").reduce((s, d) => s + d.currentBalance, 0);
  const netARS = liquidARS - totalDebtsARS;
  const netUSD = liquidUSD - totalDebtsUSD;

  const patrimonioPie: PieSlice[] = [
    ...(liquidARS > 0 ? [{ name: "Activos ARS", population: Math.round((liquidARS / Math.max(liquidARS + totalDebtsARS, 1)) * 100), color: C.accent, legendFontColor: C.sub, legendFontSize: 12 }] : []),
    ...(totalDebtsARS > 0 ? [{ name: "Deudas ARS", population: Math.round((totalDebtsARS / Math.max(liquidARS + totalDebtsARS, 1)) * 100), color: C.red, legendFontColor: C.sub, legendFontSize: 12 }] : []),
  ];

  const typeLabels: Record<string, string> = { bank: "Banco", cash: "Efectivo", wallet: "Billetera", card: "Tarjeta", other: "Otro" };
  const typeGroups: Record<string, number> = {};
  liquidAcc.filter((a) => a.currency === "ARS").forEach((a) => {
    typeGroups[a.type] = (typeGroups[a.type] ?? 0) + (balanceMap[a.id] ?? 0);
  });
  const accTypePie: PieSlice[] = Object.entries(typeGroups).filter(([, v]) => v > 0).map(([type, amount], idx) => ({
    name: typeLabels[type] ?? type,
    population: Math.round(amount),
    color: CAT_COLORS[idx],
    legendFontColor: C.sub,
    legendFontSize: 12,
  }));

  const accBarData = liquidAcc
    .filter((a) => a.currency === "ARS" && (balanceMap[a.id] ?? 0) > 0)
    .sort((a, b) => (balanceMap[b.id] ?? 0) - (balanceMap[a.id] ?? 0))
    .slice(0, 6);

  // ── Broker ──
  const brokerARS = brokerAcc.filter((a) => a.currency === "ARS").reduce((s, a) => s + (balanceMap[a.id] ?? 0), 0);
  const brokerUSD = brokerAcc.filter((a) => a.currency === "USD").reduce((s, a) => s + (balanceMap[a.id] ?? 0), 0);
  const brokerIds = new Set(brokerAcc.map((a) => a.id));

  // Composition by instrument (buy lots only, grouped by instrument)
  const brokerUSDIds = new Set(brokerAcc.filter((a) => a.currency === "USD").map((a) => a.id));
  const brokerARSIds = new Set(brokerAcc.filter((a) => a.currency === "ARS").map((a) => a.id));
  const usdByInstrument: Record<string, number> = {};
  lots.filter((l) => brokerUSDIds.has(l.accountId) && l.quantity > 0).forEach((l) => {
    usdByInstrument[l.instrumentId] = (usdByInstrument[l.instrumentId] ?? 0) + l.quantity * l.pricePerUnit;
  });
  const arsByInstrument: Record<string, number> = {};
  lots.filter((l) => brokerARSIds.has(l.accountId) && l.quantity > 0).forEach((l) => {
    arsByInstrument[l.instrumentId] = (arsByInstrument[l.instrumentId] ?? 0) + l.quantity * l.pricePerUnit;
  });

  function toPie(byInst: Record<string, number>): PieSlice[] {
    const total = Object.values(byInst).reduce((s, v) => s + v, 0);
    if (total === 0) return [];
    return Object.entries(byInst).sort((a, b) => b[1] - a[1]).slice(0, 7).map(([id, amount], idx) => ({
      name: instrumentMap[id]?.ticker ?? "?",
      population: Math.round((amount / total) * 100),
      color: CAT_COLORS[idx % CAT_COLORS.length],
      legendFontColor: C.sub,
      legendFontSize: 12,
    }));
  }
  const usdPie = toPie(usdByInstrument);
  const arsPie = toPie(arsByInstrument);

  // Monthly deposits to broker accounts
  const investMonthKeys = getMonthKeys(6);
  const depositsUSD = investMonthKeys.map((mk) =>
    txs.filter((t) => t.type === "transfer" && t.toAccountId && brokerIds.has(t.toAccountId) && t.date.startsWith(mk) && t.currencyTo === "USD").reduce((s, t) => s + (t.amountTo ?? 0), 0)
  );
  const depositsARS = investMonthKeys.map((mk) =>
    txs.filter((t) => t.type === "transfer" && t.toAccountId && brokerIds.has(t.toAccountId) && t.date.startsWith(mk) && t.currencyTo === "ARS").reduce((s, t) => s + (t.amountTo ?? 0), 0)
  );

  return (
    <View>
      {/* ── Activos Líquidos ── */}
      <View style={[s.sectionHeader, { marginBottom: 10 }]}>
        <Text style={s.sectionTitle}>💧 Activos Líquidos</Text>
      </View>

      <View style={s.statsRow}>
        <StatCard label="Líquido ARS" value={formatAmount(liquidARS, "ARS")} color={C.accent} />
        {liquidUSD > 0 && <StatCard label="Líquido USD" value={formatAmount(liquidUSD, "USD")} color={C.accent} />}
        <StatCard label="Neto ARS" value={formatAmount(netARS, "ARS")} color={netARS >= 0 ? C.accent : C.red} />
        {netUSD !== 0 && <StatCard label="Neto USD" value={formatAmount(netUSD, "USD")} color={netUSD >= 0 ? C.accent : C.red} />}
      </View>

      {patrimonioPie.length > 0 && (
        <View style={s.chartCard}>
          <SectionTitle title="Activos vs Deudas (ARS)" />
          <PieChart data={patrimonioPie} width={CHART_W} height={180} chartConfig={CHART_CONFIG} accessor="population" backgroundColor="transparent" paddingLeft="8" absolute={false} />
        </View>
      )}

      {accTypePie.length > 1 && (
        <View style={s.chartCard}>
          <SectionTitle title="Composición por tipo (ARS)" />
          <PieChart data={accTypePie} width={CHART_W} height={180} chartConfig={CHART_CONFIG} accessor="population" backgroundColor="transparent" paddingLeft="8" absolute />
        </View>
      )}

      {accBarData.length > 0 && (
        <View style={s.chartCard}>
          <SectionTitle title="Saldo por cuenta (ARS)" />
          <BarChart
            data={{ labels: accBarData.map((a) => a.name.slice(0, 8)), datasets: [{ data: accBarData.map((a) => Math.round(balanceMap[a.id] ?? 0)) }] }}
            width={CHART_W} height={220} chartConfig={CHART_CONFIG} style={s.chart} yAxisLabel="" yAxisSuffix="" showValuesOnTopOfBars={false} fromZero
          />
        </View>
      )}

      <View style={s.chartCard}>
        <SectionTitle title="Dashboard líquido" />
        {liquidAcc.map((a) => (
          <View key={a.id} style={s.dashRow}>
            <Text style={s.dashName}>{a.name}</Text>
            <Text style={[s.dashAmount, { color: (balanceMap[a.id] ?? 0) >= 0 ? C.accent : C.red }]}>{formatAmount(balanceMap[a.id] ?? 0, a.currency)}</Text>
          </View>
        ))}
        {debts.filter((d) => d.status === "active").map((d) => (
          <View key={d.id} style={s.dashRow}>
            <Text style={s.dashName}>{d.name}</Text>
            <Text style={[s.dashAmount, { color: C.red }]}>-{formatAmount(d.currentBalance, d.currency)}</Text>
          </View>
        ))}
        <View style={[s.dashRow, s.dashTotal]}>
          <Text style={s.dashTotalLabel}>Patrimonio neto ARS</Text>
          <Text style={[s.dashTotalAmount, { color: netARS >= 0 ? C.accent : C.red }]}>{formatAmount(netARS, "ARS")}</Text>
        </View>
      </View>

      {/* ── Inversiones ── */}
      {brokerAcc.length > 0 && (
        <>
          <View style={[s.sectionHeader, { marginTop: 8, marginBottom: 10 }]}>
            <Text style={s.sectionTitle}>Inversiones</Text>
            <Text style={s.sectionSub}>Cuentas broker · no incluidas en los totales líquidos</Text>
          </View>

          <View style={s.statsRow}>
            {brokerUSD > 0 && <StatCard label="Total USD" value={formatAmount(brokerUSD, "USD")} color={C.accent} />}
            {brokerARS > 0 && <StatCard label="Total ARS" value={formatAmount(brokerARS, "ARS")} color={C.accent} />}
          </View>

          <View style={s.chartCard}>
            <SectionTitle title="Cuentas broker" />
            {brokerAcc.map((a) => (
              <View key={a.id} style={s.dashRow}>
                <Text style={s.dashName}>{a.name}</Text>
                <Text style={[s.dashAmount, { color: C.accent }]}>{formatAmount(balanceMap[a.id] ?? 0, a.currency)}</Text>
              </View>
            ))}
          </View>

          {usdPie.length > 0 && (
            <View style={s.chartCard}>
              <SectionTitle title="Composición cartera USD" subtitle="% del capital invertido por instrumento" />
              <PieChart data={usdPie} width={CHART_W} height={200} chartConfig={CHART_CONFIG} accessor="population" backgroundColor="transparent" paddingLeft="8" absolute={false} />
            </View>
          )}

          {arsPie.length > 0 && (
            <View style={s.chartCard}>
              <SectionTitle title="Composición cartera ARS" subtitle="% del capital invertido por instrumento" />
              <PieChart data={arsPie} width={CHART_W} height={200} chartConfig={CHART_CONFIG} accessor="population" backgroundColor="transparent" paddingLeft="8" absolute={false} />
            </View>
          )}

          {depositsUSD.some((v) => v > 0) && (
            <View style={s.chartCard}>
              <SectionTitle title="Depósitos mensuales broker USD" subtitle="Transferencias entrantes a cuentas broker" />
              <BarChart
                data={{ labels: investMonthKeys.map(monthShortLabel), datasets: [{ data: depositsUSD.map((v) => Math.round(v)) }] }}
                width={CHART_W} height={220}
                chartConfig={{ ...CHART_CONFIG, color: (opacity = 1) => `rgba(0,200,151,${opacity})` }}
                style={s.chart} yAxisLabel="" yAxisSuffix="" showValuesOnTopOfBars={false} fromZero
              />
            </View>
          )}

          {depositsARS.some((v) => v > 0) && (
            <View style={s.chartCard}>
              <SectionTitle title="Depósitos mensuales broker ARS" subtitle="Transferencias entrantes a cuentas broker" />
              <BarChart
                data={{ labels: investMonthKeys.map(monthShortLabel), datasets: [{ data: depositsARS.map((v) => Math.round(v)) }] }}
                width={CHART_W} height={220}
                chartConfig={{ ...CHART_CONFIG, color: (opacity = 1) => `rgba(99,102,241,${opacity})` }}
                style={s.chart} yAxisLabel="" yAxisSuffix="" showValuesOnTopOfBars={false} fromZero
              />
            </View>
          )}
        </>
      )}
    </View>
  );
}

// ── Pantalla principal ────────────────────────────────────────────────────────

export default function AnalyticsScreen() {
  const { colors: C } = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);
  const [txs, setTxs] = useState<Transaction[]>([]);
  const [catMap, setCatMap] = useState<Record<string, Category>>({});
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [debts, setDebts] = useState<Debt[]>([]);
  const [balanceMap, setBalanceMap] = useState<Record<string, number>>({});
  const [lots, setLots] = useState<InvestmentLot[]>([]);
  const [instrumentMap, setInstrumentMap] = useState<Record<string, InvestmentInstrument>>({});
  const [refreshing, setRefreshing] = useState(false);
  const [period, setPeriod] = useState<PeriodKey>("3M");
  const [tab, setTab] = useState<TabKey>("gastos");

  const load = useCallback(async () => {
    try {
      const [t, cats, a, d, lotsData, instruments] = await Promise.all([
        getAllTransactions(),
        getAllCategories(),
        getAllAccounts(),
        getAllDebts(),
        getAllLots(),
        getAllInstruments(),
      ]);
      setTxs(t);
      const map: Record<string, Category> = {};
      cats.forEach((c) => (map[c.id] = c));
      setCatMap(map);
      setAccounts(a);
      setDebts(d);
      setLots(lotsData);
      const iMap: Record<string, InvestmentInstrument> = {};
      instruments.forEach((i) => (iMap[i.id] = i));
      setInstrumentMap(iMap);
      const bals: Record<string, number> = {};
      await Promise.all(a.map(async (acc) => { bals[acc.id] = await calculateBalance(acc); }));
      setBalanceMap(bals);
    } catch (e) {
      console.error(e);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const selectedPeriod = PERIODS.find((p) => p.key === period)!;
  const filteredTxs = filterTxsByPeriod(txs, selectedPeriod.months);

  return (
    <View style={s.container}>
      <StatusBar barStyle="light-content" backgroundColor={C.headerBg} />
      <View style={s.header}>
        <Text style={s.headerTitle}>Análisis</Text>
        <Text style={s.headerSub}>Visualizá tus finanzas</Text>
      </View>

      <ScrollView
        contentContainerStyle={s.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        showsVerticalScrollIndicator={false}
      >
        <View style={s.periodRow}>
          {PERIODS.map((p) => (
            <TouchableOpacity key={p.key} style={[s.periodBtn, period === p.key && s.periodBtnActive]} onPress={() => setPeriod(p.key)}>
              <Text style={[s.periodText, period === p.key && s.periodTextActive]}>{p.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={s.tabBar}>
          {TABS.map((t) => (
            <TouchableOpacity key={t.key} style={[s.tabBtn, tab === t.key && s.tabBtnActive]} onPress={() => setTab(t.key)}>
              <AppIcon name={t.icon} size={20} color={tab === t.key ? "#0A3D2E" : C.text} />
              <Text style={[s.tabLabel, tab === t.key && s.tabLabelActive]}>{t.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {tab === "gastos" && <GastosTab txs={filteredTxs} catMap={catMap} />}
        {tab === "ingresos" && <IngresosTab txs={filteredTxs} catMap={catMap} />}
        {tab === "deudas" && <DeudasTab debts={debts} />}
        {tab === "patrimonio" && <PatrimonioTab accounts={accounts} debts={debts} balanceMap={balanceMap} lots={lots} instrumentMap={instrumentMap} txs={txs} />}

        <View style={{ height: 120 }} />
      </ScrollView>

      <BottomNav activeTab="analytics" />
    </View>
  );
}

