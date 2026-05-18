import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { getActiveAccounts } from "../../src/repositories/accountRepository";
import { getPositionsByAccount, createLot } from "../../src/repositories/investmentRepository";
import { fetchQuote } from "../../src/services/priceService";
import { createTransaction } from "../../src/repositories/transactionRepository";
import { todayISO } from "../../src/utils/helpers";
import type { Account, Currency, InvestmentPosition } from "../../src/models/types";
import CustomSelect from "../../src/components/CustomSelect";
import DateInput from "../../src/components/DateInput";
import MoneyInput from "../../src/components/MoneyInput";
import { shadow } from "../../src/utils/shadow";
import { useTheme } from "../../src/theme/ThemeContext";
import type { AppColors } from "../../src/theme";

// ─── Styles ───────────────────────────────────────────────────────────────────

function makeStyles(C: AppColors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: C.modalBg ?? C.bg },
    header: {
      backgroundColor: C.headerBg,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingTop: Platform.OS === "ios" ? 56 : (StatusBar.currentHeight ?? 0) + 20,
      paddingBottom: 20,
      paddingHorizontal: 20,
    },
    backBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
    backIcon: { color: "#FFF", fontSize: 30, lineHeight: 34 },
    headerTitle: { color: "#FFF", fontSize: 18, fontWeight: "700" },

    scroll: { flex: 1 },
    scrollContent: { padding: 20, paddingBottom: 60 },

    label: { fontSize: 12, fontWeight: "700", color: C.sub, letterSpacing: 0.8, marginBottom: 6 },
    labelTop: { marginTop: 20 },

    // Position picker card
    posCard: {
      backgroundColor: C.card,
      borderRadius: 14,
      marginBottom: 4,
      ...shadow(0.05, 2, 6, 1),
    },
    posRow: {
      flexDirection: "row",
      alignItems: "center",
      padding: 14,
      gap: 12,
      borderRadius: 14,
      borderWidth: 2,
      borderColor: "transparent",
    },
    posRowSelected: { borderColor: C.accent },
    posBadge: {
      width: 44,
      height: 44,
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
    },
    posTicker: { fontSize: 13, fontWeight: "800" },
    posInfo: { flex: 1 },
    posName: { fontSize: 14, fontWeight: "700", color: C.text },
    posQty: { fontSize: 12, color: C.sub, marginTop: 2 },
    posCheck: { fontSize: 20, color: C.accent },

    // Summary card (after position selected)
    summaryCard: {
      backgroundColor: C.card,
      borderRadius: 14,
      padding: 16,
      marginBottom: 4,
      gap: 12,
      ...shadow(0.05, 2, 6, 1),
    },
    summaryRow: { flexDirection: "row", justifyContent: "space-between" },
    summaryLabel: { fontSize: 13, color: C.sub },
    summaryValue: { fontSize: 13, fontWeight: "700", color: C.text },

    // Commission toggle
    commTypeRow: { flexDirection: "row", gap: 8 },
    commTypeBtn: {
      flex: 1,
      paddingVertical: 10,
      borderRadius: 10,
      alignItems: "center",
      backgroundColor: C.bg,
      borderWidth: 1,
      borderColor: C.border,
    },
    commTypeBtnActive: { backgroundColor: C.accent, borderColor: C.accent },
    commTypeText: { fontSize: 13, fontWeight: "600", color: C.sub },
    commTypeTextActive: { color: "#0A3D2E" },

    // MEP section
    mepCard: {
      backgroundColor: C.card,
      borderRadius: 14,
      padding: 16,
      marginTop: 4,
      ...shadow(0.05, 2, 6, 1),
    },
    mepHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 },
    mepTitle: { fontSize: 15, fontWeight: "700", color: C.text },
    mepToggle: {
      paddingHorizontal: 14,
      paddingVertical: 6,
      borderRadius: 20,
      borderWidth: 1.5,
      borderColor: C.accent,
    },
    mepToggleActive: { backgroundColor: C.accent },
    mepToggleText: { fontSize: 12, fontWeight: "700", color: C.accent },
    mepToggleTextActive: { color: "#0A3D2E" },
    mepSub: { fontSize: 12, color: C.sub, lineHeight: 18, marginBottom: 12 },
    mepRate: { fontSize: 12, color: C.accent, marginTop: 8, fontWeight: "600" },

    // PnL indicator
    pnlCard: {
      backgroundColor: C.card,
      borderRadius: 14,
      padding: 16,
      marginTop: 4,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      ...shadow(0.05, 2, 6, 1),
    },
    pnlLabel: { fontSize: 13, color: C.sub },
    pnlValue: { fontSize: 18, fontWeight: "800" },

    // Transfer toggle
    transferCard: {
      backgroundColor: C.card,
      borderRadius: 14,
      padding: 16,
      marginTop: 4,
      ...shadow(0.05, 2, 6, 1),
    },
    transferHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
    transferLabel: { fontSize: 15, fontWeight: "700", color: C.text },
    toggleBtn: {
      width: 48,
      height: 28,
      borderRadius: 14,
      justifyContent: "center",
      paddingHorizontal: 3,
    },
    toggleThumb: {
      width: 22,
      height: 22,
      borderRadius: 11,
      backgroundColor: "#FFF",
    },

    // Save button
    saveBtn: {
      backgroundColor: "#C62828",
      borderRadius: 14,
      paddingVertical: 16,
      alignItems: "center",
      marginTop: 24,
    },
    saveBtnDisabled: { opacity: 0.5 },
    saveBtnText: { color: "#FFF", fontWeight: "700", fontSize: 16 },

    input: {
      backgroundColor: C.inputBg,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: C.inputBorder,
      color: C.text,
      fontSize: 16,
      paddingHorizontal: 14,
      paddingVertical: 12,
    },
    hintText: { fontSize: 12, color: C.sub, marginTop: 6, lineHeight: 18 },
  });
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmt(n: number, currency = "ARS", dec = 2): string {
  const sym = currency === "ARS" ? "$ " : "U$D ";
  return sym + Math.abs(n).toLocaleString("es-AR", { minimumFractionDigits: dec, maximumFractionDigits: dec });
}

