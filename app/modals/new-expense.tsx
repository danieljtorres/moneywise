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
import { getAllCategories } from "../../src/repositories/categoryRepository";
import { todayISO } from "../../src/utils/helpers";
import { Account, Category } from "../../src/models/types";
import CustomSelect from "../../src/components/CustomSelect";
import DateInput from "../../src/components/DateInput";
import MoneyInput from "../../src/components/MoneyInput";
import ModalHeader from "../../src/components/ModalHeader";
import { useTheme } from "../../src/theme/ThemeContext";
import type { AppColors } from "../../src/theme";

const ACCENT = "#FF6B6B";

function makeStyles(C: AppColors) {
  return StyleSheet.create({
    root: { flex: 1, backgroundColor: C.headerBg },
    scroll: { flex: 1, backgroundColor: C.bg },
    content: { padding: 20, paddingBottom: 48 },
    label: { fontSize: 13, fontWeight: "600", color: C.sub, marginBottom: 6, marginTop: 16 },
    input: { backgroundColor: C.inputBg, borderRadius: 12, padding: 14, fontSize: 16, borderWidth: 1, borderColor: C.inputBorder, color: C.text },
    btn: { backgroundColor: ACCENT, borderRadius: 14, paddingVertical: 16, alignItems: "center", marginTop: 28 },
    btnText: { color: "#fff", fontWeight: "700", fontSize: 16 },
  });
}

export default function NewExpenseModal() {
  const { colors: C } = useTheme();
  const styles = useMemo(() => makeStyles(C), [C]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [fromAccountId, setFromAccountId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState("");
  const [tags, setTags] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getActiveAccounts().then((a) => {
      setAccounts(a);
      if (a.length) setFromAccountId(a[0].id);
    });
    getAllCategories().then((c) => {
      const expenses = c.filter((x) => x.type === "expense");
      setCategories(expenses);
      if (expenses.length) setCategoryId(expenses[0].id);
    });
  }, []);

  const fromAccount = accounts.find((a) => a.id === fromAccountId);

  async function save() {
    if (!fromAccountId || !amount || isNaN(Number(amount))) {
      return;
    }
    setSaving(true);
    try {
      await createTransaction({
        type: "expense",
        date,
        fromAccountId,
        amountFrom: Number(amount),
        currencyFrom: fromAccount?.currency,
        categoryId: categoryId || undefined,
        note: note || undefined,
        tags: tags ? tags.split(",").map((t) => t.trim()) : [],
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
      <ModalHeader title="Nuevo Gasto" />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>

      <Text style={styles.label}>Cuenta origen</Text>
      <CustomSelect
        options={accounts.map((a) => ({ label: `${a.name} (${a.currency})`, value: a.id }))}
        value={fromAccountId}
        onChange={setFromAccountId}
        accentColor="#E53935"
      />

      <Text style={styles.label}>Categoría</Text>
      <CustomSelect
        options={categories.map((c) => ({ label: c.name, value: c.id }))}
        value={categoryId}
        onChange={setCategoryId}
        accentColor="#E53935"
      />

      <Text style={styles.label}>Monto</Text>
      <MoneyInput
        value={amount}
        onChangeValue={setAmount}
        currency={fromAccount?.currency}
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

      <Text style={styles.label}>Tags (separados por coma)</Text>
      <TextInput
        style={styles.input}
        value={tags}
        onChangeText={setTags}
        placeholder="ej: torneo, vacaciones"
      />

      <TouchableOpacity
        style={[styles.btn, saving && { opacity: 0.6 }]}
        onPress={save}
        disabled={saving}
      >
        <Text style={styles.btnText}>Guardar gasto</Text>
      </TouchableOpacity>
      </ScrollView>
    </View>
  );
}


