import React, { useCallback, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Platform,
  Alert,
  Modal,
  TextInput,
  KeyboardAvoidingView,
} from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import {
  getDebtById,
  getDebtPayments,
  addDebtPayment,
} from "../../src/repositories/debtRepository";
import type { Debt, DebtPayment } from "../../src/models/types";
import { formatAmount } from "../../src/utils/helpers";
import { shadow } from "../../src/utils/shadow";
import { useTheme } from "../../src/theme/ThemeContext";
import type { AppColors } from "../../src/theme";

const DEBT_TYPE_LABELS: Record<string, string> = {
  personal_loan: "Préstamo personal",
  installment_plan: "Plan de cuotas",
  mortgage: "Hipoteca",
  car_loan: "Crédito auto",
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
    container: { flex: 1, backgroundColor: C.bg },
    header: {
      backgroundColor: C.headerBg,
      paddingTop: Platform.OS === "ios" ? 56 : 48,
      paddingBottom: 20,
      paddingHorizontal: 20,
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    backBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
    backIcon: { color: "#FFF", fontSize: 30, lineHeight: 34 },
    headerInfo: { flex: 1 },
    headerName: { color: "#FFF", fontSize: 18, fontWeight: "700" },
    headerMeta: { color: "#AAD4C4", fontSize: 12, marginTop: 3 },
    addPayBtn: {
      backgroundColor: C.accent,
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 18,
    },
    addPayBtnText: { color: "#0A3D2E", fontWeight: "700", fontSize: 13 },
    scroll: { padding: 16, paddingBottom: 48 },
    sectionTitle: {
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
      borderRadius: 16,
      padding: 18,
      marginBottom: 12,
      ...shadow(0.05, 2, 8, 2),
    },
    statusBadge: {
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 12,
      alignSelf: "flex-start",
      marginBottom: 14,
    },
    statusText: { fontSize: 12, fontWeight: "700" },
    statsRow: { flexDirection: "row", gap: 20 },
    statItem: { flex: 1 },
    statLabel: { color: C.sub, fontSize: 11, marginBottom: 3, fontWeight: "600" },
    statValue: { fontSize: 18, fontWeight: "700", color: C.text },
    progressBg: { height: 6, backgroundColor: C.border, borderRadius: 3, marginTop: 16 },
    progressFill: { height: 6, borderRadius: 3 },
    progressLabel: { color: C.sub, fontSize: 12, marginTop: 6 },
    divider: { height: 1, backgroundColor: C.border, marginVertical: 14 },
    // Installment table
    tableHeader: {
      flexDirection: "row",
      paddingBottom: 8,
      borderBottomWidth: 1,
      borderBottomColor: C.border,
      marginBottom: 2,
    },
    thNum: { width: 36, fontSize: 11, fontWeight: "700", color: C.sub },
    thDate: { flex: 1, fontSize: 11, fontWeight: "700", color: C.sub },
    thAmount: { width: 96, fontSize: 11, fontWeight: "700", color: C.sub, textAlign: "right" },
    thStatus: { width: 72, fontSize: 11, fontWeight: "700", color: C.sub, textAlign: "right" },
    tableRow: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 11,
      borderBottomWidth: 1,
      borderBottomColor: C.border + "55",
    },
    tdNum: { width: 36, fontSize: 13, color: C.sub, fontWeight: "600" },
    tdDate: { flex: 1, fontSize: 13, color: C.text },
    tdAmount: { width: 96, fontSize: 13, fontWeight: "600", color: C.text, textAlign: "right" },
    tdStatus: { width: 72, fontSize: 11, fontWeight: "700", textAlign: "right" },
    // Payment history
    payRow: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: C.border + "66",
    },
    payIcon: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: "#00C89722",
      alignItems: "center",
      justifyContent: "center",
      marginRight: 12,
    },
    payIconText: { fontSize: 16 },
    payInfo: { flex: 1 },
    payTitle: { fontSize: 14, fontWeight: "600", color: C.text },
    paySub: { fontSize: 12, color: C.sub, marginTop: 2 },
    payAmount: { fontSize: 15, fontWeight: "700", color: "#00C897" },
    empty: { alignItems: "center", paddingVertical: 28 },
    emptyIcon: { fontSize: 36, marginBottom: 8 },
    emptyText: { color: C.sub, fontSize: 14 },
    notesText: { color: C.text, fontSize: 14, lineHeight: 22 },
    // ── Payment sheet
    payOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
    paySheet: { backgroundColor: C.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 40 },
    paySheetHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 24 },
    paySheetCancel: { fontSize: 15, color: C.sub },
    paySheetTitle: { fontSize: 17, fontWeight: "700", color: C.text },
    paySheetSave: { fontSize: 15, color: C.accent, fontWeight: "700" },
    payFieldLabel: { fontSize: 11, fontWeight: "700", color: C.sub, textTransform: "uppercase" as const, letterSpacing: 1.0, marginTop: 20, marginBottom: 4 },
    payFieldRow: { borderBottomWidth: 1, borderBottomColor: C.border },
    payInput: { fontSize: 15, color: C.text, paddingVertical: 12 },
  });
}

