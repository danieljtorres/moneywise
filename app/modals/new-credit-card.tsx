import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
} from "react-native";
import Svg, { Path, Rect, Circle } from "react-native-svg";
import { useRouter } from "expo-router";
import { createDebt } from "../../src/repositories/debtRepository";
import type { Currency } from "../../src/models/types";
import { getActiveHolders, type Holder } from "../../src/repositories/holderRepository";
import { useTheme } from "../../src/theme/ThemeContext";
import type { AppColors } from "../../src/theme";
import { shadow } from "../../src/utils/shadow";
import MoneyInput from "../../src/components/MoneyInput";

// ── Card network types ────────────────────────────────────────────────────────
type CardNetwork = "Visa" | "Mastercard" | "Amex" | "Cabal" | "Naranja" | "Otra";

const NETWORKS: { label: string; value: CardNetwork }[] = [
  { label: "Visa",       value: "Visa"       },
  { label: "Mastercard", value: "Mastercard" },
  { label: "Amex",       value: "Amex"       },
  { label: "Cabal",      value: "Cabal"      },
  { label: "Naranja",    value: "Naranja"    },
  { label: "Otra",       value: "Otra"       },
];

const NETWORK_CONFIG: Record<CardNetwork, { bg: string; accent: string }> = {
  Visa:       { bg: "#0A1A5E", accent: "#F5C518" },
  Mastercard: { bg: "#1A1A1A", accent: "#F79E1B" },
  Amex:       { bg: "#005A8E", accent: "#E8F4FD" },
  Cabal:      { bg: "#8B0000", accent: "#FFCDD2" },
  Naranja:    { bg: "#C94700", accent: "#FFE0B2" },
  Otra:       { bg: "#1E293B", accent: "#90A4AE" },
};

const CARD_W = Dimensions.get("window").width - 32;
const CARD_H = Math.round(CARD_W / 1.586);

// ── EMV Chip ──────────────────────────────────────────────────────────────────

function ChipSvg({ size = 36 }: { size?: number }) {
  return (
    <Svg width={size} height={size * 0.76} viewBox="0 0 38 29">
      <Rect x="0" y="0" width="38" height="29" rx="5" fill="#C8A951" />
      <Rect x="13" y="0" width="1.5" height="29" fill="#A8892E" />
      <Rect x="23.5" y="0" width="1.5" height="29" fill="#A8892E" />
      <Rect x="0" y="9" width="38" height="1.5" fill="#A8892E" />
      <Rect x="0" y="18.5" width="38" height="1.5" fill="#A8892E" />
      <Rect x="13" y="9" width="12" height="11" rx="1" fill="#B8991E" />
    </Svg>
  );
}