function fmtQty(n: number): string {
  return n.toLocaleString("es-AR", { minimumFractionDigits: 0, maximumFractionDigits: 6 });
}

const POS_COLORS = ["#1565C0", "#2E7D32", "#6A1B9A", "#BF6000", "#0277BD", "#37474F", "#880E4F", "#1B5E20"];

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function NewInvestmentSellScreen() {
  const { accountId, ticker: tickerParam } = useLocalSearchParams<{ accountId: string; ticker?: string }>();
  const { colors: C } = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);

  const [positions, setPositions] = useState<InvestmentPosition[]>([]);
  const [allAccounts, setAllAccounts] = useState<Account[]>([]);
  const [loadingPositions, setLoadingPositions] = useState(true);

  const [selectedPos, setSelectedPos] = useState<InvestmentPosition | null>(null);
  const [quoteFetching, setQuoteFetching] = useState(false);
  const [currentPrice, setCurrentPrice] = useState<number | null>(null);

  // Form fields
  const [quantity, setQuantity] = useState("");
  const [price, setPrice] = useState("");
  const [sellCurrency, setSellCurrency] = useState<Currency>("ARS");
  const [date, setDate] = useState(todayISO());
  const [commission, setCommission] = useState("");
  const [commissionType, setCommissionType] = useState<"flat" | "percent">("flat");
  const [note, setNote] = useState("");

  // MEP mode: sell bond in USD (different currency from purchase)
  const [isMep, setIsMep] = useState(false);

  // Credit proceeds to account
  const [creditToAccount, setCreditToAccount] = useState(false);
  const [toAccountId, setToAccountId] = useState("");

  const [saving, setSaving] = useState(false);

  // ── Load data ──

  useEffect(() => {
    if (!accountId) return;
    Promise.all([getPositionsByAccount(accountId), getActiveAccounts()]).then(([pos, accs]) => {
      setPositions(pos);
      setAllAccounts(accs);
      // Pre-select by ticker param
      if (tickerParam) {
        const pre = pos.find((p) => p.instrument.ticker === tickerParam);
        if (pre) selectPosition(pre, accs);
      }
      // Default credit account = first non-broker account
      const nonBroker = accs.find((a) => a.type !== "broker");
      if (nonBroker) setToAccountId(nonBroker.id);
      setLoadingPositions(false);
    });
  }, [accountId]);

  async function selectPosition(pos: InvestmentPosition, accounts?: Account[]) {
    setSelectedPos(pos);
    setSellCurrency(pos.instrument.currency);
    setIsMep(false);
    setCurrentPrice(null);
    setQuantity("");
    setPrice(pos.instrument.lastPrice ? String(pos.instrument.lastPrice.toFixed(2)) : "");

    // Fetch live quote
    setQuoteFetching(true);
    try {
      const q = await fetchQuote(pos.instrument.ticker);
      if (q) {
        setCurrentPrice(q.price);
        setPrice(q.price.toFixed(2));
      }
    } finally {
      setQuoteFetching(false);
    }
  }

  // ── Computed ──

  const qty = parseFloat(quantity) || 0;
  const priceVal = parseFloat(price.replace(/\./g, "").replace(",", ".")) || 0;
  const commVal = parseFloat(commission.replace(/\./g, "").replace(",", ".")) || 0;
  const subtotal = qty * priceVal;
  const commissionCost = commissionType === "percent" ? (subtotal * commVal) / 100 : commVal;
  const proceeds = subtotal - commissionCost;

  // PnL: compare sell price (in instrument currency if not MEP) vs avg cost
  const avgCost = selectedPos?.avgCostPrice ?? 0;
  const pnl = isMep ? null : (priceVal - avgCost) * qty - commissionCost;

  // MEP implied rate: proceeds in USD / cost in ARS
  const mepRate = isMep && priceVal > 0 && avgCost > 0
    ? (subtotal / (avgCost * qty)).toFixed(2)
    : null;

  const maxQty = selectedPos?.totalQuantity ?? 0;

  const canSave =
    selectedPos !== null &&
    qty > 0 &&
    qty <= maxQty &&
    priceVal > 0 &&
    date.match(/^\d{4}-\d{2}-\d{2}$/) !== null;

  // ── Account options for credit ──

  const creditCurrency = isMep ? "USD" : sellCurrency;
  const accountOptions = allAccounts
    .filter((a) => a.id !== accountId)
    .map((a) => ({ label: `${a.name} (${a.currency})`, value: a.id }));

  // ── Save ──

  async function handleSave() {
    if (!canSave || !selectedPos || !accountId) return;
    setSaving(true);
    try {
      // 1. Create sell lot (negative quantity)
      let transactionId: string | undefined;

      if (creditToAccount && toAccountId && proceeds > 0) {
        // Create a transfer: broker account (source) → destination account
        // We model it as an income transaction on the destination account
        const toAcc = allAccounts.find((a) => a.id === toAccountId);
        const tx = await createTransaction({
          type: "income",
          date,
          toAccountId,
          amountTo: proceeds,
          currencyTo: toAcc?.currency ?? creditCurrency,
          note: `Venta ${selectedPos.instrument.ticker} · ${fmtQty(qty)} u. @ ${fmt(priceVal, sellCurrency)}`,
        });
        transactionId = tx.id;
      }

      await createLot({
        accountId,
        instrumentId: selectedPos.instrument.id,
        date,
        quantity: -qty, // negative = sell
        pricePerUnit: priceVal,
        currency: sellCurrency,
        commission: commVal,
        commissionType,
        transactionId,
        note: note.trim() || undefined,
      });

      router.back();
    } catch (e) {
      Alert.alert("Error al guardar", String(e));
    } finally {
      setSaving(false);
    }
  }

  // ── Render ──

  if (loadingPositions) {
    return (
      <View style={[s.container, { justifyContent: "center", alignItems: "center" }]}>
        <ActivityIndicator size="large" color={C.accent} />
      </View>
    );
  }

  if (positions.length === 0) {
    return (
      <View style={s.container}>
        <StatusBar barStyle="light-content" backgroundColor={C.headerBg} />
        <View style={s.header}>
          <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
            <Text style={s.backIcon}>‹</Text>
          </TouchableOpacity>
          <Text style={s.headerTitle}>Registrar venta</Text>
          <View style={{ width: 36 }} />
        </View>
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 32 }}>
          <Text style={{ fontSize: 48 }}>📭</Text>
          <Text style={{ fontSize: 17, fontWeight: "700", color: C.text }}>Sin posiciones abiertas</Text>
          <Text style={{ fontSize: 14, color: C.sub, textAlign: "center" }}>
            Primero comprá instrumentos para poder registrar ventas.
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={s.container}>
      <StatusBar barStyle="light-content" backgroundColor={C.headerBg} />

      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <Text style={s.backIcon}>‹</Text>
        </TouchableOpacity>
        <Text style={s.headerTitle}>Registrar venta</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView style={s.scroll} contentContainerStyle={s.scrollContent} keyboardShouldPersistTaps="handled">

        {/* ── Select position ── */}
        <Text style={s.label}>POSICIÓN A VENDER</Text>
        {positions.map((pos) => {
          const color = POS_COLORS[pos.instrument.ticker.charCodeAt(0) % POS_COLORS.length];
          const isSelected = selectedPos?.instrument.id === pos.instrument.id;
          return (
            <View key={pos.instrument.id} style={s.posCard}>
              <TouchableOpacity
                style={[s.posRow, isSelected && s.posRowSelected]}
                onPress={() => selectPosition(pos)}
                activeOpacity={0.75}
              >
                <View style={[s.posBadge, { backgroundColor: color + "22" }]}>
                  <Text style={[s.posTicker, { color }]}>
                    {pos.instrument.ticker.replace(".BA", "").slice(0, 4)}
                  </Text>
                </View>
                <View style={s.posInfo}>
                  <Text style={s.posName} numberOfLines={1}>{pos.instrument.shortName}</Text>
                  <Text style={s.posQty}>
                    {fmtQty(pos.totalQuantity)} u · Avg {fmt(pos.avgCostPrice, pos.instrument.currency)}
                    {pos.currentPrice != null ? ` · Actual: ${fmt(pos.currentPrice, pos.instrument.currency)}` : ""}
                  </Text>
                </View>
                {isSelected && <Text style={s.posCheck}>✓</Text>}
              </TouchableOpacity>
            </View>
          );
        })}

        {selectedPos && (
          <>
            {/* ── MEP toggle ── */}
            <View style={[s.mepCard, { marginTop: 20 }]}>
              <View style={s.mepHeader}>
                <Text style={s.mepTitle}>Dólar MEP</Text>
                <TouchableOpacity
                  style={[s.mepToggle, isMep && s.mepToggleActive]}
                  onPress={() => {
                    const next = !isMep;
                    setIsMep(next);
                    setSellCurrency(next ? "USD" : selectedPos.instrument.currency);
                  }}
                >
                  <Text style={[s.mepToggleText, isMep && s.mepToggleTextActive]}>
                    {isMep ? "Activado" : "Activar"}
                  </Text>
                </TouchableOpacity>
              </View>
              <Text style={s.mepSub}>
                Activá si vendés el bono en la punta en USD (MEP/bolsa). El precio de venta se registrará en USD y la ganancia no será calculada.
              </Text>
              {isMep && mepRate && (
                <Text style={s.mepRate}>
                  Tipo de cambio MEP implícito: ≈ $ {mepRate}
                </Text>
              )}
            </View>

            {/* ── Quantity ── */}
            <Text style={[s.label, s.labelTop]}>CANTIDAD A VENDER</Text>
            <MoneyInput
              value={quantity}
              onChangeValue={setQuantity}
              placeholder={`Máx: ${fmtQty(maxQty)}`}
              bgColor={C.inputBg}
              borderColor={C.inputBorder ?? C.border}
              textColor={C.text}
            />
            <Text style={s.hintText}>Máximo disponible: {fmtQty(maxQty)} unidades</Text>

            {/* Quick fill buttons */}
            <View style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>
              {[0.25, 0.5, 0.75, 1].map((f) => (
                <TouchableOpacity
                  key={f}
                  style={{
                    flex: 1, paddingVertical: 7, borderRadius: 10,
                    backgroundColor: C.card, borderWidth: 1, borderColor: C.border,
                    alignItems: "center",
                  }}
                  onPress={() => setQuantity(String(Math.floor(maxQty * f)))}
                >
                  <Text style={{ fontSize: 12, fontWeight: "600", color: C.sub }}>
                    {f === 1 ? "Todo" : `${f * 100}%`}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* ── Price ── */}
            <Text style={[s.label, s.labelTop]}>
              PRECIO POR UNIDAD ({sellCurrency})
            </Text>
            {quoteFetching ? (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 10 }}>
                <ActivityIndicator size="small" color={C.accent} />
                <Text style={{ fontSize: 13, color: C.sub }}>Obteniendo precio actual...</Text>
              </View>
            ) : (
              <MoneyInput
                value={price}
                onChangeValue={setPrice}
                currency={sellCurrency}
                bgColor={C.inputBg}
                borderColor={C.inputBorder ?? C.border}
                textColor={C.text}
              />
            )}
            {currentPrice != null && !quoteFetching && (
              <Text style={s.hintText}>
                Precio actual de mercado: {fmt(currentPrice, selectedPos.instrument.currency)}
              </Text>
            )}

            {/* ── Date ── */}
            <Text style={[s.label, s.labelTop]}>FECHA DE VENTA</Text>
            <DateInput
              value={date}
              onChange={setDate}
              bgColor={C.inputBg}
              borderColor={C.inputBorder ?? C.border}
              textColor={C.text}
            />

            {/* ── Commission ── */}
            <Text style={[s.label, s.labelTop]}>COMISIÓN (opcional)</Text>
            <View style={[s.commTypeRow, { marginBottom: 10 }]}>
              {(["flat", "percent"] as const).map((t) => (
                <TouchableOpacity
                  key={t}
                  style={[s.commTypeBtn, commissionType === t && s.commTypeBtnActive]}
                  onPress={() => setCommissionType(t)}
                >
                  <Text style={[s.commTypeText, commissionType === t && s.commTypeTextActive]}>
                    {t === "flat" ? "Monto fijo" : "Porcentaje"}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <MoneyInput
              value={commission}
              onChangeValue={setCommission}
              currency={commissionType === "percent" ? undefined : sellCurrency}
              placeholder={commissionType === "percent" ? "0.00 %" : "0.00"}
              bgColor={C.inputBg}
              borderColor={C.inputBorder ?? C.border}
              textColor={C.text}
            />

            {/* ── Note ── */}
            <Text style={[s.label, s.labelTop]}>NOTA (opcional)</Text>
            <TextInput
              style={s.input}
              value={note}
              onChangeText={setNote}
              placeholder={isMep ? "Ej: MEP AL30 25/05/2026" : "Ej: toma de ganancia"}
              placeholderTextColor={C.placeholder}
            />

            {/* ── Summary ── */}
            {qty > 0 && priceVal > 0 && (
              <View style={[s.summaryCard, { marginTop: 20 }]}>
                <View style={s.summaryRow}>
                  <Text style={s.summaryLabel}>Subtotal</Text>
                  <Text style={s.summaryValue}>{fmt(subtotal, sellCurrency)}</Text>
                </View>
                {commVal > 0 && (
                  <View style={s.summaryRow}>
                    <Text style={s.summaryLabel}>Comisión</Text>
                    <Text style={s.summaryValue}>- {fmt(commissionCost, sellCurrency)}</Text>
                  </View>
                )}
                <View style={[s.summaryRow, { borderTopWidth: 1, borderTopColor: C.border, paddingTop: 10, marginTop: 2 }]}>
                  <Text style={[s.summaryLabel, { fontWeight: "700", color: C.text }]}>Recibís</Text>
                  <Text style={[s.summaryValue, { fontSize: 17, color: isMep ? C.accent : C.text }]}>
                    {fmt(proceeds, sellCurrency)}
                  </Text>
                </View>
              </View>
            )}

            {/* ── PnL (non-MEP) ── */}
            {!isMep && pnl !== null && qty > 0 && priceVal > 0 && (
              <View style={s.pnlCard}>
                <Text style={s.pnlLabel}>Ganancia / Pérdida estimada</Text>
                <Text style={[s.pnlValue, { color: pnl >= 0 ? "#2E7D32" : "#C62828" }]}>
                  {pnl >= 0 ? "+" : ""}{fmt(pnl, sellCurrency)}
                </Text>
              </View>
            )}

            {/* ── Credit proceeds to account ── */}
            <View style={[s.transferCard, { marginTop: 16 }]}>
              <TouchableOpacity
                style={s.transferHeader}
                onPress={() => setCreditToAccount((v) => !v)}
                activeOpacity={0.8}
              >
                <View style={{ flex: 1 }}>
                  <Text style={s.transferLabel}>
                    {isMep ? "💱 Acreditar USD en cuenta" : "🏦 Acreditar en cuenta"}
                  </Text>
                  <Text style={{ fontSize: 12, color: C.sub, marginTop: 2 }}>
                    {isMep
                      ? "Transferir los USD recibidos a una cuenta"
                      : "Registrar el ingreso en una cuenta bancaria o de efectivo"}
                  </Text>
                </View>
                <View style={[s.toggleBtn, { backgroundColor: creditToAccount ? C.accent : C.border }]}>
                  <View style={[s.toggleThumb, { alignSelf: creditToAccount ? "flex-end" : "flex-start" }]} />
                </View>
              </TouchableOpacity>
              {creditToAccount && (
                <View style={{ marginTop: 14 }}>
                  <Text style={[s.label, { marginBottom: 8 }]}>CUENTA DESTINO</Text>
                  <CustomSelect
                    items={accountOptions}
                    value={toAccountId}
                    onChange={setToAccountId}
                    bgColor={C.inputBg}
                    borderColor={C.inputBorder ?? C.border}
                    textColor={C.text}
                  />
                </View>
              )}
            </View>

            {/* ── Save button ── */}
            <TouchableOpacity
              style={[s.saveBtn, !canSave && s.saveBtnDisabled]}
              onPress={handleSave}
              disabled={!canSave || saving}
            >
              <Text style={s.saveBtnText}>
                {saving ? "Guardando..." : `Registrar venta${qty > 0 ? ` · ${fmtQty(qty)} u.` : ""}`}
              </Text>
            </TouchableOpacity>

            {qty > maxQty && qty > 0 && (
              <Text style={{ color: "#C62828", fontSize: 13, textAlign: "center", marginTop: 8 }}>
                La cantidad supera las unidades disponibles ({fmtQty(maxQty)})
              </Text>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}
