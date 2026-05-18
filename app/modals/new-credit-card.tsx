import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import { createDebt } from "../../src/repositories/debtRepository";
import type { Currency } from "../../src/models/types";
import { getActiveHolders, type Holder } from "../../src/repositories/holderRepository";
import { useTheme } from "../../src/theme/ThemeContext";
import type { AppColors } from "../../src/theme";
import { shadow } from "../../src/utils/shadow";
import MoneyInput from "../../src/components/MoneyInput";

// ── Tipos de red ──────────────────────────────────────────────────────────────
type CardNetwork = "Visa" | "Mastercard" | "Amex" | "Cabal" | "Naranja" | "Otra";

const NETWORKS: { label: string; value: CardNetwork }[] = [
  { label: "Visa",       value: "Visa"       },
  { label: "Mastercard", value: "Mastercard" },
  { label: "Amex",       value: "Amex"       },
  { label: "Cabal",      value: "Cabal"      },
  { label: "Naranja",    value: "Naranja"    },
  { label: "Otra",       value: "Otra"       },
];

// ── Estilos ───────────────────────────────────────────────────────────────────
function makeStyles(C: AppColors) {
  return StyleSheet.create({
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
    title: { color: "#FFF", fontSize: 18, fontWeight: "700" },
    saveBtn: {
      backgroundColor: C.accent,
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 18,
    },
    saveText: { color: "#0A3D2E", fontWeight: "700", fontSize: 14 },

    scroll: { padding: 16 },
    card: {
      backgroundColor: C.card,
      borderRadius: 16,
      padding: 18,
      marginBottom: 14,
      ...shadow(0.05, 2, 6, 1),
    },
    sectionTitle: {
      color: C.sub,
      fontSize: 11,
      fontWeight: "700",
      textTransform: "uppercase",
      letterSpacing: 1,
      marginBottom: 14,
    },
    field: { marginBottom: 16 },
    fieldLabel: {
      color: C.sub,
      fontSize: 12,
      fontWeight: "600",
      marginBottom: 6,
      textTransform: "uppercase",
      letterSpacing: 0.5,
    },
    input: {
      backgroundColor: C.inputBg,
      borderWidth: 1,
      borderColor: C.border,
      borderRadius: 10,
      paddingHorizontal: 14,
      paddingVertical: 12,
      fontSize: 15,
      color: C.text,
    },
    textarea: { height: 72, textAlignVertical: "top" },
    row: { flexDirection: "row", gap: 12 },
    halfField: { flex: 1 },

    // Segment picker
    segScroll: { marginBottom: 0 },
    segRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    seg: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 20,
      backgroundColor: C.bg,
      borderWidth: 1,
      borderColor: C.border,
    },
    segActive: { backgroundColor: C.accent + "22", borderColor: C.accent },
    segText: { color: C.sub, fontSize: 13, fontWeight: "500" },
    segTextActive: { color: C.accent, fontWeight: "700" },

    // Network pills (larger)
    netRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    netPill: {
      paddingHorizontal: 18,
      paddingVertical: 10,
      borderRadius: 24,
      backgroundColor: C.bg,
      borderWidth: 1.5,
      borderColor: C.border,
    },
    netPillActive: { backgroundColor: C.accent + "18", borderColor: C.accent },
    netText: { color: C.sub, fontSize: 14, fontWeight: "600" },
    netTextActive: { color: C.accent, fontWeight: "700" },

    hint: { color: C.sub, fontSize: 11, marginTop: 4, opacity: 0.7 },
  });
}

