import React, { useCallback, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
  Platform,
  StatusBar,
  TextInput,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import {
  getAllGoals,
  deleteGoal,
  addGoalContribution,
  getGoalLinkedAccounts,
  linkAccountToGoal,
  unlinkAccountFromGoal,
  updateGoal,
  type GoalLinkedAccount,
} from "../../src/repositories/goalRepository";
import { getActiveAccounts } from "../../src/repositories/accountRepository";
import { calculateBalance } from "../../src/services/balanceService";
import type { Goal, Account } from "../../src/models/types";
import { formatAmount } from "../../src/utils/helpers";
import { shadow } from "../../src/utils/shadow";
import BottomNav from "../../src/components/BottomNav";
import AppIcon, { GOAL_ICON } from "../../src/components/AppIcon";
import MoneyInput from "../../src/components/MoneyInput";
import DateInput from "../../src/components/DateInput";
import { useTheme } from "../../src/theme/ThemeContext";
import type { AppColors } from "../../src/theme";

const STATUS_COLOR: Record<string, string> = {
  planned: "#78909C",
  in_progress: "#00C897",
  completed: "#FFB300",
  cancelled: "#9E9E9E",
  paused: "#FF8F00",
};

const STATUS_LABEL: Record<string, string> = {
  planned: "Planificado",
  in_progress: "En progreso",
  completed: "Completado",
  cancelled: "Cancelado",
  paused: "Pausado",
};

function daysUntil(dateStr: string): number {
  const target = new Date(dateStr + "T12:00:00");
  const now = new Date();
  return Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

function makeStyles(C: AppColors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: C.headerBg, paddingTop: Platform.OS === "android" ? (StatusBar.currentHeight ?? 0) : 0 },
    header: {
      backgroundColor: C.headerBg,
      paddingTop: 20,
      paddingBottom: 20,
      paddingHorizontal: 24,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    headerTitle: { color: "#FFF", fontSize: 26, fontWeight: "800" },
    addBtn: {
      backgroundColor: C.accent,
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 20,
    },
    addBtnText: { color: "#0A3D2E", fontWeight: "700", fontSize: 13 },
    scroll: { paddingHorizontal: 16, paddingBottom: 120 },
    summaryCard: {
      backgroundColor: C.card,
      borderRadius: 20,
      padding: 20,
      marginBottom: 20,
      marginTop: -4,
      ...shadow(0.08, 4, 16, 4),
    },
    summaryTitle: { color: C.sub, fontSize: 11, fontWeight: "700", textTransform: "uppercase", letterSpacing: 1.0, marginBottom: 14 },
    summaryMain: { color: C.text, fontSize: 18, fontWeight: "700" },
    summaryRow: { flexDirection: "row", gap: 0 },
    summaryItem: { flex: 1, alignItems: "center" },
    summaryDivider: { width: 1, backgroundColor: C.border },
    summaryAmount: { color: C.text, fontSize: 22, fontWeight: "800" },
    summaryCurrency: { color: C.sub, fontSize: 11, marginTop: 2, fontWeight: "600" },
    summarySubRow: { flexDirection: "row", gap: 8, marginTop: 14, flexWrap: "wrap" },
    summaryPill: { backgroundColor: C.accentDim, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 6 },
    summaryPillText: { fontSize: 12, color: C.accent, fontWeight: "600" },
    sectionTitle: {
      fontSize: 11,
      fontWeight: "700",
      color: C.sub,
      textTransform: "uppercase",
      letterSpacing: 1.0,
      marginBottom: 10,
      marginTop: 4,
    },
    card: {
      backgroundColor: C.card,
      borderRadius: 16,
      padding: 18,
      marginBottom: 12,
      ...shadow(0.06, 2, 8, 2),
    },
    cardTop: { flexDirection: "row", alignItems: "center", marginBottom: 16, gap: 12 },
    iconBg: { width: 48, height: 48, borderRadius: 14, alignItems: "center", justifyContent: "center" },
    cardInfo: { flex: 1 },
    cardTitleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 2 },
    cardName: { fontSize: 15, fontWeight: "700", color: C.text, flex: 1, marginRight: 8 },
    cardSub: { color: C.sub, fontSize: 12 },
    badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
    badgeText: { fontSize: 11, fontWeight: "700" },
    amounts: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 12 },
    currentAmount: { fontSize: 22, fontWeight: "800", color: C.text },
    targetAmount: { color: C.sub, fontSize: 12, marginTop: 2 },
    remainingBox: { alignItems: "flex-end" },
    remainingLabel: { color: C.sub, fontSize: 10, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.8 },
    remainingAmount: { fontSize: 15, fontWeight: "700", color: C.text },
    progressBg: { height: 8, backgroundColor: C.border, borderRadius: 4, marginBottom: 6 },
    progressFill: { height: 8, borderRadius: 4 },
    progressFooter: { flexDirection: "row", justifyContent: "space-between" },
    progressPct: { color: C.sub, fontSize: 11 },
    deadline: { fontSize: 11, color: C.sub },
    addFundsBtn: {
      marginTop: 14,
      borderWidth: 1.5,
      borderRadius: 12,
      paddingVertical: 10,
      alignItems: "center",
    },
    addFundsBtnText: { fontWeight: "700", fontSize: 13 },
    linkedRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 10, flexWrap: "wrap" },
    linkedPill: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: C.bg,
      borderRadius: 20,
      paddingHorizontal: 10,
      paddingVertical: 5,
      gap: 6,
      borderWidth: 1,
      borderColor: C.border,
    },
    linkedPillText: { fontSize: 11, color: C.text, fontWeight: "500" },
    linkedPillBalance: { fontSize: 11, color: C.accent, fontWeight: "700" },
    linkedPillRemove: { fontSize: 14, color: C.sub },
    linkAccBtn: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: C.bg,
      borderRadius: 20,
      paddingHorizontal: 10,
      paddingVertical: 5,
      gap: 4,
      borderWidth: 1,
      borderColor: C.border,
      borderStyle: "dashed",
    } as any,
    linkAccBtnText: { fontSize: 11, color: C.sub },
    empty: { alignItems: "center", paddingTop: 80, paddingHorizontal: 32 },
    emptyIcon: { fontSize: 56, marginBottom: 16 },
    emptyTitle: { fontSize: 17, fontWeight: "700", color: C.text, marginBottom: 8 },
    emptySub: { fontSize: 13, color: C.sub, textAlign: "center", lineHeight: 20, marginBottom: 24 },
    emptyBtn: {
      backgroundColor: C.accent,
      paddingHorizontal: 24,
      paddingVertical: 12,
      borderRadius: 24,
    },
    emptyBtnText: { color: "#0A3D2E", fontWeight: "700", fontSize: 15 },
    // Sheet
    overlay: {
      position: "absolute",
      inset: 0,
      backgroundColor: "rgba(0,0,0,0.5)",
      justifyContent: "flex-end",
      zIndex: 99,
    } as any,
    sheet: {
      backgroundColor: C.card,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      padding: 24,
      paddingBottom: 40,
      gap: 4,
    },
    sheetHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16 },
    sheetTitle: { fontSize: 17, fontWeight: "700", color: C.text },
    sheetCancel: { fontSize: 15, color: C.sub, padding: 4 },
    sheetSave: { fontSize: 15, color: C.accent, fontWeight: "700", padding: 4 },
    sheetSaveDisabled: { opacity: 0.4 },
    sheetLabel: { fontSize: 11, fontWeight: "700", color: C.sub, letterSpacing: 0.8, textTransform: "uppercase", marginTop: 14, marginBottom: 4 },
    fieldRow: { borderBottomWidth: 1, borderBottomColor: C.border },
    sheetInput: { fontSize: 15, color: C.text, paddingVertical: 12 },
    accountChipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 },
    accountChip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, borderWidth: 1.5, borderColor: C.border, backgroundColor: C.bg },
    accountChipActive: { borderColor: C.accent, backgroundColor: C.accent + "22" },
    accountChipText: { color: C.sub, fontSize: 13, fontWeight: "600" },
    accountChipTextActive: { color: C.accent, fontWeight: "700" },
  });
}

