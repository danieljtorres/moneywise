import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import { seedDemoData, isDemoLoaded } from "../../src/db/demoSeed";
import { clearTransactionalData, resetAccountBalances } from "../../src/db/clearData";
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useTheme } from "../../src/theme/ThemeContext";
import type { AppColors } from "../../src/theme";
import AppIcon, { AppIconName } from "../../src/components/AppIcon";
import { shadow } from "../../src/utils/shadow";
import ConfirmDialog from "../../src/components/ConfirmDialog";

function makeStyles(C: AppColors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: C.bg },
    header: {
      backgroundColor: C.headerBg,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingTop: Platform.OS === "ios" ? 56 : 48,
      paddingBottom: 18,
      paddingHorizontal: 20,
    },
    backBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
    backIcon: { color: "#FFFFFF", fontSize: 30, lineHeight: 34 },
    headerTitle: { color: "#FFFFFF", fontSize: 18, fontWeight: "700" },
    scroll: { flex: 1 },
    scrollContent: { paddingTop: 12, paddingBottom: 32 },
    sectionHeader: { paddingHorizontal: 20, paddingTop: 24, paddingBottom: 8 },
    sectionHeaderText: { fontSize: 11, fontWeight: "700", color: C.sub, letterSpacing: 1.2 },
    card: {
      marginHorizontal: 16,
      backgroundColor: C.card,
      borderRadius: 16,
      overflow: "hidden",
      ...shadow(0.05, 2, 8, 2),
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 16,
      paddingVertical: 14,
      borderBottomWidth: 1,
      borderBottomColor: C.border,
      gap: 12,
    },
    rowLast: { borderBottomWidth: 0 },
    rowIcon: {
      width: 36,
      height: 36,
      borderRadius: 10,
      backgroundColor: C.bg,
      alignItems: "center",
      justifyContent: "center",
    },
    rowContent: { flex: 1 },
    rowLabel: { fontSize: 15, fontWeight: "600", color: C.text },
    rowSubtitle: { fontSize: 12, color: C.sub, marginTop: 2, lineHeight: 16 },
    chevron: { fontSize: 22, color: C.sub, marginLeft: 4 },
    valuePill: {
      backgroundColor: C.bg,
      borderRadius: 10,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderWidth: 1,
      borderColor: C.border,
    },
    valuePillText: { fontSize: 13, fontWeight: "700", color: C.accent },
    versionText: { fontSize: 13, color: C.sub, fontWeight: "500" },
  });
}

// ─────────── primitive components ───────────

function SectionHeader({ title }: { title: string }) {
  const { colors: C } = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);
  return (
    <View style={s.sectionHeader}>
      <Text style={s.sectionHeaderText}>{title.toUpperCase()}</Text>
    </View>
  );
}

function SettingsRow({
  icon,
  label,
  subtitle,
  right,
  onPress,
  last,
  danger,
}: {
  icon: AppIconName;
  label: string;
  subtitle?: string;
  right?: React.ReactNode;
  onPress?: () => void;
  last?: boolean;
  danger?: boolean;
}) {
  const { colors: C } = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);
  return (
    <TouchableOpacity
      style={[s.row, last && s.rowLast]}
      onPress={onPress}
      activeOpacity={onPress ? 0.7 : 1}
    >
      <View style={s.rowIcon}>
        <AppIcon name={icon} size={20} color={danger ? C.red : C.sub} />
      </View>
      <View style={s.rowContent}>
        <Text style={[s.rowLabel, danger && { color: C.red }]}>{label}</Text>
        {subtitle ? <Text style={s.rowSubtitle}>{subtitle}</Text> : null}
      </View>
      {right ?? (onPress ? <Text style={s.chevron}>›</Text> : null)}
    </TouchableOpacity>
  );
}

function SettingsToggle({
  icon,
  label,
  subtitle,
  value,
  onValueChange,
  last,
}: {
  icon: AppIconName;
  label: string;
  subtitle?: string;
  value: boolean;
  onValueChange: (v: boolean) => void;
  last?: boolean;
}) {
  const { colors: C } = useTheme();
  return (
    <SettingsRow
      icon={icon}
      label={label}
      subtitle={subtitle}
      last={last}
      right={
        <Switch
          value={value}
          onValueChange={onValueChange}
          trackColor={{ false: C.border, true: C.accent }}
          thumbColor={"#FFFFFF"}
        />
      }
    />
  );
}

