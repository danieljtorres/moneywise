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
import { getStatementsByDebtId } from "../../src/repositories/creditCardRepository";
import type { Debt } from "../../src/models/types";
import { formatAmount } from "../../src/utils/helpers";
import { shadow } from "../../src/utils/shadow";
import BottomNav from "../../src/components/BottomNav";
import { useTheme } from "../../src/theme/ThemeContext";
import type { AppColors } from "../../src/theme";

// ── Types ─────────────────────────────────────────────────────────────────────

interface CardSummary {
  debt: Debt;
  pendingAmount: number;
  totalStatements: number;
  unpaidStatements: number;
  nextDueDate: string | null;
}

// ── Styles ────────────────────────────────────────────────────────────────────

function makeStyles(C: AppColors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: C.bg },
    header: {
      backgroundColor: C.headerBg,
      paddingTop: Platform.OS === "ios" ? 52 : 44,
      paddingBottom: 16,
      paddingHorizontal: 20,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    headerTitle: { color: "#FFF", fontSize: 22, fontWeight: "800" },
    addBtn: {
      backgroundColor: C.accent,
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 18,
    },
    addBtnText: { color: "#0A3D2E", fontWeight: "700", fontSize: 13 },

    // Summary strip
    strip: {
      backgroundColor: C.headerBg,
      flexDirection: "row",
      paddingHorizontal: 20,
      paddingBottom: 20,
      gap: 10,
    },
    pill: {
      flex: 1,
      backgroundColor: "rgba(255,255,255,0.1)",
      borderRadius: 12,
      padding: 12,
      alignItems: "center",
    },
    pillLabel: { color: "rgba(255,255,255,0.55)", fontSize: 10, fontWeight: "700", letterSpacing: 0.6 },
    pillValue: { color: "#FFF", fontSize: 16, fontWeight: "800", marginTop: 3 },

    scroll: { flex: 1 },
    scrollContent: { padding: 16, paddingBottom: 100 },

    sectionTitle: {
      fontSize: 11,
      fontWeight: "700",
      color: C.sub,
      textTransform: "uppercase",
      letterSpacing: 1,
      marginTop: 8,
      marginBottom: 10,
    },

    // Card item
    card: {
      backgroundColor: C.card,
      borderRadius: 18,
      padding: 16,
      marginBottom: 12,
      ...shadow(0.05, 2, 8, 2),
    },
    cardTop: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 12,
    },
    cardName: { fontSize: 16, fontWeight: "800", color: C.text, flex: 1 },
    cardBank: { fontSize: 13, color: C.sub, marginTop: 2 },
    cardBadge: {
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 10,
    },
    cardBadgeText: { fontSize: 12, fontWeight: "700" },

    cardGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 12 },
    gridItem: { flex: 1, minWidth: "45%" },
    gridLabel: {
      fontSize: 10,
      fontWeight: "700",
      color: C.sub,
      textTransform: "uppercase",
      letterSpacing: 0.5,
    },
    gridValue: { fontSize: 14, fontWeight: "700", color: C.text, marginTop: 3 },
    gridValueRed: { color: "#EF5350" },
    gridValueGreen: { color: "#00C897" },
    gridValueOrange: { color: "#FF8F00" },

    cardActions: { flexDirection: "row", gap: 8, marginTop: 4 },
    actionBtn: {
      flex: 1,
      borderRadius: 12,
      paddingVertical: 10,
      alignItems: "center",
      borderWidth: 1,
    },
    primaryBtn: { borderColor: C.accent, backgroundColor: C.accentDim },
    primaryBtnText: { color: C.accent, fontWeight: "700", fontSize: 13 },
    deleteBtn: { flex: 0, paddingHorizontal: 14, borderColor: C.border, backgroundColor: "transparent" },
    deleteBtnText: { color: C.sub, fontSize: 13, fontWeight: "700" },

    // Empty state
    empty: { alignItems: "center", paddingVertical: 60 },
    emptyIcon: { fontSize: 52, marginBottom: 16 },
    emptyTitle: { fontSize: 18, fontWeight: "700", color: C.text, marginBottom: 6 },
    emptySub: { fontSize: 14, color: C.sub, textAlign: "center", lineHeight: 20, marginBottom: 24 },
    emptyBtn: {
      backgroundColor: C.accent,
      paddingHorizontal: 24,
      paddingVertical: 12,
      borderRadius: 14,
    },
    emptyBtnText: { color: "#0A3D2E", fontWeight: "700", fontSize: 15 },
  });
}