function GoalCard({
  goal,
  linkedAccounts,
  balanceMap,
  accountMap,
  onDelete,
  onEdit,
  onComplete,
  onAddFunds,
  onLinkAccount,
  onUnlinkAccount,
}: {
  goal: Goal;
  linkedAccounts: GoalLinkedAccount[];
  balanceMap: Record<string, number>;
  accountMap: Record<string, Account>;
  onDelete: () => void;
  onEdit: () => void;
  onComplete: (effectiveCurrent: number) => void;
  onAddFunds: () => void;
  onLinkAccount: () => void;
  onUnlinkAccount: (id: string) => void;
}) {
  const { colors: C } = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);

  // Calculate linked balance contribution
  const linkedBalance = linkedAccounts.reduce((sum, la) => {
    const bal = balanceMap[la.accountId] ?? 0;
    return sum + bal * la.fraction;
  }, 0);

  // Effective current = manual contributions + linked balances
  const effectiveCurrent = goal.currentAmount + linkedBalance;
  const pct = goal.targetAmount > 0 ? Math.min(1, effectiveCurrent / goal.targetAmount) : 0;
  const iconName = GOAL_ICON[goal.type] ?? "target";
  const remaining = Math.max(0, goal.targetAmount - effectiveCurrent);
  const color = goal.color || C.accent;

  const handleLongPress = () => {
    Alert.alert("Opciones", goal.name, [
      { text: "Cancelar", style: "cancel" },
      { text: "Editar", onPress: onEdit },
      { text: "Eliminar", style: "destructive", onPress: onDelete },
    ]);
  };

  const days = goal.deadline ? daysUntil(goal.deadline) : null;

  return (
    <TouchableOpacity style={s.card} onLongPress={handleLongPress} activeOpacity={0.85}>
      <View style={s.cardTop}>
        <View style={[s.iconBg, { backgroundColor: color + "20" }]}>
          <AppIcon name={iconName} size={22} color={color} />
        </View>
        <View style={s.cardInfo}>
          <View style={s.cardTitleRow}>
            <Text style={s.cardName} numberOfLines={1}>{goal.name}</Text>
            <View style={[s.badge, { backgroundColor: STATUS_COLOR[goal.status] + "22" }]}>
              <Text style={[s.badgeText, { color: STATUS_COLOR[goal.status] }]}>
                {STATUS_LABEL[goal.status]}
              </Text>
            </View>
          </View>
          <Text style={s.cardSub}>{goal.owner}</Text>
        </View>
      </View>

      <View style={s.amounts}>
        <View>
          <Text style={s.currentAmount}>{formatAmount(effectiveCurrent, goal.currency)}</Text>
          <Text style={s.targetAmount}>de {formatAmount(goal.targetAmount, goal.currency)}</Text>
          {linkedBalance > 0 && (
            <Text style={{ fontSize: 10, color: C.accent, marginTop: 1 }}>
              (incl. {formatAmount(linkedBalance, goal.currency)} de cuentas vinculadas)
            </Text>
          )}
        </View>
        {remaining > 0 && goal.status === "in_progress" && (
          <View style={s.remainingBox}>
            <Text style={s.remainingLabel}>Falta</Text>
            <Text style={s.remainingAmount}>{formatAmount(remaining, goal.currency)}</Text>
          </View>
        )}
      </View>

      {/* Progress bar */}
      <View style={s.progressBg}>
        <View
          style={[
            s.progressFill,
            { width: `${pct * 100}%` as any, backgroundColor: color },
          ]}
        />
      </View>
      <View style={s.progressFooter}>
        <Text style={s.progressPct}>{Math.round(pct * 100)}% logrado</Text>
        {days !== null && goal.status === "in_progress" && (
          <Text style={[s.deadline, days < 30 && days > 0 && { color: "#FF8F00" }, days <= 0 && { color: "#E53935" }]}>
            {days > 0 ? `${days} días restantes` : days === 0 ? "Vence hoy" : "Vencido"}
          </Text>
        )}
      </View>

      {goal.status === "in_progress" && (
        <View style={{ flexDirection: "row", gap: 8, marginTop: 14 }}>
          <TouchableOpacity
            style={[s.addFundsBtn, { flex: 1, borderColor: color, marginTop: 0 }]}
            onPress={onAddFunds}
          >
            <Text style={[s.addFundsBtnText, { color }]}>+ Abonar</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[s.addFundsBtn, { flex: 1, borderColor: C.accent, marginTop: 0, backgroundColor: C.accentDim }]}
            onPress={() => onComplete(effectiveCurrent)}
          >
            <Text style={[s.addFundsBtnText, { color: C.accent }]}>✓ Completar</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Linked accounts */}
      <View style={s.linkedRow}>
        {linkedAccounts.map((la) => {
          const acc = accountMap[la.accountId];
          if (!acc) return null;
          const bal = balanceMap[la.accountId] ?? 0;
          return (
            <View key={la.id} style={s.linkedPill}>
              <Text style={s.linkedPillText}>{acc.name}</Text>
              {la.fraction < 1 && (
                <Text style={{ fontSize: 10, color: C.sub }}>({Math.round(la.fraction * 100)}%)</Text>
              )}
              <Text style={s.linkedPillBalance}>{formatAmount(bal * la.fraction, goal.currency)}</Text>
              <TouchableOpacity onPress={() => onUnlinkAccount(la.id)}>
                <Text style={s.linkedPillRemove}>×</Text>
              </TouchableOpacity>
            </View>
          );
        })}
        {goal.status === "in_progress" && (
          <TouchableOpacity style={s.linkAccBtn} onPress={onLinkAccount}>
            <Text style={s.linkAccBtnText}>+ Vincular cuenta</Text>
          </TouchableOpacity>
        )}
      </View>
    </TouchableOpacity>
  );
}

