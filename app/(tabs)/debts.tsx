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
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { getAllDebts, deleteDebt } from "../../src/repositories/debtRepository";
import type { Debt } from "../../src/models/types";
import { formatAmount } from "../../src/utils/helpers";
import { shadow } from "../../src/utils/shadow";
import BottomNav from "../../src/components/BottomNav";
import { useTheme } from "../../src/theme/ThemeContext";
import type { AppColors } from "../../src/theme";

const DEBT_TYPE_LABELS: Record<string, string> = {
  personal_loan: "Préstamo personal",
  installment_plan: "Cuotas",
  mortgage: "Hipoteca",
  car_loan: "Auto",
  mp_loan: "MercadoPago Cuotas",
  family_loan: "Deuda familiar",
  credit_card_statement: "Tarjeta de Crédito",
  credit_card: "Tarjeta de Crédito",
  other: "Otra",
};

const STATUS_COLOR: Record<string, string> = {
  active: "#00C897",
  paid: "#78909C",
  overdue: "#EF5350",
  paused: "#FF8F00",
  cancelled: "#9E9E9E",
};

const STATUS_LABEL: Record<string, string> = {
  active: "Activa",
  paid: "Pagada",
  overdue: "Vencida",
  paused: "Pausada",
  cancelled: "Cancelada",
};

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
    cardHeader: { marginBottom: 14 },
    cardTitleRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 4,
    },
    cardName: { fontSize: 15, fontWeight: "700", color: C.text, flex: 1 },
    statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
    statusText: { fontSize: 11, fontWeight: "700" },
    debtType: { color: C.sub, fontSize: 12 },
    lender: { color: C.sub, fontSize: 12, marginTop: 2 },
    amountsRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 14 },
    amountLabel: { color: C.sub, fontSize: 10, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 2 },
    amount: { fontSize: 22, fontWeight: "800", color: C.text },
    installmentBox: { alignItems: "flex-end" },
    installmentAmount: { fontSize: 15, fontWeight: "700", color: C.text },
    installmentCount: { color: C.sub, fontSize: 11, marginTop: 2 },
    progressBg: { height: 6, backgroundColor: C.border, borderRadius: 3, marginBottom: 6 },
    progressFill: { height: 6, borderRadius: 3 },
    progressLabel: { color: C.sub, fontSize: 11 },
    dueDate: { color: C.orange, fontSize: 11, marginTop: 8, fontWeight: "500" },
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
  });
}

function DebtCard({ debt, onDelete }: { debt: Debt; onDelete: () => void }) {
  const router = useRouter();
  const { colors: C } = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);
  const progress =
    debt.installmentsTotal && debt.installmentsTotal > 0
      ? debt.installmentsPaid / debt.installmentsTotal
      : debt.originalAmount > 0
      ? (debt.originalAmount - debt.currentBalance) / debt.originalAmount
      : 0;
  const pct = Math.min(1, Math.max(0, progress));

  const isCreditCard = debt.type === "credit_card_statement" || debt.type === "credit_card";

  const handleLongPress = () => {
    Alert.alert("Eliminar deuda", `¿Eliminar "${debt.name}"?`, [
      { text: "Cancelar", style: "cancel" },
      { text: "Eliminar", style: "destructive", onPress: onDelete },
    ]);
  };

  return (
    <TouchableOpacity
      style={s.card}
      onPress={() =>
        isCreditCard
          ? router.push(`/modals/credit-card-detail?id=${debt.id}` as any)
          : router.push(`/modals/debt-detail?id=${debt.id}` as any)
      }
      onLongPress={handleLongPress}
      activeOpacity={0.85}
    >
      <View style={s.cardHeader}>
        <View style={s.cardTitleRow}>
          <Text style={s.cardName}>{debt.name}</Text>
          <View style={[s.statusBadge, { backgroundColor: STATUS_COLOR[debt.status] + "22" }]}>
            <Text style={[s.statusText, { color: STATUS_COLOR[debt.status] }]}>
              {STATUS_LABEL[debt.status]}
            </Text>
          </View>
        </View>
        <Text style={s.debtType}>{DEBT_TYPE_LABELS[debt.type] ?? debt.type}</Text>
        {debt.lender && <Text style={s.lender}>{debt.lender}</Text>}
      </View>

      <View style={s.amountsRow}>
        <View>
          <Text style={s.amountLabel}>Saldo pendiente</Text>
          <Text style={[s.amount, debt.status === "overdue" && { color: C.red }]}>
            {formatAmount(debt.currentBalance, debt.currency)}
          </Text>
        </View>
        {debt.installmentAmount && (
          <View style={s.installmentBox}>
            <Text style={s.amountLabel}>Cuota</Text>
            <Text style={s.installmentAmount}>
              {formatAmount(debt.installmentAmount, debt.currency)}
            </Text>
            {debt.installmentsTotal && (
              <Text style={s.installmentCount}>
                {debt.installmentsPaid}/{debt.installmentsTotal}
              </Text>
            )}
          </View>
        )}
      </View>

      {/* Progress bar */}
      <View style={s.progressBg}>
        <View
          style={[
            s.progressFill,
            {
              width: `${pct * 100}%` as any,
              backgroundColor: debt.status === "paid" ? "#78909C" : C.accent,
            },
          ]}
        />
      </View>
      <Text style={s.progressLabel}>{Math.round(pct * 100)}% pagado</Text>

      {debt.nextDueDate && debt.status === "active" && (
        <Text style={s.dueDate}>
          Próximo vencimiento: {new Date(debt.nextDueDate + "T12:00:00").toLocaleDateString("es-AR")}
        </Text>
      )}
    </TouchableOpacity>
  );
}