// ── Sub-componentes ───────────────────────────────────────────────────────────
function SegmentPicker<T extends string>({
  items,
  value,
  onChange,
  s,
}: {
  items: { label: string; value: T }[];
  value: T;
  onChange: (v: T) => void;
  s: ReturnType<typeof makeStyles>;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.segScroll}>
      <View style={s.segRow}>
        {items.map((item) => (
          <TouchableOpacity
            key={item.value}
            style={[s.seg, value === item.value && s.segActive]}
            onPress={() => onChange(item.value)}
          >
            <Text style={[s.segText, value === item.value && s.segTextActive]}>
              {item.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
}

function Field({
  label,
  children,
  s,
}: {
  label: string;
  children: React.ReactNode;
  s: ReturnType<typeof makeStyles>;
}) {
  return (
    <View style={s.field}>
      <Text style={s.fieldLabel}>{label}</Text>
      {children}
    </View>
  );
}

// ── Modal principal ───────────────────────────────────────────────────────────
export default function NewCreditCardModal() {
  const router = useRouter();
  const { colors: C } = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);

  const [name, setName]               = useState("");
  const [network, setNetwork]         = useState<CardNetwork>("Visa");
  const [bank, setBank]               = useState("");
  const [owner, setOwner]             = useState("Daniel");
  const [holders, setHolders]         = useState<Holder[]>([]);
  const [currency, setCurrency]       = useState<Currency>("ARS");
  const [creditLimit, setCreditLimit] = useState("");
  const [closingDay, setClosingDay]   = useState("");
  const [dueDay, setDueDay]           = useState("");
  const [tna, setTna]                 = useState("");
  const [notes, setNotes]             = useState("");
  const [saving, setSaving]           = useState(false);

  useEffect(() => {
    getActiveHolders().then((list) => {
      setHolders(list);
      if (list.length) setOwner(list[0].name);
    });
  }, []);

  // Auto-completar nombre si está vacío al cambiar red o banco
  const autoName = `${network}${bank.trim() ? ` ${bank.trim()}` : ""}`;

  const handleSave = async () => {
    const displayName = name.trim() || autoName;
    if (!displayName) return Alert.alert("Error", "El nombre es requerido");

    const closingDayNum = parseInt(closingDay);
    const dueDayNum     = parseInt(dueDay);
    if (!closingDay || isNaN(closingDayNum) || closingDayNum < 1 || closingDayNum > 31)
      return Alert.alert("Error", "El día de cierre debe ser entre 1 y 31");
    if (!dueDay || isNaN(dueDayNum) || dueDayNum < 1 || dueDayNum > 31)
      return Alert.alert("Error", "El día de vencimiento debe ser entre 1 y 31");

    const limitAmount   = creditLimit ? parseFloat(creditLimit.replace(",", ".")) : 0;
    const tnaRate       = tna ? parseFloat(tna.replace(",", ".")) : undefined;

    setSaving(true);
    try {
      await createDebt({
        name: displayName,
        type: "credit_card_statement",
        status: "active",
        owner,
        currency,
        originalAmount: limitAmount,
        currentBalance: 0,
        interestRate: tnaRate,
        installmentsPaid: 0,
        startDate: new Date().toISOString().slice(0, 10),
        lender: bank.trim() || undefined,
        notes: notes.trim() || undefined,
        closingDay: closingDayNum,
        dueDay: dueDayNum,
      });
      router.back();
    } catch (e: any) {
      Alert.alert("Error", e?.message ?? "No se pudo guardar la tarjeta");
    } finally {
      setSaving(false);
    }
  };

  const holderItems = holders.map((h) => ({ label: h.name, value: h.name }));

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: C.bg }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} style={s.cancelBtn}>
          <Text style={s.cancelText}>Cancelar</Text>
        </TouchableOpacity>
        <Text style={s.title}>Nueva Tarjeta</Text>
        <TouchableOpacity
          onPress={handleSave}
          style={[s.saveBtn, saving && { opacity: 0.6 }]}
          disabled={saving}
        >
          <Text style={s.saveText}>Guardar</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={s.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* ── Red de tarjeta ── */}
        <View style={s.card}>
          <Text style={s.sectionTitle}>Red de tarjeta</Text>
          <View style={s.netRow}>
            {NETWORKS.map((item) => (
              <TouchableOpacity
                key={item.value}
                style={[s.netPill, network === item.value && s.netPillActive]}
                onPress={() => setNetwork(item.value)}
              >
                <Text style={[s.netText, network === item.value && s.netTextActive]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* ── Datos principales ── */}
        <View style={s.card}>
          <Text style={s.sectionTitle}>Datos de la tarjeta</Text>

          <Field label="Nombre" s={s}>
            <TextInput
              style={s.input}
              placeholder={autoName}
              placeholderTextColor={C.sub}
              value={name}
              onChangeText={setName}
              returnKeyType="next"
            />
          </Field>

          <Field label="Banco / Emisor" s={s}>
            <TextInput
              style={s.input}
              placeholder="Ej: Santander, Galicia, ICBC…"
              placeholderTextColor={C.sub}
              value={bank}
              onChangeText={setBank}
              returnKeyType="next"
            />
          </Field>

          {holderItems.length > 0 && (
            <Field label="Titular" s={s}>
              <SegmentPicker
                items={holderItems}
                value={owner}
                onChange={setOwner}
                s={s}
              />
            </Field>
          )}

          <Field label="Moneda" s={s}>
            <SegmentPicker
              items={[
                { label: "ARS $", value: "ARS" as Currency },
                { label: "USD $", value: "USD" as Currency },
              ]}
              value={currency}
              onChange={setCurrency}
              s={s}
            />
          </Field>

          <Field label="Límite de crédito (opcional)" s={s}>
            <MoneyInput
              value={creditLimit}
              onChangeText={setCreditLimit}
              currency={currency}
              placeholder="0"
            />
            <Text style={s.hint}>Dejá vacío si no querés registrar el límite</Text>
          </Field>
        </View>

        {/* ── Fechas de facturación ── */}
        <View style={s.card}>
          <Text style={s.sectionTitle}>Fechas de facturación</Text>

          <View style={s.row}>
            <View style={s.halfField}>
              <Field label="Día de cierre" s={s}>
                <TextInput
                  style={s.input}
                  placeholder="21"
                  placeholderTextColor={C.sub}
                  value={closingDay}
                  onChangeText={(t) => setClosingDay(t.replace(/[^0-9]/g, ""))}
                  keyboardType="number-pad"
                  maxLength={2}
                  returnKeyType="next"
                />
              </Field>
            </View>
            <View style={s.halfField}>
              <Field label="Día de vencimiento" s={s}>
                <TextInput
                  style={s.input}
                  placeholder="5"
                  placeholderTextColor={C.sub}
                  value={dueDay}
                  onChangeText={(t) => setDueDay(t.replace(/[^0-9]/g, ""))}
                  keyboardType="number-pad"
                  maxLength={2}
                  returnKeyType="done"
                />
              </Field>
            </View>
          </View>
        </View>

        {/* ── Interés y notas ── */}
        <View style={s.card}>
          <Text style={s.sectionTitle}>Interés y notas</Text>

          <Field label="TNA % (opcional)" s={s}>
            <TextInput
              style={s.input}
              placeholder="Ej: 86.51"
              placeholderTextColor={C.sub}
              value={tna}
              onChangeText={(t) => setTna(t.replace(",", "."))}
              keyboardType="decimal-pad"
              returnKeyType="next"
            />
          </Field>

          <Field label="Notas (opcional)" s={s}>
            <TextInput
              style={[s.input, s.textarea]}
              placeholder="Observaciones sobre la tarjeta…"
              placeholderTextColor={C.sub}
              value={notes}
              onChangeText={setNotes}
              multiline
              returnKeyType="done"
            />
          </Field>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