export default function GoalsScreen() {
  const router = useRouter();
  const { colors: C } = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [balanceMap, setBalanceMap] = useState<Record<string, number>>({});
  const [accountMap, setAccountMap] = useState<Record<string, Account>>({});
  const [linkedMap, setLinkedMap] = useState<Record<string, GoalLinkedAccount[]>>({});

  // Contribution sheet
  const [contribGoal, setContribGoal] = useState<Goal | null>(null);
  const [contribAmount, setContribAmount] = useState("");
  const [contribDate, setContribDate] = useState(new Date().toISOString().slice(0, 10));
  const [contribNote, setContribNote] = useState("");
  const [contribSaving, setContribSaving] = useState(false);

  // Link account sheet
  const [linkGoal, setLinkGoal] = useState<Goal | null>(null);
  const [linkAccountId, setLinkAccountId] = useState("");
  const [linkFraction, setLinkFraction] = useState("100");

  const load = useCallback(async () => {
    try {
      const [all, accs] = await Promise.all([getAllGoals(), getActiveAccounts()]);
      setGoals(all);
      setAccounts(accs);

      const accMap: Record<string, Account> = {};
      accs.forEach((a) => { accMap[a.id] = a; });
      setAccountMap(accMap);

      const balances: Record<string, number> = {};
      await Promise.all(accs.map(async (a) => {
        try { balances[a.id] = await calculateBalance(a.id); } catch { balances[a.id] = 0; }
      }));
      setBalanceMap(balances);

      const linked: Record<string, GoalLinkedAccount[]> = {};
      await Promise.all(all.map(async (g) => {
        try { linked[g.id] = await getGoalLinkedAccounts(g.id); } catch { linked[g.id] = []; }
      }));
      setLinkedMap(linked);
    } catch (e) {
      console.error(e);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const handleDelete = async (id: string) => {
    await deleteGoal(id);
    setGoals((prev) => prev.filter((g) => g.id !== id));
    setLinkedMap((prev) => { const n = { ...prev }; delete n[id]; return n; });
  };

  const openContrib = (goal: Goal) => {
    setContribGoal(goal);
    setContribAmount("");
    setContribDate(new Date().toISOString().slice(0, 10));
    setContribNote("");
  };

  const saveContrib = async () => {
    if (!contribGoal) return;
    const amount = parseFloat(contribAmount.replace(/\./g, "").replace(",", "."));
    if (isNaN(amount) || amount <= 0) {
      Alert.alert("Error", "Ingresá un monto válido");
      return;
    }
    setContribSaving(true);
    try {
      await addGoalContribution(contribGoal.id, amount, contribDate, contribNote.trim() || undefined);
      setContribGoal(null);
      await load();
    } finally {
      setContribSaving(false);
    }
  };

  const handleEdit = (goal: Goal) => {
    router.push(`/modals/edit-goal?id=${goal.id}` as any);
  };

  const handleComplete = (goal: Goal, effectiveCurrent: number) => {
    Alert.alert(
      "Completar objetivo",
      `¿Marcar "${goal.name}" como completado con ${effectiveCurrent > 0 ? effectiveCurrent.toFixed(0) : "0"} ${goal.currency}?\n\nEl monto objetivo se ajustará al monto actual.`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Completar",
          onPress: async () => {
            const finalAmount = Math.max(effectiveCurrent, 0.01);
            await updateGoal(goal.id, {
              status: "completed",
              targetAmount: finalAmount,
              currentAmount: finalAmount,
            });
            await load();
          },
        },
      ]
    );
  };

  const openLinkAccount = (goal: Goal) => {
    setLinkGoal(goal);
    setLinkAccountId(accounts[0]?.id ?? "");
    setLinkFraction("100");
  };

  const saveLinkAccount = async () => {
    if (!linkGoal || !linkAccountId) return;
    const pct = parseFloat(linkFraction.replace(",", "."));
    const fraction = isNaN(pct) || pct <= 0 ? 1 : Math.min(pct / 100, 1);
    await linkAccountToGoal(linkGoal.id, linkAccountId, fraction);
    setLinkGoal(null);
    await load();
  };

  const handleUnlink = async (id: string) => {
    await unlinkAccountFromGoal(id);
    await load();
  };

  const active = goals.filter((g) => g.status === "in_progress" || g.status === "planned");
  const completed = goals.filter((g) => g.status === "completed");
  const other = goals.filter((g) => g.status === "cancelled" || g.status === "paused");

  const totalProgress = active.reduce(
    (acc, g) => {
      acc.current += g.currentAmount;
      acc.target += g.targetAmount;
      return acc;
    },
    { current: 0, target: 0 }
  );

  return (
    <View style={s.container}>
      <StatusBar barStyle="light-content" backgroundColor={C.headerBg} />
      <View style={s.header}>
        <Text style={s.headerTitle}>Mis Objetivos</Text>
        <TouchableOpacity style={s.addBtn} onPress={() => router.push("/modals/new-goal")}>
          <Text style={s.addBtnText}>+ Nuevo</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={s.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Summary */}
        {active.length > 0 && (
          <View style={s.summaryCard}>
            <Text style={s.summaryTitle}>Objetivos activos</Text>
            <View style={s.summaryRow}>
              <View style={s.summaryItem}>
                <Text style={s.summaryAmount}>{active.length}</Text>
                <Text style={s.summaryCurrency}>en progreso</Text>
              </View>
              {totalProgress.target > 0 && (
                <>
                  <View style={s.summaryDivider} />
                  <View style={s.summaryItem}>
                    <Text style={s.summaryAmount}>{Math.round((totalProgress.current / totalProgress.target) * 100)}%</Text>
                    <Text style={s.summaryCurrency}>logrado</Text>
                  </View>
                </>
              )}
              {completed.length > 0 && (
                <>
                  <View style={s.summaryDivider} />
                  <View style={s.summaryItem}>
                    <Text style={s.summaryAmount}>{completed.length}</Text>
                    <Text style={s.summaryCurrency}>completado{completed.length !== 1 ? "s" : ""}</Text>
                  </View>
                </>
              )}
            </View>
            <View style={s.summarySubRow}>
              {active.filter((g) => g.deadline).sort((a, b) => (a.deadline! < b.deadline! ? -1 : 1)).slice(0, 1).map((g) => (
                <View key={g.id} style={s.summaryPill}>
                  <Text style={s.summaryPillText}>
                    📅 Próx. venc. {new Date(g.deadline! + "T12:00:00").toLocaleDateString("es-AR", { day: "2-digit", month: "short" })} · {g.name}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {active.length > 0 && (
          <>
            <Text style={s.sectionTitle}>En progreso</Text>
            {active.map((g) => (
              <GoalCard
                key={g.id}
                goal={g}
                linkedAccounts={linkedMap[g.id] ?? []}
                balanceMap={balanceMap}
                accountMap={accountMap}
                onDelete={() => handleDelete(g.id)}
                onEdit={() => handleEdit(g)}
                onComplete={(eff) => handleComplete(g, eff)}
                onAddFunds={() => openContrib(g)}
                onLinkAccount={() => openLinkAccount(g)}
                onUnlinkAccount={handleUnlink}
              />
            ))}
          </>
        )}

        {completed.length > 0 && (
          <>
            <Text style={s.sectionTitle}>Completados 🎉</Text>
            {completed.map((g) => (
              <GoalCard
                key={g.id}
                goal={g}
                linkedAccounts={linkedMap[g.id] ?? []}
                balanceMap={balanceMap}
                accountMap={accountMap}
                onDelete={() => handleDelete(g.id)}
                onEdit={() => handleEdit(g)}
                onComplete={(eff) => handleComplete(g, eff)}
                onAddFunds={() => {}}
                onLinkAccount={() => {}}
                onUnlinkAccount={handleUnlink}
              />
            ))}
          </>
        )}

        {other.length > 0 && (
          <>
            <Text style={s.sectionTitle}>Otros</Text>
            {other.map((g) => (
              <GoalCard
                key={g.id}
                goal={g}
                linkedAccounts={linkedMap[g.id] ?? []}
                balanceMap={balanceMap}
                accountMap={accountMap}
                onDelete={() => handleDelete(g.id)}
                onEdit={() => handleEdit(g)}
                onComplete={(eff) => handleComplete(g, eff)}
                onAddFunds={() => {}}
                onLinkAccount={() => {}}
                onUnlinkAccount={handleUnlink}
              />
            ))}
          </>
        )}

        {goals.length === 0 && (
          <View style={s.empty}>
            <Text style={s.emptyIcon}>🎯</Text>
            <Text style={s.emptyTitle}>Sin objetivos todavía</Text>
            <Text style={s.emptySub}>
              Creá objetivos para ahorrar, viajar, comprar o lo que quieras lograr
            </Text>
            <TouchableOpacity
              style={s.emptyBtn}
              onPress={() => router.push("/modals/new-goal")}
            >
              <Text style={s.emptyBtnText}>Crear primer objetivo</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* Contribution sheet */}
      {contribGoal && (
        <TouchableOpacity style={s.overlay} activeOpacity={1} onPress={() => setContribGoal(null)}>
          <TouchableOpacity activeOpacity={1} onPress={() => {}}>
            <View style={s.sheet}>
              <View style={s.sheetHeader}>
                <TouchableOpacity onPress={() => setContribGoal(null)}>
                  <Text style={s.sheetCancel}>Cancelar</Text>
                </TouchableOpacity>
                <Text style={s.sheetTitle}>Abonar</Text>
                <TouchableOpacity onPress={saveContrib} disabled={contribSaving}>
                  <Text style={[s.sheetSave, contribSaving && s.sheetSaveDisabled]}>Abonar</Text>
                </TouchableOpacity>
              </View>
              <Text style={s.sheetLabel}>MONTO</Text>
              <MoneyInput
                value={contribAmount}
                onChangeValue={setContribAmount}
                currency={contribGoal.currency}
                bgColor="transparent"
                borderColor="transparent"
                textColor={C.text}
              />
              <Text style={s.sheetLabel}>FECHA</Text>
              <DateInput
                value={contribDate}
                onChange={setContribDate}
                bgColor="transparent"
                borderColor="transparent"
                textColor={C.text}
                accentColor={C.accent}
              />
              <Text style={s.sheetLabel}>NOTA (OPCIONAL)</Text>
              <View style={s.fieldRow}>
                <TextInput
                  style={s.sheetInput}
                  value={contribNote}
                  onChangeText={setContribNote}
                  placeholder="Ej: depósito de sueldo"
                  placeholderTextColor={C.sub}
                />
              </View>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      )}

      {/* Link account sheet */}
      {linkGoal && (
        <TouchableOpacity style={s.overlay} activeOpacity={1} onPress={() => setLinkGoal(null)}>
          <TouchableOpacity activeOpacity={1} onPress={() => {}}>
            <View style={s.sheet}>
              <View style={s.sheetHeader}>
                <TouchableOpacity onPress={() => setLinkGoal(null)}>
                  <Text style={s.sheetCancel}>Cancelar</Text>
                </TouchableOpacity>
                <Text style={s.sheetTitle}>Vincular cuenta</Text>
                <TouchableOpacity onPress={saveLinkAccount}>
                  <Text style={s.sheetSave}>Vincular</Text>
                </TouchableOpacity>
              </View>
              <Text style={s.sheetLabel}>CUENTA</Text>
              <View style={s.accountChipRow}>
                {accounts.map((a) => (
                  <TouchableOpacity
                    key={a.id}
                    style={[s.accountChip, linkAccountId === a.id && s.accountChipActive]}
                    onPress={() => setLinkAccountId(a.id)}
                  >
                    <Text style={[s.accountChipText, linkAccountId === a.id && s.accountChipTextActive]}>
                      {a.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={s.sheetLabel}>PORCENTAJE DEL SALDO</Text>
              <View style={[s.fieldRow, { flexDirection: "row", alignItems: "center", gap: 8 }]}>
                <TextInput
                  style={[s.sheetInput, { flex: 1 }]}
                  value={linkFraction}
                  onChangeText={setLinkFraction}
                  keyboardType="decimal-pad"
                  placeholder="100"
                  placeholderTextColor={C.sub}
                  maxLength={5}
                />
                <Text style={{ color: C.sub, fontSize: 16, fontWeight: "600" }}>%</Text>
              </View>
              <Text style={{ color: C.sub, fontSize: 11, marginTop: 6, lineHeight: 16 }}>
                100% = todo el saldo · 50% = la mitad
              </Text>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      )}

      <BottomNav activeTab="goals" />
    </View>
  );
}


