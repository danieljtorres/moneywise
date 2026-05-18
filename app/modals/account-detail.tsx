import React, { useCallback, useMemo, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import {
  getAccountById,
  getAllAccounts,
  updateAccount,
  deleteAccount,
} from "../../src/repositories/accountRepository";
import { getTransactionsByAccount } from "../../src/repositories/transactionRepository";
import { calculateBalance, getAllBalances, getAccountAssetBalances, type AssetBalanceEntry } from "../../src/services/balanceService";
import { updateAccountAsset } from "../../src/repositories/assetRepository";
import type { Account, Transaction, TransactionType } from "../../src/models/types";
const ACCOUNT_LABEL: Record<TransactionType, string | null> = {
  income: null, expense: null, transfer: null, exchange: null, balance_adjustment: null,
};
function getCounterpart(tx: Transaction, accountId: string, accountMap: Record<string, Account>): string | null {
  if (tx.type !== "transfer" && tx.type !== "exchange") return null;
  const isFrom = tx.fromAccountId === accountId;
  const otherId = isFrom ? tx.toAccountId : tx.fromAccountId;
  const name = otherId ? accountMap[otherId]?.name : null;
  if (!name) return null;
  return isFrom ? `→ ${name}` : `← ${name}`;
}
import { formatAmount } from "../../src/utils/helpers";
import { shadow } from "../../src/utils/shadow";
import { useTheme } from "../../src/theme/ThemeContext";
import type { AppColors } from "../../src/theme";

// ── helpers ──────────────────────────────────────────────────────────────────

const TYPE_LABELS: Record<Account["type"], string> = {
  bank: "Banco",
  cash: "Efectivo",
  wallet: "Billetera",
  card: "Tarjeta",
  broker: "Broker",
  other: "Otro",
};
const TYPE_ICONS: Record<Account["type"], string> = {
  bank: "🏦",
  cash: "💵",
  wallet: "👛",
  card: "💳",
  broker: "📈",
  other: "🗂",
};
const TX_COLOR: Record<TransactionType, string> = {
  income: "#00C897",
  expense: "#FF6B6B",
  transfer: "#4E9AF1",
  exchange: "#FF9F43",
  balance_adjustment: "#9B59B6",
};
const TX_ICON: Record<TransactionType, string> = {
  income: "↑",
  expense: "↓",
  transfer: "⇄",
  exchange: "⇌",
  balance_adjustment: "=",
};
const TX_LABEL: Record<TransactionType, string> = {
  income: "Ingreso",
  expense: "Gasto",
  transfer: "Transferencia",
  exchange: "Cambio",
  balance_adjustment: "Ajuste",
};

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString("es-AR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso.slice(0, 10);
  }
}

function txAmountLabel(tx: Transaction, accountId: string): { sign: string; amount: number; currency: string } {
  const isFrom = tx.fromAccountId === accountId;
  const isTo = tx.toAccountId === accountId;
  if (tx.type === "income") {
    return { sign: "+", amount: tx.amountTo ?? 0, currency: tx.currencyTo ?? "ARS" };
  }
  if (tx.type === "expense") {
    return { sign: "-", amount: tx.amountFrom ?? 0, currency: tx.currencyFrom ?? "ARS" };
  }
  if (tx.type === "transfer" || tx.type === "exchange") {
    if (isFrom) return { sign: "-", amount: tx.amountFrom ?? 0, currency: tx.currencyFrom ?? "ARS" };
    if (isTo) return { sign: "+", amount: tx.amountTo ?? 0, currency: tx.currencyTo ?? "ARS" };
  }
  return { sign: "", amount: tx.amountFrom ?? tx.amountTo ?? 0, currency: tx.currencyFrom ?? tx.currencyTo ?? "ARS" };
}

// ── styles ───────────────────────────────────────────────────────────────────

