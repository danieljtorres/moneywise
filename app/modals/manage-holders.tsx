/**
 * manage-holders.tsx — CRUD screen for titulares (account holders)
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
  getAllHolders,
  createHolder,
  updateHolder,
  deleteHolder,
  type Holder,
} from "../../src/repositories/holderRepository";

const HOLDER_COLORS = [
  "#00C897", "#3B82F6", "#8B5CF6", "#F59E0B",
  "#EF4444", "#EC4899", "#14B8A6", "#F97316",
];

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
    dot: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: "center",
      justifyContent: "center",
    },
    dotText: { fontSize: 16, fontWeight: "700", color: "#FFF" },
    rowContent: { flex: 1 },
    rowName: { fontSize: 15, fontWeight: "600", color: C.text },
    rowSub: { fontSize: 12, color: C.sub, marginTop: 2 },
    rowActions: { flexDirection: "row", gap: 8 },
    actionBtn: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 10,
      backgroundColor: C.bg,
      borderWidth: 1,
      borderColor: C.border,
    },
    actionBtnText: { fontSize: 12, color: C.text, fontWeight: "600" },
    inactiveCard: { opacity: 0.5 },
    // Form sheet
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
    colorRow: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 4 },
    colorDot: { width: 32, height: 32, borderRadius: 16 },
    colorDotActive: { borderWidth: 3, borderColor: "#FFF", ...shadow(0.3, 2, 4, 4) },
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
  color: string;
  isActive: boolean;
}

export default function ManageHoldersScreen() {
  const { colors: C } = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);
  const router = useRouter();

  const [holders, setHolders] = useState<Holder[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<FormState>({ name: "", color: HOLDER_COLORS[0], isActive: true });
  const [saving, setSaving] = useState(false);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [])
  );

  async function load() {
    const list = await getAllHolders();
    setHolders(list);
  }

  function openNew() {
    setForm({ name: "", color: HOLDER_COLORS[0], isActive: true });
    setShowForm(true);
  }

  function openEdit(h: Holder) {
    setForm({ id: h.id, name: h.name, color: h.color ?? HOLDER_COLORS[0], isActive: h.isActive });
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
        await updateHolder(form.id, { name: form.name.trim(), color: form.color, isActive: form.isActive });
      } else {
        await createHolder({ name: form.name.trim(), color: form.color, isActive: form.isActive });
      }
      setShowForm(false);
      await load();
    } catch (e) {
      Alert.alert("Error", String(e));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(h: Holder) {
    const msg = `¿Eliminar "${h.name}"?`;
    if (Platform.OS === "web") {
      if (!window.confirm(msg)) return;
    } else {
      // Use a promise pattern
      await new Promise<void>((resolve) =>
        Alert.alert("Eliminar titular", msg, [
          { text: "Cancelar", style: "cancel", onPress: () => resolve() },
          { text: "Eliminar", style: "destructive", onPress: () => resolve() },
        ])
      );
    }
    const result = await deleteHolder(h.id);
    if (!result.ok) {
      Alert.alert("No se puede eliminar", result.reason ?? "");
    } else {
      await load();
    }
  }

  async function handleToggleActive(h: Holder) {
    await updateHolder(h.id, { isActive: !h.isActive });
    await load();
  }

  const active = holders.filter((h) => h.isActive);
  const inactive = holders.filter((h) => !h.isActive);

  return (
    <View style={s.container}>
      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} style={s.backBtn}>
          <Text style={s.backIcon}>‹</Text>
        </TouchableOpacity>
        <Text style={s.headerTitle}>Titulares</Text>
        <TouchableOpacity onPress={openNew} style={s.addBtn}>
          <Text style={s.addBtnText}>+ Nuevo</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={s.scroll} contentContainerStyle={s.scrollContent}>
        <Text style={s.sectionTitle}>ACTIVOS</Text>
        {active.map((h) => (
          <HolderCard
            key={h.id}
            holder={h}
            s={s}
            onEdit={() => openEdit(h)}
            onDelete={() => handleDelete(h)}
            onToggle={() => handleToggleActive(h)}
          />
        ))}
        {active.length === 0 && (
          <Text style={{ color: C.sub, textAlign: "center", paddingVertical: 16 }}>
            No hay titulares activos
          </Text>
        )}

        {inactive.length > 0 && (
          <>
            <Text style={[s.sectionTitle, { marginTop: 20 }]}>INACTIVOS</Text>
            {inactive.map((h) => (
              <View key={h.id} style={s.inactiveCard}>
                <HolderCard
                  holder={h}
                  s={s}
                  onEdit={() => openEdit(h)}
                  onDelete={() => handleDelete(h)}
                  onToggle={() => handleToggleActive(h)}
                />
              </View>
            ))}
          </>
        )}
      </ScrollView>

      {/* Bottom sheet form */}
      {showForm && (
        <View style={s.overlay}>
          <View style={s.sheet}>
            <View style={s.sheetHeader}>
              <TouchableOpacity onPress={() => setShowForm(false)}>
                <Text style={s.sheetCancel}>Cancelar</Text>
              </TouchableOpacity>
              <Text style={s.sheetTitle}>{form.id ? "Editar titular" : "Nuevo titular"}</Text>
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
                placeholder="Ej: Daniel, María, Empresa..."
                placeholderTextColor={C.sub}
                autoFocus
              />
            </View>

            <Text style={s.label}>COLOR</Text>
            <View style={s.colorRow}>
              {HOLDER_COLORS.map((c) => (
                <TouchableOpacity
                  key={c}
                  style={[s.colorDot, { backgroundColor: c }, form.color === c && s.colorDotActive]}
                  onPress={() => setForm((f) => ({ ...f, color: c }))}
                />
              ))}
            </View>

          </View>
        </View>
      )}
    </View>
  );
}

function HolderCard({
  holder,
  s,
  onEdit,
  onDelete,
  onToggle,
}: {
  holder: Holder;
  s: ReturnType<typeof makeStyles>;
  onEdit: () => void;
  onDelete: () => void;
  onToggle: () => void;
}) {
  const initials = holder.name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <View style={s.card}>
      <View style={s.row}>
        <View style={[s.dot, { backgroundColor: holder.color ?? "#888" }]}>
          <Text style={s.dotText}>{initials}</Text>
        </View>
        <View style={s.rowContent}>
          <Text style={s.rowName}>{holder.name}</Text>
          <Text style={s.rowSub}>{holder.isActive ? "Activo" : "Inactivo"}</Text>
        </View>
        <View style={s.rowActions}>
          <TouchableOpacity style={s.actionBtn} onPress={onToggle}>
            <Text style={s.actionBtnText}>{holder.isActive ? "Pausar" : "Activar"}</Text>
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