function formatDate(dateStr: string): string {
  try {
    return new Date(dateStr).toLocaleDateString("es-AR", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
}

function formatMonthYear(date: Date): string {
  return date.toLocaleDateString("es-AR", { month: "long", year: "numeric" });
}

function buildInstallmentRows(debt: Debt) {
  if (!debt.installmentsTotal || !debt.installmentAmount) return [];
  const total = debt.installmentsTotal;
  const paid = debt.installmentsPaid;
  const amount = debt.installmentAmount;
  let base: Date;
  try {
    base = new Date(debt.startDate);
  } catch {
    base = new Date();
  }
  return Array.from({ length: total }, (_, i) => {
    const num = i + 1;
    const d = new Date(base);
    d.setMonth(base.getMonth() + i);
    const status: "paid" | "next" | "pending" =
      num <= paid ? "paid" : num === paid + 1 ? "next" : "pending";
    return { num, date: formatMonthYear(d), amount, status };
  });
}

export default function DebtDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors: C } = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);
  const [debt, setDebt] = useState<Debt | null>(null);
  const [payments, setPayments] = useState<DebtPayment[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [showPaySheet, setShowPaySheet] = useState(false);
  const [payAmount, setPayAmount] = useState("");
  const [payNote, setPayNote] = useState("");
  const [payDate, setPayDate] = useState(new Date().toISOString().split("T")[0]);

  const load = useCallback(async () => {
    if (!id) return;
    const [d, p] = await Promise.all([getDebtById(id), getDebtPayments(id)]);
    setDebt(d);
    setPayments(p);
  }, [id]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  function handleAddPayment() {
    if (!debt) return;
    setPayAmount("");
    setPayNote("");
    setPayDate(new Date().toISOString().split("T")[0]);
    setShowPaySheet(true);
  }

  async function submitPayment() {
    if (!debt) return;
    const amount = parseFloat(payAmount.replace(",", "."));
    if (isNaN(amount) || amount <= 0) return Alert.alert("Error", "Ingresá un monto válido");
    await addDebtPayment(debt.id, amount, payDate, undefined, payNote.trim() || undefined);
    setShowPaySheet(false);
    setPayAmount("");
    setPayNote("");
    await load();
  }

  if (!debt) {
    return (
      <View style={[s.container, { justifyContent: "center", alignItems: "center" }]}>
        <Text style={{ color: C.sub, fontSize: 15 }}>Cargando…</Text>
      </View>
    );
  }

  const isCard = debt.type === "credit_card_statement";
  const installmentRows = buildInstallmentRows(debt);
  const pct =
    debt.installmentsTotal && debt.installmentsTotal > 0
      ? Math.min(1, debt.installmentsPaid / debt.installmentsTotal)
      : debt.originalAmount > 0
      ? Math.min(1, (debt.originalAmount - debt.currentBalance) / debt.originalAmount)
      : 0;
  const canPay = debt.status === "active" || debt.status === "overdue";

  // Summary stats for card statement
  const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);
  const remaining = installmentRows.filter((r) => r.status !== "paid").length;

  return (
    <View style={s.container}>
      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <Text style={s.backIcon}>‹</Text>
        </TouchableOpacity>
        <View style={s.headerInfo}>
          <Text style={s.headerName} numberOfLines={1}>{debt.name}</Text>
          <Text style={s.headerMeta}>
            {DEBT_TYPE_LABELS[debt.type] ?? debt.type}
            {debt.lender ? ` · ${debt.lender}` : ""}
            {` · ${debt.owner}`}
          </Text>
        </View>
        {canPay && (
          <TouchableOpacity style={s.addPayBtn} onPress={handleAddPayment}>
            <Text style={s.addPayBtnText}>+ Pago</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        contentContainerStyle={s.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={C.accent}
            colors={[C.accent]}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* ── Balance summary card ── */}
        <Text style={s.sectionTitle}>Resumen</Text>
        <View style={s.card}>
          <View style={[s.statusBadge, { backgroundColor: STATUS_COLOR[debt.status] + "22" }]}>
            <Text style={[s.statusText, { color: STATUS_COLOR[debt.status] }]}>
              {STATUS_LABEL[debt.status]}
            </Text>
          </View>

          <View style={s.statsRow}>
            <View style={s.statItem}>
              <Text style={s.statLabel}>Saldo pendiente</Text>
              <Text style={[s.statValue, debt.status === "overdue" && { color: C.red }]}>
                {formatAmount(debt.currentBalance, debt.currency)}
              </Text>
            </View>
            <View style={s.statItem}>
              <Text style={s.statLabel}>Monto original</Text>
              <Text style={s.statValue}>{formatAmount(debt.originalAmount, debt.currency)}</Text>
            </View>
          </View>

          {debt.installmentAmount && (
            <>
              <View style={s.divider} />
              <View style={s.statsRow}>
                <View style={s.statItem}>
                  <Text style={s.statLabel}>Valor cuota</Text>
                  <Text style={[s.statValue, { fontSize: 15 }]}>
                    {formatAmount(debt.installmentAmount, debt.currency)}
                  </Text>
                </View>
                {debt.installmentsTotal ? (
                  <View style={s.statItem}>
                    <Text style={s.statLabel}>Progreso</Text>
                    <Text style={[s.statValue, { fontSize: 15 }]}>
                      {debt.installmentsPaid} / {debt.installmentsTotal} cuotas
                    </Text>
                  </View>
                ) : null}
              </View>
            </>
          )}

          <View style={s.progressBg}>
            <View
              style={[
                s.progressFill,
                {
                  width: `${Math.round(pct * 100)}%` as any,
                  backgroundColor: debt.status === "paid" ? "#78909C" : C.accent,
                },
              ]}
            />
          </View>
          <Text style={s.progressLabel}>
            {Math.round(pct * 100)}% cancelado
            {debt.nextDueDate ? ` · Próx. vencimiento: ${formatDate(debt.nextDueDate)}` : ""}
          </Text>
        </View>

        {/* ── Extra info pills ── */}
        {(debt.interestRate || debt.startDate || debt.endDate) && (
          <View style={[s.card, { flexDirection: "row", flexWrap: "wrap", gap: 20, paddingVertical: 14 }]}>
            {debt.interestRate ? (
              <View>
                <Text style={s.statLabel}>Tasa anual</Text>
                <Text style={[s.statValue, { fontSize: 14 }]}>{debt.interestRate}%</Text>
              </View>
            ) : null}
            {debt.startDate ? (
              <View>
                <Text style={s.statLabel}>Inicio</Text>
                <Text style={[s.statValue, { fontSize: 14 }]}>{formatDate(debt.startDate)}</Text>
              </View>
            ) : null}
            {debt.endDate ? (
              <View>
                <Text style={s.statLabel}>Vencimiento final</Text>
                <Text style={[s.statValue, { fontSize: 14 }]}>{formatDate(debt.endDate)}</Text>
              </View>
            ) : null}
          </View>
        )}

        {/* ── Installment schedule (credit_card_statement only) ── */}
        {isCard && installmentRows.length > 0 && (
          <>
            <Text style={s.sectionTitle}>
              Detalle de cuotas · {remaining} pendiente{remaining !== 1 ? "s" : ""}
            </Text>
            <View style={s.card}>
              <View style={s.tableHeader}>
                <Text style={s.thNum}>#</Text>
                <Text style={s.thDate}>Mes</Text>
                <Text style={s.thAmount}>Importe</Text>
                <Text style={s.thStatus}>Estado</Text>
              </View>
              {installmentRows.map((row, i) => {
                const color =
                  row.status === "paid"
                    ? "#78909C"
                    : row.status === "next"
                    ? C.accent
                    : C.sub;
                const label =
                  row.status === "paid" ? "✓ Pagada" : row.status === "next" ? "Próxima" : "Pendiente";
                return (
                  <View
                    key={row.num}
                    style={[
                      s.tableRow,
                      i === installmentRows.length - 1 && { borderBottomWidth: 0 },
                      row.status === "next" && { backgroundColor: C.accent + "0D" },
                    ]}
                  >
                    <Text style={[s.tdNum, row.status === "paid" && { color: "#78909C" }]}>
                      {row.num}
                    </Text>
                    <Text style={[s.tdDate, row.status === "paid" && { color: C.sub }]}>
                      {row.date}
                    </Text>
                    <Text style={[s.tdAmount, row.status === "paid" && { color: C.sub }]}>
                      {formatAmount(row.amount, debt.currency)}
                    </Text>
                    <Text style={[s.tdStatus, { color }]}>{label}</Text>
                  </View>
                );
              })}
            </View>
          </>
        )}

        {/* ── Payment history ── */}
        <Text style={s.sectionTitle}>
          {isCard ? "Pagos registrados" : "Historial de pagos"}
          {totalPaid > 0 ? ` · ${formatAmount(totalPaid, debt.currency)} total` : ""}
        </Text>
        <View style={s.card}>
          {payments.length === 0 ? (
            <View style={s.empty}>
              <Text style={s.emptyIcon}>💳</Text>
              <Text style={s.emptyText}>Sin pagos registrados aún</Text>
            </View>
          ) : (
            payments.map((p, i) => (
              <View
                key={p.id}
                style={[s.payRow, i === payments.length - 1 && { borderBottomWidth: 0 }]}
              >
                <View style={s.payIcon}>
                  <Text style={s.payIconText}>💸</Text>
                </View>
                <View style={s.payInfo}>
                  <Text style={s.payTitle}>
                    {p.installmentNumber ? `Cuota ${p.installmentNumber}` : "Pago"}
                    {p.note ? ` · ${p.note}` : ""}
                  </Text>
                  <Text style={s.paySub}>{formatDate(p.date)}</Text>
                </View>
                <Text style={s.payAmount}>
                  {formatAmount(p.amount, debt.currency)}
                </Text>
              </View>
            ))
          )}
        </View>

        {/* ── Notes ── */}
        {debt.notes ? (
          <>
            <Text style={s.sectionTitle}>Notas</Text>
            <View style={s.card}>
              <Text style={s.notesText}>{debt.notes}</Text>
            </View>
          </>
        ) : null}
      </ScrollView>

      {/* ── Payment sheet ── */}
      <Modal visible={showPaySheet} transparent animationType="slide" onRequestClose={() => setShowPaySheet(false)}>
        <KeyboardAvoidingView style={s.payOverlay} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <View style={s.paySheet}>
            <View style={s.paySheetHeader}>
              <TouchableOpacity onPress={() => setShowPaySheet(false)}>
                <Text style={s.paySheetCancel}>Cancelar</Text>
              </TouchableOpacity>
              <Text style={s.paySheetTitle}>Registrar pago</Text>
              <TouchableOpacity onPress={submitPayment}>
                <Text style={s.paySheetSave}>Guardar</Text>
              </TouchableOpacity>
            </View>

            <Text style={[s.payFieldLabel, { marginTop: 0 }]}>MONTO ({debt.currency})</Text>
            <View style={s.payFieldRow}>
              <TextInput
                style={s.payInput}
                value={payAmount}
                onChangeText={setPayAmount}
                placeholder="0"
                placeholderTextColor={s.paySheetCancel.color as string}
                keyboardType="decimal-pad"
                autoFocus
              />
            </View>

            <Text style={s.payFieldLabel}>FECHA</Text>
            <View style={s.payFieldRow}>
              <TextInput
                style={s.payInput}
                value={payDate}
                onChangeText={setPayDate}
                placeholder="AAAA-MM-DD"
                placeholderTextColor={s.paySheetCancel.color as string}
                keyboardType="numbers-and-punctuation"
              />
            </View>

            <Text style={s.payFieldLabel}>NOTA (OPCIONAL)</Text>
            <View style={s.payFieldRow}>
              <TextInput
                style={s.payInput}
                value={payNote}
                onChangeText={setPayNote}
                placeholder="Observación..."
                placeholderTextColor={s.paySheetCancel.color as string}
                returnKeyType="done"
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
