import { useState } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { exportMarkdown, exportJSON } from "../../src/services/exportService";
import { currentYearMonth } from "../../src/utils/helpers";

export default function ReportsScreen() {
  const [yearMonth, setYearMonth] = useState(currentYearMonth());
  const [loading, setLoading] = useState(false);

  async function handleExport(format: "md" | "json") {
    setLoading(true);
    try {
      if (format === "md") await exportMarkdown(yearMonth);
      else await exportJSON(yearMonth);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Exportar reporte mensual</Text>

      <Text style={styles.label}>Mes (YYYY-MM)</Text>
      <TextInput
        style={styles.input}
        value={yearMonth}
        onChangeText={setYearMonth}
        placeholder="2026-05"
        keyboardType="numeric"
        maxLength={7}
      />

      {loading ? (
        <ActivityIndicator size="large" style={{ marginTop: 24 }} />
      ) : (
        <View style={styles.buttons}>
          <TouchableOpacity
            style={[styles.btn, { backgroundColor: "#1E88E5" }]}
            onPress={() => handleExport("md")}
          >
            <Text style={styles.btnText}>Exportar Markdown</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.btn, { backgroundColor: "#43A047" }]}
            onPress={() => handleExport("json")}
          >
            <Text style={styles.btnText}>Exportar JSON</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F7FA", padding: 24 },
  title: { fontSize: 20, fontWeight: "700", color: "#1A1A2E", marginBottom: 24 },
  label: { fontSize: 14, color: "#555", marginBottom: 6 },
  input: {
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    borderWidth: 1,
    borderColor: "#ddd",
    marginBottom: 24,
  },
  buttons: { gap: 12 },
  btn: {
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
  },
  btnText: { color: "#fff", fontWeight: "700", fontSize: 15 },
});
