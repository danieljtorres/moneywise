/**
 * BottomNav — Barra de navegación inferior compartida entre todas las pantallas principales.
 * Se usa en: index, analytics, debts, goals
 */
import React, { useMemo } from "react";
import { View, Text, TouchableOpacity, StyleSheet, Platform } from "react-native";
import { router } from "expo-router";
import { shadow } from "../utils/shadow";
import { useTheme } from "../theme/ThemeContext";
import type { AppColors } from "../theme";

type TabKey = "home" | "analytics" | "accounts" | "debts" | "goals" | "cards";

interface Props {
  activeTab: TabKey;
}

interface NavItem {
  key: TabKey;
  icon: string;
  label: string;
  path: string;
  isModal?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { key: "home",      icon: "🏠", label: "Inicio",   path: "/(tabs)/" },
  { key: "accounts",  icon: "🏦", label: "Cuentas",  path: "/(tabs)/accounts" },
  { key: "analytics", icon: "📊", label: "Análisis", path: "/(tabs)/analytics" },
  { key: "cards",     icon: "💳", label: "Tarjetas", path: "/(tabs)/cards" },
  { key: "debts",     icon: "💰", label: "Deudas",   path: "/(tabs)/debts" },
  { key: "goals",     icon: "🎯", label: "Metas",    path: "/(tabs)/goals" },
];

function makeStyles(C: AppColors) {
  return StyleSheet.create({
    container: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-around",
      backgroundColor: C.tabBar,
      borderTopWidth: 1,
      borderTopColor: C.tabBarBorder,
      paddingTop: 10,
      paddingBottom: Platform.OS === "ios" ? 28 : 16,
      ...shadow(0.08, -4, 12, 8),
    },
    tab: { flex: 1, alignItems: "center", gap: 3 },
    icon: { fontSize: 22 },
    iconActive: {},
    label: { fontSize: 10, color: C.sub, fontWeight: "600" },
    labelActive: { color: C.accent, fontWeight: "700" },
    fab: {
      width: 60,
      height: 60,
      borderRadius: 30,
      backgroundColor: C.accent,
      alignItems: "center",
      justifyContent: "center",
      marginHorizontal: 10,
      ...shadow(0.45, 4, 12, 10, C.accent),
      marginTop: -28,
    },
    fabText: { color: "#FFFFFF", fontSize: 30, fontWeight: "300", lineHeight: 34 },
  });
}

export default function BottomNav({ activeTab }: Props) {
  const { colors: C } = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);
  // 3 left tabs + FAB + 3 right tabs → perfectly symmetric
  const left = NAV_ITEMS.slice(0, 3);
  const right = NAV_ITEMS.slice(3);

  function navigate(item: NavItem) {
    if (item.isModal) {
      router.push(item.path as any);
    } else if (item.key !== activeTab) {
      router.replace(item.path as any);
    }
  }

  return (
    <View style={s.container}>
      {left.map((item) => {
        const isActive = item.key === activeTab;
        return (
          <TouchableOpacity key={item.key} style={s.tab} onPress={() => navigate(item)}>
            <Text style={[s.icon, isActive && s.iconActive]}>{item.icon}</Text>
            <Text style={[s.label, isActive && s.labelActive]}>{item.label}</Text>
          </TouchableOpacity>
        );
      })}

      {/* FAB central */}
      <TouchableOpacity
        style={s.fab}
        onPress={() => router.push("/modals/new-transaction" as any)}
      >
        <Text style={s.fabText}>+</Text>
      </TouchableOpacity>

      {right.map((item) => {
        const isActive = item.key === activeTab;
        return (
          <TouchableOpacity key={item.key} style={s.tab} onPress={() => navigate(item)}>
            <Text style={[s.icon, isActive && s.iconActive]}>{item.icon}</Text>
            <Text style={[s.label, isActive && s.labelActive]}>{item.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}


