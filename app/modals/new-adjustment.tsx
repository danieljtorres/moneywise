import { useEffect, useMemo, useState } from "react";
import {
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
import CustomSelect from "../../src/components/CustomSelect";
import ModalHeader from "../../src/components/ModalHeader";
import { useTheme } from "../../src/theme/ThemeContext";
import type { AppColors } from "../../src/theme";

const ACCENT = "#9B59B6";

function makeStyles(C: AppColors) {
  return StyleSheet.create({
    root: { flex: 1, backgroundColor: C.headerBg },
    scroll: { flex: 1, backgroundColor: C.bg },
    content: { padding: 20, paddingBottom: 48 },
    label: { fontSize: 13, fontWeight: "600", color: C.sub, marginBottom: 6, marginTop: 16 },
    input: { backgroundColor: C.inputBg, borderRadius: 12, padding: 14, fontSize: 16, borderWidth: 1, borderColor: C.inputBorder, color: C.text },
    infoBox: {
      flexDirection: "row", justifyContent: "space-between", alignItems: "center",
      backgroundColor: C.accentDim, borderRadius: 12, padding: 14, marginTop: 16,
    },
    infoLabel: { fontSize: 14, color: C.sub },
    infoValue: { fontSize: 18, fontWeight: "700", color: C.text },
    diffBox: {
      flexDirection: "row", justifyContent: "space-between", alignItems: "center",
      borderRadius: 12, padding: 14, marginTop: 8,
    },
    btn: { backgroundColor: ACCENT, borderRadius: 14, paddingVertical: 16, alignItems: "center", marginTop: 28 },
    btnText: { color: "#fff", fontWeight: "700", fontSize: 16 },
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

  return (
    <View style={styles.root}>
      <ModalHeader title="Ajuste de Saldo" />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>

      <Text style={styles.label}>Cuenta</Text>
      <CustomSelect
        options={accounts.map((a) => ({ label: `${a.name} (${a.currency})`, value: a.id }))}
        value={toAccountId}
        onChange={setToAccountId}
        accentColor={ACCENT}
      />

      {calculatedBalance !== null && (
        <View style={styles.infoBox}>
          <Text style={styles.infoLabel}>Saldo calculado:</Text>
          <Text style={styles.infoValue}>
            {formatAmount(calculatedBalance, toAccount?.currency ?? "")}
          </Text>
        </View>
      )}

      <Text style={styles.label}>Saldo real</Text>
      <MoneyInput
        value={realBalance}
        onChangeValue={setRealBalance}
        currency={toAccount?.currency}
        bgColor={C.inputBg}
        borderColor={C.inputBorder}
        textColor={C.text}
      />

      {diff !== null && (
        <View style={[styles.diffBox, { backgroundColor: diff >= 0 ? "#E8F5E922" : "#FFEBEE22", borderWidth: 1, borderColor: diff >= 0 ? "#43A04766" : "#E5393566" }]}>
          <Text style={styles.infoLabel}>Diferencia:</Text>
          <Text style={[styles.infoValue, { color: diff >= 0 ? "#43A047" : "#E53935" }]}>
            {diff >= 0 ? "+" : ""}{formatAmount(diff, toAccount?.currency ?? "")}
          </Text>
        </View>
      )}

      <Text style={styles.label}>Fecha</Text>
      <DateInput
        value={date}
        onChange={setDate}
        bgColor={C.inputBg}
        borderColor={C.inputBorder}
        textColor={C.text}
      />

      <Text style={styles.label}>Motivo</Text>
      <TextInput
        style={styles.input}
        value={note}
        onChangeText={setNote}
        placeholder="Gasto no registrado, error, etc."
        placeholderTextColor={C.sub}
      />

      <TouchableOpacity
        style={[styles.btn, saving && { opacity: 0.6 }]}
        onPress={save}
        disabled={saving}
      >
        <Text style={styles.btnText}>Guardar ajuste</Text>
      </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