// ── Network logo SVG ──────────────────────────────────────────────────────────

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
      <Svg width={w} height={height} viewBox="0 0 66 22">
        <Path d="M0 2L9 20H18L9 2Z" fill="#F5C518" />
        <Path d="M9 20H18L27 2H18Z" fill="#F5C518" />
        <Rect x="30" y="2" width="5" height="18" rx="1" fill="#F5C518" />
        <Path d="M40 2C40 2 38 2 38 6C38 9.5 46 10 46 14C46 17.5 43.5 20 40 20H51C51 20 53 16 53 14C53 10 45 9.5 45 6C45 2 47 2 51 2H40Z" fill="#F5C518" />
        <Path d="M56 20L60 2L64 20H56Z" fill="#F5C518" />
        <Path d="M56 13H64" stroke="#0A1A5E" strokeWidth="2" />
      </Svg>
    );
  }
  if (network === "Amex") {
    const w = height * 2.6;
    return (
      <Svg width={w} height={height} viewBox="0 0 78 22">
        <Path d="M4 18L10 4L16 18H4ZM10 4L13 12H7L10 4Z" fill="white" />
        <Path d="M18 4H30V7H21.5V10H29.5V13H21.5V15H30V18H18V4Z" fill="white" />
        <Path d="M32 18L38 11L32 4H38.5L42.5 8.5L46.5 4H53L47 11L53 18H46.5L42.5 13.5L38.5 18H32Z" fill="white" />
      </Svg>
    );
  }
  if (network === "Cabal") {
    const w = height * 2.8;
    return (
      <Svg width={w} height={height} viewBox="0 0 80 22">
        <Path d="M4 11C4 7 7.5 5 11.5 5H15V8H11.5C9.5 8 7.5 9 7.5 11C7.5 13 9.5 15 11.5 15H15V18H11.5C7.5 18 4 15 4 11Z" fill="white" />
        <Rect x="18" y="5" width="3" height="13" fill="white" />
        <Path d="M24 5H30C33 5 35 7 35 9.5C35 12 33 14 30 14H27V18H24V5ZM27 11H30C31 11 32 10.5 32 9.5C32 8.5 31 8 30 8H27V11Z" fill="white" />
        <Path d="M38 18L43 5L48 18H44.5L43 14.5L41.5 18H38Z" fill="white" />
        <Path d="M51 5H63V8H54V10H62V13H54V15H63V18H51V5Z" fill="white" />
      </Svg>
    );
  }
  if (network === "Naranja") {
    const w = height * 1.4;
    return (
      <Svg width={w} height={height} viewBox="0 0 32 22">
        <Path d="M4 5V18M4 5L12 18M12 18V5" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <Path d="M18 5V18M18 5L26 18M26 18V5" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </Svg>
    );
  }
  const w = height * 1.6;
  return (
    <Svg width={w} height={height} viewBox="0 0 40 22">
      <Rect x="1" y="1" width="38" height="20" rx="3" stroke="rgba(255,255,255,0.5)" strokeWidth="1.5" fill="none" />
      <Path d="M1 7h38" stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" />
    </Svg>
  );
}

// ── Live card preview ─────────────────────────────────────────────────────────

