import React, { useCallback, useMemo, useRef, useState } from "react";
import {
  Alert,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { getDebtById, updateDebt } from "../../src/repositories/debtRepository";
import {
  getStatementsByDebtId,
  addStatement,
  recordStatementPayment,
  type CreditCardStatement,
} from "../../src/repositories/creditCardRepository";
import { parseStatementPdf, type ParsedStatementData } from "../../src/services/pdfStatementParser";
import { parseText } from "../../src/services/pdfTextParser";
import PdfTextExtractor from "../../src/components/PdfTextExtractor";
import { getActiveAccounts } from "../../src/repositories/accountRepository";
import { createTransaction } from "../../src/repositories/transactionRepository";
import type { Debt, Account } from "../../src/models/types";
import { formatAmount } from "../../src/utils/helpers";
import { shadow } from "../../src/utils/shadow";
import { useTheme } from "../../src/theme/ThemeContext";
import type { AppColors } from "../../src/theme";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system";

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmtMonth(ym: string): string {
  try {
    const [y, m] = ym.split("-");
    return new Date(Number(y), Number(m) - 1, 1).toLocaleDateString("es-AR", {
      month: "long", year: "numeric",
    });
  } catch { return ym; }
}

function fmtDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return new Date(iso + "T12:00:00").toLocaleDateString("es-AR", {
      day: "2-digit", month: "short", year: "numeric",
    });
  } catch { return iso; }
}

function fmtDateShort(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return new Date(iso + "T12:00:00").toLocaleDateString("es-AR", {
      day: "2-digit", month: "2-digit",
    });
  } catch { return iso ?? "—"; }
}

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function currentMonth(): string {
  return new Date().toISOString().slice(0, 7);
}