function makeStyles(C: AppColors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: C.bg },
    header: {
      backgroundColor: C.headerBg,
      paddingTop: Platform.OS === "ios" ? 56 : 48,
      paddingBottom: 24,
      paddingHorizontal: 20,
    },
    headerTop: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 12 },
    backBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
    backIcon: { color: "#FFF", fontSize: 30, lineHeight: 34 },
    headerActions: { flex: 1, flexDirection: "row", justifyContent: "flex-end", gap: 10 },
    editBtn: {
      paddingHorizontal: 14,
      paddingVertical: 7,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: "rgba(255,255,255,0.3)",
    },
    editBtnText: { color: "#FFF", fontSize: 13, fontWeight: "600" },
    saveBtn: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 16, backgroundColor: C.accent },
    saveBtnText: { color: "#0A3D2E", fontSize: 13, fontWeight: "700" },
    headerIconRow: { flexDirection: "row", alignItems: "center", gap: 12 },
    accountIcon: { fontSize: 32 },
    accountName: { color: "#FFF", fontSize: 20, fontWeight: "800", flex: 1 },
    badgeRow: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
    badge: {
      paddingHorizontal: 10,
      paddingVertical: 3,
      borderRadius: 10,
      backgroundColor: "rgba(255,255,255,0.15)",
    },
    badgeText: { color: "rgba(255,255,255,0.9)", fontSize: 12, fontWeight: "600" },
    archivedBanner: {
      backgroundColor: "#FF8F0022",
      borderWidth: 1,
      borderColor: "#FF8F00",
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 7,
      marginTop: 10,
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    archivedBannerText: { color: "#FF8F00", fontSize: 13, fontWeight: "600", flex: 1 },
    scroll: { flex: 1 },
    scrollContent: { padding: 16, paddingBottom: 60 },
    sectionLabel: {
      fontSize: 11,
      fontWeight: "700",
      color: C.sub,
      textTransform: "uppercase",
      letterSpacing: 1,
      marginTop: 20,
      marginBottom: 10,
    },
    card: {
      backgroundColor: C.card,
      borderRadius: 18,
      padding: 18,
      marginBottom: 12,
      ...shadow(0.05, 2, 10, 2),
    },
    // Stats
    statsGrid: { flexDirection: "row", gap: 10 },
    statBox: { flex: 1, backgroundColor: C.card, borderRadius: 14, padding: 14, alignItems: "center", ...shadow(0.04, 1, 6, 1) },
    statIcon: { fontSize: 18, marginBottom: 4 },
    statLabel: { fontSize: 10, color: C.sub, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 4, textAlign: "center" },
    statValue: { fontSize: 15, fontWeight: "800", color: C.text, textAlign: "center" },
    statValueSm: { fontSize: 12, color: C.sub, fontWeight: "600", marginTop: 2, textAlign: "center" },
    balanceCard: {
      backgroundColor: C.card,
      borderRadius: 18,
      padding: 20,
      marginBottom: 12,
      alignItems: "center",
      ...shadow(0.05, 2, 10, 2),
    },
    balanceLabel: { fontSize: 12, fontWeight: "700", color: C.sub, textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 6 },
    balanceAmount: { fontSize: 30, fontWeight: "800", color: C.text },
    balanceSub: { fontSize: 13, color: C.sub, marginTop: 4 },
    progressBg: { height: 6, backgroundColor: C.border, borderRadius: 3, marginTop: 12, width: "100%" },
    progressFill: { height: 6, borderRadius: 3, backgroundColor: C.accent },
    // Edit form → bottom sheet
    editOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
    editSheet: { backgroundColor: C.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: "85%" },
    editSheetHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingVertical: 18, borderBottomWidth: 1, borderBottomColor: C.border },
    editSheetCancel: { fontSize: 15, color: C.sub },
    editSheetTitle: { fontSize: 17, fontWeight: "700", color: C.text },
    editSheetSave: { fontSize: 15, color: C.accent, fontWeight: "700" },
    editSheetSaveDisabled: { opacity: 0.4 },
    editSheetScroll: { padding: 20, paddingBottom: 40 },
    editFieldLabel: { fontSize: 11, fontWeight: "700", color: C.sub, textTransform: "uppercase", letterSpacing: 0.8, marginTop: 20, marginBottom: 8 },
    editFieldRow: { borderBottomWidth: 1, borderBottomColor: C.border },
    editInput: { fontSize: 15, color: C.text, paddingVertical: 12 },
    editInputMulti: { minHeight: 72, textAlignVertical: "top" },
    editChipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 4 },
    editChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1.5, borderColor: C.border, backgroundColor: C.bg },
    editChipActive: { borderColor: C.accent, backgroundColor: C.accent + "22" },
    editChipText: { color: C.sub, fontSize: 13, fontWeight: "600" },
    editChipTextActive: { color: C.accent, fontWeight: "700" },
    // Broker portfolio button
    portfolioBtn: {
      backgroundColor: "#1565C0",
      borderRadius: 14,
      paddingVertical: 14,
      paddingHorizontal: 20,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 10,
      marginBottom: 12,
      ...shadow(0.1, 2, 8, 3),
    },
    portfolioBtnText: { color: "#FFF", fontWeight: "700", fontSize: 16 },
    portfolioBtnSub: { color: "rgba(255,255,255,0.7)", fontSize: 12 },
    editWarning: {
      backgroundColor: "#FF8F0015",
      borderRadius: 8,
      borderWidth: 1,
      borderColor: "#FF8F0055",
      paddingHorizontal: 12,
      paddingVertical: 8,
      marginTop: 6,
    },
    editWarningText: { color: "#FF8F00", fontSize: 12, lineHeight: 18 },
    editWarningLocked: { backgroundColor: "#FF6B6B15", borderColor: "#FF6B6B55" },
    editWarningTextLocked: { color: "#FF6B6B" },
    editLocked: {
      backgroundColor: C.bg,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: C.border,
      paddingHorizontal: 14,
      paddingVertical: 12,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      opacity: 0.6,
    },
    editLockedValue: { fontSize: 15, color: C.text },
    editLockedIcon: { fontSize: 16 },
    // Transactions
    txRow: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: C.border + "55",
    },
    txIcon: {
      width: 38,
      height: 38,
      borderRadius: 19,
      alignItems: "center",
      justifyContent: "center",
      marginRight: 12,
    },
    txIconText: { fontSize: 16, fontWeight: "700" },
    txInfo: { flex: 1 },
    txType: { fontSize: 13, fontWeight: "600", color: C.text },
    txNote: { fontSize: 11, color: C.sub, marginTop: 2 },
    txDate: { fontSize: 11, color: C.sub, marginTop: 2 },
    txAmount: { fontSize: 15, fontWeight: "700" },
    emptyTx: { alignItems: "center", paddingVertical: 24 },
    emptyTxText: { color: C.sub, fontSize: 14 },
    // Archive button
    archiveBtn: {
      borderRadius: 14,
      paddingVertical: 14,
      alignItems: "center",
      borderWidth: 1,
      marginTop: 8,
    },
    archiveBtnText: { fontSize: 15, fontWeight: "700" },
    dangerZone: { marginTop: 24 },
    dangerLabel: {
      fontSize: 11,
      fontWeight: "700",
      color: "#FF6B6B",
      textTransform: "uppercase",
      letterSpacing: 1,
      marginBottom: 10,
    },
    // Multi-asset breakdown
    assetGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 4 },
    assetCard: {
      flex: 1, minWidth: 90, backgroundColor: C.bg, borderRadius: 14, padding: 14,
      alignItems: "center", borderWidth: 1, borderColor: C.border,
    },
    assetCardTicker: { fontSize: 12, fontWeight: "700", color: C.accent, letterSpacing: 0.5, marginBottom: 4 },
    assetCardBalance: { fontSize: 16, fontWeight: "800", color: C.text, textAlign: "center" },
    assetCardSub: { fontSize: 11, color: C.sub, marginTop: 2 },
    assetTotal: { fontSize: 13, color: C.sub, textAlign: "center", marginTop: 8, fontWeight: "600" },
    // Currency filter tabs
    currencyTabs: { flexDirection: "row", gap: 8, flexWrap: "wrap", marginBottom: 10 },
    currencyTab: {
      paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20,
      borderWidth: 1, borderColor: C.border, backgroundColor: C.card,
    },
    currencyTabActive: { backgroundColor: C.accent, borderColor: C.accent },
    currencyTabText: { fontSize: 13, fontWeight: "600", color: C.sub },
    currencyTabTextActive: { color: "#0A3D2E" },
  });
}

