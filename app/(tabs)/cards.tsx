import React, { useCallback, useMemo, useRef, useState } from "react";
import {
  Alert,
  Dimensions,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { useFocusEffect, useRouter } from "expo-router";
import { getAllDebts, deleteDebt, updateDebt } from "../../src/repositories/debtRepository";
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
import BottomNav from "../../src/components/BottomNav";
import { useTheme } from "../../src/theme/ThemeContext";
import type { AppColors } from "../../src/theme";
import AppIcon from "../../src/components/AppIcon";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system";

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmtMonth(ym: string): string {
  try {
    const [y, m] = ym.split("-");
    return new Date(Number(y), Number(m) - 1, 1).toLocaleDateString("es-AR", { month: "long", year: "numeric" });
  } catch { return ym; }
}

function fmtDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return new Date(iso + "T12:00:00").toLocaleDateString("es-AR", { day: "2-digit", month: "short", year: "numeric" });
  } catch { return iso; }
}

function fmtDateShort(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return new Date(iso + "T12:00:00").toLocaleDateString("es-AR", { day: "2-digit", month: "short" });
  } catch { return iso; }
}

function todayISO(): string { return new Date().toISOString().slice(0, 10); }
function currentMonth(): string { return new Date().toISOString().slice(0, 7); }
function fmtARS(n: number): string {
  return "$\u00a0" + n.toLocaleString("es-AR", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

const STATUS_COLOR: Record<CreditCardStatement["paymentStatus"], string> = {
  unpaid: "#EF5350", partial: "#FF8F00", paid: "#00C897", pending: "#3B82F6",
};
const STATUS_LABEL: Record<CreditCardStatement["paymentStatus"], string> = {
  unpaid: "Impago", partial: "Pago parcial", paid: "Pagado", pending: "Período abierto",
};

// ── Card network config ───────────────────────────────────────────────────────

type CardNetwork = "Visa" | "Mastercard" | "Amex" | "Cabal" | "Naranja" | "Otra";

const NETWORK_BG: Record<CardNetwork, string> = {
  Visa:       "#0A1A5E",
  Mastercard: "#1A1A1A",
  Amex:       "#005A8E",
  Cabal:      "#8B0000",
  Naranja:    "#C94700",
  Otra:       "#1E293B",
};

function detectNetwork(name: string): CardNetwork {
  const n = name.toLowerCase();
  if (n.includes("visa")) return "Visa";
  if (n.includes("mastercard") || n.includes("master")) return "Mastercard";
  if (n.includes("amex") || n.includes("american")) return "Amex";
  if (n.includes("cabal")) return "Cabal";
  if (n.includes("naranja")) return "Naranja";
  return "Otra";
}

const SCREEN_W = Dimensions.get("window").width;
const PEEK     = 32;
const GAP      = 14;
const C_CARD_W = SCREEN_W - PEEK * 2;
const C_CARD_H = Math.round(C_CARD_W / 1.586);
const SNAP_W   = C_CARD_W + GAP;

function ChipSvg({ size = 38 }: { size?: number }) {
  const s = size;
  return (
    <Svg width={s} height={s * 0.76} viewBox="0 0 38 29">
      {/* Outer shell */}
      <Rect x="0" y="0" width="38" height="29" rx="5" fill="#C8A951" />
      {/* Inner grid lines */}
      <Rect x="13" y="0" width="1.5" height="29" fill="#A8892E" />
      <Rect x="23.5" y="0" width="1.5" height="29" fill="#A8892E" />
      <Rect x="0" y="9" width="38" height="1.5" fill="#A8892E" />
      <Rect x="0" y="18.5" width="38" height="1.5" fill="#A8892E" />
      {/* Center contact */}
      <Rect x="13" y="9" width="12" height="11" rx="1" fill="#B8991E" />
    </Svg>
  );
}

// ── Network logo SVGs ─────────────────────────────────────────────────────────

function NetworkLogo({ network, height = 22 }: { network: CardNetwork; height?: number }) {
  if (network === "Mastercard") {
    const w = height * 1.7;
    return (
      <Svg width={w} height={height} viewBox="0 0 51 32">
        <Circle cx="18" cy="16" r="15" fill="#EB001B" />
        <Circle cx="33" cy="16" r="15" fill="#F79E1B" fillOpacity="0.85" />
      </Svg>
    );
  }
  if (network === "Visa") {
    const w = height * 2.2;
    return (
      <Svg width={w} height={height} viewBox="0 0 72 24">
        {/* V */}
        <Path d="M0 2L10 22H20L10 2Z" fill="#F5C518" />
        <Path d="M10 22H20L30 2H20Z" fill="#F5C518" />
        {/* I */}
        <Rect x="33" y="2" width="6" height="20" rx="1" fill="#F5C518" />
        {/* S */}
        <Path d="M44 2C44 2 42 2 42 6C42 10 50 10 50 14C50 18 48 22 44 22H56C56 22 58 18 58 14C58 10 50 10 50 6C50 2 52 2 56 2H44Z" fill="#F5C518" />
        {/* A */}
        <Path d="M62 22L66 2L70 22H62Z" fill="#F5C518" />
        <Path d="M62 14H70" stroke="#0A1A5E" strokeWidth="2.5" />
      </Svg>
    );
  }
  if (network === "Amex") {
    const w = height * 2.4;
    return (
      <Svg width={w} height={height} viewBox="0 0 72 24">
        <Rect x="0" y="4" width="72" height="16" rx="3" fill="rgba(255,255,255,0.15)" />
        <Path d="M6 18L12 6L18 18H6ZM12 6L15 14H9L12 6Z" fill="white" />
        <Path d="M20 6H32V9H23.5V11H31.5V14H23.5V15.5H32V18H20V6Z" fill="white" />
        <Path d="M34 18L40 12L34 6H40L44 10L48 6H54L48 12L54 18H48L44 14L40 18H34Z" fill="white" />
      </Svg>
    );
  }
  if (network === "Cabal") {
    const w = height * 2.2;
    return (
      <Svg width={w} height={height} viewBox="0 0 66 24">
        <Rect x="0" y="2" width="66" height="20" rx="4" fill="rgba(255,255,255,0.15)" />
        <Path d="M8 12C8 8 11 6 15 6H18V9H15C13 9 11 10.5 11 12C11 13.5 13 15 15 15H18V18H15C11 18 8 16 8 12Z" fill="white"/>
        <Rect x="21" y="6" width="3" height="12" fill="white"/>
        <Path d="M27 6H33C36 6 38 8 38 10C38 12 36 14 33 14H30V18H27V6ZM30 11H33C34 11 35 10.5 35 10C35 9.5 34 9 33 9H30V11Z" fill="white"/>
        <Path d="M41 18L46 6L51 18H47.5L46 14L44.5 18H41Z" fill="white"/>
        <Path d="M53 6H63V9H56V11H62.5V14H56V15H63V18H53V6Z" fill="white"/>
      </Svg>
    );
  }
  if (network === "Naranja") {
    const w = height * 1.3;
    return (
      <Svg width={w} height={height} viewBox="0 0 32 24">
        <Rect x="0" y="0" width="32" height="24" rx="4" fill="rgba(255,255,255,0.15)" />
        {/* Stylized N */}
        <Path d="M6 6V18L12 10V18" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
        <Path d="M16 6V18M16 6L26 18M26 18V6" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
      </Svg>
    );
  }
  // Otra
  const w = height * 1.5;
  return (
    <Svg width={w} height={height} viewBox="0 0 36 24">
      <Rect x="0" y="0" width="36" height="24" rx="4" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" fill="none"/>
      <Path d="M6 8C6 7 7 6 8 6H28C29 6 30 7 30 8V16C30 17 29 18 28 18H8C7 18 6 17 6 16V8Z" stroke="rgba(255,255,255,0.4)" strokeWidth="1" fill="none"/>
    </Svg>
  );
}

// ── Types ─────────────────────────────────────────────────────────────────────

interface CardItem {
  debt: Debt;
  statements: CreditCardStatement[];
  pendingAmount: number;
  unpaidStatements: number;
  nextDueDate: string | null;
}

type SheetMode = "add" | "pay" | null;

// ── Styles ────────────────────────────────────────────────────────────────────

function makeStyles(C: AppColors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: C.bg },
    header: {
      backgroundColor: C.headerBg,
      paddingTop: Platform.OS === "ios" ? 52 : 44,
      paddingBottom: 16,
      paddingHorizontal: 20,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    headerTitle: { color: "#FFF", fontSize: 26, fontWeight: "800" },
    headerActions: { flexDirection: "row", gap: 8 },
    addBtn: { backgroundColor: C.accent, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 18 },
    addBtnText: { color: "#0A3D2E", fontWeight: "700", fontSize: 13 },
    addStmtBtn: {
      backgroundColor: "rgba(255,255,255,0.15)",
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: "rgba(255,255,255,0.2)",
    },
    addStmtBtnText: { color: "#FFF", fontWeight: "700", fontSize: 13 },

    scroll: { flex: 1 },
    scrollContent: { paddingTop: 24, paddingBottom: 100 },

    // Dots
    dotsRow: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 6, marginBottom: 20 },
    dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.border },
    dotActive: { width: 20, backgroundColor: C.accent },

    // Payment status card
    payCard: {
      backgroundColor: C.card,
      borderRadius: 16,
      padding: 16,
      marginHorizontal: 16,
      marginBottom: 16,
      ...shadow(0.05, 2, 8, 2),
    },
    payCardTitle: { fontSize: 11, fontWeight: "700", color: C.sub, marginBottom: 12, textTransform: "uppercase", letterSpacing: 0.8 },
    payCardRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
    payCardLabel: { fontSize: 13, color: C.sub },
    payCardValue: { fontSize: 14, fontWeight: "700", color: C.text },
    payCardValueRed: { color: "#EF5350" },
    payCardValueOrange: { color: "#FF8F00" },
    payBtn: { marginTop: 14, backgroundColor: "#00C897", borderRadius: 12, paddingVertical: 13, alignItems: "center" },
    payBtnText: { color: "#0A3D2E", fontWeight: "800", fontSize: 14 },
    payBtnDisabled: { backgroundColor: C.border },
    payBtnTextDisabled: { color: C.sub },

    // Section label
    sectionLabel: {
      fontSize: 11,
      fontWeight: "700",
      color: C.sub,
      textTransform: "uppercase",
      letterSpacing: 1,
      marginHorizontal: 16,
      marginTop: 4,
      marginBottom: 10,
    },

    // Statement rows
    stmtRow: {
      backgroundColor: C.card,
      borderRadius: 14,
      paddingHorizontal: 16,
      paddingVertical: 14,
      marginHorizontal: 16,
      marginBottom: 8,
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      ...shadow(0.04, 1, 4, 1),
    },
    stmtMonth: { fontSize: 15, fontWeight: "800", color: C.text },
    stmtDate: { fontSize: 12, color: C.sub },
    stmtTotal: { fontSize: 13, fontWeight: "600", color: C.text },
    stmtPending: { fontSize: 13, fontWeight: "600", color: "#EF5350" },
    statusBadge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
    statusText: { fontSize: 11, fontWeight: "700" },
    stmtChevron: { fontSize: 18, color: C.sub },

    // Empty statements
    stmtEmpty: { alignItems: "center", paddingVertical: 32, paddingHorizontal: 16 },
    stmtEmptyText: { color: C.sub, fontSize: 15, fontWeight: "600", marginTop: 12, marginBottom: 4 },
    stmtEmptyHint: { color: C.sub, fontSize: 13, textAlign: "center", opacity: 0.7 },

    // Delete card action
    deleteCardBtn: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      marginTop: 24,
      marginHorizontal: 16,
      paddingVertical: 12,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: C.border,
    },
    deleteCardBtnText: { color: C.sub, fontSize: 13, fontWeight: "600" },

    // Empty screen
    empty: { alignItems: "center", paddingVertical: 60, paddingHorizontal: 32 },
    emptyTitle: { fontSize: 17, fontWeight: "700", color: C.text, marginBottom: 6, marginTop: 16 },
    emptySub: { fontSize: 13, color: C.sub, textAlign: "center", lineHeight: 20, marginBottom: 24 },
    emptyBtn: { backgroundColor: C.accent, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 14 },
    emptyBtnText: { color: "#0A3D2E", fontWeight: "700", fontSize: 15 },

    // Modal sheets
    overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.55)", justifyContent: "flex-end" },
    sheet: {
      backgroundColor: C.card,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      padding: 24,
      paddingBottom: Platform.OS === "ios" ? 40 : 28,
      maxHeight: "90%" as any,
    },
    sheetTitle: { fontSize: 18, fontWeight: "800", color: C.text, marginBottom: 20 },
    fieldLabel: { fontSize: 11, fontWeight: "700", color: C.sub, textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 6 },
    input: {
      backgroundColor: C.bg,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: C.border,
      paddingHorizontal: 14,
      paddingVertical: 11,
      fontSize: 15,
      color: C.text,
      marginBottom: 14,
    },
    row2: { flexDirection: "row", gap: 12 },
    halfField: { flex: 1 },
    sheetBtnRow: { flexDirection: "row", gap: 10, marginTop: 6 },
    cancelBtn: { flex: 1, borderRadius: 14, paddingVertical: 14, alignItems: "center", borderWidth: 1, borderColor: C.border },
    cancelBtnText: { color: C.sub, fontWeight: "700", fontSize: 15 },
    confirmBtn: { flex: 1, borderRadius: 14, paddingVertical: 14, alignItems: "center", backgroundColor: C.accent },
    confirmBtnText: { color: "#0A3D2E", fontWeight: "800", fontSize: 15 },
    pdfPickerBtn: {
      borderRadius: 10,
      borderWidth: 1.5,
      borderColor: C.accent,
      paddingVertical: 14,
      alignItems: "center",
      marginBottom: 14,
    },
    pdfPickerText: { color: C.accent, fontWeight: "700", fontSize: 14 },
    pdfPickerSub: { color: C.sub, fontSize: 11, marginTop: 3 },
    chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 },
    chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: C.border },
    chipActive: { borderColor: C.accent, backgroundColor: C.accentDim },
    chipText: { fontSize: 13, color: C.sub, fontWeight: "600" },
    chipTextActive: { color: C.accent },
    quickBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, backgroundColor: C.bg, borderWidth: 1, borderColor: C.border },
    quickBtnAccent: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, backgroundColor: C.accentDim, borderWidth: 1, borderColor: C.accent },
    quickBtnText: { fontSize: 12, color: C.sub },
    quickBtnTextAccent: { fontSize: 12, color: C.accent, fontWeight: "700" },
    parsedPreview: { backgroundColor: C.bg, borderRadius: 12, borderWidth: 1, borderColor: C.border, padding: 12, marginBottom: 14, gap: 6 },
    parsedRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
    parsedLabel: { fontSize: 13, color: C.sub },
    parsedValue: { fontSize: 13, color: C.text },
  });
}

