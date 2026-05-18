import { useState } from "react";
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
import { Picker } from "@react-native-picker/picker";
import { createCategory } from "../../src/repositories/categoryRepository";
import { Category } from "../../src/models/types";

const COLORS = {
  header: "#0A3D2E",
  accent: "#00C897",
  bg: "#F2F7F5",
  white: "#FFFFFF",
  dark: "#0A1628",
  grey: "#6B7280",
  border: "#D1E8E2",
};

const PRESET_COLORS = [
  "#00C897", "#4E9AF1", "#FF6B6B", "#FF9F43",
  "#9B59B6", "#1ABC9C", "#E67E22", "#2ECC71",
  "#3498DB", "#E74C3C", "#F39C12", "#8E44AD",
];

export default function NewCategoryModal() {
  const [name, setName] = useState("");
  const [type, setType] = useState<Category["type"]>("expense");
  const [color, setColor] = useState(PRESET_COLORS[0]);
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    if (!name.trim()) {
      Alert.alert("Error", "El nombre de la categoría es requerido.");
      return;
    }
    setSaving(true);
    try {
      await createCategory({
        name: name.trim(),
        type,
        color,
        isArchived: false,
      });
      router.back();
    } catch (e) {
      Alert.alert("Error", "No se pudo crear la categoría.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>✕</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Nueva Categoría</Text>
        <TouchableOpacity
          onPress={handleSave}
          style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
          disabled={saving}
        >
          <Text style={styles.saveBtnText}>{saving ? "..." : "Guardar"}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.form} contentContainerStyle={{ paddingBottom: 40 }}>
        <Text style={styles.label}>Nombre</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="Ej: Supermercado"
          placeholderTextColor={COLORS.grey}
        />

        <Text style={styles.label}>Tipo</Text>
        <View style={styles.pickerWrap}>
          <Picker selectedValue={type} onValueChange={(v) => setType(v as Category["type"])}>
            <Picker.Item label="Gasto" value="expense" />
            <Picker.Item label="Ingreso" value="income" />
          </Picker>
        </View>

        <Text style={styles.label}>Color</Text>
        <View style={styles.colorGrid}>
          {PRESET_COLORS.map((c) => (
            <TouchableOpacity
              key={c}
              style={[
                styles.colorCircle,
                { backgroundColor: c },
                color === c && styles.colorSelected,
              ]}
              onPress={() => setColor(c)}
            />
          ))}
        </View>

        <View style={styles.previewRow}>
          <View style={[styles.previewDot, { backgroundColor: color }]} />
          <Text style={styles.previewName}>{name || "Nombre de categoría"}</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.header,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 16,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  backText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: "600",
  },
  title: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: "700",
  },
  saveBtn: {
    backgroundColor: COLORS.accent,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  saveBtnDisabled: {
    opacity: 0.5,
  },
  saveBtnText: {
    color: COLORS.white,
    fontWeight: "700",
    fontSize: 14,
  },
  form: {
    flex: 1,
    padding: 20,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.grey,
    marginTop: 20,
    marginBottom: 6,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  input: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: COLORS.dark,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  pickerWrap: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: "hidden",
  },
  colorGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginTop: 4,
  },
  colorCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  colorSelected: {
    borderWidth: 3,
    borderColor: COLORS.dark,
  },
  previewRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 24,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  previewDot: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  previewName: {
    fontSize: 16,
    fontWeight: "600",
    color: COLORS.dark,
  },
});
