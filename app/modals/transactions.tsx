import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import { getAllTransactions } from "../../src/repositories/transactionRepository";
import { getAllAccounts } from "../../src/repositories/accountRepository";
import { getAllCategories } from "../../src/repositories/categoryRepository";
import { Account, Category, Transaction, TransactionType } from "../../src/models/types";
import { formatAmount } from "../../src/utils/helpers";
import { shadow } from "../../src/utils/shadow";
import { useTheme } from "../../src/theme/ThemeContext";
import type { AppColors } from "../../src/theme";
import CustomSelect from "../../src/components/CustomSelect";

// ─── Helpers ──────────────────────────────────────────────────────────────────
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
  try {
    return new Date(iso).toLocaleDateString("es-AR", { day: "2-digit", month: "short", year: "numeric" });
  } catch {
    return iso.slice(0, 10);
  }
}
function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}
function daysAgoISO(days: number): string {
  return new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
}

// ─── Filter types ─────────────────────────────────────────────────────────────
type DateMode = "all" | "today" | "yesterday" | "week" | "month" | "quarter" | "year" | "exact" | "custom";

const DATE_PRESETS: { key: DateMode; label: string }[] = [
  { key: "all", label: "Todas" },
  { key: "today", label: "Hoy" },
  { key: "yesterday", label: "Ayer" },
  { key: "week", label: "Semana" },
  { key: "month", label: "Mes" },
  { key: "quarter", label: "3 meses" },
  { key: "year", label: "Este año" },
  { key: "exact", label: "Fecha exacta" },
  { key: "custom", label: "Rango" },
];

const TX_TYPES: { key: TransactionType | "all"; label: string }[] = [
  { key: "all", label: "Todos" },
  { key: "income", label: "Ingresos" },
  { key: "expense", label: "Gastos" },
  { key: "transfer", label: "Transferencias" },
  { key: "exchange", label: "Cambios" },
  { key: "balance_adjustment", label: "Ajustes" },
];

interface Filters {
  type: TransactionType | "all";
  dateMode: DateMode;
  dateExact: string;
  dateFrom: string;
  dateTo: string;
  amountMin: string;
  amountMax: string;
  noteSearch: string;
  categoryId: string;
}

const DEFAULT_FILTERS: Filters = {
  type: "all",
  dateMode: "all",
  dateExact: "",
  dateFrom: "",
  dateTo: "",
  amountMin: "",
  amountMax: "",
  noteSearch: "",
  categoryId: "",
};

function countActiveFilters(f: Filters): number {
  let n = 0;
  if (f.type !== "all") n++;
  if (f.dateMode !== "all") n++;
  if (f.amountMin || f.amountMax) n++;
  if (f.noteSearch.length >= 3) n++;
  if (f.categoryId) n++;
  return n;
}

function applyFilters(txs: Transaction[], f: Filters): Transaction[] {
  return txs.filter((tx) => {
    if (f.type !== "all" && tx.type !== f.type) return false;

    const txDate = tx.date.slice(0, 10);
    const today = todayISO();
    if (f.dateMode === "today" && txDate !== today) return false;
    if (f.dateMode === "yesterday" && txDate !== daysAgoISO(1)) return false;
    if (f.dateMode === "week" && txDate < daysAgoISO(7)) return false;
    if (f.dateMode === "month" && txDate.slice(0, 7) !== today.slice(0, 7)) return false;
    if (f.dateMode === "quarter" && txDate < daysAgoISO(90)) return false;
    if (f.dateMode === "year" && txDate.slice(0, 4) !== today.slice(0, 4)) return false;
    if (f.dateMode === "exact" && f.dateExact && txDate !== f.dateExact) return false;
    if (f.dateMode === "custom") {
      if (f.dateFrom && txDate < f.dateFrom) return false;
      if (f.dateTo && txDate > f.dateTo) return false;
    }

    const amount = Math.abs(tx.amountFrom ?? tx.amountTo ?? 0);
    if (f.amountMin && !isNaN(parseFloat(f.amountMin)) && amount < parseFloat(f.amountMin)) return false;
    if (f.amountMax && !isNaN(parseFloat(f.amountMax)) && amount > parseFloat(f.amountMax)) return false;

    if (f.noteSearch.length >= 3) {
      if (!(tx.note ?? "").toLowerCase().includes(f.noteSearch.toLowerCase())) return false;
    }

    if (f.categoryId && tx.categoryId !== f.categoryId) return false;

    return true;
  });
}

