import { useEffect, useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { router } from "expo-router";
import DateInput from "../../src/components/DateInput";
import MoneyInput from "../../src/components/MoneyInput";
import { createTransaction } from "../../src/repositories/transactionRepository";
import { getActiveAccounts } from "../../src/repositories/accountRepository";
import { todayISO } from "../../src/utils/helpers";
import { Account } from "../../src/models/types";
import { shadow } from "../../src/utils/shadow";
import { useTheme } from "../../src/theme/ThemeContext";
import type { AppColors } from "../../src/theme";

function makeStyles(C: AppColors) {
  return StyleSheet.create({
    root: { flex: 1, backgroundColor: C.bg },
    header: {
      backgroundColor: C.headerBg,
      paddingTop: Platform.OS === "ios" ? 56 : 48,
      paddingBottom: 20,
      paddingHorizontal: 20,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    cancelBtn: { padding: 8 },
    cancelText: { color: "rgba(255,255,255,0.7)", fontSize: 15 },
    title: { color: "#FFF", fontSize: 17, fontWeight: "700" },
    saveBtn: { backgroundColor: C.accent, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 18 },
    saveBtnDisabled: { opacity: 0.55 },
    saveText: { color: "#0A3D2E", fontWeight: "700", fontSize: 14 },
    scroll: { flex: 1 },
    scrollContent: { padding: 16, paddingBottom: 40 },
    section: { backgroundColor: C.card, borderRadius: 16, marginBottom: 14, overflow: "hidden", ...shadow(0.04, 1, 4, 1) },
    sectionTitle: { color: C.sub, fontSize: 11, fontWeight: "700", textTransform: "uppercase", letterSpacing: 1.0, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 12 },
    divider: { height: 1, backgroundColor: C.border, marginHorizontal: 16 },
    inputRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 14, gap: 12 },
    inputLabel: { fontSize: 12, fontWeight: "600", color: C.sub, marginBottom: 5 },
    input: { fontSize: 15, color: C.text, flex: 1 },
    rateRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 16, paddingVertical: 12 },
    rateLabel: { fontSize: 13, color: C.sub },
    rateValue: { fontSize: 15, fontWeight: "700", color: C.orange },
    chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingHorizontal: 16, paddingBottom: 14 },
    chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1.5, borderColor: C.border, backgroundColor: C.bg },
    chipActive: { borderColor: C.accent, backgroundColor: C.accent + "22" },
    chipText: { color: C.sub, fontSize: 13, fontWeight: "600" },
    chipTextActive: { color: C.accent, fontWeight: "700" },
  });
}

export default function NewExchangeModal() {
  const { colors: C } = useTheme();
  const styles = useMemo(() => makeStyles(C), [C]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [fromAccountId, setFromAccountId] = useState("");
  const [toAccountId, setToAccountId] = useState("");
  const [amountFrom, setAmountFrom] = useState("");
  const [amountTo, setAmountTo] = useState("");
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getActiveAccounts().then((a) => {
      setAccounts(a);
      if (a.length >= 2) {
        setFromAccountId(a[0].id);
        setToAccountId(a[1].id);
      }
    });
  }, []);

  const fromAccount = accounts.find((a) => a.id === fromAccountId);
  const toAccount = accounts.find((a) => a.id === toAccountId);

  const exchangeRate =
    amountFrom && amountTo && Number(amountFrom) > 0
      ? (Number(amountTo) / Number(amountFrom)).toFixed(4)
      : "-";

  async function save() {
    if (!fromAccountId || !toAccountId || !amountFrom || !amountTo) {
      return;
    }
    if (fromAccountId === toAccountId) {
      return;
    }
    setSaving(true);
    try {
      await createTransaction({
        type: "exchange",
        date,
        fromAccountId,
        toAccountId,
        amountFrom: Number(amountFrom),
        amountTo: Number(amountTo),
        currencyFrom: fromAccount?.currency,
        currencyTo: toAccount?.currency,
        exchangeRate:
          Number(amountFrom) > 0
            ? Number(amountTo) / Number(amountFrom)
            : undefined,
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

  const canSave = !!fromAccountId && !!toAccountId && !!amountFrom && !!amountTo && fromAccountId !== toAccountId;

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      {/* ── Header ── */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.cancelBtn}>
          <Text style={styles.cancelText}>Cancelar</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Cambio de Divisa</Text>
        <TouchableOpacity
          onPress={save}
          style={[styles.saveBtn, (!canSave || saving) && styles.saveBtnDisabled]}
          disabled={!canSave || saving}
        >
          <Text style={styles.saveText}>{saving ? "Guardando…" : "Guardar"}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

        {/* ── Origen ── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Cuenta origen</Text>
          <View style={styles.chipRow}>
            {accounts.map((a) => {
              const active = a.id === fromAccountId;
              return (
                <TouchableOpacity key={a.id} style={[styles.chip, active && styles.chipActive]} onPress={() => setFromAccountId(a.id)}>
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{a.name} · {a.currency}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <View style={styles.divider} />
          <View style={styles.inputRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.inputLabel}>Monto a cambiar</Text>
              <MoneyInput value={amountFrom} onChangeValue={setAmountFrom} currency={fromAccount?.currency} bgColor="transparent" borderColor="transparent" textColor={C.text} />
            </View>
          </View>
        </View>

        {/* ── Destino ── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Cuenta destino</Text>
          <View style={styles.chipRow}>
            {accounts.map((a) => {
              const active = a.id === toAccountId;
              return (
                <TouchableOpacity key={a.id} style={[styles.chip, active && styles.chipActive]} onPress={() => setToAccountId(a.id)}>
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{a.name} · {a.currency}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <View style={styles.divider} />
          <View style={styles.inputRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.inputLabel}>Monto recibido</Text>
              <MoneyInput value={amountTo} onChangeValue={setAmountTo} currency={toAccount?.currency} bgColor="transparent" borderColor="transparent" textColor={C.text} />
            </View>
          </View>
        </View>

        {/* ── Tasa + Fecha + Nota ── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Detalle</Text>
          {amountFrom && amountTo && Number(amountFrom) > 0 && (
            <>
              <View style={styles.divider} />
              <View style={styles.rateRow}>
                <Text style={styles.rateLabel}>Tasa calculada</Text>
                <Text style={styles.rateValue}>{(Number(amountTo) / Number(amountFrom)).toFixed(4)}</Text>
              </View>
            </>
          )}
          <View style={styles.divider} />
          <View style={styles.inputRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.inputLabel}>Fecha</Text>
              <DateInput value={date} onChange={setDate} bgColor="transparent" borderColor="transparent" textColor={C.text} />
            </View>
          </View>
          <View style={styles.divider} />
          <View style={styles.inputRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.inputLabel}>Nota (opcional)</Text>
              <TextInput style={styles.input} value={note} onChangeText={setNote} placeholder="Cueva, MEP, amigo..." placeholderTextColor={C.sub} />
            </View>
          </View>
        </View>

      </ScrollView>
    </KeyboardAvoidingView>
  );
}


