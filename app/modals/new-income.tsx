import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { router } from "expo-router";
import { createTransaction } from "../../src/repositories/transactionRepository";
import { getActiveAccounts } from "../../src/repositories/accountRepository";
import { getActiveSources } from "../../src/repositories/incomeSourceRepository";
import { shadow } from "../../src/utils/shadow";
import { todayISO } from "../../src/utils/helpers";
import { Account, IncomeSource } from "../../src/models/types";
import { useTheme } from "../../src/theme/ThemeContext";

const ACCENT = "#00C897";
const ACCENT_TEXT = "#064E3B";

function toRaw(input: string): string {
  const filtered = input.replace(/[^\d.,]/g, "");
  const lastDot = filtered.lastIndexOf(".");
  const lastComma = filtered.lastIndexOf(",");
  const lastSep = Math.max(lastDot, lastComma);
  if (lastSep === -1) return filtered;
  const intPart = filtered.slice(0, lastSep).replace(/[.,]/g, "");
  const decPart = filtered.slice(lastSep + 1).replace(/[.,]/g, "").slice(0, 2);
  return decPart.length ? `${intPart}.${decPart}` : intPart;
}

function formatDateLabel(iso: string): string {
  const d = new Date(iso + "T00:00:00");
  const today = new Date();
  const isToday =
    d.getFullYear() === today.getFullYear() &&
    d.getMonth() === today.getMonth() &&
    d.getDate() === today.getDate();
  const dateStr = d.toLocaleDateString("es-AR", { day: "numeric", month: "short" });
  return isToday ? `Hoy · ${dateStr}` : dateStr;
}

