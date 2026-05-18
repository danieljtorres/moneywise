import React, { useCallback, useMemo, useState } from "react";
import {
  Alert,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import AppIcon from "../../src/components/AppIcon";
import {
  getStatementById,
  deleteStatement,
  updateStatement,
  type CreditCardStatement,
} from "../../src/repositories/creditCardRepository";
import { getDebtById } from "../../src/repositories/debtRepository";
import { parseStatementPdf } from "../../src/services/pdfStatementParser";
import { parseText } from "../../src/services/pdfTextParser";
import PdfTextExtractor from "../../src/components/PdfTextExtractor";
import type { ParsedStatementData } from "../../src/services/pdfTextParser";
import type { Debt } from "../../src/models/types";
import { formatAmount } from "../../src/utils/helpers";
import { shadow } from "../../src/utils/shadow";
import { useTheme } from "../../src/theme/ThemeContext";
import type { AppColors } from "../../src/theme";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system";
import { useRef } from "react";

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmtMonth(ym: string): string {
  try {
    const [y, m] = ym.split("-");
    const d = new Date(Number(y), Number(m) - 1, 1);
    return d.toLocaleDateString("es-AR", { month: "long", year: "numeric" });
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
      day: "2-digit", month: "2-digit", year: "2-digit",
    });
  } catch { return iso ?? "—"; }
}

function fmtARS(n: number): string {
  const abs = Math.abs(n);
  const s = "$\u00a0" + abs.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return n < 0 ? "− " + s : s;
}

