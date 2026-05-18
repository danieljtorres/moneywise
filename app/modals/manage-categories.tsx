/**
 * manage-categories.tsx — Admin screen for expense/income categories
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
  getAllCategoriesWithArchived,
  createCategory,
  updateCategory,
  archiveCategory,
} from "../../src/repositories/categoryRepository";
import type { Category, CategoryType } from "../../src/models/types";

const CAT_COLORS = [
  "#EF4444", "#F97316", "#F59E0B", "#84CC16",
  "#14B8A6", "#3B82F6", "#8B5CF6", "#EC4899",
];

const CAT_ICONS = ["🛒", "🍕", "🏠", "🚗", "💊", "📚", "🎮", "✈️", "🏋️", "👕", "💡", "📱"];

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
    tabBar: {
      flexDirection: "row",
      backgroundColor: C.headerBg,
      paddingHorizontal: 20,
      paddingBottom: 16,
      gap: 8,
    },
    tabBtn: {
      flex: 1,
      paddingVertical: 8,
      borderRadius: 20,
      alignItems: "center",
      backgroundColor: C.card,
      borderWidth: 1,
      borderColor: C.border,
    },
    tabBtnActive: { backgroundColor: C.accent, borderColor: C.accent },
    tabText: { fontSize: 13, fontWeight: "600", color: C.sub },
    tabTextActive: { color: "#0A3D2E" },
    scroll: { flex: 1 },
    scrollContent: { padding: 16, paddingBottom: 40 },
    sectionTitle: {
      fontSize: 11,
      fontWeight: "700",
      color: C.sub,
      letterSpacing: 1.2,
      marginBottom: 8,
      marginTop: 8,
    },
    card: {
      backgroundColor: C.card,
      borderRadius: 14,
      marginBottom: 6,
      overflow: "hidden",
      ...shadow(0.04, 1, 4, 1),
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      padding: 14,
      gap: 10,
    },
    catIcon: {
      width: 36,
      height: 36,
      borderRadius: 10,
      alignItems: "center",
      justifyContent: "center",
    },
    catIconText: { fontSize: 18 },
    rowContent: { flex: 1 },
    rowName: { fontSize: 14, fontWeight: "600", color: C.text },
    rowSub: { fontSize: 11, color: C.sub, marginTop: 1 },
    rowActions: { flexDirection: "row", gap: 6 },
    actionBtn: {
      paddingHorizontal: 9,
      paddingVertical: 4,
      borderRadius: 8,
      backgroundColor: C.bg,
      borderWidth: 1,
      borderColor: C.border,
    },
    actionBtnText: { fontSize: 11, color: C.text, fontWeight: "600" },
    archivedCard: { opacity: 0.45 },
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
    colorRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 },
    colorDot: { width: 28, height: 28, borderRadius: 14 },
    colorDotActive: { borderWidth: 3, borderColor: "#FFF" },
    iconRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 },
    iconBtn: {
      width: 40,
      height: 40,
      borderRadius: 10,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: C.bg,
      borderWidth: 1,
      borderColor: C.border,
    },
    iconBtnActive: { borderColor: C.accent, backgroundColor: C.accent + "22" },
    iconBtnText: { fontSize: 20 },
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
  type: CategoryType;
  color: string;
  icon: string;
}

export default function ManageCategoriesScreen() {
  const { colors: C } = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);
  const router = useRouter();

  const [categories, setCategories] = useState<Category[]>([]);
  const [activeTab, setActiveTab] = useState<CategoryType>("expense");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<FormState>({
    name: "",
    type: "expense",
    color: CAT_COLORS[0],
    icon: CAT_ICONS[0],
  });
  const [saving, setSaving] = useState(false);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [])
  );

  async function load() {
    const list = await getAllCategoriesWithArchived();
    setCategories(list);
  }

  function openNew() {
    setForm({ name: "", type: activeTab, color: CAT_COLORS[0], icon: CAT_ICONS[0] });
    setShowForm(true);
  }

  function openEdit(cat: Category) {
    setForm({
      id: cat.id,
      name: cat.name,
      type: cat.type,
      color: cat.color ?? CAT_COLORS[0],
      icon: cat.icon ?? CAT_ICONS[0],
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
        await updateCategory(form.id, {
          name: form.name.trim(),
          type: form.type,
          color: form.color,
          icon: form.icon,
        });
      } else {
        await createCategory({
          name: form.name.trim(),
          type: form.type,
          color: form.color,
          icon: form.icon,
          isArchived: false,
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

  async function handleArchive(cat: Category) {
    const msg = cat.isArchived
      ? `¿Restaurar "${cat.name}"?`
      : `¿Archivar "${cat.name}"? No aparecerá en los formularios.`;
    if (Platform.OS === "web") {
      if (!window.confirm(msg)) return;
    }
    await updateCategory(cat.id, { isArchived: !cat.isArchived });
    await load();
  }

  const filtered = categories.filter((c) => c.type === activeTab);
  const active = filtered.filter((c) => !c.isArchived);
  const archived = filtered.filter((c) => c.isArchived);

  return (
    <View style={s.container}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} style={s.backBtn}>
          <Text style={s.backIcon}>‹</Text>
        </TouchableOpacity>
        <Text style={s.headerTitle}>Categorías</Text>
        <TouchableOpacity onPress={openNew} style={s.addBtn}>
          <Text style={s.addBtnText}>+ Nueva</Text>
        </TouchableOpacity>
      </View>

      {/* Type tabs */}
      <View style={s.tabBar}>
        {([["expense", "💸 Gastos"], ["income", "💰 Ingresos"]] as [CategoryType, string][]).map(
          ([t, label]) => (
            <TouchableOpacity
              key={t}
              style={[s.tabBtn, activeTab === t && s.tabBtnActive]}
              onPress={() => setActiveTab(t)}
            >
              <Text style={[s.tabText, activeTab === t && s.tabTextActive]}>{label}</Text>
            </TouchableOpacity>
          )
        )}
      </View>

      <ScrollView style={s.scroll} contentContainerStyle={s.scrollContent}>
        {active.map((cat) => (
          <CategoryCard
            key={cat.id}
            category={cat}
            s={s}
            onEdit={() => openEdit(cat)}
            onArchive={() => handleArchive(cat)}
          />
        ))}
        {active.length === 0 && (
          <Text style={{ color: C.sub, textAlign: "center", paddingVertical: 16 }}>
            No hay categorías activas
          </Text>
        )}

        {archived.length > 0 && (
          <>
            <Text style={[s.sectionTitle, { marginTop: 20 }]}>ARCHIVADAS</Text>
            {archived.map((cat) => (
              <View key={cat.id} style={s.archivedCard}>
                <CategoryCard
                  category={cat}
                  s={s}
                  onEdit={() => openEdit(cat)}
                  onArchive={() => handleArchive(cat)}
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
              <Text style={s.sheetTitle}>{form.id ? "Editar categoría" : "Nueva categoría"}</Text>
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
                placeholder="Ej: Supermercado, Freelance..."
                placeholderTextColor={C.sub}
                autoFocus
              />
            </View>

            <Text style={s.label}>TIPO</Text>
            <View style={s.segRow}>
              {([["expense", "Gasto"], ["income", "Ingreso"]] as [CategoryType, string][]).map(
                ([t, label]) => (
                  <TouchableOpacity
                    key={t}
                    style={[s.seg, form.type === t && s.segActive]}
                    onPress={() => setForm((f) => ({ ...f, type: t }))}
                  >
                    <Text style={[s.segText, form.type === t && s.segTextActive]}>{label}</Text>
                  </TouchableOpacity>
                )
              )}
            </View>

            <Text style={s.label}>ÍCONO</Text>
            <View style={s.iconRow}>
              {CAT_ICONS.map((ic) => (
                <TouchableOpacity
                  key={ic}
                  style={[s.iconBtn, form.icon === ic && s.iconBtnActive]}
                  onPress={() => setForm((f) => ({ ...f, icon: ic }))}
                >
                  <Text style={s.iconBtnText}>{ic}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={s.label}>COLOR</Text>
            <View style={s.colorRow}>
              {CAT_COLORS.map((c) => (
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

function CategoryCard({
  category,
  s,
  onEdit,
  onArchive,
}: {
  category: Category;
  s: ReturnType<typeof makeStyles>;
  onEdit: () => void;
  onArchive: () => void;
}) {
  return (
    <View style={s.card}>
      <View style={s.row}>
        <View style={[s.catIcon, { backgroundColor: (category.color ?? "#888") + "22" }]}>
          <Text style={s.catIconText}>{category.icon ?? "📂"}</Text>
        </View>
        <View style={s.rowContent}>
          <Text style={s.rowName}>{category.name}</Text>
          <Text style={s.rowSub}>
            {category.type === "expense" ? "Gasto" : "Ingreso"}
            {category.isFixed ? " · Fijo" : ""}
            {category.isArchived ? " · Archivada" : ""}
          </Text>
        </View>
        <View style={s.rowActions}>
          <TouchableOpacity style={s.actionBtn} onPress={onArchive}>
            <Text style={s.actionBtnText}>
              {category.isArchived ? "Restaurar" : "Archivar"}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.actionBtn} onPress={onEdit}>
            <Text style={s.actionBtnText}>Editar</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}
