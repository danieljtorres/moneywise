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
import { todayISO } from "../../src/utils/helpers";
import { Account } from "../../src/models/types";
import { useTheme } from "../../src/theme/ThemeContext";
import type { AppColors } from "../../src/theme";

const ACCENT = "#FF9F43";

function makeStyles(C: AppColors) {
  return StyleSheet.create({
    root: { flex: 1, backgroundColor: C.headerBg },
    scroll: { flex: 1, backgroundColor: C.bg },
    content: { padding: 20, paddingBottom: 48 },
    label: { fontSize: 13, fontWeight: "600", color: C.sub, marginBottom: 6, marginTop: 16 },
    input: { backgroundColor: C.inputBg, borderRadius: 12, padding: 14, fontSize: 16, borderWidth: 1, borderColor: C.inputBorder, color: C.text },
    rateBox: { flexDirection: "row", alignItems: "center", backgroundColor: C.inputBg, borderRadius: 12, padding: 14, marginTop: 16, gap: 8, borderWidth: 1, borderColor: C.inputBorder },
    rateLabel: { fontSize: 14, color: C.orange },
    rateValue: { fontSize: 18, fontWeight: "700", color: C.orange },
    btn: { backgroundColor: ACCENT, borderRadius: 14, paddingVertical: 16, alignItems: "center", marginTop: 28 },
    btnText: { color: "#fff", fontWeight: "700", fontSize: 16 },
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

  return (
    <View style={styles.root}>
      <ModalHeader title="Cambio de Divisa" />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>

      <Text style={styles.label}>Cuenta origen</Text>
      <CustomSelect
        options={accounts.map((a) => ({ label: `${a.name} (${a.currency})`, value: a.id }))}
        value={fromAccountId}
        onChange={setFromAccountId}
        accentColor="#FB8C00"
      />

      <Text style={styles.label}>Monto origen</Text>
      <MoneyInput
        value={amountFrom}
        onChangeValue={setAmountFrom}
        currency={fromAccount?.currency}
        bgColor={C.inputBg}
        borderColor={C.inputBorder}
        textColor={C.text}
      />

      <Text style={styles.label}>Cuenta destino</Text>
      <CustomSelect
        options={accounts.map((a) => ({ label: `${a.name} (${a.currency})`, value: a.id }))}
        value={toAccountId}
        onChange={setToAccountId}
        accentColor="#FB8C00"
      />

      <Text style={styles.label}>Monto recibido</Text>
      <MoneyInput
        value={amountTo}
        onChangeValue={setAmountTo}
        currency={toAccount?.currency}
        bgColor={C.inputBg}
        borderColor={C.inputBorder}
        textColor={C.text}
      />

      <View style={styles.rateBox}>
        <Text style={styles.rateLabel}>Tasa calculada:</Text>
        <Text style={styles.rateValue}>{exchangeRate}</Text>
      </View>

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
        placeholder="Cueva, MEP, amigo..."
        placeholderTextColor={C.sub}
      />

      <TouchableOpacity
        style={[styles.btn, saving && { opacity: 0.6 }]}
        onPress={save}
        disabled={saving}
      >
        <Text style={styles.btnText}>Guardar cambio</Text>
      </TouchableOpacity>
      </ScrollView>
    </View>
  );
}