function parsePd(raw: string | null): ParsedStatementData | null {
  if (!raw) return null;
  try { return JSON.parse(raw); } catch { return null; }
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

    // ── Header
    header: {
      backgroundColor: C.headerBg,
      paddingTop: Platform.OS === "ios" ? 56 : 48,
      paddingBottom: 16,
      paddingHorizontal: 20,
    },
    headerRow: { flexDirection: "row", alignItems: "center", gap: 12 },
    backBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
    backIcon: { color: "#FFF", fontSize: 30, lineHeight: 34 },
    headerTrashBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
    headerInfo: { flex: 1 },
    headerTitle: { color: "#FFF", fontSize: 18, fontWeight: "800" },
    headerSub: { color: "rgba(255,255,255,0.6)", fontSize: 13, marginTop: 2 },

    // ── Status strip
    strip: {
      backgroundColor: C.headerBg,
      paddingHorizontal: 20,
      paddingBottom: 20,
      paddingTop: 4,
      flexDirection: "row",
      gap: 8,
    },
    pill: {
      flex: 1,
      backgroundColor: "rgba(255,255,255,0.1)",
      borderRadius: 12,
      padding: 10,
      alignItems: "center",
    },
    pillLabel: { color: "rgba(255,255,255,0.55)", fontSize: 10, fontWeight: "700", letterSpacing: 0.5 },
    pillValue: { color: "#FFF", fontSize: 15, fontWeight: "800", marginTop: 2 },
    pillValueSm: { color: "#FFF", fontSize: 13, fontWeight: "700", marginTop: 2 },

    scroll: { flex: 1 },
    scrollContent: { padding: 16, paddingBottom: 60 },

    // ── Status badge
    statusRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
    statusBadge: { borderRadius: 10, paddingHorizontal: 12, paddingVertical: 4 },
    statusText: { fontSize: 12, fontWeight: "700" },

    // ── Section
    sectionTitle: {
      fontSize: 11, fontWeight: "700", color: C.sub,
      textTransform: "uppercase", letterSpacing: 0.8,
      marginTop: 20, marginBottom: 10,
    },
    divider: { height: 1, backgroundColor: C.border, marginVertical: 14 },

    // ── Card
    card: {
      backgroundColor: C.card,
      borderRadius: 16,
      padding: 16,
      marginBottom: 12,
      ...shadow(0.05, 2, 8, 2),
    },

    // ── Key-value rows
    row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 4 },
    rowLabel: { fontSize: 13, color: C.sub },
    rowValue: { fontSize: 13, fontWeight: "600", color: C.text },
    rowValueRed: { color: "#EF5350" },
    rowValueOrange: { color: "#FF8F00" },
    rowValueGreen: { color: "#00C897" },
    rowValueBlue: { color: "#3B82F6" },

    // ── Progress bar
    progressBar: { height: 5, backgroundColor: C.border, borderRadius: 3, marginTop: 10, marginBottom: 2 },
    progressFill: { height: 5, borderRadius: 3 },

    // ── Debit instruction chip
    debitChip: {
      backgroundColor: C.accentDim,
      borderRadius: 10,
      padding: 12,
      marginTop: 4,
    },
    debitText: { fontSize: 12, color: C.accent, fontWeight: "600", lineHeight: 18 },

    // ── Payment rows (SU PAGO EN PESOS)
    paymentRow: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 6,
      gap: 8,
    },
    paymentDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#00C897" },
    paymentDate: { fontSize: 12, color: C.sub, minWidth: 64 },
    paymentDesc: { flex: 1, fontSize: 13, color: C.text, fontWeight: "600" },
    paymentAmount: { fontSize: 13, fontWeight: "700", color: "#00C897" },
    paymentMeta: { fontSize: 11, color: C.sub, marginLeft: 16, marginBottom: 4 },

    // ── Cuotas a vencer
    cuotaRow: { flexDirection: "row", alignItems: "center", paddingVertical: 4 },
    cuotaLabel: { fontSize: 13, color: C.text, width: 100 },
    cuotaBarWrap: { flex: 1, height: 4, backgroundColor: C.border, borderRadius: 2, marginHorizontal: 8 },
    cuotaBar: { height: 4, borderRadius: 2, backgroundColor: C.accent },
    cuotaAmount: { fontSize: 13, fontWeight: "700", color: C.text, minWidth: 90, textAlign: "right" },

    // ── Transaction rows (Consumos)
    txRow: { flexDirection: "row", alignItems: "center", paddingVertical: 5, gap: 6 },
    txBullet: { width: 5, height: 5, borderRadius: 3, backgroundColor: C.border, marginTop: 1 },
    txDesc: { flex: 1, fontSize: 13, color: C.text },
    txBadge: {
      fontSize: 11, fontWeight: "700",
      backgroundColor: C.accent,
      color: "#0A3D2E",
      paddingHorizontal: 6, paddingVertical: 2,
      borderRadius: 6, overflow: "hidden",
    },
    txBadgeRed: { backgroundColor: "#EF535022", color: "#EF5350" },
    txBadgeGray: { backgroundColor: C.border + "AA", color: C.sub },
    txAmount: { fontSize: 12, fontWeight: "600", color: C.text, minWidth: 80, textAlign: "right" },
    txAmountGreen: { color: "#00C897" },
    txAmountRed: { color: "#EF5350" },

    // ── Next period
    nextRow: { flexDirection: "row", gap: 8, marginTop: 4 },
    nextChip: {
      flex: 1, flexDirection: "row", alignItems: "center",
      backgroundColor: C.bg, borderRadius: 8,
      paddingHorizontal: 10, paddingVertical: 6, gap: 6,
    },
    nextChipLabel: { fontSize: 10, color: C.sub, fontWeight: "600" },
    nextChipValue: { fontSize: 13, color: C.text, fontWeight: "700" },

    // ── Actions
    actionsRow: { flexDirection: "row", gap: 10, marginTop: 8 },
    actionBtn: {
      flex: 1, borderRadius: 12, paddingVertical: 12,
      alignItems: "center", borderWidth: 1,
    },
    actionBtnText: { fontSize: 13, fontWeight: "700" },
    pdfBtn: { borderColor: C.accent, backgroundColor: C.accentDim },
    pdfBtnText: { color: C.accent },
    deleteBtn: { borderColor: "#EF535033", backgroundColor: "#EF535011", flex: 0, paddingHorizontal: 18 },
    deleteBtnText: { color: "#EF5350" },

    // ── PDF overlay
    pdfOverlay: { flex: 1, backgroundColor: "#000" },
    pdfHeader: {
      backgroundColor: C.headerBg,
      paddingTop: Platform.OS === "ios" ? 52 : 44,
      paddingBottom: 14, paddingHorizontal: 20,
      flexDirection: "row", alignItems: "center", gap: 12,
    },
    pdfHeaderTitle: { color: "#FFF", fontSize: 15, fontWeight: "700", flex: 1 },
    pdfCloseBtn: { color: "#FFF", fontSize: 16, fontWeight: "700" },
  });
}

// ── PDF Viewer ────────────────────────────────────────────────────────────────