// ── Carousel card face ────────────────────────────────────────────────────────

function CarouselCardFace({ card, active }: { card: CardItem; active: boolean }) {
  const { debt, pendingAmount, nextDueDate } = card;
  const hasPending = pendingAmount > 0;
  const network = detectNetwork(debt.name);
  const bg = NETWORK_BG[network];
  const decorR = C_CARD_H * 0.9;

  return (
    <View
      style={{
        width: C_CARD_W,
        height: C_CARD_H,
        borderRadius: 18,
        overflow: "hidden",
        backgroundColor: bg,
        opacity: active ? 1 : 0.58,
        transform: [{ scale: active ? 1 : 0.94 }],
        ...shadow(0.3, 10, 22, 5),
      }}
    >
      {/* Decorative circles */}
      <Svg
        style={{ position: "absolute", top: -decorR * 0.45, right: -decorR * 0.3 }}
        width={decorR * 2}
        height={decorR * 2}
        viewBox={`0 0 ${decorR * 2} ${decorR * 2}`}
      >
        <Circle cx={decorR} cy={decorR} r={decorR} fill="rgba(255,255,255,0.055)" />
      </Svg>
      <Svg
        style={{ position: "absolute", bottom: -decorR * 0.35, left: -decorR * 0.2 }}
        width={decorR * 1.5}
        height={decorR * 1.5}
        viewBox={`0 0 ${decorR * 1.5} ${decorR * 1.5}`}
      >
        <Circle cx={decorR * 0.75} cy={decorR * 0.75} r={decorR * 0.75} fill="rgba(255,255,255,0.04)" />
      </Svg>

      <View style={{ flex: 1, padding: 16, paddingBottom: 0, justifyContent: "space-between" }}>
        {/* Top: chip + network logo */}
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
          <ChipSvg size={36} />
          <NetworkLogo network={network} height={20} />
        </View>

        {/* Bottom: identity + amount + info strip */}
        <View>
          <View style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 10 }}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={{ color: "#FFF", fontSize: 15, fontWeight: "800", letterSpacing: 0.2 }} numberOfLines={1}>
                {debt.name}
              </Text>
              {debt.lender ? (
                <Text style={{ color: "rgba(255,255,255,0.6)", fontSize: 10, marginTop: 1 }}>{debt.lender}</Text>
              ) : null}
              <Text style={{ color: "rgba(255,255,255,0.4)", fontSize: 9, fontWeight: "700", textTransform: "uppercase", letterSpacing: 1.1, marginTop: 2 }}>
                {debt.owner}
              </Text>
            </View>
            <View style={{ alignItems: "flex-end" }}>
              {hasPending ? (
                <>
                  <Text style={{ color: "rgba(255,255,255,0.5)", fontSize: 7, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 2 }}>
                    Saldo pendiente
                  </Text>
                  <Text style={{ color: "#FFF", fontSize: 15, fontWeight: "800", lineHeight: 18 }} numberOfLines={1}>
                    {formatAmount(pendingAmount, debt.currency)}
                  </Text>
                </>
              ) : (
                <Text style={{ color: "rgba(255,255,255,0.4)", fontSize: 12, fontWeight: "600" }}>✓ Al día</Text>
              )}
            </View>
          </View>

          {/* Info strip embedded in card */}
          {(debt.closingDay || debt.dueDay || nextDueDate) ? (
            <View style={{ flexDirection: "row", borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.14)", paddingVertical: 8 }}>
              {debt.closingDay ? (
                <View style={{ flex: 1, alignItems: "center" }}>
                  <Text style={{ color: "rgba(255,255,255,0.48)", fontSize: 7, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.8 }}>Cierre</Text>
                  <Text style={{ color: "#FFF", fontSize: 11, fontWeight: "700", marginTop: 2 }}>Día {debt.closingDay}</Text>
                </View>
              ) : null}
              {debt.closingDay && debt.dueDay ? (
                <View style={{ width: 1, backgroundColor: "rgba(255,255,255,0.12)", marginVertical: 2 }} />
              ) : null}
              {debt.dueDay ? (
                <View style={{ flex: 1, alignItems: "center" }}>
                  <Text style={{ color: "rgba(255,255,255,0.48)", fontSize: 7, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.8 }}>Vence</Text>
                  <Text style={{ color: hasPending ? "#FFA740" : "#FFF", fontSize: 11, fontWeight: "700", marginTop: 2 }}>Día {debt.dueDay}</Text>
                </View>
              ) : null}
              {nextDueDate && (debt.closingDay || debt.dueDay) ? (
                <View style={{ width: 1, backgroundColor: "rgba(255,255,255,0.12)", marginVertical: 2 }} />
              ) : null}
              {nextDueDate ? (
                <View style={{ flex: 1, alignItems: "center" }}>
                  <Text style={{ color: "rgba(255,255,255,0.48)", fontSize: 7, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.8 }}>Próx. vence</Text>
                  <Text style={{ color: "#FFA740", fontSize: 11, fontWeight: "700", marginTop: 2 }}>{fmtDateShort(nextDueDate)}</Text>
                </View>
              ) : null}
            </View>
          ) : (
            <View style={{ height: 8 }} />
          )}
        </View>
      </View>
    </View>
  );
}

