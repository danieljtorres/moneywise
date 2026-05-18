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
import type { DebtType, Currency } from "../../src/models/types";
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
    row: { flexDirection: "row" },
    segScroll: { paddingBottom: 14 },
    segRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingBottom: 14 },
    seg: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: C.bg, borderWidth: 1, borderColor: C.border },
    segActive: { backgroundColor: C.accent + "22", borderColor: C.accent },
    segText: { color: C.sub, fontSize: 13, fontWeight: "500" },
    segTextActive: { color: C.accent, fontWeight: "700" },
  });
}

type PickerItem<T extends string> = { label: string; value: T };

const DEBT_TYPES: PickerItem<DebtType>[] = [
  { label: "Préstamo personal", value: "personal_loan" },
  { label: "Plan de cuotas", value: "installment_plan" },
  { label: "Hipoteca", value: "mortgage" },
  { label: "Préstamo auto", value: "car_loan" },
  { label: "MercadoPago Cuotas", value: "mp_loan" },
  { label: "Deuda familiar", value: "family_loan" },
  { label: "Resumen tarjeta", value: "credit_card_statement" },
  { label: "Otra", value: "other" },
];

function SegmentPicker<T extends string>({
  items,
  value,
  onChange,
  s,
}: {
  items: PickerItem<T>[];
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

export default function NewDebtModal() {
  const router = useRouter();
  const { colors: C } = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);
  const [name, setName] = useState("");
  const [type, setType] = useState<DebtType>("installment_plan");
  const [owner, setOwner] = useState("Daniel");
  const [holders, setHolders] = useState<Holder[]>([]);
  const [currency, setCurrency] = useState<Currency>("ARS");
  const [originalAmount, setOriginalAmount] = useState("");
  const [interestRate, setInterestRate] = useState("");
  const [installmentsTotal, setInstallmentsTotal] = useState("");
  const [installmentAmount, setInstallmentAmount] = useState("");
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState("");
  const [nextDueDate, setNextDueDate] = useState("");
  const [lender, setLender] = useState("");
  const [notes, setNotes] = useState("");
  const [closingDay, setClosingDay] = useState("");
  const [dueDay, setDueDay] = useState("");
  const [saving, setSaving] = useState(false);

  const isCreditCard = type === "credit_card_statement";

  useEffect(() => {
    getActiveHolders().then((list) => {
      setHolders(list);
      if (list.length) setOwner(list[0].name);
    });
  }, []);

  const handleSave = async () => {
    if (!name.trim()) return Alert.alert("Error", "El nombre es requerido");
    const amount = parseFloat(originalAmount.replace(",", "."));
    if (!isCreditCard && (isNaN(amount) || amount <= 0)) return Alert.alert("Error", "El monto debe ser mayor a 0");

    setSaving(true);
    try {
      await createDebt({
        name: name.trim(),
        type,
        status: "active",
        owner,
        currency,
        originalAmount: isCreditCard ? (isNaN(amount) ? 0 : amount) : amount,
        currentBalance: isCreditCard ? (isNaN(amount) ? 0 : amount) : amount,
        interestRate: interestRate ? parseFloat(interestRate.replace(",", ".")) : undefined,
        installmentsTotal: installmentsTotal ? parseInt(installmentsTotal) : undefined,
        installmentsPaid: 0,
        installmentAmount: installmentAmount
          ? parseFloat(installmentAmount.replace(",", "."))
          : undefined,
        startDate,
        endDate: isCreditCard ? undefined : (endDate || undefined),
        nextDueDate: isCreditCard ? undefined : (nextDueDate || undefined),
        lender: lender.trim() || undefined,
        notes: notes.trim() || undefined,
        closingDay: closingDay ? parseInt(closingDay) : undefined,
        dueDay: dueDay ? parseInt(dueDay) : undefined,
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
        <Text style={s.title}>Nueva Deuda</Text>
        <TouchableOpacity
          onPress={handleSave}
          style={[s.saveBtn, saving && { opacity: 0.6 }]}
          disabled={saving}
        >
          <Text style={s.saveText}>Guardar</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        <View style={s.card}>
          <Field label="Nombre / descripción" s={s}>
            <TextInput
              style={s.input}
              placeholder="Ej: Préstamo Banco Nación, Cuotas Samsung..."
              placeholderTextColor={C.sub}
              value={name}
              onChangeText={setName}
            />
          </Field>

          <Field label="Tipo de deuda" s={s}>
            <SegmentPicker items={DEBT_TYPES} value={type} onChange={setType} s={s} />
          </Field>

          <Field label="Propietario" s={s}>
            <SegmentPicker
              items={holders.map((h) => ({ label: h.name, value: h.name }))}
              value={owner}
              onChange={setOwner}
              s={s}
            />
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
          <Field label="Monto original" s={s}>
            <MoneyInput
              value={originalAmount}
              onChangeValue={setOriginalAmount}
              currency={currency}
              bgColor="transparent"
              borderColor="transparent"
              textColor={C.text}
            />
          </Field>

          {!isCreditCard && (
            <>
              <View style={s.row}>
                <View style={{ flex: 1 }}>
                  <Field label="Cuotas totales (opcional)" s={s}>
                    <TextInput
                      style={s.input}
                      placeholder="12"
                      placeholderTextColor={C.sub}
                      keyboardType="number-pad"
                      value={installmentsTotal}
                      onChangeText={setInstallmentsTotal}
                    />
                  </Field>
                </View>
                <View style={{ width: 12 }} />
                <View style={{ flex: 1 }}>
                  <Field label="Monto por cuota" s={s}>
                    <MoneyInput
                      value={installmentAmount}
                      onChangeValue={setInstallmentAmount}
                      currency={currency}
                      bgColor="transparent"
                      borderColor="transparent"
                      textColor={C.text}
                    />
                  </Field>
                </View>
              </View>

              <Field label="Tasa de interés anual % (opcional)" s={s}>
                <TextInput
                  style={s.input}
                  placeholder="0.00"
                  placeholderTextColor={C.sub}
                  keyboardType="decimal-pad"
                  value={interestRate}
                  onChangeText={setInterestRate}
                />
              </Field>
            </>
          )}

          {isCreditCard && (
            <Field label="TNA / Tasa de interés % (opcional)" s={s}>
              <TextInput
                style={s.input}
                placeholder="0.00"
                placeholderTextColor={C.sub}
                keyboardType="decimal-pad"
                value={interestRate}
                onChangeText={setInterestRate}
              />
            </Field>
          )}
        </View>

        <View style={s.card}>
          {!isCreditCard && (
            <Field label="Fecha de inicio" s={s}>
              <DateInput
                value={startDate}
                onChange={setStartDate}
                bgColor="transparent"
                borderColor="transparent"
                textColor={C.text}
              />
            </Field>
          )}

          {!isCreditCard && (
            <View style={s.row}>
              <View style={{ flex: 1 }}>
                <Field label="Fecha fin (opcional)" s={s}>
                  <DateInput
                    value={endDate}
                    onChange={setEndDate}
                    bgColor="transparent"
                    borderColor="transparent"
                    textColor={C.text}
                  />
                </Field>
              </View>
              <View style={{ width: 12 }} />
              <View style={{ flex: 1 }}>
                <Field label="Próx. vencimiento" s={s}>
                  <DateInput
                    value={nextDueDate}
                    onChange={setNextDueDate}
                    bgColor="transparent"
                    borderColor="transparent"
                    textColor={C.text}
                  />
                </Field>
              </View>
            </View>
          )}

          {isCreditCard && (
            <View style={s.row}>
              <View style={{ flex: 1 }}>
                <Field label="Día de cierre" s={s}>
                  <TextInput
                    style={s.input}
                    placeholder="15"
                    placeholderTextColor={C.sub}
                    keyboardType="number-pad"
                    value={closingDay}
                    onChangeText={setClosingDay}
                  />
                </Field>
              </View>
              <View style={{ width: 12 }} />
              <View style={{ flex: 1 }}>
                <Field label="Día de vencimiento" s={s}>
                  <TextInput
                    style={s.input}
                    placeholder="2"
                    placeholderTextColor={C.sub}
                    keyboardType="number-pad"
                    value={dueDay}
                    onChangeText={setDueDay}
                  />
                </Field>
              </View>
            </View>
          )}

          <Field label={isCreditCard ? "Banco / Emisor (opcional)" : "Prestador / banco (opcional)"} s={s}>
            <TextInput
              style={s.input}
              placeholder={isCreditCard ? "Santander, Galicia, ICBC..." : "Banco Nación, MercadoPago, Juan..."}
              placeholderTextColor={C.sub}
              value={lender}
              onChangeText={setLender}
            />
          </Field>

          <Field label="Notas (opcional)" s={s}>
            <TextInput
              style={[s.input, s.textarea]}
              placeholder="Info adicional..."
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