function PdfViewer({ pdfData, pdfName, onClose, s }: {
  pdfData: string;
  pdfName: string;
  onClose: () => void;
  s: ReturnType<typeof makeStyles>;
}) {
  return (
    <Modal visible animationType="slide" statusBarTranslucent>
      <View style={s.pdfOverlay}>
        <View style={s.pdfHeader}>
          <TouchableOpacity onPress={onClose}>
            <Text style={s.pdfCloseBtn}>✕ Cerrar</Text>
          </TouchableOpacity>
          <Text style={s.pdfHeaderTitle} numberOfLines={1}>{pdfName}</Text>
        </View>
        {Platform.OS === "web" ? (
          // @ts-ignore
          <iframe
            src={`data:application/pdf;base64,${pdfData}`}
            style={{ flex: 1, border: "none", width: "100%", height: "100%" }}
            title={pdfName}
          />
        ) : (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
            <Text style={{ color: "#FFF", fontSize: 14 }}>Vista de PDF solo disponible en web.</Text>
          </View>
        )}
      </View>
    </Modal>
  );
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function StatementDetailScreen() {
  const { statementId } = useLocalSearchParams<{ statementId: string }>();
  const router = useRouter();
  const { colors: C } = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);

  const [stmt, setStmt] = useState<CreditCardStatement | null>(null);
  const [debt, setDebt] = useState<Debt | null>(null);
  const [viewingPdf, setViewingPdf] = useState(false);
  const nativePdfCallbackRef = useRef<((text: string) => void) | null>(null);
  const [nativePdfBase64, setNativePdfBase64] = useState<string | null>(null);
  const [attaching, setAttaching] = useState(false);

  const load = useCallback(async () => {
    if (!statementId) return;
    const st = await getStatementById(statementId);
    if (!st) return;
    setStmt(st);
    const d = await getDebtById(st.debtId);
    if (d) setDebt(d as Debt);
  }, [statementId]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  // ── Attach / replace PDF ───────────────────────────────────────────────────

  async function attachPdf() {
    if (!stmt) return;
    setAttaching(true);
    if (Platform.OS === "web") {
      await new Promise<void>((resolve) => {
        const input = document.createElement("input");
        input.type = "file";
        input.accept = "application/pdf";
        input.onchange = async (e: any) => {
          const file = e.target.files?.[0];
          if (!file) { setAttaching(false); resolve(); return; }
          if (file.size > 10 * 1024 * 1024) {
            Alert.alert("Archivo muy grande", "El PDF no puede superar 10 MB.");
            setAttaching(false); resolve(); return;
          }
          const arrayBuffer = await file.arrayBuffer();
          const uint8 = new Uint8Array(arrayBuffer);
          let binary = "";
          uint8.forEach((b) => { binary += String.fromCharCode(b); });
          const base64 = btoa(binary);
          const parsed = await parseStatementPdf(arrayBuffer);
          await updateStatement(stmt.id, {
            pdfName: file.name,
            pdfData: base64,
            parsedData: parsed ? JSON.stringify(parsed) : null,
            closingDate: stmt.closingDate || parsed?.closingDate || null,
            dueDate: stmt.dueDate || parsed?.dueDate || null,
            totalAmount: stmt.totalAmount || parsed?.totalAmount || 0,
            minPayment: stmt.minPayment ?? parsed?.minPayment ?? null,
          });
          await load();
          setAttaching(false);
          resolve();
        };
        input.click();
      });
    } else {
      const result = await DocumentPicker.getDocumentAsync({ type: "application/pdf", copyToCacheDirectory: true });
      if (result.canceled) { setAttaching(false); return; }
      const asset = result.assets[0];
      if (asset.size && asset.size > 10 * 1024 * 1024) {
        Alert.alert("Archivo muy grande", "El PDF no puede superar 10 MB.");
        setAttaching(false); return;
      }
      const base64 = await FileSystem.readAsStringAsync(asset.uri, { encoding: FileSystem.EncodingType.Base64 });
      nativePdfCallbackRef.current = async (text: string) => {
        const parsed = parseText(text);
        await updateStatement(stmt.id, {
          pdfName: asset.name,
          pdfData: base64,
          parsedData: JSON.stringify(parsed),
          closingDate: stmt.closingDate || parsed.closingDate || null,
          dueDate: stmt.dueDate || parsed.dueDate || null,
          totalAmount: stmt.totalAmount || parsed.totalAmount || 0,
          minPayment: stmt.minPayment ?? parsed.minPayment ?? null,
        });
        await load();
        setAttaching(false);
        setNativePdfBase64(null);
      };
      setNativePdfBase64(base64);
    }
  }

  // ── Delete ─────────────────────────────────────────────────────────────────

  function confirmDelete() {
    if (!stmt) return;
    Alert.alert(
      "Eliminar resumen",
      `¿Eliminar el resumen de ${fmtMonth(stmt.month)}? Esta acción no se puede deshacer.`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar", style: "destructive",
          onPress: async () => {
            await deleteStatement(stmt.id);
            router.back();
          },
        },
      ]
    );
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  if (!stmt || !debt) {
    return (
      <View style={[s.container, { justifyContent: "center", alignItems: "center" }]}>
        <Text style={{ color: C.sub }}>Cargando…</Text>
      </View>
    );
  }

  const pd = parsePd(stmt.parsedData);
  const remaining = stmt.totalAmount - stmt.paidAmount;
  const pctPaid = stmt.totalAmount > 0 ? stmt.paidAmount / stmt.totalAmount : 0;
  const statusColor = STATUS_COLOR[stmt.paymentStatus];
  const maxCuota = pd?.cuotasAVencer?.length
    ? pd.cuotasAVencer.reduce((m, c) => Math.max(m, c.amount), 1)
    : 1;

  // Split transactions: cuotas vs consumos únicos vs créditos
  const allTx = pd?.transactions ?? [];
  const credits = allTx.filter((tx) => tx.amount < 0);
  const cuotaTx = allTx.filter((tx) => tx.amount >= 0 && tx.cuotaTotal > 1);
  const singleTx = allTx.filter((tx) => tx.amount >= 0 && tx.cuotaTotal <= 1);

  return (
    <View style={s.container}>
      {/* ── Header ── */}
      <View style={s.header}>
        <View style={s.headerRow}>
          <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
            <Text style={s.backIcon}>‹</Text>
          </TouchableOpacity>
          <View style={s.headerInfo}>
            <Text style={s.headerTitle}>{fmtMonth(stmt.month)}</Text>
            <Text style={s.headerSub}>💳 {debt.name} · {debt.lender ?? "Tarjeta"}</Text>
          </View>
          <TouchableOpacity style={s.headerTrashBtn} onPress={confirmDelete}>
            <AppIcon name="trash" size={20} color="rgba(255,255,255,0.65)" />
          </TouchableOpacity>
        </View>
      </View>

      {/* ── Status strip ── */}
      <View style={s.strip}>
        <View style={s.pill}>
          <Text style={s.pillLabel}>Total</Text>
          <Text style={s.pillValue}>{formatAmount(stmt.totalAmount, debt.currency)}</Text>
        </View>
        {stmt.minPayment != null && (
          <View style={s.pill}>
            <Text style={s.pillLabel}>Pago mínimo</Text>
            <Text style={s.pillValueSm}>{formatAmount(stmt.minPayment, debt.currency)}</Text>
          </View>
        )}
        <View style={s.pill}>
          <Text style={s.pillLabel}>Pagado</Text>
          <Text style={[s.pillValue, { color: "#00C897" }]}>{formatAmount(stmt.paidAmount, debt.currency)}</Text>
        </View>
      </View>

      <ScrollView style={s.scroll} contentContainerStyle={s.scrollContent} showsVerticalScrollIndicator={false}>

        {/* ── Status + progress ── */}
        <View style={s.card}>
          <View style={s.statusRow}>
            <Text style={{ fontSize: 14, fontWeight: "700", color: C.text }}>Estado del pago</Text>
            <View style={[s.statusBadge, { backgroundColor: statusColor + "22" }]}>
              <Text style={[s.statusText, { color: statusColor }]}>{STATUS_LABEL[stmt.paymentStatus]}</Text>
            </View>
          </View>

          {/* Fechas */}
          <View style={s.row}>
            <Text style={s.rowLabel}>Fecha de cierre</Text>
            <Text style={s.rowValue}>{fmtDate(stmt.closingDate)}</Text>
          </View>
          <View style={s.row}>
            <Text style={s.rowLabel}>Vencimiento</Text>
            <Text style={[s.rowValue, stmt.paymentStatus !== "paid" && stmt.paymentStatus !== "pending" && s.rowValueOrange]}>
              {fmtDate(stmt.dueDate)}
            </Text>
          </View>
          {remaining > 0 && (
            <View style={s.row}>
              <Text style={s.rowLabel}>Saldo pendiente</Text>
              <Text style={[s.rowValue, s.rowValueRed]}>{formatAmount(remaining, debt.currency)}</Text>
            </View>
          )}

          {/* Progress bar */}
          <View style={s.progressBar}>
            <View style={[s.progressFill, { width: `${Math.round(pctPaid * 100)}%` as any, backgroundColor: statusColor }]} />
          </View>
          <Text style={{ fontSize: 11, color: C.sub, textAlign: "right", marginTop: 2 }}>
            {Math.round(pctPaid * 100)}% pagado
          </Text>
        </View>

        {/* ── Instrucción de débito ── */}
        {pd?.debitInstruction && (
          <View style={s.debitChip}>
            <Text style={s.debitText}>🏦 {pd.debitInstruction}</Text>
          </View>
        )}

        {/* ── Pagos recibidos (SU PAGO EN PESOS del resumen anterior) ── */}
        {pd?.payments && pd.payments.length > 0 && (
          <>
            <Text style={s.sectionTitle}>✅ Pagos recibidos del período anterior</Text>
            <View style={s.card}>
              {pd.payments.map((p, i) => (
                <View key={i}>
                  <View style={s.paymentRow}>
                    <View style={s.paymentDot} />
                    <Text style={s.paymentDate}>{fmtDateShort(p.date)}</Text>
                    <Text style={s.paymentDesc}>{p.description}</Text>
                    <Text style={s.paymentAmount}>{fmtARS(p.amount)}</Text>
                  </View>
                  {(p.tcRate || p.usdAmount) && (
                    <Text style={s.paymentMeta}>
                      {p.tcRate ? `TC ${p.tcRate.toLocaleString("es-AR")}` : ""}
                      {p.tcRate && p.usdAmount ? " · " : ""}
                      {p.usdAmount ? `U$S ${p.usdAmount.toFixed(2)} cancelado` : ""}
                    </Text>
                  )}
                </View>
              ))}
              {pd.payments.length > 1 && (
                <View style={[s.row, { marginTop: 6, borderTopWidth: 1, borderTopColor: C.border, paddingTop: 6 }]}>
                  <Text style={[s.rowLabel, { fontWeight: "700" }]}>Total pagado período ant.</Text>
                  <Text style={[s.rowValue, { color: "#00C897" }]}>
                    {fmtARS(pd.payments.reduce((a, p) => a + p.amount, 0))}
                  </Text>
                </View>
              )}
            </View>
          </>
        )}

        {/* ── Desglose financiero ── */}
        {pd && (pd.consumosTotal != null || pd.interestAmount > 0 || pd.punitoryAmount > 0 || pd.tnaRate != null) && (
          <>
            <Text style={s.sectionTitle}>📊 Desglose financiero</Text>
            <View style={s.card}>
              {pd.consumosTotal != null && pd.consumosTotal > 0 && (
                <View style={s.row}>
                  <Text style={s.rowLabel}>Consumos</Text>
                  <Text style={s.rowValue}>{fmtARS(pd.consumosTotal)}</Text>
                </View>
              )}
              {pd.interestAmount > 0 && (
                <View style={s.row}>
                  <Text style={s.rowLabel}>Intereses financiación</Text>
                  <Text style={[s.rowValue, s.rowValueOrange]}>{fmtARS(pd.interestAmount)}</Text>
                </View>
              )}
              {pd.punitoryAmount > 0 && (
                <View style={s.row}>
                  <Text style={s.rowLabel}>Intereses punitorios ⚠️</Text>
                  <Text style={[s.rowValue, s.rowValueRed]}>{fmtARS(pd.punitoryAmount)}</Text>
                </View>
              )}
              {pd.ivaAmount > 0 && (
                <View style={s.row}>
                  <Text style={s.rowLabel}>IVA s/intereses</Text>
                  <Text style={s.rowValue}>{fmtARS(pd.ivaAmount)}</Text>
                </View>
              )}
              {pd.totalUsd > 0 && (
                <View style={s.row}>
                  <Text style={s.rowLabel}>Saldo en USD</Text>
                  <Text style={[s.rowValue, s.rowValueBlue]}>
                    U$S {pd.totalUsd.toLocaleString("es-AR", { minimumFractionDigits: 2 })}
                  </Text>
                </View>
              )}
              {pd.tnaRate != null && (
                <View style={s.row}>
                  <Text style={s.rowLabel}>TNA</Text>
                  <Text style={[s.rowValue, pd.tnaRate > 80 ? s.rowValueOrange : {}]}>
                    {pd.tnaRate.toFixed(3)}%
                  </Text>
                </View>
              )}
              {(pd.bank || pd.cardType) && (
                <View style={s.row}>
                  <Text style={s.rowLabel}>Banco / Red</Text>
                  <Text style={s.rowValue}>{[pd.cardType, pd.bank].filter(Boolean).join(" · ")}</Text>
                </View>
              )}
              {(pd as any).tarjetas && (pd as any).tarjetas.length > 0 && (
                <View style={[s.row, { alignItems: "flex-start" }]}>
                  <Text style={s.rowLabel}>Plásticos</Text>
                  <Text style={[s.rowValue, { textAlign: "right", flex: 1 }]}>
                    {(pd as any).tarjetas.join(" · ")}
                  </Text>
                </View>
              )}
            </View>
          </>
        )}

        {/* ── Cuotas a vencer ── */}
        {pd?.cuotasAVencer && pd.cuotasAVencer.length > 0 && (
          <>
            <Text style={s.sectionTitle}>🗓 Cuotas a vencer</Text>
            <View style={s.card}>
              {pd.cuotasAVencer.map((c) => (
                <View key={c.month} style={s.cuotaRow}>
                  <Text style={s.cuotaLabel}>{fmtMonth(c.month)}</Text>
                  <View style={s.cuotaBarWrap}>
                    <View style={[s.cuotaBar, { width: `${Math.round((c.amount / maxCuota) * 100)}%` as any }]} />
                  </View>
                  <Text style={s.cuotaAmount}>{fmtARS(c.amount)}</Text>
                </View>
              ))}
              <View style={[s.divider, { marginTop: 6, marginBottom: 6 }]} />
              <View style={s.row}>
                <Text style={[s.rowLabel, { fontWeight: "700" }]}>Total comprometido</Text>
                <Text style={[s.rowValue, { color: C.accent }]}>
                  {fmtARS(pd.cuotasAVencer.reduce((a, c) => a + c.amount, 0))}
                </Text>
              </View>
            </View>
          </>
        )}

        {/* ── Consumos (all transactions) ── */}
        {allTx.length > 0 && (
          <>
            <Text style={s.sectionTitle}>🛒 Consumos ({allTx.filter(tx => tx.amount >= 0).length})</Text>
            <View style={s.card}>
              {/* Compras en cuotas */}
              {cuotaTx.length > 0 && (
                <>
                  <Text style={{ fontSize: 11, color: C.sub, fontWeight: "700", marginBottom: 6, letterSpacing: 0.4 }}>
                    EN CUOTAS ({cuotaTx.length})
                  </Text>
                  {cuotaTx.map((tx, i) => {
                    const isLast = tx.cuotaActual === tx.cuotaTotal;
                    return (
                      <View key={`cuota-${i}`} style={s.txRow}>
                        <View style={s.txBullet} />
                        <Text style={s.txDesc} numberOfLines={1}>{tx.description}</Text>
                        <Text style={[s.txBadge, isLast && s.txBadgeRed]}>
                          {tx.cuotaActual}/{tx.cuotaTotal}{isLast ? " 🏁" : ""}
                        </Text>
                        <Text style={s.txAmount}>{fmtARS(tx.amount)}</Text>
                      </View>
                    );
                  })}
                </>
              )}

              {/* Consumos únicos */}
              {singleTx.length > 0 && (
                <>
                  {cuotaTx.length > 0 && <View style={[s.divider, { marginVertical: 8 }]} />}
                  <Text style={{ fontSize: 11, color: C.sub, fontWeight: "700", marginBottom: 6, letterSpacing: 0.4 }}>
                    PAGO ÚNICO ({singleTx.length})
                  </Text>
                  {singleTx.map((tx, i) => (
                    <View key={`single-${i}`} style={s.txRow}>
                      <View style={s.txBullet} />
                      <Text style={s.txDesc} numberOfLines={1}>{tx.description}</Text>
                      {(tx as any).amountUsd && (
                        <Text style={s.txBadgeGray}>U$S {(tx as any).amountUsd.toFixed(2)}</Text>
                      )}
                      <Text style={s.txAmount}>{fmtARS(tx.amount)}</Text>
                    </View>
                  ))}
                </>
              )}

              {/* Subtotal consumos */}
              {(cuotaTx.length > 0 || singleTx.length > 0) && (
                <>
                  <View style={[s.divider, { marginVertical: 6 }]} />
                  <View style={s.row}>
                    <Text style={[s.rowLabel, { fontWeight: "700" }]}>Subtotal consumos</Text>
                    <Text style={[s.rowValue, { fontWeight: "700" }]}>
                      {fmtARS([...cuotaTx, ...singleTx].reduce((a, t) => a + t.amount, 0))}
                    </Text>
                  </View>
                </>
              )}
            </View>

            {/* Créditos / devoluciones */}
            {credits.length > 0 && (
              <>
                <Text style={[s.sectionTitle, { marginTop: 10 }]}>↩️ Devoluciones / Notas de crédito</Text>
                <View style={s.card}>
                  {credits.map((tx, i) => (
                    <View key={`credit-${i}`} style={s.txRow}>
                      <View style={[s.txBullet, { backgroundColor: "#00C897" }]} />
                      <Text style={s.txDesc} numberOfLines={1}>{tx.description}</Text>
                      <Text style={[s.txAmount, s.txAmountGreen]}>{fmtARS(tx.amount)}</Text>
                    </View>
                  ))}
                  <View style={[s.divider, { marginVertical: 6 }]} />
                  <View style={s.row}>
                    <Text style={[s.rowLabel, { fontWeight: "700" }]}>Total devoluciones</Text>
                    <Text style={[s.rowValue, { color: "#00C897", fontWeight: "700" }]}>
                      {fmtARS(credits.reduce((a, t) => a + t.amount, 0))}
                    </Text>
                  </View>
                </View>
              </>
            )}
          </>
        )}

        {/* ── Próximo período ── */}
        {(pd?.nextClosingDate || pd?.nextDueDate) && (
          <>
            <Text style={s.sectionTitle}>📅 Próximo período</Text>
            <View style={s.nextRow}>
              {pd?.nextClosingDate && (
                <View style={s.nextChip}>
                  <Text style={s.nextChipLabel}>Próx. cierre</Text>
                  <Text style={s.nextChipValue}>{fmtDate(pd.nextClosingDate)}</Text>
                </View>
              )}
              {pd?.nextDueDate && (
                <View style={s.nextChip}>
                  <Text style={s.nextChipLabel}>Próx. vto.</Text>
                  <Text style={s.nextChipValue}>{fmtDate(pd.nextDueDate)}</Text>
                </View>
              )}
            </View>
          </>
        )}

        {/* ── Actions ── */}
        <View style={s.actionsRow}>
          {stmt.pdfData ? (
            <TouchableOpacity style={[s.actionBtn, s.pdfBtn]} onPress={() => setViewingPdf(true)}>
              <Text style={[s.actionBtnText, s.pdfBtnText]}>📄 Ver PDF</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[s.actionBtn, { borderColor: C.border, backgroundColor: "transparent" }]}
              onPress={attachPdf}
              disabled={attaching}
            >
              <Text style={[s.actionBtnText, { color: attaching ? C.sub : C.accent }]}>
                {attaching ? "⏳ Cargando…" : "📎 Adjuntar PDF"}
              </Text>
            </TouchableOpacity>
          )}
        </View>

      </ScrollView>

      {/* ── PDF Viewer ── */}
      {viewingPdf && stmt.pdfData && (
        <PdfViewer
          pdfData={stmt.pdfData}
          pdfName={stmt.pdfName ?? "Resumen.pdf"}
          onClose={() => setViewingPdf(false)}
          s={s}
        />
      )}

      {/* ── Native PDF extractor ── */}
      <PdfTextExtractor
        pdfBase64={nativePdfBase64}
        onText={(text) => {
          const cb = nativePdfCallbackRef.current;
          nativePdfCallbackRef.current = null;
          if (cb) cb(text);
        }}
        onError={() => {
          nativePdfCallbackRef.current = null;
          setAttaching(false);
          setNativePdfBase64(null);
        }}
      />
    </View>
  );
}
