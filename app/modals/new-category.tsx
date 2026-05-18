import { useMemo, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { router } from "expo-router";
import { createCategory } from "../../src/repositories/categoryRepository";
import { Category } from "../../src/models/types";
import { shadow } from "../../src/utils/shadow";
import { useTheme } from "../../src/theme/ThemeContext";
import type { AppColors } from "../../src/theme";

const PRESET_COLORS = [
  "#00C897", "#4E9AF1", "#FF6B6B", "#FF9F43",
  "#9B59B6", "#1ABC9C", "#E67E22", "#2ECC71",
  "#3498DB", "#E74C3C", "#F39C12", "#8E44AD",
];

const PRESET_ICONS = [
  "\ud83d\udeD2", "\ud83c\udf54", "\ud83d\ude97", "\ud83c\udfe0",
  "\ud83d\udc8a", "\ud83d\udcda", "\u2708\ufe0f", "\ud83c\udfae",
  "\ud83d\udc57", "\ud83d\udca1", "\ud83d\udcf1", "\ud83c\udf81",
  "\ud83d\udcbc", "\ud83c\udfc3", "\ud83d\udc36", "\ud83c\udfb5",
];

function makeStyles(C: AppColors) {
  return StyleSheet.create({
    root: { flex: 1, backgroundColor: C.bg },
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
    saveBtnDisabled: { opacity: 0.55 },
    saveText: { color: "#0A3D2E", fontWeight: "700", fontSize: 14 },
    scroll: { flex: 1 },
    scrollContent: { padding: 16, paddingBottom: 40 },
    section: { backgroundColor: C.card, borderRadius: 16, marginBottom: 14, overflow: "hidden", ...shadow(0.04, 1, 4, 1) },
    sectionTitle: { color: C.sub, fontSize: 11, fontWeight: "700", textTransform: "uppercase", letterSpacing: 1.0, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 12 },
    divider: { height: 1, backgroundColor: C.border, marginHorizontal: 16 },
    inputRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 14 },
    input: { fontSize: 15, color: C.text, flex: 1 },
    chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingHorizontal: 16, paddingBottom: 14 },
    chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1.5, borderColor: C.border, backgroundColor: C.bg },
    chipActive: { borderColor: C.accent, backgroundColor: C.accent + "22" },
    chipText: { color: C.sub, fontSize: 13, fontWeight: "600" },
    chipTextActive: { color: C.accent, fontWeight: "700" },
    colorGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10, paddingHorizontal: 16, paddingBottom: 16 },
    colorCircle: { width: 40, height: 40, borderRadius: 20 },
    colorSelected: { borderWidth: 3, borderColor: C.text },
    iconGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingHorizontal: 16, paddingBottom: 14 },
    iconBtn: { width: 44, height: 44, borderRadius: 12, borderWidth: 1.5, borderColor: C.border, backgroundColor: C.bg, alignItems: "center", justifyContent: "center" },
    iconBtnActive: { borderColor: C.accent, backgroundColor: C.accent + "22" },
    iconText: { fontSize: 22 },
    preview: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 16, paddingVertical: 14 },
    previewDot: { width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center" },
    previewIcon: { fontSize: 22 },
    previewName: { fontSize: 16, fontWeight: "700", color: C.text, flex: 1 },
    previewType: { fontSize: 12, color: C.sub },
  });
}

export default function NewCategoryModal() {
  const { colors: C } = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);
  const [name, setName] = useState("");
  const [type, setType] = useState<Category["type"]>("expense");
  const [color, setColor] = useState(PRESET_COLORS[0]);
  const [icon, setIcon] = useState(PRESET_ICONS[0]);
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    if (!name.trim()) { Alert.alert("Error", "El nombre de la categoria es requerido."); return; }
    setSaving(true);
    try {
      await createCategory({ name: name.trim(), type, color, icon, isArchived: false });
      router.back();
    } catch { Alert.alert("Error", "No se pudo crear la categoria."); }
    finally { setSaving(false); }
  }

  return (
    <KeyboardAvoidingView style={s.root} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} style={s.cancelBtn}>
          <Text style={s.cancelText}>Cancelar</Text>
        </TouchableOpacity>
        <Text style={s.title}>Nueva Categoria</Text>
        <TouchableOpacity onPress={handleSave} style={[s.saveBtn, saving && s.saveBtnDisabled]} disabled={saving}>
          <Text style={s.saveText}>{saving ? "Guardando..." : "Guardar"}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={s.scroll} contentContainerStyle={s.scrollContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

        {/* Preview */}
        <View style={s.section}>
          <View style={s.preview}>
            <View style={[s.previewDot, { backgroundColor: color + "33" }]}>
              <Text style={s.previewIcon}>{icon}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.previewName}>{name || "Nueva categoria"}</Text>
              <Text style={s.previewType}>{type === "expense" ? "Gasto" : "Ingreso"}</Text>
            </View>
            <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: color }} />
          </View>
        </View>

        {/* Nombre */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>Nombre</Text>
          <View style={s.divider} />
          <View style={s.inputRow}>
            <TextInput
              style={s.input}
              value={name}
              onChangeText={setName}
              placeholder="Ej: Supermercado, Sueldo..."
              placeholderTextColor={C.sub}
              returnKeyType="done"
            />
          </View>
        </View>

        {/* Tipo */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>Tipo</Text>
          <View style={s.chipRow}>
            {([["expense", "Gasto"], ["income", "Ingreso"]] as [Category["type"], string][]).map(([v, label]) => (
              <TouchableOpacity key={v} style={[s.chip, type === v && s.chipActive]} onPress={() => setType(v)}>
                <Text style={[s.chipText, type === v && s.chipTextActive]}>{label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Icono */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>Icono</Text>
          <View style={s.iconGrid}>
            {PRESET_ICONS.map((ic) => (
              <TouchableOpacity key={ic} style={[s.iconBtn, icon === ic && s.iconBtnActive]} onPress={() => setIcon(ic)}>
                <Text style={s.iconText}>{ic}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Color */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>Color</Text>
          <View style={s.colorGrid}>
            {PRESET_COLORS.map((c) => (
              <TouchableOpacity
                key={c}
                style={[s.colorCircle, { backgroundColor: c }, color === c && s.colorSelected]}
                onPress={() => setColor(c)}
              />
            ))}
          </View>
        </View>

      </ScrollView>
    </KeyboardAvoidingView>
  );
}
