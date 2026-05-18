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
import { createTransaction } from "../../src/repositories/transactionRepository";
import { getActiveAccounts } from "../../src/repositories/accountRepository";
import { calculateBalance } from "../../src/services/balanceService";
import { todayISO, formatAmount } from "../../src/utils/helpers";
import { Account } from "../../src/models/types";
import DateInput from "../../src/components/DateInput";
import MoneyInput from "../../src/components/MoneyInput";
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
    infoRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 16, paddingVertical: 12 },
    infoLabel: { fontSize: 13, color: C.sub },
    infoValue: { fontSize: 15, fontWeight: "700", color: C.text },
    diffPos: { color: "#00C897", fontWeight: "700", fontSize: 15 },
    diffNeg: { color: C.red, fontWeight: "700", fontSize: 15 },
    chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingHorizontal: 16, paddingBottom: 14 },
    chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1.5, borderColor: C.border, backgroundColor: C.bg },
    chipActive: { borderColor: C.accent, backgroundColor: C.accent + "22" },
    chipText: { color: C.sub, fontSize: 13, fontWeight: "600" },
    chipTextActive: { color: C.accent, fontWeight: "700" },
  });
}

export default function NewAdjustmentModal() {
  const { colors: C } = useTheme();
  const styles = useMemo(() => makeStyles(C), [C]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [toAccountId, setToAccountId] = useState("");
  const [calculatedBalance, setCalculatedBalance] = useState<number | null>(null);
  const [realBalance, setRealBalance] = useState("");
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getActiveAccounts().then((a) => {
      setAccounts(a);
      if (a.length) setToAccountId(a[0].id);
    });
  }, []);

  useEffect(() => {
    if (!toAccountId) return;
    const account = accounts.find((a) => a.id === toAccountId);
    if (!account) return;
    calculateBalance(account).then(setCalculatedBalance).catch(console.error);
  }, [toAccountId, accounts]);

  const toAccount = accounts.find((a) => a.id === toAccountId);
  const diff =
    calculatedBalance !== null && realBalance
      ? Number(realBalance) - calculatedBalance
      : null;

  async function save() {
    if (!toAccountId || !realBalance || diff === null) {
      return;
    }
    setSaving(true);
    try {
      await createTransaction({
        type: "balance_adjustment",
        date,
        toAccountId,
        amountTo: diff,
        currencyTo: toAccount?.currency,
        note: note || "Ajuste de saldo",
        tags: [],
      });
      router.dismissAll();
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  }

  const canSave = !!toAccountId && !!realBalance && diff !== null;

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      {/* ── Header ── */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.cancelBtn}>
          <Text style={styles.cancelText}>Cancelar</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Ajuste de Saldo</Text>
        <TouchableOpacity
          onPress={save}
          style={[styles.saveBtn, (!canSave || saving) && styles.saveBtnDisabled]}
          disabled={!canSave || saving}
        >
          <Text style={styles.saveText}>{saving ? "Guardando…" : "Guardar"}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

        {/* ── Cuenta ── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Cuenta</Text>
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
        </View>

        {/* ── Saldo actual ── */}
        {calculatedBalance !== null && (
          <View style={styles.section}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Saldo calculado</Text>
              <Text style={styles.infoValue}>{formatAmount(calculatedBalance, toAccount?.currency ?? "")}</Text>
            </View>
            {diff !== null && (
              <>
                <View style={styles.divider} />
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Diferencia</Text>
                  <Text style={diff >= 0 ? styles.diffPos : styles.diffNeg}>{diff >= 0 ? "+" : ""}{formatAmount(diff, toAccount?.currency ?? "")}</Text>
                </View>
              </>
            )}
          </View>
        )}

        {/* ── Saldo real + Detalle ── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Corrección</Text>
          <View style={styles.divider} />
          <View style={styles.inputRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.inputLabel}>Saldo real</Text>
              <MoneyInput
                value={realBalance}
                onChangeValue={setRealBalance}
                currency={toAccount?.currency}
                bgColor="transparent"
                borderColor="transparent"
                textColor={C.text}
              />
            </View>
          </View>
          <View style={styles.divider} />
          <View style={styles.inputRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.inputLabel}>Fecha</Text>
              <DateInput
                value={date}
                onChange={setDate}
                bgColor="transparent"
                borderColor="transparent"
                textColor={C.text}
              />
            </View>
          </View>
          <View style={styles.divider} />
          <View style={styles.inputRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.inputLabel}>Motivo (opcional)</Text>
              <TextInput
                style={styles.input}
                value={note}
                onChangeText={setNote}
                placeholder="Gasto no registrado, error, etc."
                placeholderTextColor={C.sub}
              />
            </View>
          </View>
        </View>

      </ScrollView>
    </KeyboardAvoidingView>
  );
}