function CardPreview({
  network, name, bank, owner,
}: {
  network: CardNetwork;
  name: string;
  bank: string;
  owner: string;
}) {
  const cfg = NETWORK_CONFIG[network];
  const decorR = CARD_H * 0.85;
  return (
    <View style={{ width: CARD_W, height: CARD_H, borderRadius: 18, overflow: "hidden", backgroundColor: cfg.bg, ...shadow(0.3, 10, 24, 4) }}>
      {/* Decorative circle top-right */}
      <Svg style={{ position: "absolute", top: -decorR * 0.4, right: -decorR * 0.25 }} width={decorR * 2} height={decorR * 2} viewBox={`0 0 ${decorR * 2} ${decorR * 2}`}>
        <Circle cx={decorR} cy={decorR} r={decorR} fill="rgba(255,255,255,0.055)" />
      </Svg>
      {/* Decorative circle bottom-left */}
      <Svg style={{ position: "absolute", bottom: -decorR * 0.3, left: -decorR * 0.15 }} width={decorR * 1.5} height={decorR * 1.5} viewBox={`0 0 ${decorR * 1.5} ${decorR * 1.5}`}>
        <Circle cx={decorR * 0.75} cy={decorR * 0.75} r={decorR * 0.75} fill="rgba(255,255,255,0.04)" />
      </Svg>
      <View style={{ flex: 1, padding: 22, justifyContent: "space-between" }}>
        {/* Top: chip + network logo */}
        <View style={{ flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between" }}>
          <ChipSvg size={40} />
          <NetworkLogo network={network} height={22} />
        </View>
        {/* Bottom: identity */}
        <View>
          <Text style={{ color: "#FFF", fontSize: 18, fontWeight: "800", letterSpacing: 0.3 }} numberOfLines={1}>
            {name || bank ? `${network}${bank ? ` ${bank}` : ""}` : network}
          </Text>
          {bank ? <Text style={{ color: "rgba(255,255,255,0.55)", fontSize: 12 }}>{bank}</Text> : null}
          <Text style={{ color: "rgba(255,255,255,0.4)", fontSize: 10, fontWeight: "600", textTransform: "uppercase", letterSpacing: 1.2, marginTop: 4 }}>
            {owner || "Titular"}
          </Text>
        </View>
      </View>
    </View>
  );
}

// ── Estilos ───────────────────────────────────────────────────────────────────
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
    saveBtn: {
      backgroundColor: C.accent,
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 18,
    },
    saveText: { color: "#0A3D2E", fontWeight: "700", fontSize: 14 },
    saveBtnDisabled: { opacity: 0.55 },

    scroll: { flex: 1 },
    scrollContent: { padding: 16, paddingBottom: 40 },

    // Card preview area
    previewSection: { alignItems: "center", paddingVertical: 24 },

    // Network picker
    networkSection: { marginBottom: 20 },
    networkLabel: { fontSize: 11, fontWeight: "700", color: C.sub, textTransform: "uppercase", letterSpacing: 1.0, marginBottom: 10 },
    networkRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    netBtn: {
      paddingHorizontal: 14,
      paddingVertical: 9,
      borderRadius: 12,
      borderWidth: 1.5,
      borderColor: C.border,
      backgroundColor: C.card,
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    netBtnActive: { borderColor: C.accent },
    netBtnLabel: { color: C.sub, fontSize: 13, fontWeight: "600" },
    netBtnLabelActive: { color: C.accent, fontWeight: "700" },

    // Form sections
    section: {
      backgroundColor: C.card,
      borderRadius: 16,
      marginBottom: 14,
      overflow: "hidden",
      ...shadow(0.04, 1, 4, 1),
    },
    sectionTitle: {
      color: C.sub,
      fontSize: 11,
      fontWeight: "700",
      textTransform: "uppercase",
      letterSpacing: 1.0,
      paddingHorizontal: 16,
      paddingTop: 16,
      paddingBottom: 12,
    },
    divider: { height: 1, backgroundColor: C.border, marginHorizontal: 16 },

    // Input rows
    inputRow: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 16,
      paddingVertical: 14,
      gap: 12,
    },
    inputRowHalf: { flex: 1 },
    inputLabel: { fontSize: 12, fontWeight: "600", color: C.sub, marginBottom: 5 },
    input: {
      fontSize: 15,
      color: C.text,
      flex: 1,
    },
    inputPlaceholder: { color: C.sub },
    inputValue: { color: C.text, fontWeight: "600" },

    // Segment chips for currency / holder
    chipRow: { flexDirection: "row", gap: 8, paddingHorizontal: 16, paddingBottom: 16 },
    chip: {
      paddingHorizontal: 14,
      paddingVertical: 7,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: C.border,
      backgroundColor: C.bg,
    },
    chipActive: { backgroundColor: C.accent + "22", borderColor: C.accent },
    chipText: { color: C.sub, fontSize: 13, fontWeight: "600" },
    chipTextActive: { color: C.accent, fontWeight: "700" },

    hint: { color: C.sub, fontSize: 11, paddingHorizontal: 16, paddingBottom: 12, opacity: 0.7 },
  });
}

