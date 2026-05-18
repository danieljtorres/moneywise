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
import { createGoal } from "../../src/repositories/goalRepository";
import type { GoalType, Currency } from "../../src/models/types";
import { getActiveHolders, type Holder } from "../../src/repositories/holderRepository";
import { useTheme } from "../../src/theme/ThemeContext";
import type { AppColors } from "../../src/theme";
import { shadow } from "../../src/utils/shadow";
import DateInput from "../../src/components/DateInput";
import MoneyInput from "../../src/components/MoneyInput";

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
    title: { color: "#FFF", fontSize: 17, fontWeight: "700" },
    saveBtn: { backgroundColor: C.accent, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 18 },
    saveText: { color: "#0A3D2E", fontWeight: "700", fontSize: 14 },
    scroll: { padding: 16 },
    card: { backgroundColor: C.card, borderRadius: 16, marginBottom: 14, overflow: "hidden", ...shadow(0.05, 2, 6, 1) },
    field: { paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: C.border },
    fieldLabel: { color: C.sub, fontSize: 11, fontWeight: "700", marginTop: 12, marginBottom: 4, textTransform: "uppercase", letterSpacing: 1.0 },
    input: { fontSize: 15, color: C.text, paddingVertical: 12 },
    textarea: { minHeight: 72, textAlignVertical: "top" },
    segRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingBottom: 14 },
    seg: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: C.bg, borderWidth: 1, borderColor: C.border },
    segActive: { backgroundColor: C.accent + "22", borderColor: C.accent },
    segText: { color: C.sub, fontSize: 13, fontWeight: "500" },
    segTextActive: { color: C.accent, fontWeight: "700" },
    typeRow: { flexDirection: "row", gap: 8, paddingBottom: 14 },
    typeItem: { width: 80, alignItems: "center", paddingVertical: 12, borderRadius: 14, borderWidth: 1.5, borderColor: C.border, backgroundColor: C.bg },
    typeIcon: { fontSize: 24, marginBottom: 4 },
    typeLabel: { fontSize: 11, fontWeight: "600", color: C.sub, textAlign: "center" },
    colorRow: { flexDirection: "row", flexWrap: "wrap", gap: 10, paddingTop: 4, paddingBottom: 14 },
    colorDot: { width: 32, height: 32, borderRadius: 16 },
    colorDotActive: { borderWidth: 3, borderColor: "#FFF", ...shadow(0.3, 2, 4, 4) },
  });
}

type PickerItem<T extends string> = { label: string; value: T; icon?: string };

const GOAL_TYPES: PickerItem<GoalType>[] = [
  { label: "Compra", value: "compra", icon: "🛍️" },
  { label: "Viaje", value: "viaje", icon: "✈️" },
  { label: "Casa", value: "casa", icon: "🏠" },
  { label: "Auto", value: "auto", icon: "🚗" },
  { label: "Emergencia", value: "emergencia", icon: "🆘" },
  { label: "Inversión", value: "inversion", icon: "📈" },
  { label: "Educación", value: "educacion", icon: "📚" },
  { label: "Otro", value: "otro", icon: "🎯" },
];

const GOAL_COLORS = [
  "#00C897", "#3B82F6", "#8B5CF6", "#F59E0B",
  "#EF4444", "#EC4899", "#14B8A6", "#F97316",
];

function Field({ label, children, s }: { label: string; children: React.ReactNode; s: ReturnType<typeof makeStyles> }) {
  return (
    <View style={s.field}>
      <Text style={s.fieldLabel}>{label}</Text>
      {children}
    </View>
  );
}

