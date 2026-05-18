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
import CustomSelect from "../../src/components/CustomSelect";
import DateInput from "../../src/components/DateInput";
import MoneyInput from "../../src/components/MoneyInput";
import ModalHeader from "../../src/components/ModalHeader";
import { createTransaction } from "../../src/repositories/transactionRepository";
import { getActiveAccounts } from "../../src/repositories/accountRepository";
import { getActiveSources } from "../../src/repositories/incomeSourceRepository";
import { todayISO } from "../../src/utils/helpers";
import { Account, IncomeSource } from "../../src/models/types";
import { useTheme } from "../../src/theme/ThemeContext";
import type { AppColors } from "../../src/theme";

const ACCENT = "#00C897";

function makeStyles(C: AppColors) {
  return StyleSheet.create({
    root: { flex: 1, backgroundColor: C.headerBg },
    scroll: { flex: 1, backgroundColor: C.bg },
    content: { padding: 20, paddingBottom: 48 },
    label: { fontSize: 13, fontWeight: "600", color: C.sub, marginBottom: 6, marginTop: 16 },
    input: { backgroundColor: C.inputBg, borderRadius: 12, padding: 14, fontSize: 16, borderWidth: 1, borderColor: C.inputBorder, color: C.text },
    btn: { backgroundColor: ACCENT, borderRadius: 14, paddingVertical: 16, alignItems: "center", marginTop: 28 },
    btnText: { color: "#0A3D2E", fontWeight: "700", fontSize: 16 },
  });
}

export default function NewIncomeModal() {
  const { colors: C } = useTheme();
  const styles = useMemo(() => makeStyles(C), [C]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [sources, setSources] = useState<IncomeSource[]>([]);
  const [toAccountId, setToAccountId] = useState("");
  const [sourceId, setSourceId] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getActiveAccounts().then((a) => {
      setAccounts(a);
      if (a.length) setToAccountId(a[0].id);
    });
    getActiveSources().then((s) => {
      setSources(s);
      if (s.length) setSourceId(s[0].id);
    });
  }, []);

  const toAccount = accounts.find((a) => a.id === toAccountId);

  async function save() {
    if (!toAccountId || !amount || isNaN(Number(amount))) {
      return;
    }
    setSaving(true);
    try {
      await createTransaction({
        type: "income",
        date,
        toAccountId,
        amountTo: Number(amount),
        currencyTo: toAccount?.currency,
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
    <View style={styles.root}>
      <ModalHeader title="Nuevo Ingreso" />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>

      <Text style={styles.label}>Fuente</Text>
      <CustomSelect
        options={sources.map((s) => ({ label: s.name, value: s.id }))}
        value={sourceId}
        onChange={setSourceId}
        accentColor="#43A047"
      />

      <Text style={styles.label}>Cuenta destino</Text>
      <CustomSelect
        options={accounts.map((a) => ({ label: `${a.name} (${a.currency})`, value: a.id }))}
        value={toAccountId}
        onChange={setToAccountId}
        accentColor="#43A047"
      />

      <Text style={styles.label}>Monto</Text>
      <MoneyInput
        value={amount}
        onChangeValue={setAmount}
        currency={toAccount?.currency}
        bgColor={C.inputBg}
        borderColor={C.inputBorder}
        textColor={C.text}
      />

      <Text style={styles.label}>Fecha</Text>
      <DateInput
        value={date}
        onChange={setDate}
        bgColor={C.inputBg}
        borderColor={C.inputBorder}
        textColor={C.text}
      />

      <Text style={styles.label}>Nota</Text>
      <TextInput
        style={styles.input}
        value={note}
        onChangeText={setNote}
        placeholder="Opcional"
      />

      <TouchableOpacity
        style={[styles.btn, saving && { opacity: 0.6 }]}
        onPress={save}
        disabled={saving}
      >
        <Text style={styles.btnText}>Guardar ingreso</Text>
      </TouchableOpacity>
      </ScrollView>
    </View>
  );
}