function fmtARS(n: number): string {
  return "$\u00a0" + n.toLocaleString("es-AR", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

const STATUS_COLOR: Record<CreditCardStatement["paymentStatus"], string> = {
  unpaid: "#EF5350",
  partial: "#FF8F00",
  paid: "#00C897",
  pending: "#3B82F6",
};
const STATUS_LABEL: Record<CreditCardStatement["paymentStatus"], string> = {
  unpaid: "Impago",
  partial: "Pago parcial",
  paid: "Pagado",
  pending: "Período abierto",
};

// ── Styles ────────────────────────────────────────────────────────────────────

function makeStyles(C: AppColors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: C.bg },
    header: {
      backgroundColor: C.headerBg,
      paddingTop: Platform.OS === "ios" ? 56 : 48,
      paddingBottom: 20,
      paddingHorizontal: 20,
    },
    headerTop: { flexDirection: "row", alignItems: "center", gap: 12 },
    backBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
    backIcon: { color: "#FFF", fontSize: 30, lineHeight: 34 },
    headerInfo: { flex: 1 },
    headerName: { color: "#FFF", fontSize: 20, fontWeight: "800" },
    headerMeta: { color: "rgba(255,255,255,0.65)", fontSize: 13, marginTop: 3 },
    addBtn: {
      backgroundColor: C.accent,
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 18,
    },
    addBtnText: { color: "#0A3D2E", fontWeight: "700", fontSize: 13 },
    scroll: { flex: 1 },
    scrollContent: { padding: 16, paddingBottom: 60 },

    // ── Summary strip
    summaryStrip: {
      flexDirection: "row",
      gap: 8,
      backgroundColor: C.headerBg,
      paddingHorizontal: 20,
      paddingBottom: 20,
      paddingTop: 4,
    },
    summaryPill: {
      flex: 1,
      backgroundColor: "rgba(255,255,255,0.1)",
      borderRadius: 12,
      padding: 10,
      alignItems: "center",
    },
    summaryPillLabel: { color: "rgba(255,255,255,0.55)", fontSize: 10, fontWeight: "700", letterSpacing: 0.5 },
    summaryPillValue: { color: "#FFF", fontSize: 15, fontWeight: "800", marginTop: 2 },

    // ── Pay card (card-level payment)
    payCard: {
      backgroundColor: C.card,
      borderRadius: 16,
      padding: 16,
      marginBottom: 16,
      ...shadow(0.06, 2, 8, 2),
    },
    payCardTitle: {
      fontSize: 11, fontWeight: "700", color: C.sub,
      marginBottom: 12, textTransform: "uppercase", letterSpacing: 0.6,
    },
    payCardRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
    payCardLabel: { fontSize: 13, color: C.sub },
    payCardValue: { fontSize: 14, fontWeight: "700", color: C.text },
    payCardValueRed: { color: "#EF5350" },
    payCardValueOrange: { color: "#FF8F00" },
    payCardBtn: {
      marginTop: 14,
      backgroundColor: "#00C897",
      borderRadius: 12,
      paddingVertical: 13,
      alignItems: "center",
    },
    payCardBtnText: { color: "#0A3D2E", fontWeight: "800", fontSize: 14 },
    payCardBtnDisabled: { backgroundColor: C.border },
    payCardBtnTextDisabled: { color: C.sub },

    // ── Section label
    sectionLabel: {
      fontSize: 11,
      fontWeight: "700",
      color: C.sub,
      textTransform: "uppercase",
      letterSpacing: 1,
      marginTop: 4,
      marginBottom: 10,
    },

    // ── Compact statement row
    stmtRow: {
      backgroundColor: C.card,
      borderRadius: 14,
      paddingHorizontal: 16,
      paddingVertical: 14,
      marginBottom: 8,
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      ...shadow(0.04, 1, 4, 1),
    },
    stmtRowLeft: { flex: 1 },
    stmtRowMonth: { fontSize: 15, fontWeight: "800", color: C.text, marginBottom: 4 },
    stmtRowMeta: { flexDirection: "row", alignItems: "center", gap: 10 },
    stmtRowDate: { fontSize: 12, color: C.sub },
    stmtRowTotal: { fontSize: 13, fontWeight: "600", color: C.text },
    stmtRowPending: { fontSize: 13, fontWeight: "600", color: "#EF5350" },
    stmtRowRight: { alignItems: "flex-end", gap: 6 },
    statusBadge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
    statusText: { fontSize: 11, fontWeight: "700" },
    chevron: { fontSize: 18, color: C.sub },

    // ── Empty state
    empty: { alignItems: "center", paddingVertical: 40 },
    emptyIcon: { fontSize: 40, marginBottom: 12 },
    emptyText: { color: C.sub, fontSize: 15, fontWeight: "600", marginBottom: 4 },
    emptyHint: { color: C.sub, fontSize: 13, textAlign: "center" },

    // ── Modal / sheet
    overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.55)", justifyContent: "flex-end" },
    sheet: {
      backgroundColor: C.card,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      padding: 24,
      paddingBottom: Platform.OS === "ios" ? 40 : 28,
      maxHeight: "90%",
    },
    sheetTitle: { fontSize: 18, fontWeight: "800", color: C.text, marginBottom: 20 },
    fieldLabel: {
      fontSize: 11, fontWeight: "700", color: C.sub,
      textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 6,
    },
    input: {
      fontSize: 15,
      color: C.text,
      paddingVertical: 11,
      borderBottomWidth: 1,
      borderBottomColor: C.border,
      marginBottom: 14,
    },
    fieldRow: { borderBottomWidth: 1, borderBottomColor: C.border, marginBottom: 14 },
    sheetHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 18 },
    sheetTitleInline: { fontSize: 17, fontWeight: "700", color: C.text },
    sheetCancelInline: { fontSize: 15, color: C.sub, padding: 4 },
    sheetSaveInline: { fontSize: 15, color: C.accent, fontWeight: "700", padding: 4 },
    row2: { flexDirection: "row", gap: 12 },
    halfField: { flex: 1 },
    sheetBtnRow: { flexDirection: "row", gap: 10, marginTop: 6 },
    cancelBtn: {
      flex: 1, borderRadius: 14, paddingVertical: 14, alignItems: "center",
      borderWidth: 1, borderColor: C.border,
    },
    cancelBtnText: { color: C.sub, fontWeight: "700", fontSize: 15 },
    confirmBtn: {
      flex: 1, borderRadius: 14, paddingVertical: 14, alignItems: "center",
      backgroundColor: C.accent,
    },
    confirmBtnText: { color: "#0A3D2E", fontWeight: "800", fontSize: 15 },
    pdfPickerBtn: {
      borderRadius: 10, borderWidth: 1.5, borderColor: C.accent,
      borderStyle: "dashed", paddingVertical: 14, alignItems: "center", marginBottom: 14,
    },
    pdfPickerText: { color: C.accent, fontWeight: "700", fontSize: 14 },
    pdfPickerSub: { color: C.sub, fontSize: 11, marginTop: 3 },

    // ── Account chips for payment
    chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 },
    chip: {
      paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10,
      borderWidth: 1, borderColor: C.border,
    },
    chipActive: { borderColor: C.accent, backgroundColor: C.accentDim },
    chipText: { fontSize: 13, color: C.sub, fontWeight: "600" },
    chipTextActive: { color: C.accent },

    // ── Quick amount buttons
    quickBtn: {
      paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8,
      backgroundColor: C.bg, borderWidth: 1, borderColor: C.border,
    },
    quickBtnAccent: {
      paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8,
      backgroundColor: C.accentDim, borderWidth: 1, borderColor: C.accent,
    },
    quickBtnText: { fontSize: 12, color: C.sub },
    quickBtnTextAccent: { fontSize: 12, color: C.accent, fontWeight: "700" },

    // ── Parsed data preview (read-only)
    parsedPreview: {
      backgroundColor: C.bg,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: C.border,
      padding: 12,
      marginBottom: 14,
      gap: 6,
    },
    parsedRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
    parsedLabel: { fontSize: 13, color: C.sub },
    parsedValue: { fontSize: 13, color: C.text },
  });
}

