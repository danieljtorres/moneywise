/**
 * manage-income-sources.tsx — CRUD screen for fuentes de ingreso
 */
import React, { useCallback, useMemo, useState } from "react";
import {
  Alert,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useTheme } from "../../src/theme/ThemeContext";
import type { AppColors } from "../../src/theme";
import { shadow } from "../../src/utils/shadow";
import {
  getAllSources,
  createSource,
  updateSource,
  deleteSource,
} from "../../src/repositories/incomeSourceRepository";
import { getActiveHolders, type Holder } from "../../src/repositories/holderRepository";
import type { IncomeSource, Currency } from "../../src/models/types";
import CustomSelect from "../../src/components/CustomSelect";

function makeStyles(C: AppColors) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: C.bg,
      paddingTop: Platform.OS === "android" ? (StatusBar.currentHeight ?? 0) : 0,
    },
    header: {
      backgroundColor: C.headerBg,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingTop: Platform.OS === "ios" ? 56 : 20,
      paddingBottom: 18,
      paddingHorizontal: 20,
    },
    backBtn: { padding: 8 },
    backIcon: { color: "#FFF", fontSize: 28, lineHeight: 32 },
    headerTitle: { color: "#FFF", fontSize: 18, fontWeight: "700" },
    addBtn: {
      backgroundColor: C.accent,
      paddingHorizontal: 14,
      paddingVertical: 7,
      borderRadius: 18,
    },
    addBtnText: { color: "#0A3D2E", fontWeight: "700", fontSize: 13 },
    scroll: { flex: 1 },
    scrollContent: { padding: 16, paddingBottom: 40 },
    sectionTitle: {
      fontSize: 11,
      fontWeight: "700",
      color: C.sub,
      letterSpacing: 1.2,
      marginBottom: 10,
      marginTop: 8,
    },
    card: {
      backgroundColor: C.card,
      borderRadius: 16,
      marginBottom: 8,
      overflow: "hidden",
      ...shadow(0.05, 2, 6, 2),
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      padding: 16,
      gap: 12,
    },
    icon: {
      width: 36,
      height: 36,
      borderRadius: 10,
      backgroundColor: C.accent + "22",
      alignItems: "center",
      justifyContent: "center",
    },
    iconText: { fontSize: 18 },
    rowContent: { flex: 1 },
    rowName: { fontSize: 15, fontWeight: "600", color: C.text },
    rowSub: { fontSize: 12, color: C.sub, marginTop: 2 },
    rowActions: { flexDirection: "row", gap: 8 },
    actionBtn: {
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 8,
      backgroundColor: C.bg,
      borderWidth: 1,
      borderColor: C.border,
    },
    actionBtnText: { fontSize: 11, color: C.text, fontWeight: "600" },
    inactiveCard: { opacity: 0.5 },
    overlay: {
      position: "absolute",
      inset: 0,
      backgroundColor: "rgba(0,0,0,0.5)",
      justifyContent: "flex-end",
    } as any,
    sheet: {
      backgroundColor: C.card,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      padding: 24,
      paddingBottom: 40,
    },
    sheetHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 20 },
    sheetTitle: { fontSize: 17, fontWeight: "700", color: C.text },
    sheetCancel: { fontSize: 15, color: C.sub, padding: 4 },
    sheetSave: { fontSize: 15, color: C.accent, fontWeight: "700", padding: 4 },
    sheetSaveDisabled: { opacity: 0.4 },
    label: { fontSize: 11, fontWeight: "700", color: C.sub, letterSpacing: 0.8, textTransform: "uppercase", marginTop: 16, marginBottom: 4 },
    fieldRow: { borderBottomWidth: 1, borderBottomColor: C.border },
    input: { fontSize: 15, color: C.text, paddingVertical: 12 },
    chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1.5, borderColor: C.border, backgroundColor: C.bg },
    chipActive: { borderColor: C.accent, backgroundColor: C.accent + "22" },
    chipText: { color: C.sub, fontSize: 13, fontWeight: "600" },
    chipTextActive: { color: C.accent, fontWeight: "700" },
    segRow: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
    seg: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 20,
      backgroundColor: C.bg,
      borderWidth: 1,
      borderColor: C.border,
    },
    segActive: { backgroundColor: C.accent, borderColor: C.accent },
    segText: { color: C.sub, fontSize: 13, fontWeight: "500" },
    segTextActive: { color: "#0A3D2E", fontWeight: "700" },
    sheetBtns: { flexDirection: "row", gap: 10, marginTop: 20 },
    cancelBtn: {
      flex: 1,
      paddingVertical: 12,
      borderRadius: 10,
      alignItems: "center",
      backgroundColor: C.bg,
      borderWidth: 1,
      borderColor: C.border,
    },
    cancelBtnText: { color: C.text, fontWeight: "600" },
    saveBtn: {
      flex: 2,
      paddingVertical: 12,
      borderRadius: 10,
      alignItems: "center",
      backgroundColor: C.accent,
    },
    saveBtnText: { color: "#0A3D2E", fontWeight: "700" },
  });
}

