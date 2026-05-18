import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { router } from "expo-router";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system";
import * as XLSX from "xlsx";
import { useTheme } from "../../src/theme/ThemeContext";
import type { AppColors } from "../../src/theme";
import { shadow } from "../../src/utils/shadow";
import {
  parseTextInput,
  parseCsvText,
  detectDelimiter,
  detectCsvProfile,
  mapCsvRows,
  CSV_PROFILES,
  type ParsedRow,
  type ParsedTransactionType,
  type CsvProfile,
} from "../../src/utils/importParsers";
import { createTransaction } from "../../src/repositories/transactionRepository";
import { getActiveAccounts } from "../../src/repositories/accountRepository";
import { type Account } from "../../src/models/types";
import CustomSelect from "../../src/components/CustomSelect";

// ─── Styles ───────────────────────────────────────────────────────────────────

function makeStyles(C: AppColors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: C.bg },

    // Header
    header: {
      backgroundColor: C.headerBg,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingTop: Platform.OS === "ios" ? 56 : (StatusBar.currentHeight ?? 0) + 20,
      paddingBottom: 20,
      paddingHorizontal: 20,
    },
    backBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
    backIcon: { color: "#FFFFFF", fontSize: 30, lineHeight: 34 },
    headerTitle: { color: "#FFFFFF", fontSize: 18, fontWeight: "700" },

    // Tab bar
    tabBar: {
      flexDirection: "row",
      backgroundColor: C.card,
      marginHorizontal: 16,
      marginTop: 16,
      marginBottom: 8,
      borderRadius: 12,
      padding: 4,
      ...shadow(0.06, 1, 6, 2),
    },
    tab: {
      flex: 1,
      paddingVertical: 9,
      alignItems: "center",
      borderRadius: 9,
    },
    tabActive: { backgroundColor: C.accent },
    tabText: { fontSize: 14, fontWeight: "600", color: C.sub },
    tabTextActive: { color: "#0A3D2E" },

    // Text input section
    section: { paddingHorizontal: 16, paddingTop: 8 },
    label: { fontSize: 12, fontWeight: "700", color: C.sub, letterSpacing: 0.8, marginBottom: 6 },
    textArea: {
      backgroundColor: C.inputBg,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: C.inputBorder,
      color: C.text,
      fontSize: 14,
      padding: 12,
      minHeight: 120,
      textAlignVertical: "top",
      fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
    },
    hintText: { fontSize: 12, color: C.sub, marginTop: 6, lineHeight: 18 },

    // Buttons
    analyzeBtn: {
      backgroundColor: C.accent,
      borderRadius: 12,
      paddingVertical: 13,
      alignItems: "center",
      marginHorizontal: 16,
      marginTop: 12,
    },
    analyzeBtnText: { color: "#FFFFFF", fontWeight: "700", fontSize: 15 },
    filePickerBtn: {
      borderRadius: 12,
      borderWidth: 2,
      borderColor: C.accent,
      borderStyle: "dashed",
      paddingVertical: 28,
      alignItems: "center",
      gap: 6,
    },
    filePickerIcon: { fontSize: 32 },
    filePickerText: { fontSize: 15, fontWeight: "600", color: C.accent },
    filePickerSub: { fontSize: 12, color: C.sub },

    // Profile picker
    profileRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginTop: 10,
    },
    profileLabel: { fontSize: 13, color: C.sub },

    // Divider
    divider: { height: 1, backgroundColor: C.border, marginHorizontal: 16, marginVertical: 12 },

    // Account picker header
    accountPickerRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      paddingHorizontal: 16,
      paddingVertical: 8,
    },
    accountPickerLabel: { fontSize: 13, fontWeight: "600", color: C.text, minWidth: 90 },

    // Result count
    resultHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 16,
      paddingVertical: 8,
    },
    resultCount: { fontSize: 13, fontWeight: "700", color: C.text },
    selectAllBtn: {},
    selectAllText: { fontSize: 13, color: C.accent, fontWeight: "600" },

    // Row
    row: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: C.card,
      marginHorizontal: 16,
      marginBottom: 6,
      borderRadius: 12,
      paddingHorizontal: 10,
      paddingVertical: 10,
      gap: 8,
      ...shadow(0.04, 1, 4, 1),
    },
    rowDisabled: { opacity: 0.4 },
    checkbox: {
      width: 22,
      height: 22,
      borderRadius: 6,
      borderWidth: 2,
      borderColor: C.border,
      alignItems: "center",
      justifyContent: "center",
    },
    checkboxChecked: { backgroundColor: C.accent, borderColor: C.accent },
    checkmark: { color: "#FFF", fontSize: 13, fontWeight: "700" },
    rowMeta: { flex: 1, gap: 2 },
    rowDescription: { fontSize: 14, fontWeight: "600", color: C.text },
    rowDate: { fontSize: 12, color: C.sub },
    rowSource: { fontSize: 11, color: C.placeholder },
    rowRight: { alignItems: "flex-end", gap: 4 },
    rowAmount: { fontSize: 15, fontWeight: "700" },
    typeBadge: {
      borderRadius: 6,
      paddingHorizontal: 7,
      paddingVertical: 2,
    },
    typeBadgeText: { fontSize: 11, fontWeight: "700", color: "#FFF" },
    errorIcon: { fontSize: 14 },

    // Import button
    importBtnWrap: {
      paddingHorizontal: 16,
      paddingBottom: Platform.OS === "ios" ? 34 : 20,
      paddingTop: 12,
      backgroundColor: C.bg,
      borderTopWidth: 1,
      borderTopColor: C.border,
    },
    importBtn: {
      backgroundColor: C.accent,
      borderRadius: 14,
      paddingVertical: 14,
      alignItems: "center",
    },
    importBtnDisabled: { opacity: 0.5 },
    importBtnText: { color: "#FFF", fontWeight: "700", fontSize: 16 },

    // Empty
    emptyWrap: { alignItems: "center", paddingVertical: 40, gap: 8 },
    emptyIcon: { fontSize: 40 },
    emptyText: { fontSize: 15, color: C.sub, textAlign: "center" },
  });
}