// ─── TransactionRow ───────────────────────────────────────────────────────────
function makeRowStyles(C: AppColors) {
  return StyleSheet.create({
    row: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: C.card,
      borderRadius: 14,
      padding: 14,
      marginBottom: 10,
      ...shadow(0.04, 2, 6, 1),
    },
    iconCircle: {
      width: 42,
      height: 42,
      borderRadius: 21,
      alignItems: "center",
      justifyContent: "center",
      marginRight: 12,
    },
    iconText: { fontSize: 18, fontWeight: "700" },
    info: { flex: 1 },
    txLabel: { fontSize: 14, fontWeight: "600", color: C.text },
    txSub: { fontSize: 12, color: C.sub, marginTop: 2 },
    note: { fontSize: 12, color: C.sub, maxWidth: 100, marginRight: 8 },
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
  const fromAcc = accountMap[tx.fromAccountId ?? ""]?.name;
  const toAcc = accountMap[tx.toAccountId ?? ""]?.name;
  const accLabel =
    tx.type === "transfer" && fromAcc && toAcc
      ? `${fromAcc} → ${toAcc}`
      : fromAcc ?? toAcc ?? "";

  return (
    <View style={rSt.row}>
      <View style={[rSt.iconCircle, { backgroundColor: color + "22" }]}>
        <Text style={[rSt.iconText, { color }]}>{txIcon(tx.type)}</Text>
      </View>
      <View style={rSt.info}>
        <Text style={rSt.txLabel}>{txLabel(tx.type)}{tx.note ? ` · ${tx.note}` : ""}</Text>
        <Text style={rSt.txSub}>
          {formatDate(tx.date)}{accLabel ? `  ·  ${accLabel}` : ""}
        </Text>
      </View>
      <Text style={[rSt.amount, { color }]}>
        {hideBalances ? "••••" : `${sign}${formatAmount(amount, currency)}`}
      </Text>
    </View>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function TransactionsScreen() {
  const { colors: C } = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);

  const [loading, setLoading] = useState(true);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(true);

  const accountMap = useMemo(
    () => Object.fromEntries(accounts.map((a) => [a.id, a])),
    [accounts]
  );

  const categoryOptions = useMemo(
    () => [
      { label: "Cualquier categoría", value: "" },
      ...categories.map((c) => ({ label: `${c.icon ?? ""} ${c.name}`.trim(), value: c.id })),
    ],
    [categories]
  );

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      Promise.all([getAllTransactions(), getAllAccounts(), getAllCategories()])
        .then(([txs, accs, cats]) => {
          setTransactions(txs);
          setAccounts(accs);
          setCategories(cats);
        })
        .finally(() => setLoading(false));
    }, [])
  );

  const filtered = useMemo(() => applyFilters(transactions, filters), [transactions, filters]);
  const activeCount = countActiveFilters(filters);

  const update = (patch: Partial<Filters>) => setFilters((f) => ({ ...f, ...patch }));

  const renderItem = useCallback(
    ({ item }: { item: Transaction }) => (
      <TransactionRow tx={item} accountMap={accountMap} />
    ),
    [accountMap]
  );

  const ListHeader = useMemo(
    () => (
      <>
        {/* Filter panel */}
        {filtersOpen && (
          <View style={s.filterPanel}>
            {/* Tipo */}
            <Text style={s.filterLabel}>Tipo</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={s.pillRow}>
                {TX_TYPES.map((t) => (
                  <TouchableOpacity
                    key={t.key}
                    style={[s.pill, filters.type === t.key && s.pillActive]}
                    onPress={() => update({ type: t.key })}
                  >
                    <Text style={[s.pillText, filters.type === t.key && s.pillTextActive]}>
                      {t.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            {/* Fecha */}
            <Text style={s.filterLabel}>Fecha</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={s.pillRow}>
                {DATE_PRESETS.map((d) => (
                  <TouchableOpacity
                    key={d.key}
                    style={[s.pill, filters.dateMode === d.key && s.pillActive]}
                    onPress={() => update({ dateMode: d.key })}
                  >
                    <Text style={[s.pillText, filters.dateMode === d.key && s.pillTextActive]}>
                      {d.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            {filters.dateMode === "exact" && (
              <TextInput
                style={s.input}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={C.sub}
                value={filters.dateExact}
                onChangeText={(v) => update({ dateExact: v })}
                keyboardType="numbers-and-punctuation"
                maxLength={10}
              />
            )}
            {filters.dateMode === "custom" && (
              <View style={s.inputRow}>
                <TextInput
                  style={[s.input, { flex: 1, marginRight: 8 }]}
                  placeholder="Desde YYYY-MM-DD"
                  placeholderTextColor={C.sub}
                  value={filters.dateFrom}
                  onChangeText={(v) => update({ dateFrom: v })}
                  keyboardType="numbers-and-punctuation"
                  maxLength={10}
                />
                <TextInput
                  style={[s.input, { flex: 1 }]}
                  placeholder="Hasta YYYY-MM-DD"
                  placeholderTextColor={C.sub}
                  value={filters.dateTo}
                  onChangeText={(v) => update({ dateTo: v })}
                  keyboardType="numbers-and-punctuation"
                  maxLength={10}
                />
              </View>
            )}

            {/* Monto */}
            <Text style={s.filterLabel}>Monto</Text>
            <View style={s.inputRow}>
              <TextInput
                style={[s.input, { flex: 1, marginRight: 8 }]}
                placeholder="Mínimo"
                placeholderTextColor={C.sub}
                value={filters.amountMin}
                onChangeText={(v) => update({ amountMin: v })}
                keyboardType="decimal-pad"
              />
              <TextInput
                style={[s.input, { flex: 1 }]}
                placeholder="Máximo"
                placeholderTextColor={C.sub}
                value={filters.amountMax}
                onChangeText={(v) => update({ amountMax: v })}
                keyboardType="decimal-pad"
              />
            </View>

            {/* Nota */}
            <Text style={s.filterLabel}>Nota</Text>
            <TextInput
              style={s.input}
              placeholder="Buscar en notas (mín. 3 caracteres)"
              placeholderTextColor={C.sub}
              value={filters.noteSearch}
              onChangeText={(v) => update({ noteSearch: v })}
            />

            {/* Categoría */}
            {categories.length > 0 && (
              <>
                <Text style={s.filterLabel}>Categoría</Text>
                <CustomSelect
                  options={categoryOptions}
                  value={filters.categoryId}
                  onChange={(v) => update({ categoryId: v })}
                />
              </>
            )}

            {/* Limpiar */}
            {activeCount > 0 && (
              <TouchableOpacity style={s.clearBtn} onPress={() => setFilters(DEFAULT_FILTERS)}>
                <Text style={s.clearBtnText}>Limpiar filtros</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Contador */}
        <View style={s.resultRow}>
          <Text style={s.resultText}>
            {filtered.length === transactions.length
              ? `${transactions.length} movimientos`
              : `${filtered.length} de ${transactions.length} movimientos`}
          </Text>
        </View>
      </>
    ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filtersOpen, filters, filtered.length, transactions.length, categories, categoryOptions, C, activeCount]
  );

  return (
    <SafeAreaView style={s.safe}>
      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} style={s.backBtn}>
          <Text style={s.backText}>‹</Text>
        </TouchableOpacity>
        <Text style={s.headerTitle}>Movimientos</Text>
        <TouchableOpacity
          style={[s.filterToggleBtn, activeCount > 0 && s.filterToggleBtnActive]}
          onPress={() => setFiltersOpen((o) => !o)}
        >
          <Text style={[s.filterToggleText, activeCount > 0 && s.filterToggleTextActive]}>
            {activeCount > 0 ? `Filtros · ${activeCount}` : filtersOpen ? "Ocultar" : "Filtros"}
          </Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator color={C.accent} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          ListHeaderComponent={ListHeader}
          contentContainerStyle={s.listContent}
          ListEmptyComponent={
            <View style={s.empty}>
              <Text style={s.emptyText}>Sin movimientos con los filtros seleccionados.</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

function makeStyles(C: AppColors) {
  return StyleSheet.create({
    safe: {
      flex: 1,
      backgroundColor: C.headerBg,
    },
    header: {
      backgroundColor: C.headerBg,
      paddingHorizontal: 20,
      paddingTop: Platform.OS === "ios" ? 56 : (StatusBar.currentHeight ?? 0) + 20,
      paddingBottom: 20,
      flexDirection: "row",
      alignItems: "center",
    },
    backBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center", marginRight: 8 },
    backText: { color: "#FFF", fontSize: 30, lineHeight: 34 },
    headerTitle: { flex: 1, fontSize: 18, fontWeight: "700", color: "#FFFFFF" },
    filterToggleBtn: {
      paddingHorizontal: 14,
      paddingVertical: 7,
      borderRadius: 20,
      backgroundColor: "rgba(255,255,255,0.15)",
    },
    filterToggleBtnActive: { backgroundColor: C.accent },
    filterToggleText: { fontSize: 13, fontWeight: "600", color: "rgba(255,255,255,0.85)" },
    filterToggleTextActive: { color: "#fff" },

    filterPanel: {
      backgroundColor: C.card,
      marginTop: 16,
      marginBottom: 8,
      borderRadius: 16,
      padding: 16,
      ...shadow(0.04, 2, 8, 1),
    },
    filterLabel: {
      fontSize: 11,
      fontWeight: "700",
      color: C.sub,
      textTransform: "uppercase",
      letterSpacing: 0.8,
      marginTop: 14,
      marginBottom: 8,
    },
    pillRow: { flexDirection: "row" },
    pill: {
      paddingHorizontal: 14,
      paddingVertical: 7,
      borderRadius: 20,
      backgroundColor: C.accentDim,
      marginRight: 8,
    },
    pillActive: { backgroundColor: C.accent },
    pillText: { fontSize: 13, fontWeight: "600", color: C.accent },
    pillTextActive: { color: "#fff" },
    inputRow: { flexDirection: "row", marginTop: 4 },
    input: {
      backgroundColor: C.bg,
      borderRadius: 10,
      padding: 10,
      fontSize: 14,
      color: C.text,
      marginTop: 4,
      borderWidth: 1,
      borderColor: C.border,
    },
    clearBtn: {
      marginTop: 14,
      paddingVertical: 10,
      alignItems: "center",
      borderRadius: 10,
      backgroundColor: "#FF6B6B22",
    },
    clearBtnText: { color: "#FF6B6B", fontWeight: "700", fontSize: 14 },

    resultRow: { paddingHorizontal: 20, paddingVertical: 8 },
    resultText: { fontSize: 12, color: C.sub, fontWeight: "500" },
    listContent: { paddingHorizontal: 16, paddingBottom: 40 },
    empty: { alignItems: "center", marginTop: 60 },
    emptyText: { color: C.sub, fontSize: 15 },
  });
}