interface FormState {
  id?: string;
  name: string;
  owner: string;
  defaultCurrency: Currency;
  isActive: boolean;
}

export default function ManageIncomeSourcesScreen() {
  const { colors: C } = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);
  const router = useRouter();

  const [sources, setSources] = useState<IncomeSource[]>([]);
  const [holders, setHolders] = useState<Holder[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<FormState>({
    name: "",
    owner: "Daniel",
    defaultCurrency: "ARS",
    isActive: true,
  });
  const [saving, setSaving] = useState(false);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [])
  );

  async function load() {
    const [srcs, hlds] = await Promise.all([getAllSources(), getActiveHolders()]);
    setSources(srcs);
    setHolders(hlds);
    if (hlds.length && !form.owner) {
      setForm((f) => ({ ...f, owner: hlds[0].name }));
    }
  }

  function openNew() {
    setForm({
      name: "",
      owner: holders[0]?.name ?? "Daniel",
      defaultCurrency: "ARS",
      isActive: true,
    });
    setShowForm(true);
  }

  function openEdit(src: IncomeSource) {
    setForm({
      id: src.id,
      name: src.name,
      owner: src.owner,
      defaultCurrency: src.defaultCurrency,
      isActive: src.isActive,
    });
    setShowForm(true);
  }

  async function handleSave() {
    if (!form.name.trim()) {
      Alert.alert("Error", "El nombre es requerido.");
      return;
    }
    setSaving(true);
    try {
      if (form.id) {
        await updateSource(form.id, {
          name: form.name.trim(),
          owner: form.owner as any,
          defaultCurrency: form.defaultCurrency,
          isActive: form.isActive,
        });
      } else {
        await createSource({
          name: form.name.trim(),
          owner: form.owner as any,
          defaultCurrency: form.defaultCurrency,
          isActive: form.isActive,
        });
      }
      setShowForm(false);
      await load();
    } catch (e) {
      Alert.alert("Error", String(e));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(src: IncomeSource) {
    const msg = `¿Eliminar "${src.name}"?`;
    if (Platform.OS === "web") {
      if (!window.confirm(msg)) return;
    }
    await deleteSource(src.id);
    await load();
  }

  async function handleToggle(src: IncomeSource) {
    await updateSource(src.id, { isActive: !src.isActive });
    await load();
  }

  const active = sources.filter((s) => s.isActive);
  const inactive = sources.filter((s) => !s.isActive);
  const holderOptions = holders.map((h) => ({ label: h.name, value: h.name }));

  return (
    <View style={s.container}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} style={s.backBtn}>
          <Text style={s.backIcon}>‹</Text>
        </TouchableOpacity>
        <Text style={s.headerTitle}>Fuentes de ingreso</Text>
        <TouchableOpacity onPress={openNew} style={s.addBtn}>
          <Text style={s.addBtnText}>+ Nueva</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={s.scroll} contentContainerStyle={s.scrollContent}>
        <Text style={s.sectionTitle}>ACTIVAS</Text>
        {active.map((src) => (
          <SourceCard
            key={src.id}
            source={src}
            s={s}
            onEdit={() => openEdit(src)}
            onDelete={() => handleDelete(src)}
            onToggle={() => handleToggle(src)}
          />
        ))}
        {active.length === 0 && (
          <Text style={{ color: C.sub, textAlign: "center", paddingVertical: 16 }}>
            No hay fuentes activas
          </Text>
        )}

        {inactive.length > 0 && (
          <>
            <Text style={[s.sectionTitle, { marginTop: 20 }]}>INACTIVAS</Text>
            {inactive.map((src) => (
              <View key={src.id} style={s.inactiveCard}>
                <SourceCard
                  source={src}
                  s={s}
                  onEdit={() => openEdit(src)}
                  onDelete={() => handleDelete(src)}
                  onToggle={() => handleToggle(src)}
                />
              </View>
            ))}
          </>
        )}
      </ScrollView>

      {showForm && (
        <View style={s.overlay}>
          <View style={s.sheet}>
            <View style={s.sheetHeader}>
              <TouchableOpacity onPress={() => setShowForm(false)}>
                <Text style={s.sheetCancel}>Cancelar</Text>
              </TouchableOpacity>
              <Text style={s.sheetTitle}>{form.id ? "Editar fuente" : "Nueva fuente"}</Text>
              <TouchableOpacity onPress={handleSave} disabled={saving}>
                <Text style={[s.sheetSave, saving && s.sheetSaveDisabled]}>Guardar</Text>
              </TouchableOpacity>
            </View>

            <Text style={s.label}>NOMBRE</Text>
            <View style={s.fieldRow}>
              <TextInput
                style={s.input}
                value={form.name}
                onChangeText={(t) => setForm((f) => ({ ...f, name: t }))}
                placeholder="Ej: Trabajo principal, Freelance, Alquiler..."
                placeholderTextColor={C.sub}
                autoFocus
              />
            </View>

            <Text style={s.label}>TITULAR</Text>
            <View style={[s.segRow, { marginTop: 4 }]}>
              {(holderOptions.length ? holderOptions : [{ label: "Daniel", value: "Daniel" }]).map((opt) => (
                <TouchableOpacity
                  key={opt.value}
                  style={[s.chip, form.owner === opt.value && s.chipActive]}
                  onPress={() => setForm((f) => ({ ...f, owner: opt.value }))}
                >
                  <Text style={[s.chipText, form.owner === opt.value && s.chipTextActive]}>{opt.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={s.label}>MONEDA POR DEFECTO</Text>
            <View style={s.segRow}>
              {(["ARS", "USD"] as Currency[]).map((cur) => (
                <TouchableOpacity
                  key={cur}
                  style={[s.seg, form.defaultCurrency === cur && s.segActive]}
                  onPress={() => setForm((f) => ({ ...f, defaultCurrency: cur }))}
                >
                  <Text style={[s.segText, form.defaultCurrency === cur && s.segTextActive]}>
                    {cur}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

          </View>
        </View>
      )}
    </View>
  );
}

function SourceCard({
  source,
  s,
  onEdit,
  onDelete,
  onToggle,
}: {
  source: IncomeSource;
  s: ReturnType<typeof makeStyles>;
  onEdit: () => void;
  onDelete: () => void;
  onToggle: () => void;
}) {
  return (
    <View style={s.card}>
      <View style={s.row}>
        <View style={s.icon}>
          <Text style={s.iconText}>💰</Text>
        </View>
        <View style={s.rowContent}>
          <Text style={s.rowName}>{source.name}</Text>
          <Text style={s.rowSub}>
            {source.owner} · {source.defaultCurrency} ·{" "}
            {source.isActive ? "Activa" : "Inactiva"}
          </Text>
        </View>
        <View style={s.rowActions}>
          <TouchableOpacity style={s.actionBtn} onPress={onToggle}>
            <Text style={s.actionBtnText}>{source.isActive ? "Pausar" : "Activar"}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.actionBtn} onPress={onEdit}>
            <Text style={s.actionBtnText}>Editar</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[s.actionBtn, { borderColor: "#EF4444" }]}
            onPress={onDelete}
          >
            <Text style={[s.actionBtnText, { color: "#EF4444" }]}>Eliminar</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}