export default function DebtsScreen() {
  const router = useRouter();
  const { colors: C } = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);
  const [debts, setDebts] = useState<Debt[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const all = await getAllDebts();
      // Credit cards live in the Tarjetas tab
      setDebts(all.filter((d) => d.type !== "credit_card" && d.type !== "credit_card_statement"));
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
    await deleteDebt(id);
    setDebts((prev) => prev.filter((d) => d.id !== id));
  };

  const active = debts.filter((d) => d.status === "active" || d.status === "overdue");
  const other = debts.filter((d) => d.status !== "active" && d.status !== "overdue");

  const totalARS = active.filter((d) => d.currency === "ARS").reduce((s, d) => s + d.currentBalance, 0);
  const totalUSD = active.filter((d) => d.currency === "USD").reduce((s, d) => s + d.currentBalance, 0);

  return (
    <View style={s.container}>
      <StatusBar barStyle="light-content" backgroundColor={C.headerBg} />
      {/* Header */}
      <View style={s.header}>
        <Text style={s.headerTitle}>Mis Deudas</Text>
        <TouchableOpacity
          style={s.addBtn}
          onPress={() => router.push("/modals/new-debt")}
        >
          <Text style={s.addBtnText}>+ Nueva</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={s.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Summary card */}
        {active.length > 0 && (
          <View style={s.summaryCard}>
            <Text style={s.summaryTitle}>Deuda activa total</Text>
            <View style={s.summaryRow}>
              {totalARS > 0 && (
                <View style={s.summaryItem}>
                  <Text style={s.summaryAmount}>{formatAmount(totalARS, "")}</Text>
                  <Text style={s.summaryCurrency}>ARS</Text>
                </View>
              )}
              {totalARS > 0 && totalUSD > 0 && <View style={s.summaryDivider} />}
              {totalUSD > 0 && (
                <View style={s.summaryItem}>
                  <Text style={s.summaryAmount}>{formatAmount(totalUSD, "")}</Text>
                  <Text style={s.summaryCurrency}>USD</Text>
                </View>
              )}
            </View>
            <View style={s.summarySubRow}>
              <View style={s.summaryPill}>
                <Text style={s.summaryPillText}>📋 {active.length} activa{active.length !== 1 ? "s" : ""}</Text>
              </View>
              {active.some((d) => d.nextDueDate) && (
                <View style={s.summaryPill}>
                  <Text style={s.summaryPillText}>
                    📅 Próx. venc. {new Date(
                      active
                        .filter((d) => d.nextDueDate)
                        .sort((a, b) => (a.nextDueDate! < b.nextDueDate! ? -1 : 1))[0]?.nextDueDate + "T12:00:00"
                    ).toLocaleDateString("es-AR", { day: "2-digit", month: "short" })}
                  </Text>
                </View>
              )}
              {active.some((d) => d.installmentAmount) && (
                <View style={s.summaryPill}>
                  <Text style={s.summaryPillText}>
                    💸 Cuota mes {formatAmount(
                      active.filter((d) => d.installmentAmount && d.currency === "ARS").reduce((s, d) => s + d.installmentAmount!, 0), "ARS"
                    )}
                  </Text>
                </View>
              )}
            </View>
          </View>
        )}

        {/* Active debts */}
        {active.length > 0 && (
          <>
            <Text style={s.sectionTitle}>Activas</Text>
            {active.map((d) => (
              <DebtCard
                key={d.id}
                debt={d}
                onDelete={() => handleDelete(d.id)}
              />
            ))}
          </>
        )}

        {/* Historical */}
        {other.length > 0 && (
          <>
            <Text style={s.sectionTitle}>Historial</Text>
            {other.map((d) => (
              <DebtCard
                key={d.id}
                debt={d}
                onDelete={() => handleDelete(d.id)}
              />
            ))}
          </>
        )}

        {debts.length === 0 && (
          <View style={s.empty}>
            <Text style={s.emptyIcon}>💳</Text>
            <Text style={s.emptyTitle}>Sin deudas registradas</Text>
            <Text style={s.emptySub}>
              Registrá préstamos, cuotas o cualquier deuda para hacer seguimiento
            </Text>
            <TouchableOpacity
              style={s.emptyBtn}
              onPress={() => router.push("/modals/new-debt")}
            >
              <Text style={s.emptyBtnText}>Registrar deuda</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={{ height: 120 }} />
      </ScrollView>
      <BottomNav activeTab="debts" />
    </View>
  );
}