function SettingsCard({ children }: { children: React.ReactNode }) {
  const { colors: C } = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);
  return <View style={s.card}>{children}</View>;
}

// ─────────── main screen ───────────

export default function SettingsScreen() {
  const { colors: C, isDark, toggleTheme, hideBalances, toggleHideBalances } = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);

  // Notificaciones
  const [notifVencimientos, setNotifVencimientos] = useState(true);
  const [notifTarjetas, setNotifTarjetas] = useState(true);
  const [notifGastos, setNotifGastos] = useState(false);
  const [notifGoals, setNotifGoals] = useState(true);
  const [notifTipoCambio, setNotifTipoCambio] = useState(false);
  const [diasAnticipacion, setDiasAnticipacion] = useState(3);

  // Divisas
  const [monedaBase, setMonedaBase] = useState<"ARS" | "USD">("ARS");
  const [tipoDolar, setTipoDolar] = useState<"blue" | "oficial" | "mep">("blue");

  // Pantalla
  const [mostrarUSDEquiv, setMostrarUSDEquiv] = useState(true);

  // Seguridad
  const [bloqueoPIN, setBloqueoPIN] = useState(false);
  const [biometria, setBiometria] = useState(false);
  const [savedPin, setSavedPin] = useState("1234");

  // Dialogs
  const [clearDialog, setClearDialog] = useState(false);
  const [pinSetupPhase, setPinSetupPhase] = useState<"off" | "new" | "confirm">("off");
  const [pinDraft, setPinDraft] = useState("");
  const [pinConfirm, setPinConfirm] = useState("");
  const [pinSetupError, setPinSetupError] = useState("");

  const [demoLoading, setDemoLoading] = useState(false);

  // Alert.alert con múltiples botones no funciona en web — usar confirm() nativo
  function confirm(title: string, message: string, onConfirm: () => void) {
    if (Platform.OS === "web") {
      if ((global as any).window?.confirm(`${title}\n\n${message}`)) {
        onConfirm();
      }
    } else {
      Alert.alert(title, message, [
        { text: "Cancelar", style: "cancel" },
        { text: "Confirmar", style: "destructive", onPress: onConfirm },
      ]);
    }
  }

  function notify(title: string, message: string) {
    if (Platform.OS === "web") {
      (global as any).window?.alert(`${title}\n\n${message}`);
    } else {
      Alert.alert(title, message);
    }
  }

  function handleClearData() {
    setClearDialog(true);
  }

  async function executeClearData() {
    setClearDialog(false);
    try {
      await clearTransactionalData();
      await resetAccountBalances();
    } catch (e) {
      notify("Error", String(e));
    }
  }

  function handlePinToggle(value: boolean) {
    if (value) {
      setPinDraft("");
      setPinConfirm("");
      setPinSetupError("");
      setPinSetupPhase("new");
    } else {
      setBloqueoPIN(false);
    }
  }

  function handlePinSetupKey(key: string, phase: "new" | "confirm") {
    const current = phase === "new" ? pinDraft : pinConfirm;
    const setter = phase === "new" ? setPinDraft : setPinConfirm;
    setPinSetupError("");
    if (key === "←") {
      setter(current.slice(0, -1));
    } else if (key === "✓" || current.length === 3) {
      const next = key === "✓" ? current : current + key;
      if (next.length < 4 && key !== "✓") { setter(next); return; }
      const complete = key === "✓" ? current : next;
      if (complete.length < 4) return;
      if (phase === "new") {
        setPinDraft(complete);
        setPinConfirm("");
        setPinSetupPhase("confirm");
      } else {
        if (complete === pinDraft) {
          setSavedPin(pinDraft);
          setBloqueoPIN(true);
          setPinSetupPhase("off");
        } else {
          setPinSetupError("Los PINs no coinciden. Intentá de nuevo.");
          setPinDraft("");
          setPinConfirm("");
          setPinSetupPhase("new");
        }
      }
    } else {
      setter(current + key);
    }
  }

  async function handleLoadDemo() {
    if (demoLoading) return;
    const go =
      Platform.OS === "web"
        ? (global as any).window?.confirm(
            "Activar Preview Mode\n\nSe cargarán 6 meses de datos ficticios. Los datos actuales se limpiarán primero."
          )
        : await new Promise<boolean>((res) =>
            Alert.alert(
              "Activar Preview Mode",
              "Se cargarán 6 meses de datos ficticios. Los datos actuales se limpiarán primero.",
              [
                { text: "Cancelar", style: "cancel", onPress: () => res(false) },
                { text: "Activar", onPress: () => res(true) },
              ]
            )
          );
    if (!go) return;

    setDemoLoading(true);
    try {
      const loaded = await isDemoLoaded();
      if (loaded) {
        notify("Preview Mode activo", "Los datos de preview ya están cargados.");
        return;
      }
      await clearTransactionalData();
      await seedDemoData();
      notify("✓ Preview Mode activado", "6 meses de datos ficticios cargados. ¡Explorá la app!");
    } catch (e) {
      notify("Error al cargar preview", String(e));
    } finally {
      setDemoLoading(false);
    }
  }

  function handleClearDemo() {
    confirm(
      "Salir de Preview Mode",
      "Se eliminarán todos los movimientos, deudas y metas de preview.",
      async () => {
        try {
          await clearTransactionalData();
          await resetAccountBalances();
          notify("✓ Listo", "Datos de preview eliminados.");
        } catch (e) {
          notify("Error", String(e));
        }
      }
    );
  }

  function handleExport() {
    Alert.alert("Próximamente", "La exportación de datos estará disponible en una próxima versión.");
  }

  function handleReconcile() {
    Alert.alert("Próximamente", "La reconciliación manual estará disponible en una próxima versión.");
  }

  function cycleDias() {
    const options = [1, 2, 3, 5, 7];
    const idx = options.indexOf(diasAnticipacion);
    setDiasAnticipacion(options[(idx + 1) % options.length]);
  }

  function cycleTipoDolar() {
    const opts: Array<"blue" | "oficial" | "mep"> = ["blue", "oficial", "mep"];
    const idx = opts.indexOf(tipoDolar);
    setTipoDolar(opts[(idx + 1) % opts.length]);
  }

  function cycleMoneda() {
    setMonedaBase((prev) => (prev === "ARS" ? "USD" : "ARS"));
  }

  return (
    <View style={s.container}>
      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <Text style={s.backIcon}>‹</Text>
        </TouchableOpacity>
        <Text style={s.headerTitle}>Configuración</Text>
        <View style={s.backBtn} />
      </View>

      <ScrollView
        style={s.scroll}
        contentContainerStyle={s.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ── NOTIFICACIONES ── */}
        <SectionHeader title="Notificaciones" />
        <SettingsCard>
          <SettingsToggle
            icon="bell"
            label="Vencimientos de deudas"
            subtitle="Alertas antes del vencimiento de cuotas y resúmenes"
            value={notifVencimientos}
            onValueChange={setNotifVencimientos}
          />
          <SettingsRow
            icon="calendar"
            label="Días de anticipación"
            subtitle="Cuántos días antes avisar"
            onPress={cycleDias}
            right={
              <View style={s.valuePill}>
                <Text style={s.valuePillText}>{diasAnticipacion} días</Text>
              </View>
            }
          />
          <SettingsToggle
            icon="card"
            label="Resúmenes de tarjeta"
            subtitle="Aviso cuando cierra y vence cada tarjeta"
            value={notifTarjetas}
            onValueChange={setNotifTarjetas}
          />
          <SettingsToggle
            icon="chart-bar"
            label="Alertas de gastos"
            subtitle="Aviso cuando los gastos superan el promedio"
            value={notifGastos}
            onValueChange={setNotifGastos}
          />
          <SettingsToggle
            icon="target"
            label="Progreso de objetivos"
            subtitle="Notificaciones sobre tus goals financieros"
            value={notifGoals}
            onValueChange={setNotifGoals}
          />
          <SettingsToggle
            icon="exchange"
            label="Variación de tipo de cambio"
            subtitle="Alertas ante movimientos significativos del dólar"
            value={notifTipoCambio}
            onValueChange={setNotifTipoCambio}
            last
          />
        </SettingsCard>

        {/* ── DIVISAS ── */}
        <SectionHeader title="Divisas y moneda" />
        <SettingsCard>
          <SettingsRow
            icon="bank"
            label="Moneda base"
            subtitle="Moneda principal para cálculos y gráficos"
            onPress={cycleMoneda}
            right={
              <View style={s.valuePill}>
                <Text style={s.valuePillText}>{monedaBase}</Text>
              </View>
            }
          />
          <SettingsRow
            icon="exchange"
            label="Tipo de dólar por defecto"
            subtitle="Usado para conversiones automáticas"
            onPress={cycleTipoDolar}
            right={
              <View style={s.valuePill}>
                <Text style={s.valuePillText}>
                  {tipoDolar === "blue" ? "Blue" : tipoDolar === "oficial" ? "Oficial" : "MEP"}
                </Text>
              </View>
            }
          />
          <SettingsRow
            icon="globe"
            label="Fuente de cotización"
            subtitle="dolarapi.com (automático)"
            last
          />
        </SettingsCard>

        {/* ── PANTALLA PRINCIPAL ── */}
        <SectionHeader title="Pantalla principal" />
        <SettingsCard>
          <SettingsToggle
            icon="trending-up"
            label="Mostrar equivalente en USD"
            subtitle="Total patrimonial expresado en dólares"
            value={mostrarUSDEquiv}
            onValueChange={setMostrarUSDEquiv}
          />
          <SettingsToggle
            icon="moon"
            label="Modo oscuro"
            subtitle="Cambia el tema de la aplicación"
            value={isDark}
            onValueChange={toggleTheme}
          />
          <SettingsToggle
            icon="eye"
            label="Ocultar montos"
            subtitle="Censurar cifras en pantalla (privacidad)"
            value={hideBalances}
            onValueChange={toggleHideBalances}
            last
          />
        </SettingsCard>

        {/* ── SEGURIDAD ── */}
        <SectionHeader title="Privacidad y seguridad" />
        <SettingsCard>
          <SettingsToggle
            icon="lock"
            label="Bloqueo con PIN"
            subtitle={bloqueoPIN ? `PIN activo · Toca para desactivar` : "Solicitar PIN al abrir la app"}
            value={bloqueoPIN}
            onValueChange={handlePinToggle}
          />
          <SettingsToggle
            icon="fingerprint"
            label="Biometría / Face ID"
            subtitle={bloqueoPIN ? "Usar huella o reconocimiento facial" : "Activá primero el bloqueo con PIN"}
            value={biometria}
            onValueChange={(v) => {
              if (!bloqueoPIN) return;
              setBiometria(v);
            }}
            last
          />
        </SettingsCard>

        {/* ── CONFIGURACIÓN ── */}
        <SectionHeader title="Configuración" />
        <SettingsCard>
          <SettingsRow
            icon="person"
            label="Titulares"
            subtitle="Crear, editar y administrar los titulares de cuentas"
            onPress={() => router.push("/modals/manage-holders" as any)}
          />
          <SettingsRow
            icon="cash"
            label="Fuentes de ingreso"
            subtitle="Administrar las fuentes de ingreso (trabajo, freelance...)"
            onPress={() => router.push("/modals/manage-income-sources" as any)}
          />
          <SettingsRow
            icon="tag"
            label="Categorías"
            subtitle="Crear, editar y organizar categorías de gastos e ingresos"
            onPress={() => router.push("/modals/manage-categories" as any)}
          />
          <SettingsRow
            icon="wallet"
            label="Activos y Divisas"
            subtitle="Gestionar cryptos, stablecoins y divisas disponibles"
            onPress={() => router.push("/modals/manage-assets" as any)}
            last
          />
        </SettingsCard>

        {/* ── DATOS ── */}
        <SectionHeader title="Datos y sincronización" />
        <SettingsCard>
          <SettingsRow
            icon="refresh"
            label="Reconciliación manual"
            subtitle="Ajustar saldos para que coincidan con la realidad"
            onPress={handleReconcile}
          />
          <SettingsRow
            icon="upload"
            label="Exportar datos"
            subtitle="Descargar todos tus movimientos en CSV"
            onPress={handleExport}
          />
          <SettingsRow
            icon="download"
            label="Importar datos"
            subtitle="Cargar movimientos desde CSV, Excel o texto"
            onPress={() => router.push("/modals/import" as any)}
            last
          />
        </SettingsCard>

        {/* ── PREVIEW MODE ── */}
        <SectionHeader title="Preview Mode" />
        <SettingsCard>
          <SettingsRow
            icon="play"
            label={demoLoading ? "Cargando..." : "Activar Preview Mode"}
            subtitle="6 meses de movimientos, deudas y metas ficticias"
            onPress={demoLoading ? undefined : handleLoadDemo}
          />
          <SettingsRow
            icon="trash"
            label="Salir de Preview Mode"
            subtitle="Elimina datos de preview. Las cuentas se mantienen."
            onPress={handleClearDemo}
            danger
            last
          />
        </SettingsCard>

        {/* ── ZONA PELIGROSA ── */}
        <SectionHeader title="Zona peligrosa" />
        <SettingsCard>
          <SettingsRow
            icon="trash"
            label="Borrar todos los datos"
            subtitle="Elimina todos los movimientos y resetea saldos"
            onPress={handleClearData}
            danger
            last
          />
        </SettingsCard>

        {/* ── SOBRE LA APP ── */}
        <SectionHeader title="Sobre la app" />
        <SettingsCard>
          <SettingsRow icon="phone" label="Versión" right={<Text style={s.versionText}>1.0.0</Text>} />
          <SettingsRow
            icon="bug"
            label="Reportar un problema"
            onPress={() => Alert.alert("Próximamente", "El reporte de bugs estará disponible pronto.")}
          />
          <SettingsRow
            icon="document"
            label="Términos y privacidad"
            onPress={() => Alert.alert("Próximamente")}
            last
          />
        </SettingsCard>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* ── Delete data confirmation with PIN ── */}
      <ConfirmDialog
        visible={clearDialog}
        title="Borrar todos los datos"
        message="Se eliminarán todos los movimientos, deudas y metas. Las cuentas y categorías se mantienen."
        confirmLabel="Borrar"
        danger
        pinRequired
        pin={savedPin}
        onConfirm={executeClearData}
        onCancel={() => setClearDialog(false)}
      />

      {/* ── PIN setup modal ── */}
      {pinSetupPhase !== "off" && (
        <View style={pinSt.overlay}>
          <View style={[pinSt.card, { backgroundColor: C.card }]}>
            <Text style={[pinSt.title, { color: C.text }]}>
              {pinSetupPhase === "new" ? "🔐 Nuevo PIN" : "🔐 Confirmá tu PIN"}
            </Text>
            <Text style={[pinSt.sub, { color: C.sub }]}>
              {pinSetupPhase === "new"
                ? "Ingresá un código de 4 dígitos"
                : "Repetí el PIN para confirmar"}
            </Text>
            <View style={pinSt.dotsRow}>
              {[0,1,2,3].map((i) => {
                const current = pinSetupPhase === "new" ? pinDraft : pinConfirm;
                return (
                  <View key={i} style={[pinSt.dot, { borderColor: C.border }, current.length > i && { backgroundColor: C.accent, borderColor: C.accent }]} />
                );
              })}
            </View>
            {pinSetupError ? <Text style={pinSt.error}>{pinSetupError}</Text> : null}
            <View style={pinSt.pad}>
              {PIN_ROWS_SETUP.map((row, ri) => (
                <View key={ri} style={pinSt.padRow}>
                  {row.map((k) => (
                    <TouchableOpacity
                      key={k}
                      style={[pinSt.key, { backgroundColor: C.bg, borderColor: C.border }]}
                      onPress={() => handlePinSetupKey(k, pinSetupPhase as "new" | "confirm")}
                    >
                      <Text style={[pinSt.keyText, { color: C.text }]}>{k}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              ))}
            </View>
            <TouchableOpacity style={{ marginTop: 16, alignItems: "center" }} onPress={() => { setPinSetupPhase("off"); setBloqueoPIN(false); }}>
              <Text style={{ color: C.sub, fontSize: 14 }}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

const PIN_ROWS_SETUP = [["1","2","3"],["4","5","6"],["7","8","9"],["←","0","✓"]];

const pinSt = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 32,
    zIndex: 999,
  },
  card: {
    borderRadius: 20,
    padding: 28,
    width: "100%",
    maxWidth: 340,
  },
  title: { fontSize: 20, fontWeight: "700", textAlign: "center", marginBottom: 6 },
  sub: { fontSize: 13, textAlign: "center", marginBottom: 20 },
  dotsRow: { flexDirection: "row", gap: 16, justifyContent: "center", marginBottom: 12 },
  dot: { width: 16, height: 16, borderRadius: 8, borderWidth: 2 },
  error: { color: "#EF4444", fontSize: 13, textAlign: "center", marginBottom: 8 },
  pad: { gap: 10, marginTop: 8 },
  padRow: { flexDirection: "row", gap: 10, justifyContent: "center" },
  key: {
    width: 72, height: 56, borderRadius: 14,
    borderWidth: 1, alignItems: "center", justifyContent: "center",
  },
  keyText: { fontSize: 20, fontWeight: "600" },
});