export default function NewGoalModal() {
  const router = useRouter();
  const { colors: C } = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);

  const [name, setName] = useState("");
  const [type, setType] = useState<GoalType>("compra");
  const [owner, setOwner] = useState("Daniel");
  const [holders, setHolders] = useState<Holder[]>([]);
  const [currency, setCurrency] = useState<Currency>("ARS");
  const [targetAmount, setTargetAmount] = useState("");
  const [deadline, setDeadline] = useState("");
  const [color, setColor] = useState(GOAL_COLORS[0]);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getActiveHolders().then((list) => {
      setHolders(list);
      if (list.length) setOwner(list[0].name);
    });
  }, []);

  const selectedTypeIcon = GOAL_TYPES.find((t) => t.value === type)?.icon ?? "🎯";

  const handleSave = async () => {
    if (!name.trim()) return Alert.alert("Error", "El nombre es requerido");
    const amount = parseFloat(targetAmount.replace(",", "."));
    if (isNaN(amount) || amount <= 0) return Alert.alert("Error", "El monto objetivo debe ser mayor a 0");

    setSaving(true);
    try {
      await createGoal({
        name: name.trim(),
        type,
        status: "in_progress",
        owner,
        currency,
        targetAmount: amount,
        currentAmount: 0,
        deadline: deadline || undefined,
        icon: selectedTypeIcon,
        color,
        notes: notes.trim() || undefined,
      });
      router.back();
    } catch (e: any) {
      Alert.alert("Error", e?.message ?? "No se pudo guardar");
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: C.bg }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} style={s.cancelBtn}>
          <Text style={s.cancelText}>Cancelar</Text>
        </TouchableOpacity>
        <Text style={s.title}>Nuevo Objetivo</Text>
        <TouchableOpacity
          onPress={handleSave}
          style={[s.saveBtn, saving && { opacity: 0.6 }]}
          disabled={saving}
        >
          <Text style={s.saveText}>Guardar</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        {/* Type picker */}
        <View style={s.card}>
          <Field label="Tipo de objetivo" s={s}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={s.typeRow}>
                {GOAL_TYPES.map((t) => (
                  <TouchableOpacity
                    key={t.value}
                    style={[s.typeItem, type === t.value && { borderColor: color, backgroundColor: color + "15" }]}
                    onPress={() => setType(t.value)}
                  >
                    <Text style={s.typeIcon}>{t.icon}</Text>
                    <Text style={[s.typeLabel, type === t.value && { color }]}>{t.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </Field>
        </View>

        <View style={s.card}>
          <Field label="Nombre del objetivo" s={s}>
            <TextInput
              style={s.input}
              placeholder="Ej: iPhone 15, Viaje a Brasil, Fondo de emergencia..."
              placeholderTextColor={C.sub}
              value={name}
              onChangeText={setName}
            />
          </Field>

          <Field label="Propietario" s={s}>
            <View style={s.segRow}>
              {holders.map((h) => (
                <TouchableOpacity
                  key={h.id}
                  style={[s.seg, owner === h.name && s.segActive]}
                  onPress={() => setOwner(h.name)}
                >
                  <Text style={[s.segText, owner === h.name && s.segTextActive]}>{h.name}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </Field>

          <Field label="Moneda" s={s}>
            <View style={s.segRow}>
              {(["ARS", "USD"] as Currency[]).map((c) => (
                <TouchableOpacity
                  key={c}
                  style={[s.seg, currency === c && s.segActive]}
                  onPress={() => setCurrency(c)}
                >
                  <Text style={[s.segText, currency === c && s.segTextActive]}>{c}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </Field>
        </View>

        <View style={s.card}>
          <Field label="Monto objetivo" s={s}>
            <MoneyInput
              value={targetAmount}
              onChangeValue={setTargetAmount}
              currency={currency}
              bgColor="transparent"
              borderColor="transparent"
              textColor={C.text}
            />
          </Field>

          <Field label="Fecha límite (opcional)" s={s}>
            <DateInput
              value={deadline}
              onChange={setDeadline}
              bgColor="transparent"
              borderColor="transparent"
              textColor={C.text}
            />
          </Field>
        </View>

        <View style={s.card}>
          <Field label="Color" s={s}>
            <View style={s.colorRow}>
              {GOAL_COLORS.map((c) => (
                <TouchableOpacity
                  key={c}
                  style={[
                    s.colorDot,
                    { backgroundColor: c },
                    color === c && s.colorDotActive,
                  ]}
                  onPress={() => setColor(c)}
                />
              ))}
            </View>
          </Field>

          <Field label="Notas (opcional)" s={s}>
            <TextInput
              style={[s.input, s.textarea]}
              placeholder="Descripción o info adicional..."
              placeholderTextColor={C.sub}
              multiline
              numberOfLines={3}
              value={notes}
              onChangeText={setNotes}
            />
          </Field>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}