// ── Screen ────────────────────────────────────────────────────────────────────

export default function CardsScreen() {
  const router = useRouter();
  const { colors: C } = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);

  // Data
  const [cards, setCards] = useState<CardItem[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  // Carousel
  const [activeIdx, setActiveIdx] = useState(0);
  const scrollRef = useRef<ScrollView>(null);

  // Sheets
  const [sheetMode, setSheetMode] = useState<SheetMode>(null);

  // Add statement form
  const [formMonth, setFormMonth] = useState(currentMonth());
  const [formTotal, setFormTotal] = useState("");
  const [formNotes, setFormNotes] = useState("");
  const [formPdfName, setFormPdfName] = useState<string | null>(null);
  const [formPdfData, setFormPdfData] = useState<string | null>(null);
  const [formClosing, setFormClosing] = useState("");
  const [formDue, setFormDue] = useState("");
  const [formMin, setFormMin] = useState("");
  const [parsing, setParsing] = useState(false);
  const [lastParsed, setLastParsed] = useState<ParsedStatementData | null>(null);
  const nativePdfCallbackRef = useRef<((text: string) => void) | null>(null);
  const [nativePdfBase64, setNativePdfBase64] = useState<string | null>(null);

  // Payment form
  const [payAmount, setPayAmount] = useState("");
  const [payDate, setPayDate] = useState(todayISO());
  const [payAccountId, setPayAccountId] = useState<string | null>(null);

  // ── Derived ───────────────────────────────────────────────────────────────────
  const activeCard = cards[activeIdx] ?? null;
  const debt = activeCard?.debt ?? null;

  const unpaidStmts = useMemo(
    () => (activeCard?.statements ?? []).filter(
      (st) => st.paymentStatus !== "paid" && st.paymentStatus !== "pending"
    ),
    [activeCard]
  );
  const totalPending = useMemo(
    () => unpaidStmts.reduce((a, st) => a + (st.totalAmount - st.paidAmount), 0),
    [unpaidStmts]
  );
  const urgentStmt = useMemo(
    () =>
      unpaidStmts
        .filter((st) => st.dueDate)
        .sort((a, b) => (a.dueDate! < b.dueDate! ? -1 : 1))[0] ??
      unpaidStmts[0] ??
      null,
    [unpaidStmts]
  );
  const suggestedMin = urgentStmt?.minPayment ?? null;
  const nextDueDate = urgentStmt?.dueDate ?? null;

  // ── Load ──────────────────────────────────────────────────────────────────────
  const load = useCallback(async () => {
    try {
      const [allDebts, accts] = await Promise.all([getAllDebts(), getActiveAccounts()]);
      const creditCards = allDebts.filter(
        (d) => d.type === "credit_card" || d.type === "credit_card_statement"
      );
      const results = await Promise.all(
        creditCards.map(async (d) => {
          const statements = await getStatementsByDebtId(d.id);
          const unpaid = statements.filter(
            (st) => st.paymentStatus !== "paid" && st.paymentStatus !== "pending"
          );
          const pendingAmount = unpaid.reduce((a, st) => a + (st.totalAmount - st.paidAmount), 0);
          const nextDue =
            unpaid
              .filter((st) => st.dueDate)
              .sort((a, b) => (a.dueDate! < b.dueDate! ? -1 : 1))[0]?.dueDate ?? null;
          return { debt: d, statements, pendingAmount, unpaidStatements: unpaid.length, nextDueDate: nextDue };
        })
      );
      results.sort((a, b) => {
        if (b.unpaidStatements !== a.unpaidStatements) return b.unpaidStatements - a.unpaidStatements;
        if (a.nextDueDate && b.nextDueDate) return a.nextDueDate < b.nextDueDate ? -1 : 1;
        return 0;
      });
      setCards(results);
      setAccounts(accts);
      if (!payAccountId && accts.length) {
        setPayAccountId(accts[0].id);
      }
    } catch (e) {
      console.error(e);
    }
  }, [payAccountId]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  // ── Delete ────────────────────────────────────────────────────────────────────
  async function handleDelete(id: string) {
    await deleteDebt(id);
    setCards((prev) => prev.filter((c) => c.debt.id !== id));
    setActiveIdx((i) => Math.max(0, i - 1));
  }

  // ── PDF picker ────────────────────────────────────────────────────────────────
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
        setFormPdfName(file.name);
        setFormPdfData(btoa(binary));
        setParsing(true);
        try {
          const parsed = await parseStatementPdf(arrayBuffer);
          if (parsed) {
            setLastParsed(parsed);
            if (parsed.closingDate) setFormClosing(parsed.closingDate);
            if (parsed.dueDate) setFormDue(parsed.dueDate);
            if (parsed.totalAmount != null) setFormTotal(String(Math.round(parsed.totalAmount)));
            if (parsed.minPayment != null) setFormMin(String(Math.round(parsed.minPayment)));
            if (parsed.closingDate) setFormMonth(parsed.closingDate.slice(0, 7));
          }
        } catch { }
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
          let uri = asset.uri;
          if (uri.startsWith("content://")) {
            const dest = FileSystem.cacheDirectory + "picked_pdf_" + Date.now() + ".pdf";
            await FileSystem.copyAsync({ from: uri, to: dest });
            uri = dest;
          }
          const base64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
          setFormPdfName(asset.name ?? "resumen.pdf");
          setFormPdfData(base64);
          nativePdfCallbackRef.current = (text: string) => {
            const parsed = parseText(text);
            setLastParsed(parsed);
            if (parsed.closingDate) { setFormClosing(parsed.closingDate); setFormMonth(parsed.closingDate.slice(0, 7)); }
            if (parsed.dueDate) setFormDue(parsed.dueDate);
            if (parsed.totalAmount != null) setFormTotal(String(Math.round(parsed.totalAmount)));
            if (parsed.minPayment != null) setFormMin(String(Math.round(parsed.minPayment)));
            setParsing(false);
            setNativePdfBase64(null);
          };
          setNativePdfBase64(base64);
        } catch (err) {
          Alert.alert("Error al leer el PDF", String(err));
          setParsing(false);
        }
      })();
    }
  }

  // ── Add statement ─────────────────────────────────────────────────────────────
  function openAddSheet() {
    if (!activeCard) return;
    setFormMonth(currentMonth()); setFormTotal(""); setFormNotes("");
    setFormPdfName(null); setFormPdfData(null); setLastParsed(null);
    setFormClosing(""); setFormDue(""); setFormMin("");
    setSheetMode("add");
  }

  async function submitAdd() {
    if (!activeCard) return;
    const month = lastParsed?.closingDate?.slice(0, 7) ?? formMonth;
    const total = lastParsed?.totalAmount ?? parseFloat(formTotal.replace(",", "."));
    if (!month || isNaN(total) || total <= 0) {
      Alert.alert("Datos insuficientes", formPdfData ? "No se pudo extraer el total del PDF." : "Completá el mes y el monto.");
      return;
    }
    await addStatement({
      debtId: activeCard.debt.id,
      month,
      closingDate: lastParsed?.closingDate ?? null,
      dueDate: lastParsed?.dueDate ?? null,
      totalAmount: total,
      minPayment: lastParsed?.minPayment ?? null,
      pdfName: formPdfName,
      pdfData: formPdfData,
      parsedData: lastParsed ? JSON.stringify(lastParsed) : null,
      notes: formNotes.trim() || null,
    });
    setLastParsed(null);
    setSheetMode(null);
    await load();
  }

  // ── Payment ───────────────────────────────────────────────────────────────────
  function openPaySheet() {
    if (!activeCard || totalPending <= 0) return;
    setPayAmount(String(suggestedMin != null ? Math.round(suggestedMin) : Math.round(totalPending)));
    setPayDate(todayISO());
    setSheetMode("pay");
  }

  async function submitCardPayment() {
    if (!activeCard || !debt) return;
    const amount = parseFloat(payAmount.replace(",", "."));
    if (isNaN(amount) || amount <= 0) { Alert.alert("Monto inválido", "Ingresá un monto válido."); return; }
    let remaining = amount;
    const sorted = [...unpaidStmts].sort((a, b) =>
      ((a.dueDate ?? "9999") < (b.dueDate ?? "9999") ? -1 : 1)
    );
    for (const stmt of sorted) {
      if (remaining <= 0) break;
      const owed = stmt.totalAmount - stmt.paidAmount;
      const apply = Math.min(remaining, owed);
      await recordStatementPayment(stmt.id, apply);
      remaining -= apply;
    }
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
    await updateDebt(debt.id, { currentBalance: Math.max(0, (debt.currentBalance ?? 0) - amount) });
    setSheetMode(null);
    await load();
  }

  // ── Render ────────────────────────────────────────────────────────────────────
  return (
    <View style={s.container}>
      <StatusBar barStyle="light-content" backgroundColor={C.headerBg} />

      {/* ── Header ── */}
      <View style={s.header}>
        <Text style={s.headerTitle}>Tarjetas</Text>
        <View style={s.headerActions}>
          {activeCard && (
            <TouchableOpacity style={s.addStmtBtn} onPress={openAddSheet}>
              <Text style={s.addStmtBtnText}>+ Resumen</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={s.addBtn} onPress={() => router.push("/modals/new-credit-card" as any)}>
            <Text style={s.addBtnText}>+ Tarjeta</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={s.scroll}
        contentContainerStyle={s.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.accent} colors={[C.accent]} />
        }
        showsVerticalScrollIndicator={false}
      >
        {cards.length === 0 ? (
          /* ── Empty state ── */
          <View style={s.empty}>
            <AppIcon name="card" size={52} color={C.sub} />
            <Text style={s.emptyTitle}>Sin tarjetas registradas</Text>
            <Text style={s.emptySub}>
              Agregá tus tarjetas de crédito para hacer{"\n"}seguimiento de resúmenes y vencimientos.
            </Text>
            <TouchableOpacity style={s.emptyBtn} onPress={() => router.push("/modals/new-credit-card" as any)}>
              <Text style={s.emptyBtnText}>Agregar tarjeta</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {/* ── Carousel ── */}
            <ScrollView
              ref={scrollRef}
              horizontal
              showsHorizontalScrollIndicator={false}
              decelerationRate="fast"
              snapToInterval={SNAP_W}
              snapToAlignment="start"
              contentContainerStyle={{ paddingHorizontal: PEEK }}
              onMomentumScrollEnd={(e) => {
                const idx = Math.round(e.nativeEvent.contentOffset.x / SNAP_W);
                setActiveIdx(Math.max(0, Math.min(idx, cards.length - 1)));
              }}
              nestedScrollEnabled
              style={{ marginBottom: 16 }}
            >
              {cards.map((card, i) => (
                <TouchableOpacity
                  key={card.debt.id}
                  style={{ width: C_CARD_W, marginRight: i < cards.length - 1 ? GAP : 0 }}
                  activeOpacity={0.95}
                  onLongPress={() =>
                    Alert.alert("Eliminar tarjeta", `¿Eliminar "${card.debt.name}"?`, [
                      { text: "Cancelar", style: "cancel" },
                      { text: "Eliminar", style: "destructive", onPress: () => handleDelete(card.debt.id) },
                    ])
                  }
                >
                  <CarouselCardFace card={card} active={i === activeIdx} />
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* ── Dot indicators ── */}
            {cards.length > 1 && (
              <View style={s.dotsRow}>
                {cards.map((_, i) => (
                  <View key={i} style={[s.dot, i === activeIdx && s.dotActive]} />
                ))}
              </View>
            )}

            {/* ── Active card detail ── */}
            {activeCard && debt && (
              <>
                {/* Payment status */}
                <View style={s.payCard}>
                  <Text style={s.payCardTitle}>Estado de pago</Text>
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
                    style={[s.payBtn, totalPending <= 0 && s.payBtnDisabled]}
                    onPress={openPaySheet}
                    disabled={totalPending <= 0}
                  >
                    <Text style={[s.payBtnText, totalPending <= 0 && s.payBtnTextDisabled]}>
                      {totalPending > 0 ? "Registrar pago" : "Sin deuda pendiente ✓"}
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Statement list */}
                <Text style={s.sectionLabel}>Historial de resúmenes</Text>
                {activeCard.statements.length === 0 ? (
                  <View style={s.stmtEmpty}>
                    <AppIcon name="document" size={32} color={C.sub} />
                    <Text style={s.stmtEmptyText}>Sin resúmenes cargados</Text>
                    <Text style={s.stmtEmptyHint}>
                      Tocá "+ Resumen" para cargar el primer resumen mensual de la tarjeta.
                    </Text>
                  </View>
                ) : (
                  activeCard.statements.map((stmt) => {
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
                        <View style={{ flex: 1 }}>
                          <Text style={s.stmtMonth}>{fmtMonth(stmt.month)}</Text>
                          <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginTop: 3 }}>
                            {stmt.dueDate ? <Text style={s.stmtDate}>Vto. {fmtDateShort(stmt.dueDate)}</Text> : null}
                            <Text style={remaining > 0 ? s.stmtPending : s.stmtTotal}>
                              {remaining > 0
                                ? formatAmount(remaining, debt.currency) + " pendiente"
                                : formatAmount(stmt.totalAmount, debt.currency)}
                            </Text>
                          </View>
                        </View>
                        <View style={{ alignItems: "flex-end", gap: 6 }}>
                          <View style={[s.statusBadge, { backgroundColor: color + "22" }]}>
                            <Text style={[s.statusText, { color }]}>{STATUS_LABEL[stmt.paymentStatus]}</Text>
                          </View>
                          <Text style={s.stmtChevron}>›</Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })
                )}

                {/* Delete card */}
                <TouchableOpacity
                  style={s.deleteCardBtn}
                  onPress={() =>
                    Alert.alert("Eliminar tarjeta", `¿Eliminar "${debt.name}"?`, [
                      { text: "Cancelar", style: "cancel" },
                      { text: "Eliminar", style: "destructive", onPress: () => handleDelete(debt.id) },
                    ])
                  }
                >
                  <AppIcon name="trash" size={15} color={C.sub} />
                  <Text style={s.deleteCardBtnText}>Eliminar tarjeta</Text>
                </TouchableOpacity>
              </>
            )}
          </>
        )}
      </ScrollView>

      <BottomNav activeTab="cards" />

      {/* ── Add statement sheet ── */}
      <Modal
        visible={sheetMode === "add"}
        transparent
        animationType="slide"
        onRequestClose={() => setSheetMode(null)}
      >
        <View style={s.overlay}>
          <ScrollView style={s.sheet} keyboardShouldPersistTaps="handled">
            <Text style={s.sheetTitle}>Cargar resumen</Text>

            <TouchableOpacity style={s.pdfPickerBtn} onPress={pickPdf} disabled={parsing}>
              <Text style={s.pdfPickerText}>
                {parsing ? "Analizando PDF…" : formPdfName ? formPdfName : "Adjuntar PDF del resumen"}
              </Text>
              <Text style={s.pdfPickerSub}>
                {parsing
                  ? "Extrayendo datos automáticamente…"
                  : formPdfName
                  ? lastParsed ? "Datos extraídos · Tocá para cambiar" : "Tocá para cambiar"
                  : "Los datos se completan automáticamente · máx 10 MB"}
              </Text>
            </TouchableOpacity>

            {lastParsed && (
              <View style={s.parsedPreview}>
                {lastParsed.closingDate ? (
                  <View style={s.parsedRow}>
                    <Text style={s.parsedLabel}>Cierre</Text>
                    <Text style={s.parsedValue}>{fmtDate(lastParsed.closingDate)}</Text>
                  </View>
                ) : null}
                {lastParsed.dueDate ? (
                  <View style={s.parsedRow}>
                    <Text style={s.parsedLabel}>Vencimiento</Text>
                    <Text style={s.parsedValue}>{fmtDate(lastParsed.dueDate)}</Text>
                  </View>
                ) : null}
                {lastParsed.totalAmount != null ? (
                  <View style={s.parsedRow}>
                    <Text style={s.parsedLabel}>Total a pagar</Text>
                    <Text style={[s.parsedValue, { fontWeight: "700" }]}>
                      {formatAmount(lastParsed.totalAmount, debt?.currency ?? "ARS")}
                    </Text>
                  </View>
                ) : null}
                {lastParsed.minPayment != null ? (
                  <View style={s.parsedRow}>
                    <Text style={s.parsedLabel}>Pago mínimo</Text>
                    <Text style={s.parsedValue}>{formatAmount(lastParsed.minPayment, debt?.currency ?? "ARS")}</Text>
                  </View>
                ) : null}
              </View>
            )}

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

            <Text style={s.fieldLabel}>Notas (opcional)</Text>
            <TextInput
              style={[s.input, { minHeight: 56, textAlignVertical: "top" }]}
              value={formNotes}
              onChangeText={setFormNotes}
              placeholder="Observaciones del resumen…"
              placeholderTextColor={C.sub}
              multiline
            />

            <View style={s.sheetBtnRow}>
              <TouchableOpacity style={s.cancelBtn} onPress={() => setSheetMode(null)}>
                <Text style={s.cancelBtnText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.confirmBtn} onPress={submitAdd}>
                <Text style={s.confirmBtnText}>Guardar resumen</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* ── Pay sheet ── */}
      <Modal
        visible={sheetMode === "pay"}
        transparent
        animationType="slide"
        onRequestClose={() => setSheetMode(null)}
      >
        <View style={s.overlay}>
          <ScrollView style={s.sheet} keyboardShouldPersistTaps="handled">
            <Text style={s.sheetTitle}>Pagar {debt?.name}</Text>

            {urgentStmt && (
              <Text style={{ color: C.sub, fontSize: 13, marginBottom: 4 }}>
                Resumen más urgente: {fmtMonth(urgentStmt.month)}
                {nextDueDate ? ` · Vto. ${fmtDate(nextDueDate)}` : ""}
              </Text>
            )}
            <Text style={{ color: C.sub, fontSize: 13, marginBottom: 16 }}>
              Saldo total pendiente: {formatAmount(totalPending, debt?.currency ?? "ARS")}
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

            {(suggestedMin != null || totalPending > 0) && (
              <View style={[s.chipRow, { marginTop: -8 }]}>
                {suggestedMin != null && (
                  <TouchableOpacity style={s.quickBtn} onPress={() => setPayAmount(String(Math.round(suggestedMin!)))}>
                    <Text style={s.quickBtnText}>Mín {fmtARS(suggestedMin)}</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity style={s.quickBtnAccent} onPress={() => setPayAmount(String(Math.round(totalPending)))}>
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
                Se registrará un gasto en "{accounts.find((a) => a.id === payAccountId)?.name ?? ""}".
              </Text>
            )}

            <View style={s.sheetBtnRow}>
              <TouchableOpacity style={s.cancelBtn} onPress={() => setSheetMode(null)}>
                <Text style={s.cancelBtnText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.confirmBtn} onPress={submitCardPayment}>
                <Text style={s.confirmBtnText}>Confirmar pago</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* ── Native PDF extractor (no-op on web) ── */}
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