// ── Component ─────────────────────────────────────────────────────────────────

type SheetMode = "add" | "pay" | null;

export default function CreditCardDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors: C } = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);

  const [debt, setDebt] = useState<Debt | null>(null);
  const [statements, setStatements] = useState<CreditCardStatement[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [sheetMode, setSheetMode] = useState<SheetMode>(null);

  // ── Add statement form ─────────────────────────────────────────────────────
  const [formMonth, setFormMonth] = useState(currentMonth());
  const [formClosing, setFormClosing] = useState("");
  const [formDue, setFormDue] = useState("");
  const [formTotal, setFormTotal] = useState("");
  const [formMin, setFormMin] = useState("");
  const [formNotes, setFormNotes] = useState("");
  const [formPdfName, setFormPdfName] = useState<string | null>(null);
  const [formPdfData, setFormPdfData] = useState<string | null>(null);
  const [parsing, setParsing] = useState(false);
  const [lastParsed, setLastParsed] = useState<ParsedStatementData | null>(null);

  // ── Card payment form ──────────────────────────────────────────────────────
  const [payAmount, setPayAmount] = useState("");
  const [payDate, setPayDate] = useState(todayISO());
  const [payAccountId, setPayAccountId] = useState<string | null>(null);

  // ── Native PDF extraction ──────────────────────────────────────────────────
  const [nativePdfBase64, setNativePdfBase64] = useState<string | null>(null);
  const nativePdfCallbackRef = useRef<((text: string) => void) | null>(null);

  // ── Load data ──────────────────────────────────────────────────────────────
  const load = useCallback(async () => {
    if (!id) return;
    const [d, stmts, accts] = await Promise.all([
      getDebtById(id),
      getStatementsByDebtId(id),
      getActiveAccounts(),
    ]);
    if (d) setDebt(d as Debt);
    setStatements(stmts);
    setAccounts(accts);
    if (!payAccountId && accts.length) {
      const match = accts.find((a) => a.currency === (d as any)?.currency) ?? accts[0];
      setPayAccountId(match.id);
    }
  }, [id]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  // ── Derived: outstanding balance info ─────────────────────────────────────
  // Statements with actual money owed (not future "pending" open periods)
  const unpaidStmts = statements.filter(
    (st) => st.paymentStatus !== "paid" && st.paymentStatus !== "pending"
  );
  const totalPending = unpaidStmts.reduce((a, st) => a + (st.totalAmount - st.paidAmount), 0);
  // Most urgent = earliest due date
  const urgentStmt = unpaidStmts
    .filter((s) => s.dueDate)
    .sort((a, b) => (a.dueDate! < b.dueDate! ? -1 : 1))[0] ?? unpaidStmts[0] ?? null;
  const suggestedMin = urgentStmt?.minPayment ?? null;
  const nextDueDate = urgentStmt?.dueDate ?? null;

  // ── PDF picker (add statement) ─────────────────────────────────────────────
  function pickPdf() {
    if (Platform.OS === "web") {
      const input = document.createElement("input");
      input.type = "file";
      input.accept = "application/pdf";
      input.onchange = async (e: any) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (file.size > 10 * 1024 * 1024) { Alert.alert("Archivo muy grande", "Máx 10 MB."); return; }
        const arrayBuffer = await file.arrayBuffer();
        const uint8 = new Uint8Array(arrayBuffer);
        let binary = "";
        uint8.forEach((b) => { binary += String.fromCharCode(b); });
        const base64 = btoa(binary);
        setFormPdfName(file.name);
        setFormPdfData(base64);
        setParsing(true);
        try {
          const parsed = await parseStatementPdf(arrayBuffer);
          if (parsed) {
            setLastParsed(parsed);
            if (parsed.closingDate && !formClosing) setFormClosing(parsed.closingDate);
            if (parsed.dueDate && !formDue) setFormDue(parsed.dueDate);
            if (parsed.totalAmount != null && !formTotal) setFormTotal(String(Math.round(parsed.totalAmount)));
            if (parsed.minPayment != null && !formMin) setFormMin(String(Math.round(parsed.minPayment)));
            if (parsed.closingDate && !formMonth) setFormMonth(parsed.closingDate.slice(0, 7));
            if (!formNotes && (parsed.bank || parsed.cardType))
              setFormNotes([parsed.cardType, parsed.bank].filter(Boolean).join(" - "));
          }
        } catch { /* ignore parse errors */ }
        finally { setParsing(false); }
      };
      input.click();
    } else {
      (async () => {
        const result = await DocumentPicker.getDocumentAsync({ type: "application/pdf", copyToCacheDirectory: true });
        if (result.canceled) return;
        const asset = result.assets[0];
        if (asset.size && asset.size > 10 * 1024 * 1024) { Alert.alert("Archivo muy grande", "Máx 10 MB."); return; }
        setParsing(true);
        try {
          // On Android, DocumentPicker may return a content:// URI even with
          // copyToCacheDirectory:true. We copy it to a known cache path first
          // so that readAsStringAsync (which needs a file:// URI) always works.
          let readableUri = asset.uri;
          if (asset.uri.startsWith("content://")) {
            const dest = FileSystem.cacheDirectory + "picked_pdf_" + Date.now() + ".pdf";
            await FileSystem.copyAsync({ from: asset.uri, to: dest });
            readableUri = dest;
          }

          const base64 = await FileSystem.readAsStringAsync(readableUri, { encoding: FileSystem.EncodingType.Base64 });
          setFormPdfName(asset.name ?? "resumen.pdf");
          setFormPdfData(base64);
          nativePdfCallbackRef.current = (text: string) => {
            const parsed = parseText(text);
            setLastParsed(parsed);
            if (parsed.closingDate && !formClosing) setFormClosing(parsed.closingDate);
            if (parsed.dueDate && !formDue) setFormDue(parsed.dueDate);
            if (parsed.totalAmount != null && !formTotal) setFormTotal(String(Math.round(parsed.totalAmount)));
            if (parsed.minPayment != null && !formMin) setFormMin(String(Math.round(parsed.minPayment)));
            if (parsed.closingDate && !formMonth) setFormMonth(parsed.closingDate.slice(0, 7));
            if (!formNotes && (parsed.bank || parsed.cardType))
              setFormNotes([parsed.cardType, parsed.bank].filter(Boolean).join(" - "));
            setParsing(false);
            setNativePdfBase64(null);
          };
          setNativePdfBase64(base64);
        } catch (err) {
          console.error("[pickPdf] error:", err);
          Alert.alert(
            "Error al leer el PDF",
            `No se pudo procesar el archivo.\n\n${String(err)}`,
          );
          setParsing(false);
        }
      })();
    }
  }

  // ── Add statement ──────────────────────────────────────────────────────────
  function openAddSheet() {
    setFormMonth(currentMonth());
    setFormClosing(""); setFormDue(""); setFormTotal(""); setFormMin("");
    setFormNotes(""); setFormPdfName(null); setFormPdfData(null); setLastParsed(null);
    setSheetMode("add");
  }

  async function submitAdd() {
    // Primary: use PDF-extracted data
    const month = lastParsed?.closingDate?.slice(0, 7) ?? formMonth;
    const closingDate = lastParsed?.closingDate ?? null;
    const dueDate = lastParsed?.dueDate ?? null;
    const total = lastParsed?.totalAmount ?? parseFloat(formTotal.replace(",", "."));
    const min = lastParsed?.minPayment ?? null;

    if (!month || isNaN(total) || total <= 0) {
      Alert.alert(
        "Datos insuficientes",
        formPdfData
          ? "No se pudo extraer el total del PDF. Intentá con otro archivo."
          : "Adjuntá el PDF del resumen o ingresá el mes y el monto manualmente."
      );
      return;
    }
    await addStatement({
      debtId: id!,
      month,
      closingDate,
      dueDate,
      totalAmount: total,
      minPayment: min,
      pdfName: formPdfName,
      pdfData: formPdfData,
      parsedData: lastParsed ? JSON.stringify(lastParsed) : null,
      notes: formNotes.trim() || null,
    });
    setLastParsed(null);
    setSheetMode(null);
    await load();
  }

  // ── Card-level payment ─────────────────────────────────────────────────────
  function openPaySheet() {
    if (totalPending <= 0) return;
    // Default to min payment, or total if no minimum defined
    setPayAmount(String(suggestedMin != null ? Math.round(suggestedMin) : Math.round(totalPending)));
    setPayDate(todayISO());
    setSheetMode("pay");
  }

  async function submitCardPayment() {
    if (!debt) return;
    const amount = parseFloat(payAmount.replace(",", "."));
    if (isNaN(amount) || amount <= 0) {
      Alert.alert("Monto inválido", "Ingresá un monto válido.");
      return;
    }

    // Apply payment to unpaid statements ordered by urgency (closest due date first)
    let remaining = amount;
    const sorted = [...unpaidStmts].sort((a, b) =>
      (a.dueDate ?? "9999") < (b.dueDate ?? "9999") ? -1 : 1
    );
    for (const stmt of sorted) {
      if (remaining <= 0) break;
      const owed = stmt.totalAmount - stmt.paidAmount;
      const apply = Math.min(remaining, owed);
      await recordStatementPayment(stmt.id, apply);
      remaining -= apply;
    }

    // Register expense transaction if account selected
    if (payAccountId) {
      await createTransaction({
        type: "expense",
        date: payDate,
        fromAccountId: payAccountId,
        amountFrom: amount,
        currencyFrom: debt.currency,
        note: `Pago ${debt.name}${nextDueDate ? ` · vto. ${fmtDateShort(nextDueDate)}` : ""}`,
      });
    }

    // Update debt currentBalance
    const newBalance = Math.max(0, (debt.currentBalance ?? 0) - amount);
    await updateDebt(debt.id, { currentBalance: newBalance });

    setSheetMode(null);
    await load();
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  if (!debt) {
    return (
      <View style={[s.container, { justifyContent: "center", alignItems: "center" }]}>
        <Text style={{ color: C.sub }}>Cargando…</Text>
      </View>
    );
  }

  return (
    <View style={s.container}>
      {/* ── Header ── */}
      <View style={s.header}>
        <View style={s.headerTop}>
          <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
            <Text style={s.backIcon}>‹</Text>
          </TouchableOpacity>
          <View style={s.headerInfo}>
            <Text style={s.headerName}>💳 {debt.name}</Text>
            <Text style={s.headerMeta}>{debt.lender ?? "Tarjeta de crédito"} · {debt.currency}</Text>
          </View>
          <TouchableOpacity style={s.addBtn} onPress={openAddSheet}>
            <Text style={s.addBtnText}>+ Resumen</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* ── Summary strip ── */}
      <View style={s.summaryStrip}>
        <View style={s.summaryPill}>
          <Text style={s.summaryPillLabel}>Saldo pendiente</Text>
          <Text style={s.summaryPillValue}>{formatAmount(totalPending, debt.currency)}</Text>
        </View>
        <View style={s.summaryPill}>
          <Text style={s.summaryPillLabel}>Resúmenes</Text>
          <Text style={s.summaryPillValue}>{statements.length}</Text>
        </View>
        <View style={s.summaryPill}>
          <Text style={s.summaryPillLabel}>Sin pagar</Text>
          <Text style={s.summaryPillValue}>{unpaidStmts.length}</Text>
        </View>
      </View>

      <ScrollView
        style={s.scroll}
        contentContainerStyle={s.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.accent} colors={[C.accent]} />}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Pagar tarjeta ── */}
        <View style={s.payCard}>
          <Text style={s.payCardTitle}>💳 Estado de pago</Text>

          <View style={s.payCardRow}>
            <Text style={s.payCardLabel}>Saldo a pagar hoy</Text>
            <Text style={[s.payCardValue, totalPending > 0 && s.payCardValueRed]}>
              {formatAmount(totalPending, debt.currency)}
            </Text>
          </View>

          {nextDueDate && (
            <View style={s.payCardRow}>
              <Text style={s.payCardLabel}>Próximo vencimiento</Text>
              <Text style={[s.payCardValue, s.payCardValueOrange]}>{fmtDate(nextDueDate)}</Text>
            </View>
          )}

          {suggestedMin != null && (
            <View style={s.payCardRow}>
              <Text style={s.payCardLabel}>Pago mínimo sugerido</Text>
              <Text style={s.payCardValue}>{formatAmount(suggestedMin, debt.currency)}</Text>
            </View>
          )}

          <TouchableOpacity
            style={[s.payCardBtn, totalPending <= 0 && s.payCardBtnDisabled]}
            onPress={openPaySheet}
            disabled={totalPending <= 0}
          >
            <Text style={[s.payCardBtnText, totalPending <= 0 && s.payCardBtnTextDisabled]}>
              {totalPending > 0 ? "Registrar pago" : "Sin deuda pendiente ✓"}
            </Text>
          </TouchableOpacity>
        </View>

        {/* ── Statement list (compact) ── */}
        <Text style={s.sectionLabel}>Historial de resúmenes</Text>

        {statements.length === 0 ? (
          <View style={s.empty}>
            <Text style={s.emptyIcon}>📄</Text>
            <Text style={s.emptyText}>Sin resúmenes cargados</Text>
            <Text style={s.emptyHint}>
              Tocá "+ Resumen" para cargar el primer resumen{"\n"}mensual de la tarjeta.
            </Text>
          </View>
        ) : (
          statements.map((stmt) => {
            const color = STATUS_COLOR[stmt.paymentStatus];
            const remaining = stmt.totalAmount - stmt.paidAmount;
            return (
              <TouchableOpacity
                key={stmt.id}
                style={s.stmtRow}
                onPress={() =>
                  router.push({
                    pathname: "/modals/statement-detail",
                    params: { statementId: stmt.id },
                  } as any)
                }
                activeOpacity={0.7}
              >
                <View style={s.stmtRowLeft}>
                  <Text style={s.stmtRowMonth}>{fmtMonth(stmt.month)}</Text>
                  <View style={s.stmtRowMeta}>
                    {stmt.dueDate && (
                      <Text style={s.stmtRowDate}>Vto. {fmtDateShort(stmt.dueDate)}</Text>
                    )}
                    <Text style={remaining > 0 ? s.stmtRowPending : s.stmtRowTotal}>
                      {remaining > 0
                        ? formatAmount(remaining, debt.currency) + " pendiente"
                        : formatAmount(stmt.totalAmount, debt.currency)}
                    </Text>
                  </View>
                </View>

                <View style={s.stmtRowRight}>
                  <View style={[s.statusBadge, { backgroundColor: color + "22" }]}>
                    <Text style={[s.statusText, { color }]}>{STATUS_LABEL[stmt.paymentStatus]}</Text>
                  </View>
                  <Text style={s.chevron}>›</Text>
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

      {/* ── Add statement sheet ── */}
      <Modal visible={sheetMode === "add"} transparent animationType="slide" onRequestClose={() => setSheetMode(null)}>
        <View style={s.overlay}>
          <ScrollView style={s.sheet} keyboardShouldPersistTaps="handled">
            <View style={s.sheetHeader}>
              <TouchableOpacity onPress={() => setSheetMode(null)}>
                <Text style={s.sheetCancelInline}>Cancelar</Text>
              </TouchableOpacity>
              <Text style={s.sheetTitleInline}>Cargar resumen</Text>
              <TouchableOpacity onPress={submitAdd}>
                <Text style={s.sheetSaveInline}>Guardar</Text>
              </TouchableOpacity>
            </View>

            {/* PDF picker — entrada principal */}
            <TouchableOpacity style={s.pdfPickerBtn} onPress={pickPdf} disabled={parsing}>
              <Text style={s.pdfPickerText}>
                {parsing ? "⏳ Analizando PDF…" : formPdfName ? `📄 ${formPdfName}` : "📎 Adjuntar PDF del resumen"}
              </Text>
              <Text style={s.pdfPickerSub}>
                {parsing
                  ? "Extrayendo datos automáticamente…"
                  : formPdfName
                  ? lastParsed ? "✅ Datos extraídos · Tocá para cambiar" : "Tocá para cambiar"
                  : "Los datos se completan automáticamente · máx 10 MB"}
              </Text>
            </TouchableOpacity>

            {/* Preview de datos extraídos */}
            {lastParsed && (
              <View style={s.parsedPreview}>
                {lastParsed.closingDate && (
                  <View style={s.parsedRow}>
                    <Text style={s.parsedLabel}>Cierre</Text>
                    <Text style={s.parsedValue}>{fmtDate(lastParsed.closingDate)}</Text>
                  </View>
                )}
                {lastParsed.dueDate && (
                  <View style={s.parsedRow}>
                    <Text style={s.parsedLabel}>Vencimiento</Text>
                    <Text style={s.parsedValue}>{fmtDate(lastParsed.dueDate)}</Text>
                  </View>
                )}
                {lastParsed.totalAmount != null && (
                  <View style={s.parsedRow}>
                    <Text style={s.parsedLabel}>Total a pagar</Text>
                    <Text style={[s.parsedValue, { fontWeight: "700" }]}>{formatAmount(lastParsed.totalAmount, debt?.currency ?? "ARS")}</Text>
                  </View>
                )}
                {lastParsed.minPayment != null && (
                  <View style={s.parsedRow}>
                    <Text style={s.parsedLabel}>Pago mínimo</Text>
                    <Text style={s.parsedValue}>{formatAmount(lastParsed.minPayment, debt?.currency ?? "ARS")}</Text>
                  </View>
                )}
              </View>
            )}

            {/* Fallback manual: solo si no hay PDF */}
            {!formPdfData && (
              <>
                <Text style={[s.fieldLabel, { marginTop: 8 }]}>Sin PDF — ingresá manualmente</Text>
                <View style={s.row2}>
                  <View style={s.halfField}>
                    <Text style={s.fieldLabel}>Mes (YYYY-MM)</Text>
                    <TextInput
                      style={s.input}
                      value={formMonth}
                      onChangeText={setFormMonth}
                      placeholder={currentMonth()}
                      placeholderTextColor={C.sub}
                      keyboardType="numbers-and-punctuation"
                    />
                  </View>
                  <View style={s.halfField}>
                    <Text style={s.fieldLabel}>Total a pagar</Text>
                    <TextInput
                      style={s.input}
                      value={formTotal}
                      onChangeText={setFormTotal}
                      placeholder="85000"
                      placeholderTextColor={C.sub}
                      keyboardType="decimal-pad"
                    />
                  </View>
                </View>
              </>
            )}

            {/* Notas */}
            <Text style={s.fieldLabel}>Notas (opcional)</Text>
            <TextInput
              style={[s.input, { minHeight: 56, textAlignVertical: "top" }]}
              value={formNotes}
              onChangeText={setFormNotes}
              placeholder="Observaciones del resumen…"
              placeholderTextColor={C.sub}
              multiline
            />

          </ScrollView>
        </View>
      </Modal>

      {/* ── Card payment sheet ── */}}
      <Modal visible={sheetMode === "pay"} transparent animationType="slide" onRequestClose={() => setSheetMode(null)}>
        <View style={s.overlay}>
          <ScrollView style={s.sheet} keyboardShouldPersistTaps="handled">
            <View style={s.sheetHeader}>
              <TouchableOpacity onPress={() => setSheetMode(null)}>
                <Text style={s.sheetCancelInline}>Cancelar</Text>
              </TouchableOpacity>
              <Text style={s.sheetTitleInline}>Pagar {debt.name}</Text>
              <TouchableOpacity onPress={submitPay}>
                <Text style={s.sheetSaveInline}>Pagar</Text>
              </TouchableOpacity>
            </View>

            {urgentStmt && (
              <Text style={{ color: C.sub, fontSize: 13, marginBottom: 4 }}>
                Resumen más urgente: {fmtMonth(urgentStmt.month)}
                {nextDueDate ? ` · Vto. ${fmtDate(nextDueDate)}` : ""}
              </Text>
            )}
            <Text style={{ color: C.sub, fontSize: 13, marginBottom: 16 }}>
              Saldo total pendiente: {formatAmount(totalPending, debt.currency)}
            </Text>

            <Text style={s.fieldLabel}>Monto a pagar</Text>
            <TextInput
              style={s.input}
              value={payAmount}
              onChangeText={setPayAmount}
              keyboardType="decimal-pad"
              placeholder="0"
              placeholderTextColor={C.sub}
            />

            {/* Quick amount buttons */}
            {(suggestedMin != null || totalPending > 0) && (
              <View style={[s.chipRow, { marginTop: -8 }]}>
                {suggestedMin != null && (
                  <TouchableOpacity
                    style={s.quickBtn}
                    onPress={() => setPayAmount(String(Math.round(suggestedMin!)))}
                  >
                    <Text style={s.quickBtnText}>Mín {fmtARS(suggestedMin)}</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  style={s.quickBtnAccent}
                  onPress={() => setPayAmount(String(Math.round(totalPending)))}
                >
                  <Text style={s.quickBtnTextAccent}>Total {fmtARS(totalPending)}</Text>
                </TouchableOpacity>
              </View>
            )}

            <Text style={s.fieldLabel}>Fecha de pago</Text>
            <TextInput
              style={s.input}
              value={payDate}
              onChangeText={setPayDate}
              placeholder={todayISO()}
              placeholderTextColor={C.sub}
              keyboardType="numbers-and-punctuation"
            />

            <Text style={s.fieldLabel}>Debitar de cuenta</Text>
            <View style={s.chipRow}>
              <TouchableOpacity
                style={[s.chip, payAccountId === null && s.chipActive]}
                onPress={() => setPayAccountId(null)}
              >
                <Text style={[s.chipText, payAccountId === null && s.chipTextActive]}>Sin cuenta</Text>
              </TouchableOpacity>
              {accounts.map((acc) => (
                <TouchableOpacity
                  key={acc.id}
                  style={[s.chip, payAccountId === acc.id && s.chipActive]}
                  onPress={() => setPayAccountId(acc.id)}
                >
                  <Text style={[s.chipText, payAccountId === acc.id && s.chipTextActive]} numberOfLines={1}>
                    {acc.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {payAccountId && (
              <Text style={{ color: C.sub, fontSize: 12, marginBottom: 14 }}>
                Se registrará un gasto de {formatAmount(parseFloat(payAmount || "0"), debt.currency)} en
                "{accounts.find((a) => a.id === payAccountId)?.name ?? ""}".
              </Text>
            )}

          </ScrollView>
        </View>
      </Modal>

      {/* ── Native PDF extractor ── */}
      <PdfTextExtractor
        pdfBase64={nativePdfBase64}
        onText={(text) => {
          const cb = nativePdfCallbackRef.current;
          nativePdfCallbackRef.current = null;
          if (cb) cb(text);
        }}
        onError={(err) => {
          console.warn("[PdfTextExtractor] error:", err);
          nativePdfCallbackRef.current = null;
          setParsing(false);
          setNativePdfBase64(null);
        }}
      />
    </View>
  );
}
