import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
import { getAccountById, getActiveAccounts } from "../../src/repositories/accountRepository";
import {
  upsertInstrument,
  createLot,
} from "../../src/repositories/investmentRepository";
import { searchInstruments, fetchQuote } from "../../src/services/priceService";
import { createTransaction } from "../../src/repositories/transactionRepository";
import { todayISO } from "../../src/utils/helpers";
import type { Account, InstrumentMarket, InstrumentType } from "../../src/models/types";
import type { SearchResult } from "../../src/services/priceService";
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

    // Instrument search
    searchRow: { flexDirection: "row", gap: 8, alignItems: "center" },
    searchInput: {
      flex: 1,
      backgroundColor: C.inputBg,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: C.inputBorder,
      color: C.text,
      fontSize: 16,
      paddingHorizontal: 14,
      paddingVertical: 12,
    },
    searchBtn: {
      backgroundColor: C.accent,
      borderRadius: 12,
      paddingHorizontal: 16,
      paddingVertical: 12,
    },
    searchBtnText: { color: "#FFF", fontWeight: "700", fontSize: 14 },

    // Search results
    resultsList: {
      marginTop: 8,
      backgroundColor: C.card,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: C.border,
      overflow: "hidden",
      ...shadow(0.08, 2, 8, 4),
    },
    resultItem: {
      padding: 12,
      borderBottomWidth: 1,
      borderBottomColor: C.border,
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },
    resultItemLast: { borderBottomWidth: 0 },
    resultItemSelected: { backgroundColor: C.accent + "18" },
    resultTicker: {
      fontSize: 14,
      fontWeight: "800",
      color: C.accent,
      minWidth: 60,
    },
    resultInfo: { flex: 1 },
    resultName: { fontSize: 14, fontWeight: "600", color: C.text },
    resultExchange: { fontSize: 12, color: C.sub },
    resultCheck: { fontSize: 16, color: C.accent },

    // Selected instrument card
    selectedCard: {
      backgroundColor: C.card,
      borderRadius: 14,
      padding: 14,
      borderWidth: 2,
      borderColor: C.accent,
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    selectedBadge: {
      width: 44,
      height: 44,
      borderRadius: 12,
      backgroundColor: C.accent + "22",
      alignItems: "center",
      justifyContent: "center",
    },
    selectedTicker: { fontSize: 14, fontWeight: "800", color: C.accent },
    selectedInfo: { flex: 1 },
    selectedName: { fontSize: 15, fontWeight: "700", color: C.text },
    selectedMeta: { fontSize: 12, color: C.sub, marginTop: 2 },
    selectedPrice: { alignItems: "flex-end" },
    selectedPriceValue: { fontSize: 16, fontWeight: "700", color: C.text },
    selectedPriceSub: { fontSize: 11, color: C.sub },
    changePositive: { color: "#2E7D32" },
    changeNegative: { color: "#C62828" },
    changePill: {
      borderRadius: 6,
      paddingHorizontal: 6,
      paddingVertical: 2,
      alignSelf: "flex-end",
    },
    changePillText: { fontSize: 11, fontWeight: "700", color: "#FFF" },
    clearBtn: { padding: 4 },
    clearBtnText: { fontSize: 20, color: C.sub },

    // Form inputs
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
    inputRow: { flexDirection: "row", gap: 10 },
    inputHalf: { flex: 1 },

    // Commission type selector
    commTypeRow: { flexDirection: "row", gap: 8 },
    commTypeBtn: {
      flex: 1,
      paddingVertical: 10,
      borderRadius: 10,
      backgroundColor: C.inputBg,
      borderWidth: 1,
      borderColor: C.inputBorder,
      alignItems: "center",
    },
    commTypeBtnActive: { backgroundColor: C.accent, borderColor: C.accent },
    commTypeText: { fontSize: 13, fontWeight: "600", color: C.sub },
    commTypeTextActive: { color: "#0A3D2E" },

    // Total summary
    totalCard: {
      backgroundColor: C.card,
      borderRadius: 14,
      padding: 16,
      marginTop: 20,
      gap: 8,
      ...shadow(0.05, 2, 6, 1),
    },
    totalRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
    totalLabel: { fontSize: 14, color: C.sub },
    totalValue: { fontSize: 14, fontWeight: "600", color: C.text },
    totalDivider: { height: 1, backgroundColor: C.border },
    totalGrandLabel: { fontSize: 16, fontWeight: "700", color: C.text },
    totalGrandValue: { fontSize: 18, fontWeight: "800", color: C.accent },

    // Transfer toggle
    transferRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      backgroundColor: C.card,
      borderRadius: 12,
      padding: 14,
      marginTop: 12,
    },
    transferLabel: { fontSize: 14, fontWeight: "600", color: C.text },
    transferSub: { fontSize: 12, color: C.sub, marginTop: 2 },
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
      backgroundColor: C.accent,
      borderRadius: 14,
      paddingVertical: 16,
      alignItems: "center",
      marginTop: 24,
    },
    saveBtnDisabled: { opacity: 0.5 },
    saveBtnText: { color: "#FFF", fontWeight: "700", fontSize: 16 },

    hintText: { fontSize: 12, color: C.sub, marginTop: 6, lineHeight: 18 },
    loadingRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 8 },
  });
}

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function NewInvestmentBuyScreen() {
  const { accountId } = useLocalSearchParams<{ accountId: string }>();
  const { colors: C } = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);

  // Account
  const [brokerAccount, setBrokerAccount] = useState<Account | null>(null);
  const [allAccounts, setAllAccounts] = useState<Account[]>([]);

  // Search
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [isFundMode, setIsFundMode] = useState(false);
  const [fundName, setFundName] = useState("");
  const [fundCurrency, setFundCurrency] = useState<"ARS" | "USD">("ARS");

  // Selected instrument
  const [selectedResult, setSelectedResult] = useState<SearchResult | null>(null);
  const [quoteFetching, setQuoteFetching] = useState(false);
  const [currentPrice, setCurrentPrice] = useState<number | null>(null);
  const [dayChangePct, setDayChangePct] = useState<number | null>(null);

  // Form
  const [date, setDate] = useState(todayISO());
  const [quantity, setQuantity] = useState("");
  const [price, setPrice] = useState("");
  const [commission, setCommission] = useState("");
  const [commissionType, setCommissionType] = useState<"flat" | "percent">("flat");
  const [note, setNote] = useState("");

  // Transfer toggle
  const [createTransfer, setCreateTransfer] = useState(false);
  const [fromAccountId, setFromAccountId] = useState("");

  const [saving, setSaving] = useState(false);

  // ── Load accounts ──

  useEffect(() => {
    getActiveAccounts().then((list) => {
      setAllAccounts(list);
      if (accountId) {
        const broker = list.find((a) => a.id === accountId) ?? null;
        setBrokerAccount(broker);
      }
      // Default from account = first non-broker account
      const nonBroker = list.find((a) => a.type !== "broker");
      if (nonBroker) setFromAccountId(nonBroker.id);
    });
  }, [accountId]);

  // ── Search ──

  async function handleSearch() {
    const q = searchQuery.trim();
    if (!q) return;
    setSearching(true);
    setSearchResults([]);
    try {
      const results = await searchInstruments(q);
      setSearchResults(results.slice(0, 8));
    } finally {
      setSearching(false);
    }
  }

  async function handleSelectResult(result: SearchResult) {
    setSelectedResult(result);
    setSearchResults([]);
    setQuoteFetching(true);
    try {
      const quote = await fetchQuote(result.ticker);
      if (quote) {
        setCurrentPrice(quote.price);
        setPrice(quote.price.toFixed(2));
        setDayChangePct(quote.dayChangePct);
      }
    } finally {
      setQuoteFetching(false);
    }
  }

  // ── Computed totals ──

  const qty = parseFloat(quantity) || 0;
  const priceVal = parseFloat(price) || 0;
  const commVal = parseFloat(commission) || 0;
  const subtotal = qty * priceVal;
  const commissionCost =
    commissionType === "percent" ? (subtotal * commVal) / 100 : commVal;
  const total = subtotal + commissionCost;

  const canSave =
    selectedResult !== null &&
    qty > 0 &&
    priceVal > 0 &&
    date.match(/^\d{4}-\d{2}-\d{2}$/) !== null;

  // ── Save ──

  async function handleSave() {
    if (!canSave || !selectedResult || !accountId) return;
    setSaving(true);

    try {
      // 1. Upsert instrument
      const market = mapMarket(selectedResult.exchange, selectedResult.ticker);
      const instrType = selectedResult.type as InstrumentType;
      const currency = selectedResult.currency === "ARS" ? "ARS" : "USD";

      const instrument = await upsertInstrument({
        ticker: selectedResult.ticker,
        name: selectedResult.name,
        shortName: selectedResult.shortName,
        market,
        type: instrType,
        currency,
        lastPrice: priceVal,
        lastPriceDate: date,
      });

      // 2. Optional: create transfer from bank → broker
      let transactionId: string | undefined;
      if (createTransfer && fromAccountId && total > 0) {
        const fromAcc = allAccounts.find((a) => a.id === fromAccountId);
        const tx = await createTransaction({
          type: "transfer",
          date,
          fromAccountId,
          toAccountId: accountId,
          amountFrom: total,
          amountTo: total,
          currencyFrom: fromAcc?.currency ?? currency,
          currencyTo: currency,
          note: `Compra ${selectedResult.ticker} · ${qty} u.`,
        });
        transactionId = tx.id;
      }

      // 3. Create investment lot
      await createLot({
        accountId,
        instrumentId: instrument.id,
        date,
        quantity: qty,
        pricePerUnit: priceVal,
        currency,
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

  function mapMarket(exchange: string, ticker: string): InstrumentMarket {
    if (ticker.endsWith(".BA")) return "BYMA";
    if (ticker.endsWith("-USD") || ticker.includes("-")) return "CRYPTO";
    if (exchange === "NYQ" || exchange === "NYSE") return "NYSE";
    if (exchange === "NMS" || exchange === "NASDAQ") return "NASDAQ";
    return "OTHER";
  }

  // ── Account options for transfer ──

  const accountOptions = allAccounts
    .filter((a) => a.id !== accountId && a.type !== "broker")
    .map((a) => ({ label: `${a.name} (${a.currency})`, value: a.id }));

  const currency = selectedResult?.currency === "ARS" ? "ARS" : "USD";
  const sym = currency === "ARS" ? "$ " : "U$D ";

  return (
    <View style={s.container}>
      <StatusBar barStyle="light-content" backgroundColor={C.headerBg} />

      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <Text style={s.backIcon}>‹</Text>
        </TouchableOpacity>
        <Text style={s.headerTitle}>Registrar compra</Text>
        <View style={s.backBtn} />
      </View>

      <ScrollView
        style={s.scroll}
        contentContainerStyle={s.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* ── Instrument Search ── */}
        {!selectedResult ? (
          <>
            <Text style={s.label}>INSTRUMENTO</Text>

            {/* Mode toggle */}
            <View style={{ flexDirection: "row", gap: 8, marginBottom: 12 }}>
              <TouchableOpacity
                style={[
                  s.searchBtn,
                  { flex: 1, alignItems: "center" as any, backgroundColor: !isFundMode ? C.accent : C.card, borderWidth: 1, borderColor: !isFundMode ? C.accent : C.border },
                ]}
                onPress={() => { setIsFundMode(false); setSelectedResult(null); }}
              >
                <Text style={{ color: !isFundMode ? "#0A3D2E" : C.text, fontWeight: "700", fontSize: 13 }}>
                  Acciones / ETF
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  s.searchBtn,
                  { flex: 1, alignItems: "center" as any, backgroundColor: isFundMode ? C.accent : C.card, borderWidth: 1, borderColor: isFundMode ? C.accent : C.border },
                ]}
                onPress={() => { setIsFundMode(true); setSearchResults([]); }}
              >
                <Text style={{ color: isFundMode ? "#0A3D2E" : C.text, fontWeight: "700", fontSize: 13 }}>
                  Fondo común
                </Text>
              </TouchableOpacity>
            </View>

            {isFundMode ? (
              <>
                <Text style={[s.label, s.labelTop]}>NOMBRE DEL FONDO</Text>
                <TextInput
                  style={s.searchInput}
                  value={fundName}
                  onChangeText={setFundName}
                  placeholder="Ej: FCI Balanz Capital Renta Fija"
                  placeholderTextColor={C.placeholder}
                />
                <Text style={[s.label, s.labelTop]}>MONEDA</Text>
                <View style={{ flexDirection: "row", gap: 8 }}>
                  {(["ARS", "USD"] as const).map((cur) => (
                    <TouchableOpacity
                      key={cur}
                      style={[
                        s.searchBtn,
                        { flex: 1, alignItems: "center" as any, backgroundColor: fundCurrency === cur ? C.accent : C.card, borderWidth: 1, borderColor: fundCurrency === cur ? C.accent : C.border },
                      ]}
                      onPress={() => setFundCurrency(cur)}
                    >
                      <Text style={{ color: fundCurrency === cur ? "#0A3D2E" : C.text, fontWeight: "700", fontSize: 13 }}>{cur}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <TouchableOpacity
                  style={[s.searchBtn, { marginTop: 14, alignItems: "center" as any }]}
                  onPress={() => {
                    if (!fundName.trim()) { Alert.alert("Error", "Ingresá el nombre del fondo"); return; }
                    const synth: SearchResult = {
                      ticker: `FUND_${fundName.trim().replace(/\s+/g, "_").toUpperCase().slice(0, 20)}`,
                      name: fundName.trim(),
                      shortName: fundName.trim().slice(0, 20),
                      exchange: "LOCAL",
                      type: "fund",
                      currency: fundCurrency,
                    };
                    setSelectedResult(synth);
                  }}
                >
                  <Text style={s.searchBtnText}>Continuar →</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <View style={s.searchRow}>
                  <TextInput
                    style={s.searchInput}
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    placeholder="Buscar: SPY, AAPL, GGAL.BA, BTC-USD..."
                    placeholderTextColor={C.placeholder}
                    autoCapitalize="characters"
                    returnKeyType="search"
                    onSubmitEditing={handleSearch}
                  />
                  <TouchableOpacity style={s.searchBtn} onPress={handleSearch} disabled={searching}>
                    {searching ? (
                      <ActivityIndicator color="#FFF" size="small" />
                    ) : (
                      <Text style={s.searchBtnText}>Buscar</Text>
                    )}
                  </TouchableOpacity>
                </View>

                <Text style={s.hintText}>
                  Ejemplos: SPY (S&amp;P 500), AAPL (Apple), GGAL.BA (Galicia BYMA), BTC-USD (Bitcoin)
                </Text>

                {/* Results */}
                {searchResults.length > 0 && (
                  <View style={s.resultsList}>
                    {searchResults.map((r, i) => (
                      <TouchableOpacity
                        key={r.ticker}
                        style={[
                          s.resultItem,
                          i === searchResults.length - 1 && s.resultItemLast,
                        ]}
                        onPress={() => handleSelectResult(r)}
                      >
                        <Text style={s.resultTicker}>{r.ticker}</Text>
                        <View style={s.resultInfo}>
                          <Text style={s.resultName} numberOfLines={1}>{r.name}</Text>
                          <Text style={s.resultExchange}>{r.exchange} · {r.type}</Text>
                        </View>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </>
            )}
          </>
        ) : (
          <>
            <Text style={s.label}>INSTRUMENTO SELECCIONADO</Text>
            <View style={s.selectedCard}>
              <View style={s.selectedBadge}>
                <Text style={s.selectedTicker}>
                  {selectedResult.ticker.replace(".BA", "").slice(0, 4)}
                </Text>
              </View>
              <View style={s.selectedInfo}>
                <Text style={s.selectedName} numberOfLines={1}>{selectedResult.name}</Text>
                <Text style={s.selectedMeta}>{selectedResult.ticker} · {selectedResult.exchange}</Text>
              </View>

              {/* Price */}
              <View style={s.selectedPrice}>
                {quoteFetching ? (
                  <ActivityIndicator color={C.accent} size="small" />
                ) : currentPrice != null ? (
                  <>
                    <Text style={s.selectedPriceValue}>
                      {sym}{currentPrice.toFixed(2)}
                    </Text>
                    {dayChangePct != null && (
                      <View
                        style={[
                          s.changePill,
                          { backgroundColor: dayChangePct >= 0 ? "#2E7D32" : "#C62828" },
                        ]}
                      >
                        <Text style={s.changePillText}>
                          {dayChangePct >= 0 ? "+" : ""}{dayChangePct.toFixed(2)}%
                        </Text>
                      </View>
                    )}
                  </>
                ) : null}
              </View>

              <TouchableOpacity
                style={s.clearBtn}
                onPress={() => { setSelectedResult(null); setCurrentPrice(null); setDayChangePct(null); setPrice(""); }}
              >
                <Text style={s.clearBtnText}>✕</Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        {/* ── Form (only shown when instrument selected) ── */}
        {selectedResult && (
          <>
            {/* Date */}
            <Text style={[s.label, s.labelTop]}>FECHA DE COMPRA</Text>
            <DateInput
              value={date}
              onChange={setDate}
              bgColor={C.inputBg}
              borderColor={C.inputBorder}
              textColor={C.text}
            />

            {/* Quantity + Price */}
            <Text style={[s.label, s.labelTop]}>CANTIDAD Y PRECIO</Text>
            <View style={s.inputRow}>
              <View style={s.inputHalf}>
                <MoneyInput
                  value={quantity}
                  onChangeValue={setQuantity}
                  placeholder="Cantidad"
                  bgColor={C.inputBg}
                  borderColor={C.inputBorder}
                  textColor={C.text}
                />
              </View>
              <View style={s.inputHalf}>
                <MoneyInput
                  value={price}
                  onChangeValue={setPrice}
                  currency={sym.trim()}
                  placeholder="Precio"
                  bgColor={C.inputBg}
                  borderColor={C.inputBorder}
                  textColor={C.text}
                />
              </View>
            </View>

            {/* Commission */}
            <Text style={[s.label, s.labelTop]}>COMISIÓN</Text>
            <View style={s.commTypeRow}>
              <TouchableOpacity
                style={[s.commTypeBtn, commissionType === "flat" && s.commTypeBtnActive]}
                onPress={() => setCommissionType("flat")}
              >
                <Text style={[s.commTypeText, commissionType === "flat" && s.commTypeTextActive]}>
                  Monto fijo
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[s.commTypeBtn, commissionType === "percent" && s.commTypeBtnActive]}
                onPress={() => setCommissionType("percent")}
              >
                <Text style={[s.commTypeText, commissionType === "percent" && s.commTypeTextActive]}>
                  Porcentaje
                </Text>
              </TouchableOpacity>
            </View>
            <View style={{ marginTop: 8 }}>
              <MoneyInput
                value={commission}
                onChangeValue={setCommission}
                currency={commissionType === "flat" ? sym.trim() : "%"}
                placeholder={commissionType === "flat" ? "0" : "0,00"}
                bgColor={C.inputBg}
                borderColor={C.inputBorder}
                textColor={C.text}
              />
            </View>

            {/* Note */}
            <Text style={[s.label, s.labelTop]}>NOTA (OPCIONAL)</Text>
            <TextInput
              style={s.input}
              value={note}
              onChangeText={setNote}
              placeholder="Ej: compra por DCA mensual"
              placeholderTextColor={C.placeholder}
            />

            {/* Transfer toggle */}
            <TouchableOpacity
              style={s.transferRow}
              onPress={() => setCreateTransfer((v) => !v)}
            >
              <View style={{ flex: 1 }}>
                <Text style={s.transferLabel}>Vincular con transferencia bancaria</Text>
                <Text style={s.transferSub}>
                  Registra el movimiento desde una cuenta bancaria al broker
                </Text>
              </View>
              <View
                style={[
                  s.toggleBtn,
                  { backgroundColor: createTransfer ? C.accent : C.border },
                  { alignItems: createTransfer ? "flex-end" : "flex-start" },
                ]}
              >
                <View style={s.toggleThumb} />
              </View>
            </TouchableOpacity>

            {createTransfer && accountOptions.length > 0 && (
              <View style={{ marginTop: 12 }}>
                <Text style={s.label}>CUENTA ORIGEN</Text>
                <CustomSelect
                  options={accountOptions}
                  value={fromAccountId}
                  onChange={setFromAccountId}
                  placeholder="Seleccionar cuenta..."
                  accentColor={C.accent}
                />
              </View>
            )}

            {/* Total summary */}
            <View style={s.totalCard}>
              <View style={s.totalRow}>
                <Text style={s.totalLabel}>Subtotal ({qty} × {sym}{priceVal.toFixed(2)})</Text>
                <Text style={s.totalValue}>{sym}{subtotal.toFixed(2)}</Text>
              </View>
              {commVal > 0 && (
                <View style={s.totalRow}>
                  <Text style={s.totalLabel}>
                    Comisión {commissionType === "percent" ? `(${commVal}%)` : ""}
                  </Text>
                  <Text style={s.totalValue}>{sym}{commissionCost.toFixed(2)}</Text>
                </View>
              )}
              <View style={s.totalDivider} />
              <View style={s.totalRow}>
                <Text style={s.totalGrandLabel}>Total invertido</Text>
                <Text style={s.totalGrandValue}>{sym}{total.toFixed(2)}</Text>
              </View>
            </View>

            {/* Save */}
            <TouchableOpacity
              style={[s.saveBtn, (!canSave || saving) && s.saveBtnDisabled]}
              onPress={handleSave}
              disabled={!canSave || saving}
            >
              {saving ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text style={s.saveBtnText}>
                  Registrar compra · {sym}{total.toFixed(2)}
                </Text>
              )}
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </View>
  );
}