// ── Modal principal ───────────────────────────────────────────────────────────
export default function NewCreditCardModal() {
  const router = useRouter();
  const { colors: C } = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);

  const [name, setName]               = useState("");
  const [network, setNetwork]         = useState<CardNetwork>("Visa");
  const [bank, setBank]               = useState("");
  const [owner, setOwner]             = useState("Daniel");
  const [holders, setHolders]         = useState<Holder[]>([]);
  const [currency, setCurrency]       = useState<Currency>("ARS");
  const [creditLimit, setCreditLimit] = useState("");
  const [closingDay, setClosingDay]   = useState("");
  const [dueDay, setDueDay]           = useState("");
  const [tna, setTna]                 = useState("");
  const [notes, setNotes]             = useState("");
  const [saving, setSaving]           = useState(false);

  useEffect(() => {
    getActiveHolders().then((list) => {
      setHolders(list);
      if (list.length) setOwner(list[0].name);
    });
  }, []);

  const handleSave = async () => {
    const displayName = name.trim() || `${network}${bank.trim() ? ` ${bank.trim()}` : ""}`;
    if (!displayName) return Alert.alert("Error", "El nombre es requerido");

    const closingDayNum = parseInt(closingDay);
    const dueDayNum     = parseInt(dueDay);
    if (!closingDay || isNaN(closingDayNum) || closingDayNum < 1 || closingDayNum > 31)
      return Alert.alert("Error", "El día de cierre debe ser entre 1 y 31");
    if (!dueDay || isNaN(dueDayNum) || dueDayNum < 1 || dueDayNum > 31)
      return Alert.alert("Error", "El día de vencimiento debe ser entre 1 y 31");

    const limitAmount = creditLimit ? parseFloat(creditLimit.replace(",", ".")) : 0;
    const tnaRate     = tna ? parseFloat(tna.replace(",", ".")) : undefined;

    setSaving(true);
    try {
      await createDebt({
        name: displayName,
        type: "credit_card_statement",
        status: "active",
        owner,
        currency,
        originalAmount: limitAmount,
        currentBalance: 0,
        interestRate: tnaRate,
        installmentsPaid: 0,
        startDate: new Date().toISOString().slice(0, 10),
        lender: bank.trim() || undefined,
        notes: notes.trim() || undefined,
        closingDay: closingDayNum,
        dueDay: dueDayNum,
      });
      router.back();
    } catch (e: any) {
      Alert.alert("Error", e?.message ?? "No se pudo guardar la tarjeta");
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={s.root}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      {/* ── Header ── */}
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} style={s.cancelBtn}>
          <Text style={s.cancelText}>Cancelar</Text>
        </TouchableOpacity>
        <Text style={s.title}>Nueva Tarjeta</Text>
        <TouchableOpacity
          onPress={handleSave}
          style={[s.saveBtn, saving && s.saveBtnDisabled]}
          disabled={saving}
        >
          <Text style={s.saveText}>{saving ? "Guardando…" : "Guardar"}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={s.scroll}
        contentContainerStyle={s.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* ── Live card preview ── */}
        <View style={s.previewSection}>
          <CardPreview network={network} name={name} bank={bank} owner={owner} />
        </View>

        {/* ── Red de tarjeta ── */}
        <View style={s.networkSection}>
          <Text style={s.networkLabel}>Red de tarjeta</Text>
          <View style={s.networkRow}>
            {NETWORKS.map((item) => {
              const active = network === item.value;
              const cfg = NETWORK_CONFIG[item.value];
              return (
                <TouchableOpacity
                  key={item.value}
                  style={[s.netBtn, active && { borderColor: cfg.bg, backgroundColor: cfg.bg + "22" }]}
                  onPress={() => setNetwork(item.value)}
                >
                  <NetworkLogo network={item.value} height={16} />
                  <Text style={[s.netBtnLabel, active && { color: cfg.accent === "#F5C518" ? "#BFA020" : cfg.bg, fontWeight: "700" }]}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* ── Datos ── */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>Datos de la tarjeta</Text>
          <View style={s.divider} />

          {/* Nombre */}
          <View style={s.inputRow}>
            <View style={{ flex: 1 }}>
              <Text style={s.inputLabel}>Nombre (opcional)</Text>
              <TextInput
                style={s.input}
                placeholder={`${network}${bank ? ` ${bank}` : ""}`}
                placeholderTextColor={C.sub}
                value={name}
                onChangeText={setName}
                returnKeyType="next"
              />
            </View>
          </View>
          <View style={s.divider} />

          {/* Banco */}
          <View style={s.inputRow}>
            <View style={{ flex: 1 }}>
              <Text style={s.inputLabel}>Banco / Emisor (opcional)</Text>
              <TextInput
                style={s.input}
                placeholder="Santander, Galicia, ICBC…"
                placeholderTextColor={C.sub}
                value={bank}
                onChangeText={setBank}
                returnKeyType="next"
              />
            </View>
          </View>

          {/* Titular */}
          {holders.length > 0 && (
            <>
              <View style={s.divider} />
              <View style={[s.inputRow, { paddingBottom: 10 }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[s.inputLabel, { marginBottom: 10 }]}>Titular</Text>
                  <View style={s.chipRow}>
                    {holders.map((h) => (
                      <TouchableOpacity
                        key={h.name}
                        style={[s.chip, owner === h.name && s.chipActive]}
                        onPress={() => setOwner(h.name)}
                      >
                        <Text style={[s.chipText, owner === h.name && s.chipTextActive]}>{h.name}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              </View>
            </>
          )}
        </View>

        {/* ── Moneda + Límite ── */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>Límite de crédito</Text>
          <View style={s.divider} />

          {/* Moneda */}
          <View style={[s.inputRow, { paddingBottom: 6 }]}>
            <View style={{ flex: 1 }}>
              <Text style={[s.inputLabel, { marginBottom: 10 }]}>Moneda</Text>
              <View style={s.chipRow}>
                {(["ARS", "USD"] as Currency[]).map((cur) => (
                  <TouchableOpacity
                    key={cur}
                    style={[s.chip, currency === cur && s.chipActive]}
                    onPress={() => setCurrency(cur)}
                  >
                    <Text style={[s.chipText, currency === cur && s.chipTextActive]}>{cur === "ARS" ? "ARS $" : "USD $"}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>
          <View style={s.divider} />

          {/* Límite */}
          <View style={s.inputRow}>
            <View style={{ flex: 1 }}>
              <Text style={s.inputLabel}>Límite (opcional)</Text>
              <MoneyInput
                value={creditLimit}
                onChangeText={setCreditLimit}
                currency={currency}
                placeholder="0"
              />
            </View>
          </View>
          <Text style={s.hint}>Dejá vacío si no querés registrar el límite</Text>
        </View>

        {/* ── Fechas de facturación ── */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>Fechas de facturación</Text>
          <View style={s.divider} />
          <View style={[s.inputRow, { gap: 16 }]}>
            <View style={s.inputRowHalf}>
              <Text style={s.inputLabel}>Día de cierre</Text>
              <TextInput
                style={s.input}
                placeholder="21"
                placeholderTextColor={C.sub}
                value={closingDay}
                onChangeText={(t) => setClosingDay(t.replace(/[^0-9]/g, ""))}
                keyboardType="number-pad"
                maxLength={2}
              />
            </View>
            <View style={{ width: 1, backgroundColor: C.border, marginVertical: -14 }} />
            <View style={s.inputRowHalf}>
              <Text style={s.inputLabel}>Día de vencimiento</Text>
              <TextInput
                style={s.input}
                placeholder="5"
                placeholderTextColor={C.sub}
                value={dueDay}
                onChangeText={(t) => setDueDay(t.replace(/[^0-9]/g, ""))}
                keyboardType="number-pad"
                maxLength={2}
              />
            </View>
          </View>
        </View>

        {/* ── Interés y notas ── */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>Opcional</Text>
          <View style={s.divider} />
          <View style={s.inputRow}>
            <View style={{ flex: 1 }}>
              <Text style={s.inputLabel}>TNA %</Text>
              <TextInput
                style={s.input}
                placeholder="Ej: 86.51"
                placeholderTextColor={C.sub}
                value={tna}
                onChangeText={(t) => setTna(t.replace(",", "."))}
                keyboardType="decimal-pad"
              />
            </View>
          </View>
          <View style={s.divider} />
          <View style={s.inputRow}>
            <View style={{ flex: 1 }}>
              <Text style={s.inputLabel}>Notas</Text>
              <TextInput
                style={[s.input, { height: 60, textAlignVertical: "top" }]}
                placeholder="Observaciones…"
                placeholderTextColor={C.sub}
                value={notes}
                onChangeText={setNotes}
                multiline
              />
            </View>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
