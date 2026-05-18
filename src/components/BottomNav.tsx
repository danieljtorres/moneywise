/**
 * BottomNav — Barra de navegación inferior compartida entre todas las pantallas principales.
 * Se usa en: index, analytics, debts, goals, cards
 */
import React, { useRef } from "react";
import {
  Animated,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { router } from "expo-router";
import { shadow } from "../utils/shadow";
import { useTheme } from "../theme/ThemeContext";
import type { AppColors } from "../theme";
import NavIcon, { IconName } from "./NavIcon";

type TabKey = "home" | "analytics" | "accounts" | "debts" | "goals" | "cards";

interface Props {
  activeTab: TabKey;
}

interface NavItem {
  key: TabKey;
  icon: IconName;
  label: string;
  path: string;
}

const NAV_ITEMS: NavItem[] = [
  { key: "home",      icon: "home",      label: "Inicio",   path: "/(tabs)/" },
  { key: "accounts",  icon: "accounts",  label: "Cuentas",  path: "/(tabs)/accounts" },
  { key: "analytics", icon: "analytics", label: "Análisis", path: "/(tabs)/analytics" },
  { key: "cards",     icon: "cards",     label: "Tarjetas", path: "/(tabs)/cards" },
  { key: "debts",     icon: "debts",     label: "Deudas",   path: "/(tabs)/debts" },
  { key: "goals",     icon: "goals",     label: "Metas",    path: "/(tabs)/goals" },
];

// Animated tab button with press feedback
function TabButton({
  item,
  isActive,
  C,
  onPress,
}: {
  item: NavItem;
  isActive: boolean;
  C: AppColors;
  onPress: () => void;
}) {
  const scale = useRef(new Animated.Value(1)).current;

  function handlePress() {
    Animated.sequence([
      Animated.timing(scale, { toValue: 0.84, duration: 70, useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, useNativeDriver: true, friction: 6, tension: 200 }),
    ]).start();
    onPress();
  }

  return (
    <TouchableOpacity style={styles.tab} onPress={handlePress} activeOpacity={1}>
      <Animated.View style={[styles.tabInner, { transform: [{ scale }] }]}>
        {/* Active pill indicator at top */}
        <View
          style={[
            styles.activeBar,
            { backgroundColor: isActive ? C.accent : "transparent" },
          ]}
        />
        <NavIcon
          name={item.icon}
          color={isActive ? C.accent : C.sub}
          size={22}
        />
        <Text
          style={[
            styles.label,
            { color: isActive ? C.accent : C.sub },
            isActive && styles.labelActive,
          ]}
        >
          {item.label}
        </Text>
      </Animated.View>
    </TouchableOpacity>
  );
}

// Animated FAB
function FAB({ C }: { C: AppColors }) {
  const scale = useRef(new Animated.Value(1)).current;

  function handlePress() {
    Animated.sequence([
      Animated.timing(scale, { toValue: 0.88, duration: 90, useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, useNativeDriver: true, friction: 5, tension: 180 }),
    ]).start();
    router.push("/modals/new-transaction" as any);
  }

  return (
    <Animated.View
      style={[
        styles.fabWrapper,
        { transform: [{ scale }] },
        shadow(0.35, 6, 20, 14, C.accent),
      ]}
    >
      <TouchableOpacity
        style={[styles.fab, { backgroundColor: C.accent }]}
        onPress={handlePress}
        activeOpacity={1}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

export default function BottomNav({ activeTab }: Props) {
  const { colors: C } = useTheme();
  const left = NAV_ITEMS.slice(0, 3);
  const right = NAV_ITEMS.slice(3);

  function navigate(item: NavItem) {
    if (item.key !== activeTab) {
      router.replace(item.path as any);
    }
  }

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: C.tabBar,
          borderTopColor: C.tabBarBorder,
        },
      ]}
    >
      {left.map((item) => (
        <TabButton
          key={item.key}
          item={item}
          isActive={item.key === activeTab}
          C={C}
          onPress={() => navigate(item)}
        />
      ))}

      <FAB C={C} />

      {right.map((item) => (
        <TabButton
          key={item.key}
          item={item}
          isActive={item.key === activeTab}
          C={C}
          onPress={() => navigate(item)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingBottom: Platform.OS === "ios" ? 28 : 14,
    ...shadow(0.06, -2, 10, 6),
  },
  tab: { flex: 1, alignItems: "center" },
  tabInner: { alignItems: "center", paddingTop: 8, gap: 4 },
  activeBar: {
    width: 18,
    height: 2.5,
    borderRadius: 2,
    marginBottom: 4,
  },
  label: {
    fontSize: 10,
    fontWeight: "500",
    letterSpacing: 0.2,
  },
  labelActive: {
    fontWeight: "700",
  },
  fabWrapper: {
    marginHorizontal: 6,
    marginTop: -26,
  },
  fab: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: "center",
    justifyContent: "center",
  },
  fabText: {
    color: "#FFFFFF",
    fontSize: 28,
    fontWeight: "300",
    lineHeight: 32,
    marginTop: -1,
  },
});