// ── Card item component ───────────────────────────────────────────────────────

function CardItem({ summary, onDelete }: { summary: CardSummary; onDelete: () => void }) {
  const router = useRouter();
  const { colors: C } = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);
  const { debt, pendingAmount, totalStatements, unpaidStatements, nextDueDate } = summary;

  const hasPending = pendingAmount > 0;
  const badgeColor = unpaidStatements > 0 ? "#EF5350" : "#00C897";
  const badgeLabel = unpaidStatements > 0
    ? `${unpaidStatements} impago${unpaidStatements !== 1 ? "s" : ""}`
    : "Al día";

  function handleLongPress() {
    Alert.alert("Eliminar tarjeta", `¿Eliminar "${debt.name}"?`, [
      { text: "Cancelar", style: "cancel" },
      { text: "Eliminar", style: "destructive", onPress: onDelete },
    ]);
  }

  function fmtDate(iso: string): string {
    return new Date(iso + "T12:00:00").toLocaleDateString("es-AR", {
      day: "2-digit",
      month: "short",
    });
  }

  return (
    <TouchableOpacity
      style={s.card}
      onPress={() => router.push(`/modals/credit-card-detail?id=${debt.id}` as any)}
      onLongPress={handleLongPress}
      activeOpacity={0.85}
    >
      <View style={s.cardTop}>
        <View style={{ flex: 1 }}>
          <Text style={s.cardName}>💳 {debt.name}</Text>
          {debt.lender && <Text style={s.cardBank}>{debt.lender}</Text>}
        </View>
        <View style={[s.cardBadge, { backgroundColor: badgeColor + "22" }]}>
          <Text style={[s.cardBadgeText, { color: badgeColor }]}>{badgeLabel}</Text>
        </View>
      </View>

      <View style={s.cardGrid}>
        {hasPending && (
          <View style={s.gridItem}>
            <Text style={s.gridLabel}>Saldo pendiente</Text>
            <Text style={[s.gridValue, s.gridValueRed]}>
              {formatAmount(pendingAmount, debt.currency)}
            </Text>
          </View>
        )}
        <View style={s.gridItem}>
          <Text style={s.gridLabel}>Resúmenes</Text>
          <Text style={s.gridValue}>{totalStatements}</Text>
        </View>
        {debt.closingDay && (
          <View style={s.gridItem}>
            <Text style={s.gridLabel}>Día de cierre</Text>
            <Text style={s.gridValue}>Día {debt.closingDay}</Text>
          </View>
        )}
        {debt.dueDay && (
          <View style={s.gridItem}>
            <Text style={s.gridLabel}>Día de vencimiento</Text>
            <Text style={[s.gridValue, hasPending && s.gridValueOrange]}>Día {debt.dueDay}</Text>
          </View>
        )}
        {nextDueDate && unpaidStatements > 0 && (
          <View style={s.gridItem}>
            <Text style={s.gridLabel}>Próx. vencimiento</Text>
            <Text style={[s.gridValue, s.gridValueOrange]}>{fmtDate(nextDueDate)}</Text>
          </View>
        )}
        {debt.tnaRate && (
          <View style={s.gridItem}>
            <Text style={s.gridLabel}>TNA</Text>
            <Text style={s.gridValue}>{debt.tnaRate}%</Text>
          </View>
        )}
      </View>

      <View style={s.cardActions}>
        <TouchableOpacity style={[s.actionBtn, s.deleteBtn]} onPress={handleLongPress}>
          <Text style={s.deleteBtnText}>🗑</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}

// ── Screen ────────────────────────────────────────────────────────────────────

