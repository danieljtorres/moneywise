import { useMemo } from "react";
import { Platform, StatusBar, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { router } from "expo-router";
import { shadow } from "../../src/utils/shadow";
import { useTheme } from "../../src/theme/ThemeContext";
import type { AppColors } from "../../src/theme";

const TYPES = [
  { label: "Gasto",           route: "/modals/new-expense",    color: "#FF6B6B", icon: "↓", sub: "Registrar un egreso de dinero" },
  { label: "Ingreso",         route: "/modals/new-income",     color: "#00C897", icon: "↑", sub: "Registrar entrada de dinero" },
  { label: "Transferencia",   route: "/modals/new-transfer",   color: "#4E9AF1", icon: "⇄", sub: "Mover fondos entre tus cuentas" },
  { label: "Cambio de divisa",route: "/modals/new-exchange",   color: "#FF9F43", icon: "⇌", sub: "Compra o venta de divisas" },
  { label: "Ajuste de saldo", route: "/modals/new-adjustment", color: "#9B59B6", icon: "=", sub: "Reconciliar saldo de una cuenta" },
];

function makeStyles(C: AppColors) {
  return StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: C.headerBg,
      paddingTop: Platform.OS === "android" ? (StatusBar.currentHeight ?? 0) : 0,
    },
    header: {
      backgroundColor: C.headerBg,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingTop: 20,
      paddingBottom: 18,
      paddingHorizontal: 20,
    },
    backBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
    backIcon: { color: "#FFFFFF", fontSize: 30, lineHeight: 34 },
    headerTitle: { color: "#FFFFFF", fontSize: 18, fontWeight: "700" },
    body: {
      flex: 1,
      backgroundColor: C.bg,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      paddingHorizontal: 20,
      paddingTop: 24,
    },
    subtitle: { fontSize: 13, color: C.sub, marginBottom: 20 },
    list: { gap: 12 },
    item: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: C.card,
      borderRadius: 16,
      paddingHorizontal: 16,
      paddingVertical: 14,
      ...shadow(0.05, 2, 8, 2),
    },
    iconCircle: {
      width: 44, height: 44, borderRadius: 22,
      alignItems: "center", justifyContent: "center", marginRight: 14,
    },
    iconText: { fontSize: 20, fontWeight: "700" },
    itemBody: { flex: 1 },
    itemLabel: { fontSize: 16, fontWeight: "600", color: C.text },
    itemSub: { fontSize: 12, color: C.sub, marginTop: 2 },
    chevron: { fontSize: 22, color: C.sub },
  });
}

export default function NewTransactionModal() {
  const { colors: C } = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);

  return (
    <View style={s.root}>
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <Text style={s.backIcon}>‹</Text>
        </TouchableOpacity>
        <Text style={s.headerTitle}>Nuevo movimiento</Text>
        <View style={s.backBtn} />
      </View>

      <View style={s.body}>
        <Text style={s.subtitle}>Seleccioná el tipo de movimiento</Text>
        <View style={s.list}>
          {TYPES.map((t) => (
            <TouchableOpacity
              key={t.route}
              style={s.item}
              onPress={() => router.push(t.route as any)}
            >
              <View style={[s.iconCircle, { backgroundColor: t.color + "22" }]}>
                <Text style={[s.iconText, { color: t.color }]}>{t.icon}</Text>
              </View>
              <View style={s.itemBody}>
                <Text style={s.itemLabel}>{t.label}</Text>
                <Text style={s.itemSub}>{t.sub}</Text>
              </View>
              <Text style={s.chevron}>›</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </View>
  );
}