// ── component ─────────────────────────────────────────────────────────────────

export default function AccountDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors: C, hideBalances } = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);

  const [account, setAccount] = useState<Account | null>(null);
  const [txs, setTxs] = useState<Transaction[]>([]);
  const [balance, setBalance] = useState(0);
  const [sharePercent, setSharePercent] = useState(0);
  const [avgIncome, setAvgIncome] = useState(0);
  const [accountMap, setAccountMap] = useState<Record<string, Account>>({});
  const [refreshing, setRefreshing] = useState(false);
  const [editing, setEditing] = useState(false);
  const [assetBalances, setAssetBalances] = useState<AssetBalanceEntry[]>([]);
  const [selectedCurrency, setSelectedCurrency] = useState<string | null>(null);

  // Edit state
  const [editName, setEditName] = useState("");
  const [editOwner, setEditOwner] = useState<Account["owner"]>("Daniel");
  const [editCurrency, setEditCurrency] = useState<Account["currency"]>("ARS");
  const [editType, setEditType] = useState<Account["type"]>("bank");
  const [editInitialBalance, setEditInitialBalance] = useState("");
  const [editAssetBalances, setEditAssetBalances] = useState<Record<string, string>>({});
  const [editInstitution, setEditInstitution] = useState("");
  const [editNotes, setEditNotes] = useState("");

  const load = useCallback(async () => {
    if (!id) return;
    const [acct, accountTxs, allBals, allAccs] = await Promise.all([
      getAccountById(id),
      getTransactionsByAccount(id),
      getAllBalances(),
      getAllAccounts(),
    ]);
    if (!acct) return;
    const map: Record<string, Account> = {};
    allAccs.forEach((a) => (map[a.id] = a));
    setAccountMap(map);

    const bal = await calculateBalance(acct);
    const assetBals = await getAccountAssetBalances(acct);
    setAccount(acct);
    setTxs(accountTxs);
    setBalance(bal);
    setAssetBalances(assetBals);

    // % share of same-currency active balances
    const sameCurrencyTotal = allBals
      .filter((b) => b.account.currency === acct.currency && b.account.isActive)
      .reduce((sum, b) => sum + Math.max(b.balance, 0), 0);
    setSharePercent(sameCurrencyTotal > 0 ? Math.round((Math.max(bal, 0) / sameCurrencyTotal) * 100) : 0);

    // Avg monthly income (only income type into this account)
    const incomeTxs = accountTxs.filter((t) => t.type === "income" && t.toAccountId === id);
    const byMonth: Record<string, number> = {};
    for (const t of incomeTxs) {
      const ym = t.date.slice(0, 7);
      byMonth[ym] = (byMonth[ym] ?? 0) + (t.amountTo ?? 0);
    }
    const months = Object.values(byMonth);
    setAvgIncome(months.length > 0 ? Math.round(months.reduce((a, b) => a + b, 0) / months.length) : 0);
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  function startEdit() {
    if (!account) return;
    setEditName(account.name);
    setEditOwner(account.owner);
    setEditCurrency(account.currency);
    setEditType(account.type);
    setEditInitialBalance(String(account.initialBalance));
    // Pre-populate per-asset balances for multi-asset accounts
    const perAsset: Record<string, string> = {};
    for (const e of assetBalances) {
      perAsset[e.asset.ticker] = String(e.asset.initialBalance);
    }
    setEditAssetBalances(perAsset);
    setEditInstitution((account as any).institution ?? "");
    setEditNotes((account as any).notes ?? "");
    setEditing(true);
  }

  async function saveEdit() {
    if (!account || !editName.trim()) return;
    if (isMultiAsset) {
      // Update per-asset initial balances
      for (const [ticker, val] of Object.entries(editAssetBalances)) {
        const bal = parseFloat(val.replace(",", "."));
        if (!isNaN(bal)) await updateAccountAsset(account.id, ticker, bal);
      }
      await updateAccount(account.id, {
        name: editName.trim(),
        owner: editOwner,
        type: editType,
        institution: editInstitution.trim() || undefined,
        notes: editNotes.trim() || undefined,
      } as any);
    } else {
      const newInitial = parseFloat(editInitialBalance.replace(",", "."));
      await updateAccount(account.id, {
        name: editName.trim(),
        owner: editOwner,
        currency: editCurrency,
        type: editType,
        initialBalance: isNaN(newInitial) ? account.initialBalance : newInitial,
        institution: editInstitution.trim() || undefined,
        notes: editNotes.trim() || undefined,
      } as any);
    }
    await load();
    setEditing(false);
  }

  function confirmArchive() {
    if (!account) return;
    const isActive = account.isActive;
    Alert.alert(
      isActive ? "Archivar cuenta" : "Restaurar cuenta",
      isActive
        ? `"${account.name}" se ocultará del home y de los totales, pero todas las transacciones y el historial quedan guardados. Podés restaurarla en cualquier momento.`
        : `"${account.name}" volverá a aparecer en el home y sus saldos se sumarán a los totales.`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: isActive ? "Archivar" : "Restaurar",
          style: isActive ? "destructive" : "default",
          onPress: async () => {
            await updateAccount(account.id, { isActive: !isActive } as any);
            await load();
          },
        },
      ]
    );
  }

  function confirmDelete() {
    if (!account) return;
    Alert.alert(
      "Eliminar cuenta",
      `¿Eliminás "${account.name}" definitivamente? Esta acción no se puede deshacer.`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: async () => {
            await deleteAccount(account.id);
            router.back();
          },
        },
      ]
    );
  }

  if (!account) {
    return (
      <View style={[s.container, { justifyContent: "center", alignItems: "center" }]}>
        <Text style={{ color: C.sub, fontSize: 15 }}>Cargando…</Text>
      </View>
    );
  }

  const isMultiAsset = assetBalances.length > 1;

  const filteredTxs = selectedCurrency == null
    ? txs
    : txs.filter((t) => t.currencyFrom === selectedCurrency || t.currencyTo === selectedCurrency);

  const incomeTxCount = filteredTxs.filter((t) => t.type === "income").length;
  const expenseTxCount = filteredTxs.filter((t) => t.type === "expense").length;

  return (
    <View style={s.container}>
      {/* ── Header ── */}
      <View style={s.header}>
        <View style={s.headerTop}>
          <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
            <Text style={s.backIcon}>‹</Text>
          </TouchableOpacity>
          <View style={s.headerActions}>
            {editing ? (
              <TouchableOpacity style={s.editBtn} onPress={() => setEditing(true)}>
                <Text style={s.editBtnText}>✏ Editar</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={s.editBtn} onPress={startEdit}>
                <Text style={s.editBtnText}>✏ Editar</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        <View style={s.headerIconRow}>
          <Text style={s.accountIcon}>{TYPE_ICONS[account.type]}</Text>
          <Text style={s.accountName} numberOfLines={2}>{account.name}</Text>
        </View>

        <View style={[s.badgeRow, { marginTop: 10 }]}>
          <View style={s.badge}><Text style={s.badgeText}>{TYPE_LABELS[account.type]}</Text></View>
          <View style={s.badge}><Text style={s.badgeText}>{account.currency}</Text></View>
          <View style={s.badge}><Text style={s.badgeText}>{account.owner}</Text></View>
          {(account as any).institution ? (
            <View style={s.badge}><Text style={s.badgeText}>{(account as any).institution}</Text></View>
          ) : null}
        </View>

        {!account.isActive && (
          <View style={s.archivedBanner}>
            <Text style={{ fontSize: 16 }}>📦</Text>
            <Text style={s.archivedBannerText}>
              Cuenta archivada · No aparece en totales
            </Text>
          </View>
        )}
      </View>

      <ScrollView
        style={s.scroll}
        contentContainerStyle={s.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.accent} colors={[C.accent]} />}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Edit sheet modal ── */}
        <Modal visible={editing} transparent animationType="slide" onRequestClose={() => setEditing(false)}>
          <KeyboardAvoidingView style={s.editOverlay} behavior={Platform.OS === "ios" ? "padding" : undefined}>
            <View style={s.editSheet}>
              <View style={s.editSheetHeader}>
                <TouchableOpacity onPress={() => setEditing(false)}>
                  <Text style={s.editSheetCancel}>Cancelar</Text>
                </TouchableOpacity>
                <Text style={s.editSheetTitle}>Editar cuenta</Text>
                <TouchableOpacity onPress={saveEdit}>
                  <Text style={s.editSheetSave}>Guardar</Text>
                </TouchableOpacity>
              </View>
              <ScrollView style={s.editSheetScroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                <Text style={[s.editFieldLabel, { marginTop: 0 }]}>NOMBRE</Text>
                <View style={s.editFieldRow}>
                  <TextInput
                    style={s.editInput}
                    value={editName}
                    onChangeText={setEditName}
                    placeholder="Nombre de la cuenta"
                    placeholderTextColor={C.sub}
                    returnKeyType="next"
                  />
                </View>

                <Text style={s.editFieldLabel}>TITULAR</Text>
                <View style={s.editChipRow}>
                  {(["Daniel", "Alejandra", "Shared"] as Account["owner"][]).map((o) => (
                    <TouchableOpacity key={o} style={[s.editChip, editOwner === o && s.editChipActive]} onPress={() => setEditOwner(o)}>
                      <Text style={[s.editChipText, editOwner === o && s.editChipTextActive]}>{o === "Shared" ? "Compartida" : o}</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <Text style={s.editFieldLabel}>TIPO</Text>
                <View style={s.editChipRow}>
                  {(["bank", "cash", "wallet", "broker", "other"] as Account["type"][]).map((t) => {
                    const labels: Record<string, string> = { bank: "Banco", cash: "Efectivo", wallet: "Billetera", broker: "Broker", other: "Otro" };
                    return (
                      <TouchableOpacity key={t} style={[s.editChip, editType === t && s.editChipActive]} onPress={() => setEditType(t)}>
                        <Text style={[s.editChipText, editType === t && s.editChipTextActive]}>{labels[t]}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {!isMultiAsset && (
                  <>
                    <Text style={s.editFieldLabel}>MONEDA</Text>
                    {txs.length > 0 ? (
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, opacity: 0.5, paddingVertical: 8 }}>
                        <Text style={{ fontSize: 15, color: C.text }}>{account.currency}</Text>
                        <Text style={{ fontSize: 14 }}>🔒</Text>
                      </View>
                    ) : (
                      <View style={s.editChipRow}>
                        {(["ARS", "USD"] as Account["currency"][]).map((cur) => (
                          <TouchableOpacity key={cur} style={[s.editChip, editCurrency === cur && s.editChipActive]} onPress={() => setEditCurrency(cur)}>
                            <Text style={[s.editChipText, editCurrency === cur && s.editChipTextActive]}>{cur === "ARS" ? "Pesos ARS" : "Dólares USD"}</Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    )}
                    {txs.length > 0 && (
                      <Text style={{ color: "#FF6B6B", fontSize: 11, marginTop: 4 }}>
                        🔒 Con movimientos registrados no se puede cambiar la moneda.
                      </Text>
                    )}
                  </>
                )}

                {isMultiAsset ? (
                  <>
                    <Text style={s.editFieldLabel}>SALDO INICIAL POR ACTIVO</Text>
                    {assetBalances.map((e) => (
                      <View key={e.asset.ticker} style={{ flexDirection: "row", alignItems: "center", paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.border, gap: 12 }}>
                        <Text style={{ fontSize: 14, fontWeight: "700", color: C.text, minWidth: 50 }}>{e.asset.ticker}</Text>
                        <TextInput
                          style={[s.editInput, { flex: 1, textAlign: "right" }]}
                          value={editAssetBalances[e.asset.ticker] ?? ""}
                          onChangeText={(v) => setEditAssetBalances((prev) => ({ ...prev, [e.asset.ticker]: v }))}
                          keyboardType="decimal-pad"
                          placeholder="0"
                          placeholderTextColor={C.sub}
                        />
                      </View>
                    ))}
                    <Text style={{ color: C.sub, fontSize: 11, marginTop: 8 }}>
                      El saldo inicial es el punto de partida. Cambiarlo afecta el balance actual.
                    </Text>
                  </>
                ) : (
                  <>
                    <Text style={s.editFieldLabel}>SALDO INICIAL</Text>
                    <View style={s.editFieldRow}>
                      <TextInput
                        style={s.editInput}
                        value={editInitialBalance}
                        onChangeText={setEditInitialBalance}
                        keyboardType="decimal-pad"
                        placeholder="0"
                        placeholderTextColor={C.sub}
                      />
                    </View>
                    <Text style={{ color: C.sub, fontSize: 11, marginTop: 4 }}>
                      El saldo inicial es el punto de partida del balance actual.
                    </Text>
                  </>
                )}

                <Text style={s.editFieldLabel}>INSTITUCIÓN</Text>
                <View style={s.editFieldRow}>
                  <TextInput
                    style={s.editInput}
                    value={editInstitution}
                    onChangeText={setEditInstitution}
                    placeholder="Ej: Banco Santander"
                    placeholderTextColor={C.sub}
                    returnKeyType="next"
                  />
                </View>

                <Text style={s.editFieldLabel}>NOTAS</Text>
                <View style={s.editFieldRow}>
                  <TextInput
                    style={[s.editInput, s.editInputMulti]}
                    value={editNotes}
                    onChangeText={setEditNotes}
                    placeholder="Notas opcionales…"
                    placeholderTextColor={C.sub}
                    multiline
                    numberOfLines={3}
                  />
                </View>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </Modal>

        {/* ── Balance ── */}
        <Text style={s.sectionLabel}>Saldo actual</Text>
        {isMultiAsset ? (
          <View style={s.card}>
            <View style={s.assetGrid}>
              {assetBalances.map((e) => (
                <View key={e.asset.ticker} style={s.assetCard}>
                  <Text style={s.assetCardTicker}>{e.asset.ticker}</Text>
                  <Text style={s.assetCardBalance} numberOfLines={1}>
                    {hideBalances ? "••••" : formatAmount(e.balance, e.asset.ticker)}
                  </Text>
                  {e.asset.ticker !== "ARS" && (
                    <Text style={s.assetCardSub}>
                      {hideBalances ? "••" : `≈ $${e.balanceUsd.toLocaleString("en-US", { maximumFractionDigits: 0 })} USD`}
                    </Text>
                  )}
                </View>
              ))}
            </View>
            <Text style={s.assetTotal}>
              {hideBalances
                ? "Total ••••"
                : `≈ $${assetBalances.reduce((s, e) => s + e.balanceUsd, 0).toLocaleString("en-US", { maximumFractionDigits: 0 })} USD total`}
            </Text>
          </View>
        ) : (
          <View style={s.balanceCard}>
            <Text style={s.balanceLabel}>Balance</Text>
            <Text style={[s.balanceAmount, balance < 0 && { color: "#FF6B6B" }]}>
              {hideBalances ? "••••••" : formatAmount(balance, account.currency)}
            </Text>
            {account.isActive && (
              <>
                <Text style={s.balanceSub}>
                  {hideBalances ? "••%" : `${sharePercent}% de tus ${account.currency} activos`}
                </Text>
                <View style={s.progressBg}>
                  <View style={[s.progressFill, { width: `${sharePercent}%` as any }]} />
                </View>
              </>
            )}
          </View>
        )}

        {/* ── Broker portfolio shortcut ── */}
        {account.type === "broker" && (
          <TouchableOpacity
            style={s.portfolioBtn}
            onPress={() => router.push({ pathname: "/modals/broker-detail", params: { id } } as any)}
          >
            <Text style={{ fontSize: 24 }}>📈</Text>
            <View style={{ flex: 1 }}>
              <Text style={s.portfolioBtnText}>Ver portafolio de inversiones</Text>
              <Text style={s.portfolioBtnSub}>Posiciones · Historial · Rendimiento</Text>
            </View>
            <Text style={{ color: "rgba(255,255,255,0.8)", fontSize: 22 }}>›</Text>
          </TouchableOpacity>
        )}

        {/* ── Stats ── */}
        <Text style={s.sectionLabel}>Estadísticas</Text>
        <View style={s.statsGrid}>
          <View style={s.statBox}>
            <Text style={s.statIcon}>↑</Text>
            <Text style={s.statLabel}>Prom. ingreso{"\n"}mensual</Text>
            <Text style={s.statValue}>
              {hideBalances ? "••••" : formatAmount(avgIncome, selectedCurrency ?? account.currency)}
            </Text>
            {avgIncome === 0 && <Text style={s.statValueSm}>Sin historial</Text>}
          </View>
          <View style={s.statBox}>
            <Text style={s.statIcon}>📥</Text>
            <Text style={s.statLabel}>Ingresos{"\n"}totales</Text>
            <Text style={s.statValue}>{incomeTxCount}</Text>
            <Text style={s.statValueSm}>transacciones</Text>
          </View>
          <View style={s.statBox}>
            <Text style={s.statIcon}>📤</Text>
            <Text style={s.statLabel}>Egresos{"\n"}totales</Text>
            <Text style={s.statValue}>{expenseTxCount}</Text>
            <Text style={s.statValueSm}>transacciones</Text>
          </View>
        </View>

        {/* ── Currency filter tabs (multi-asset only) ── */}
        {isMultiAsset && (
          <>
            <Text style={s.sectionLabel}>Filtrar por activo</Text>
            <View style={s.currencyTabs}>
              <TouchableOpacity
                style={[s.currencyTab, selectedCurrency == null && s.currencyTabActive]}
                onPress={() => setSelectedCurrency(null)}
              >
                <Text style={[s.currencyTabText, selectedCurrency == null && s.currencyTabTextActive]}>Todos</Text>
              </TouchableOpacity>
              {assetBalances.map((e) => (
                <TouchableOpacity
                  key={e.asset.ticker}
                  style={[s.currencyTab, selectedCurrency === e.asset.ticker && s.currencyTabActive]}
                  onPress={() => setSelectedCurrency(e.asset.ticker)}
                >
                  <Text style={[s.currencyTabText, selectedCurrency === e.asset.ticker && s.currencyTabTextActive]}>
                    {e.asset.ticker}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}

        {/* ── Transaction history ── */}
        <Text style={s.sectionLabel}>
          Movimientos · {filteredTxs.length}{isMultiAsset && selectedCurrency ? ` en ${selectedCurrency}` : " en total"}
        </Text>
        <View style={s.card}>
          {filteredTxs.length === 0 ? (
            <View style={s.emptyTx}>
              <Text style={{ fontSize: 32, marginBottom: 8 }}>💸</Text>
              <Text style={s.emptyTxText}>Sin movimientos{selectedCurrency ? ` en ${selectedCurrency}` : ""}</Text>
            </View>
          ) : (
            filteredTxs.map((tx, i) => {
              const color = TX_COLOR[tx.type];
              const { sign, amount, currency } = txAmountLabel(tx, id!);
              return (
                <View
                  key={tx.id}
                  style={[s.txRow, i === filteredTxs.length - 1 && { borderBottomWidth: 0 }]}
                >
                  <View style={[s.txIcon, { backgroundColor: color + "22" }]}>
                    <Text style={[s.txIconText, { color }]}>{TX_ICON[tx.type]}</Text>
                  </View>
                  <View style={s.txInfo}>
                    <Text style={s.txType}>{TX_LABEL[tx.type]}</Text>
                    {getCounterpart(tx, id!, accountMap) ? (
                      <Text style={s.txNote} numberOfLines={1}>{getCounterpart(tx, id!, accountMap)}</Text>
                    ) : tx.note ? (
                      <Text style={s.txNote} numberOfLines={1}>{tx.note}</Text>
                    ) : null}
                    {getCounterpart(tx, id!, accountMap) && tx.note ? (
                      <Text style={s.txNote} numberOfLines={1}>{tx.note}</Text>
                    ) : null}
                    <Text style={s.txDate}>{formatDate(tx.date)}</Text>
                  </View>
                  <Text style={[s.txAmount, { color: sign === "+" ? "#00C897" : sign === "-" ? "#FF6B6B" : C.sub }]}>
                    {hideBalances ? "••••" : `${sign}${formatAmount(amount, currency)}`}
                  </Text>
                </View>
              );
            })
          )}
        </View>

        {/* ── Notes ── */}
        {!editing && (account as any).notes ? (
          <>
            <Text style={s.sectionLabel}>Notas</Text>
            <View style={s.card}>
              <Text style={{ color: C.text, fontSize: 14, lineHeight: 22 }}>{(account as any).notes}</Text>
            </View>
          </>
        ) : null}

        {/* ── Archive / Restore ── */}
        <View style={s.dangerZone}>
          <Text style={[s.dangerLabel, !account.isActive && { color: "#00C897" }]}>
            {account.isActive ? "Zona de gestión" : "Restaurar cuenta"}
          </Text>
          <TouchableOpacity
            style={[
              s.archiveBtn,
              {
                borderColor: account.isActive ? "#FF8F00" : "#00C897",
                backgroundColor: account.isActive ? "#FF8F0010" : "#00C89710",
              },
            ]}
            onPress={confirmArchive}
          >
            <Text style={[s.archiveBtnText, { color: account.isActive ? "#FF8F00" : "#00C897" }]}>
              {account.isActive ? "📦 Archivar cuenta" : "♻️ Restaurar cuenta"}
            </Text>
          </TouchableOpacity>
          {account.isActive && (
            <Text style={{ color: C.sub, fontSize: 12, marginTop: 8, textAlign: "center" }}>
              Archivar oculta la cuenta del home y totales.{"\n"}El historial y los datos quedan guardados.
            </Text>
          )}
          {txs.length === 0 && (
            <TouchableOpacity
              style={[s.archiveBtn, { borderColor: "#FF6B6B", backgroundColor: "#FF6B6B10", marginTop: 12 }]}
              onPress={confirmDelete}
            >
              <Text style={[s.archiveBtnText, { color: "#FF6B6B" }]}>
                🗑 Eliminar cuenta
              </Text>
            </TouchableOpacity>
          )}
          {txs.length === 0 && (
            <Text style={{ color: "#FF6B6B99", fontSize: 12, marginTop: 8, textAlign: "center" }}>
              La cuenta no tiene movimientos, se puede eliminar permanentemente.
            </Text>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