// ─── Type helpers ─────────────────────────────────────────────────────────────

const TYPE_CONFIG: Record<
  ParsedTransactionType,
  { label: string; bg: string; icon: string }
> = {
  income:   { label: "ING", bg: "#2E7D32", icon: "↑" },
  expense:  { label: "GAS", bg: "#C62828", icon: "↓" },
  transfer: { label: "TRF", bg: "#1565C0", icon: "⇄" },
  unknown:  { label: "???", bg: "#607D8B", icon: "?" },
};

function formatAmount(amount: number, currency: string): string {
  const sym = currency === "USD" ? "U$D " : "$ ";
  return sym + amount.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// ─── Row Component ────────────────────────────────────────────────────────────

interface RowProps {
  row: ParsedRow;
  checked: boolean;
  onToggleCheck: () => void;
  onToggleType: () => void;
  colors: AppColors;
  styles: ReturnType<typeof makeStyles>;
}

const ImportRow = React.memo(function ImportRow({
  row, checked, onToggleCheck, onToggleType, colors: C, styles: s,
}: RowProps) {
  const tc = TYPE_CONFIG[row.type];
  const amtColor =
    row.type === "income" ? "#2E7D32" :
    row.type === "expense" ? "#C62828" : C.text;

  return (
    <View style={[s.row, !checked && s.rowDisabled]}>
      <TouchableOpacity
        style={[s.checkbox, checked && s.checkboxChecked]}
        onPress={onToggleCheck}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        {checked && <Text style={s.checkmark}>✓</Text>}
      </TouchableOpacity>

      <View style={s.rowMeta}>
        <Text style={s.rowDescription} numberOfLines={1}>{row.description || "Sin descripción"}</Text>
        <Text style={s.rowDate}>{row.date}</Text>
        {row.source !== "Sin detectar" && (
          <Text style={s.rowSource}>{row.source}</Text>
        )}
      </View>

      <View style={s.rowRight}>
        <Text style={[s.rowAmount, { color: amtColor }]}>
          {formatAmount(row.amount, row.currency)}
        </Text>
        <TouchableOpacity
          style={[s.typeBadge, { backgroundColor: tc.bg }]}
          onPress={onToggleType}
          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
        >
          <Text style={s.typeBadgeText}>{tc.icon} {tc.label}</Text>
        </TouchableOpacity>
        {row.parseError && <Text style={s.errorIcon}>⚠️</Text>}
      </View>
    </View>
  );
});

// ─── Main Screen ──────────────────────────────────────────────────────────────

type Tab = "text" | "csv";

export default function ImportModal() {
  const { colors: C } = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);

  const [activeTab, setActiveTab] = useState<Tab>("text");

  // Accounts
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [accountId, setAccountId] = useState("");

  // Text tab
  const [textInput, setTextInput] = useState("");

  // CSV tab
  const [csvFileName, setCsvFileName] = useState("");
  const [csvProfile, setCsvProfile] = useState<CsvProfile | null>(null);

  // Shared preview
  const [parsedRows, setParsedRows] = useState<ParsedRow[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [rowTypes, setRowTypes] = useState<Map<string, ParsedTransactionType>>(new Map());

  const [analyzing, setAnalyzing] = useState(false);
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    getActiveAccounts().then((list) => {
      setAccounts(list);
      if (list.length) setAccountId(list[0].id);
    });
  }, []);

  const accountOptions = accounts.map((a) => ({
    label: `${a.name} (${a.currency})`,
    value: a.id,
  }));

  const profileOptions = CSV_PROFILES.map((p) => ({ label: p.name, value: p.name }));

  // ── Helpers ──

  function initRows(rows: ParsedRow[]) {
    setParsedRows(rows);
    setSelectedIds(new Set(rows.filter((r) => !r.parseError).map((r) => r._id)));
    setRowTypes(new Map(rows.map((r) => [r._id, r.type])));
  }

  function toggleCheck(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  function toggleType(id: string) {
    setRowTypes((prev) => {
      const cur = prev.get(id) ?? "expense";
      const next = new Map(prev);
      next.set(id, cur === "expense" ? "income" : "expense");
      return next;
    });
  }

  function selectAll() {
    setSelectedIds(new Set(parsedRows.map((r) => r._id)));
  }

  function selectNone() {
    setSelectedIds(new Set());
  }

  const selectedCount = selectedIds.size;
  const allSelected = selectedCount === parsedRows.length && parsedRows.length > 0;

  // ── Text analyze ──

  async function handleAnalyzeText() {
    const trimmed = textInput.trim();
    if (!trimmed) return;
    setAnalyzing(true);
    try {
      const rows = parseTextInput(trimmed);
      initRows(rows);
    } finally {
      setAnalyzing(false);
    }
  }

  // ── CSV/Excel picker ──

  async function handlePickFile() {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          "text/csv",
          "text/comma-separated-values",
          "application/csv",
          "application/vnd.ms-excel",
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "*/*",
        ],
        copyToCacheDirectory: true,
      });

      if (result.canceled || !result.assets?.length) return;

      const asset = result.assets[0];
      const name = asset.name ?? "archivo";
      setCsvFileName(name);
      setAnalyzing(true);

      try {
        const isExcel = /\.(xlsx|xls)$/i.test(name);
        let csvText = "";

        if (isExcel) {
          // Read as base64 (native) or ArrayBuffer (web)
          if (Platform.OS === "web") {
            const resp = await fetch(asset.uri);
            const buffer = await resp.arrayBuffer();
            const wb = XLSX.read(buffer, { type: "array" });
            const ws = wb.Sheets[wb.SheetNames[0]];
            csvText = XLSX.utils.sheet_to_csv(ws, { FS: ";" });
          } else {
            const b64 = await FileSystem.readAsStringAsync(asset.uri, {
              encoding: FileSystem.EncodingType.Base64,
            });
            const wb = XLSX.read(b64, { type: "base64" });
            const ws = wb.Sheets[wb.SheetNames[0]];
            csvText = XLSX.utils.sheet_to_csv(ws, { FS: ";" });
          }
        } else {
          // Plain CSV/text
          if (Platform.OS === "web") {
            const resp = await fetch(asset.uri);
            csvText = await resp.text();
          } else {
            csvText = await FileSystem.readAsStringAsync(asset.uri, {
              encoding: FileSystem.EncodingType.UTF8,
            });
          }
        }

        const delimiter = isExcel ? ";" : detectDelimiter(csvText);
        const allRows = parseCsvText(csvText, delimiter);
        const headers = allRows[0] ?? [];

        const detected = detectCsvProfile(headers);
        const profile = detected ?? CSV_PROFILES[CSV_PROFILES.length - 1];
        setCsvProfile(profile);

        const rows = mapCsvRows(allRows, profile);
        initRows(rows);
      } finally {
        setAnalyzing(false);
      }
    } catch (e) {
      setAnalyzing(false);
      Alert.alert("Error al leer archivo", String(e));
    }
  }

  // ── Import ──

  async function handleImport() {
    if (!accountId || selectedCount === 0) return;
    const account = accounts.find((a) => a.id === accountId);
    if (!account) return;

    setImporting(true);
    let ok = 0;
    let failed = 0;

    try {
      for (const row of parsedRows) {
        if (!selectedIds.has(row._id)) continue;
        const type = rowTypes.get(row._id) ?? row.type;
        if (type === "unknown" || type === "transfer") continue; // skip unresolved

        try {
          if (type === "expense") {
            await createTransaction({
              type: "expense",
              date: row.date,
              fromAccountId: account.id,
              amountFrom: row.amount,
              currencyFrom: account.currency,
              note: row.description || undefined,
            });
          } else {
            await createTransaction({
              type: "income",
              date: row.date,
              toAccountId: account.id,
              amountTo: row.amount,
              currencyTo: account.currency,
              note: row.description || undefined,
            });
          }
          ok++;
        } catch {
          failed++;
        }
      }

      const msg =
        failed === 0
          ? `Se importaron ${ok} movimientos correctamente.`
          : `${ok} importados, ${failed} con errores.`;

      if (Platform.OS === "web") {
        (global as any).window?.alert(`Importación completa\n\n${msg}`);
      } else {
        Alert.alert("Importación completa", msg);
      }

      router.back();
    } finally {
      setImporting(false);
    }
  }

  // ── Render helpers ──

  const getRowType = useCallback(
    (id: string) => rowTypes.get(id) ?? "unknown",
    [rowTypes]
  );

  function renderRow({ item }: { item: ParsedRow }) {
    return (
      <ImportRow
        row={{ ...item, type: getRowType(item._id) }}
        checked={selectedIds.has(item._id)}
        onToggleCheck={() => toggleCheck(item._id)}
        onToggleType={() => toggleType(item._id)}
        colors={C}
        styles={s}
      />
    );
  }

  // ── List header ──

  function ListHeader() {
    return (
      <>
        {/* Tab bar */}
        <View style={s.tabBar}>
          {(["text", "csv"] as Tab[]).map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[s.tab, activeTab === tab && s.tabActive]}
              onPress={() => { setActiveTab(tab); setParsedRows([]); }}
            >
              <Text style={[s.tabText, activeTab === tab && s.tabTextActive]}>
                {tab === "text" ? "📋 Texto / SMS" : "📄 CSV / Excel"}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Tab content */}
        {activeTab === "text" ? (
          <View style={s.section}>
            <Text style={s.label}>PEGÁ TU TEXTO O SMS BANCARIO</Text>
            <TextInput
              style={s.textArea}
              value={textInput}
              onChangeText={setTextInput}
              placeholder={"Santander: Débito $1.500,00 en MERCADOPAGO\n---\nPagaste $3.200 en RAPPI"}
              placeholderTextColor={C.placeholder}
              multiline
              numberOfLines={6}
              autoCapitalize="none"
            />
            <Text style={s.hintText}>
              Podés pegar múltiples mensajes separados por líneas en blanco o "---"
            </Text>
          </View>
        ) : (
          <View style={s.section}>
            <Text style={s.label}>ARCHIVO CSV O EXCEL</Text>
            <TouchableOpacity style={s.filePickerBtn} onPress={handlePickFile}>
              <Text style={s.filePickerIcon}>📂</Text>
              <Text style={s.filePickerText}>
                {csvFileName || "Seleccionar archivo"}
              </Text>
              <Text style={s.filePickerSub}>.csv · .xlsx · .xls</Text>
            </TouchableOpacity>

            {csvProfile && (
              <View style={s.profileRow}>
                <Text style={s.profileLabel}>Formato detectado:</Text>
                <Text style={[s.profileLabel, { color: C.accent, flex: 1 }]} numberOfLines={1}>
                  {csvProfile.name}
                </Text>
              </View>
            )}

            {csvFileName && !csvProfile && (
              <View style={[s.section, { paddingHorizontal: 0, paddingTop: 8 }]}>
                <Text style={s.label}>FORMATO MANUAL</Text>
                <CustomSelect
                  options={profileOptions}
                  value={csvProfile ? (csvProfile as CsvProfile).name : ""}
                  onChange={(v) => {
                    const found = CSV_PROFILES.find((p) => p.name === v);
                    setCsvProfile(found ?? null);
                  }}
                  placeholder="Elegir formato..."
                  accentColor={C.accent}
                />
              </View>
            )}
          </View>
        )}

        {/* Analyze button (text tab) */}
        {activeTab === "text" && (
          <TouchableOpacity
            style={s.analyzeBtn}
            onPress={handleAnalyzeText}
            disabled={analyzing || !textInput.trim()}
          >
            {analyzing ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <Text style={s.analyzeBtnText}>Analizar texto</Text>
            )}
          </TouchableOpacity>
        )}

        {/* Loading spinner for CSV */}
        {activeTab === "csv" && analyzing && (
          <View style={{ alignItems: "center", paddingVertical: 20 }}>
            <ActivityIndicator color={C.accent} />
            <Text style={[s.hintText, { textAlign: "center", marginTop: 8 }]}>Leyendo archivo...</Text>
          </View>
        )}

        {/* Preview section */}
        {parsedRows.length > 0 && (
          <>
            <View style={s.divider} />

            {/* Account picker */}
            <View style={s.accountPickerRow}>
              <Text style={s.accountPickerLabel}>Cuenta destino:</Text>
              <View style={{ flex: 1 }}>
                <CustomSelect
                  options={accountOptions}
                  value={accountId}
                  onChange={setAccountId}
                  placeholder="Seleccionar cuenta..."
                  accentColor={C.accent}
                />
              </View>
            </View>

            {/* Result count + select all */}
            <View style={s.resultHeader}>
              <Text style={s.resultCount}>
                {parsedRows.length} movimientos detectados
              </Text>
              <TouchableOpacity
                style={s.selectAllBtn}
                onPress={allSelected ? selectNone : selectAll}
              >
                <Text style={s.selectAllText}>
                  {allSelected ? "Deseleccionar todos" : "Seleccionar todos"}
                </Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        {/* Empty state */}
        {parsedRows.length === 0 && !analyzing && (
          <View style={s.emptyWrap}>
            <Text style={s.emptyIcon}>{activeTab === "text" ? "📋" : "📄"}</Text>
            <Text style={s.emptyText}>
              {activeTab === "text"
                ? "Pegá texto de tus SMS o notificaciones\nbancarias y presioná Analizar"
                : "Seleccioná un archivo CSV o Excel\nexportado desde tu banco"}
            </Text>
          </View>
        )}
      </>
    );
  }

  return (
    <View style={s.container}>
      <StatusBar barStyle="light-content" backgroundColor={C.headerBg} />

      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <Text style={s.backIcon}>‹</Text>
        </TouchableOpacity>
        <Text style={s.headerTitle}>Importar movimientos</Text>
        <View style={s.backBtn} />
      </View>

      {/* Content */}
      <FlatList
        data={parsedRows}
        keyExtractor={(item) => item._id}
        renderItem={renderRow}
        ListHeaderComponent={ListHeader}
        contentContainerStyle={{ paddingBottom: 8 }}
        showsVerticalScrollIndicator={false}
        extraData={[selectedIds, rowTypes]}
      />

      {/* Import button */}
      {parsedRows.length > 0 && (
        <View style={s.importBtnWrap}>
          <TouchableOpacity
            style={[s.importBtn, (selectedCount === 0 || importing) && s.importBtnDisabled]}
            onPress={handleImport}
            disabled={selectedCount === 0 || importing}
          >
            {importing ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <Text style={s.importBtnText}>
                Importar {selectedCount} movimiento{selectedCount !== 1 ? "s" : ""}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}