export default function NewIncomeModal() {
  const { colors: C } = useTheme();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [sources, setSources] = useState<IncomeSource[]>([]);
  const [toAccountId, setToAccountId] = useState("");
  const [sourceId, setSourceId] = useState("");
  const [rawAmount, setRawAmount] = useState("");
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [showDateInput, setShowDateInput] = useState(false);
  const amountRef = useRef<TextInput>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    getActiveAccounts().then((a) => {
      setAccounts(a);
      if (a.length) setToAccountId(a[0].id);
    });
    getActiveSources().then((s) => {
      setSources(s);
      if (s.length) setSourceId(s[0].id);
    });
    Animated.timing(fadeAnim, { toValue: 1, duration: 200, useNativeDriver: true }).start();
    const t = setTimeout(() => amountRef.current?.focus(), 180);
    return () => clearTimeout(t);
  }, []);

  const toAccount = accounts.find((a) => a.id === toAccountId);
  const currency = toAccount?.currency ?? "ARS";
  const hasAmount = rawAmount.length > 0 && Number(rawAmount) > 0;

  async function save() {
    if (!toAccountId || !rawAmount || isNaN(Number(rawAmount))) return;
    setSaving(true);
    try {
      await createTransaction({
        type: "income",
        date,
        toAccountId,
        amountTo: Number(rawAmount),
        currencyTo: currency,
        sourceId: sourceId || undefined,
        note: note || undefined,
        tags: [],
      });
      router.dismissAll();
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Animated.View style={[styles.root, { backgroundColor: C.headerBg, opacity: fadeAnim }]}>
      <View style={{ paddingTop: Platform.OS === "android" ? (StatusBar.currentHeight ?? 0) : 0 }} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backIcon}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Ingreso</Text>
        <View style={styles.currencyBadge}>
          <Text style={styles.currencyText}>{currency}</Text>
        </View>
      </View>

      {/* Amount zone */}
      <TouchableOpacity
        style={styles.amountZone}
        onPress={() => amountRef.current?.focus()}
        activeOpacity={1}
      >
        <Text style={[styles.amountPrefix, !hasAmount && styles.amountPrefixDim]}>$</Text>
        <TextInput
          ref={amountRef}
          style={[styles.amountInput, !hasAmount && styles.amountPlaceholder]}
          value={rawAmount}
          onChangeText={(t) => setRawAmount(toRaw(t))}
          keyboardType="decimal-pad"
          placeholder="0"
          placeholderTextColor="rgba(255,255,255,0.18)"
          selectionColor={ACCENT}
          returnKeyType="done"
          onSubmitEditing={Keyboard.dismiss}
        />
      </TouchableOpacity>

      {/* Date pill */}
      <TouchableOpacity
        style={styles.datePill}
        onPress={() => setShowDateInput((v) => !v)}
      >
        <Text style={styles.datePillText}>{formatDateLabel(date)}</Text>
        <Text style={styles.datePillChevron}>›</Text>
      </TouchableOpacity>

      {showDateInput && (
        <View style={styles.dateInputWrapper}>
          <TextInput
            style={styles.dateTextInput}
            value={date}
            onChangeText={(t) => {
              if (/^\d{4}-\d{2}-\d{2}$/.test(t)) { setDate(t); setShowDateInput(false); }
              else setDate(t);
            }}
            placeholder="YYYY-MM-DD"
            placeholderTextColor="rgba(255,255,255,0.3)"
            keyboardType="numeric"
            maxLength={10}
            autoFocus
            selectionColor={ACCENT}
            returnKeyType="done"
            onSubmitEditing={() => setShowDateInput(false)}
          />
        </View>
      )}

      {/* Details zone */}
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView
          style={[styles.detailsZone, { backgroundColor: C.bg }]}
          contentContainerStyle={[styles.detailsContent, { paddingBottom: 40 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Account chips */}
          <Text style={[styles.sectionLabel, { color: C.sub }]}>Cuenta destino</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsRow} contentContainerStyle={styles.chipsContent}>
            {accounts.map((account) => {
              const isSelected = account.id === toAccountId;
              return (
                <TouchableOpacity
                  key={account.id}
                  style={[
                    styles.accountChip,
                    { borderColor: isSelected ? ACCENT : C.border, backgroundColor: isSelected ? ACCENT + "18" : C.card },
                    isSelected && shadow(0.08, 2, 6, 2, ACCENT),
                  ]}
                  onPress={() => setToAccountId(account.id)}
                  activeOpacity={0.75}
                >
                  <Text style={[styles.accountChipName, { color: isSelected ? ACCENT : C.text }]} numberOfLines={1}>
                    {account.name}
                  </Text>
                  <Text style={[styles.accountChipCurrency, { color: isSelected ? ACCENT + "CC" : C.sub }]}>
                    {account.currency}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Source chips */}
          {sources.length > 0 && (
            <>
              <Text style={[styles.sectionLabel, { color: C.sub }]}>Fuente</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsRow} contentContainerStyle={styles.chipsContent}>
                {sources.map((s) => {
                  const isSelected = s.id === sourceId;
                  return (
                    <TouchableOpacity
                      key={s.id}
                      style={[
                        styles.accountChip,
                        { borderColor: isSelected ? ACCENT : C.border, backgroundColor: isSelected ? ACCENT + "18" : C.card },
                      ]}
                      onPress={() => setSourceId(s.id)}
                      activeOpacity={0.75}
                    >
                      <Text style={[styles.accountChipName, { color: isSelected ? ACCENT : C.text }]} numberOfLines={1}>
                        {s.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </>
          )}

          {/* Note */}
          <View style={[styles.noteCard, { backgroundColor: C.card }]}>
            <Text style={[styles.sectionLabel, { color: C.sub, marginTop: 0, paddingHorizontal: 14, paddingVertical: 12 }]}>Nota</Text>
            <View style={{ height: 1, backgroundColor: C.border, marginHorizontal: 16 }} />
            <TextInput
              style={[styles.noteInputInline, { color: C.text }]}
              value={note}
              onChangeText={setNote}
              placeholder="Descripción opcional..."
              placeholderTextColor={C.sub}
              multiline
              returnKeyType="done"
            />
          </View>

          {/* Submit */}
          <TouchableOpacity
            style={[styles.submitBtn, { backgroundColor: hasAmount ? ACCENT : C.border }, saving && { opacity: 0.6 }]}
            onPress={save}
            disabled={saving || !hasAmount}
            activeOpacity={0.85}
          >
            <Text style={[styles.submitBtnText, { color: hasAmount ? ACCENT_TEXT : C.sub }]}>
              {saving ? "Guardando..." : "Registrar ingreso"}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 4,
  },
  backBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  backIcon: { color: "#FFFFFF", fontSize: 32, lineHeight: 36 },
  headerTitle: { color: "#FFFFFF", fontSize: 17, fontWeight: "700", letterSpacing: 0.2 },
  currencyBadge: {
    backgroundColor: "rgba(0,200,151,0.2)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(0,200,151,0.35)",
  },
  currencyText: { color: ACCENT, fontSize: 12, fontWeight: "700", letterSpacing: 0.8 },
  amountZone: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "center",
    paddingVertical: 20,
    paddingHorizontal: 24,
    gap: 4,
  },
  amountPrefix: { color: "rgba(255,255,255,0.55)", fontSize: 34, fontWeight: "700", lineHeight: 40, marginBottom: 6 },
  amountPrefixDim: { color: "rgba(255,255,255,0.2)" },
  amountInput: { color: "#FFFFFF", fontSize: 60, fontWeight: "800", letterSpacing: -2, minWidth: 80, textAlign: "left", padding: 0 },
  amountPlaceholder: { color: "rgba(255,255,255,0.18)" },
  datePill: {
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(255,255,255,0.09)",
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    marginBottom: 16,
  },
  datePillText: { color: "rgba(255,255,255,0.65)", fontSize: 13, fontWeight: "500" },
  datePillChevron: { color: "rgba(255,255,255,0.35)", fontSize: 16 },
  dateInputWrapper: {
    marginHorizontal: 24,
    marginBottom: 10,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  dateTextInput: { color: "#FFFFFF", fontSize: 16, fontWeight: "500", textAlign: "center", letterSpacing: 2 },
  detailsZone: { borderTopLeftRadius: 28, borderTopRightRadius: 28, flex: 1 },
  detailsContent: { paddingHorizontal: 20, paddingTop: 24, gap: 0 },
  sectionLabel: { fontSize: 11, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase", marginBottom: 10, marginTop: 18 },
  chipsRow: { marginBottom: 4 },
  chipsContent: { paddingBottom: 4, gap: 8 },
  accountChip: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 22, borderWidth: 1.5 },
  accountChipName: { fontSize: 14, fontWeight: "700" },
  accountChipCurrency: { fontSize: 11, fontWeight: "600" },
  noteCard: { borderRadius: 16, overflow: "hidden", marginTop: 18 },
  noteInputInline: { fontSize: 15, padding: 14, minHeight: 60, textAlignVertical: "top" },
  submitBtn: { borderRadius: 16, paddingVertical: 18, alignItems: "center", marginTop: 24 },
  submitBtnText: { fontSize: 15, fontWeight: "700", letterSpacing: 0.2 },
});