export default function CardsScreen() {
  const router = useRouter();
  const { colors: C } = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);
  const [summaries, setSummaries] = useState<CardSummary[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const all = await getAllDebts();
      const cards = all.filter(
        (d) => d.type === "credit_card" || d.type === "credit_card_statement"
      );
      const results = await Promise.all(
        cards.map(async (debt) => {
          const stmts = await getStatementsByDebtId(debt.id);
          const unpaid = stmts.filter((s) => s.paymentStatus !== "paid");
          const pendingAmount = unpaid.reduce(
            (acc, s) => acc + (s.totalAmount - s.paidAmount),
            0
          );
          const nextDueDate = unpaid
            .filter((s) => s.dueDate)
            .sort((a, b) => (a.dueDate! < b.dueDate! ? -1 : 1))[0]?.dueDate ?? null;
          return {
            debt,
            pendingAmount,
            totalStatements: stmts.length,
            unpaidStatements: unpaid.length,
            nextDueDate,
          };
        })
      );
      // Sort: unpaid first, then by next due date
      results.sort((a, b) => {
        if (b.unpaidStatements !== a.unpaidStatements)
          return b.unpaidStatements - a.unpaidStatements;
        if (a.nextDueDate && b.nextDueDate)
          return a.nextDueDate < b.nextDueDate ? -1 : 1;
        return 0;
      });
      setSummaries(results);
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

  const handleDelete = async (id: string) => {
    await deleteDebt(id);
    setSummaries((prev) => prev.filter((s) => s.debt.id !== id));
  };

  const totalPendingARS = summaries
    .filter((s) => s.debt.currency === "ARS")
    .reduce((acc, s) => acc + s.pendingAmount, 0);
  const totalPendingUSD = summaries
    .filter((s) => s.debt.currency === "USD")
    .reduce((acc, s) => acc + s.pendingAmount, 0);
  const totalUnpaid = summaries.reduce((acc, s) => acc + s.unpaidStatements, 0);

  return (
    <View style={s.container}>
      <StatusBar barStyle="light-content" backgroundColor={C.headerBg} />

      {/* Header */}
      <View style={s.header}>
        <Text style={s.headerTitle}>💳 Tarjetas</Text>
        <TouchableOpacity
          style={s.addBtn}
          onPress={() => router.push("/modals/new-credit-card" as any)}
        >
          <Text style={s.addBtnText}>+ Tarjeta</Text>
        </TouchableOpacity>
      </View>

      {/* Summary strip */}
      {summaries.length > 0 && (
        <View style={s.strip}>
          <View style={s.pill}>
            <Text style={s.pillLabel}>Tarjetas</Text>
            <Text style={s.pillValue}>{summaries.length}</Text>
          </View>
          {totalPendingARS > 0 && (
            <View style={s.pill}>
              <Text style={s.pillLabel}>Pendiente ARS</Text>
              <Text style={s.pillValue}>{formatAmount(totalPendingARS, "")}</Text>
            </View>
          )}
          {totalPendingUSD > 0 && (
            <View style={s.pill}>
              <Text style={s.pillLabel}>Pendiente USD</Text>
              <Text style={s.pillValue}>{formatAmount(totalPendingUSD, "")}</Text>
            </View>
          )}
          {totalPendingARS === 0 && totalPendingUSD === 0 && (
            <View style={s.pill}>
              <Text style={s.pillLabel}>Resúmenes</Text>
              <Text style={s.pillValue}>
                {summaries.reduce((a, s) => a + s.totalStatements, 0)}
              </Text>
            </View>
          )}
          <View style={s.pill}>
            <Text style={s.pillLabel}>Sin pagar</Text>
            <Text style={s.pillValue}>{totalUnpaid}</Text>
          </View>
        </View>
      )}

      <ScrollView
        style={s.scroll}
        contentContainerStyle={s.scrollContent}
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
        {summaries.length === 0 ? (
          <View style={s.empty}>
            <Text style={s.emptyIcon}>💳</Text>
            <Text style={s.emptyTitle}>Sin tarjetas registradas</Text>
            <Text style={s.emptySub}>
              Agregá tus tarjetas de crédito para hacer seguimiento{"\n"}de resúmenes y vencimientos.
            </Text>
            <TouchableOpacity
              style={s.emptyBtn}
              onPress={() => router.push("/modals/new-credit-card" as any)}
            >
              <Text style={s.emptyBtnText}>Agregar tarjeta</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <Text style={s.sectionTitle}>Mis tarjetas</Text>
            {summaries.map((summary) => (
              <CardItem
                key={summary.debt.id}
                summary={summary}
                onDelete={() => handleDelete(summary.debt.id)}
              />
            ))}
          </>
        )}
      </ScrollView>

      <BottomNav activeTab="cards" />
    </View>
  );
}
