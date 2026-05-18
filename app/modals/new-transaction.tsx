import { useRef } from "react";
import {
  Animated,
  Dimensions,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { router } from "expo-router";
import { shadow } from "../../src/utils/shadow";
import { useTheme } from "../../src/theme/ThemeContext";
import type { AppColors } from "../../src/theme";

const { width: SCREEN_W } = Dimensions.get("window");
const CARD_GAP = 12;
const CARD_H_PAD = 20;
const PRIMARY_W = (SCREEN_W - CARD_H_PAD * 2 - CARD_GAP) / 2;
const SECONDARY_W = (SCREEN_W - CARD_H_PAD * 2 - CARD_GAP * 2) / 3;

// Primary actions (most frequent) — shown as tall, prominent cards
const PRIMARY = [
  { label: "Gasto",   route: "/modals/new-expense",  color: "#FF6B6B", icon: "↓", sub: "Egresos" },
  { label: "Ingreso", route: "/modals/new-income",   color: "#00C897", icon: "↑", sub: "Entradas" },
] as const;

// Secondary actions — smaller cards in a row
const SECONDARY = [
  { label: "Transferencia", route: "/modals/new-transfer",   color: "#4E9AF1", icon: "⇄", sub: "Entre cuentas" },
  { label: "Cambio",        route: "/modals/new-exchange",   color: "#FF9F43", icon: "⇌", sub: "Divisas" },
  { label: "Ajuste",        route: "/modals/new-adjustment", color: "#9B59B6", icon: "≡", sub: "Reconciliar" },
] as const;

function PrimaryCard({ item, C }: { item: (typeof PRIMARY)[number]; C: AppColors }) {
  const scale = useRef(new Animated.Value(1)).current;

  function handlePress() {
    Animated.sequence([
      Animated.timing(scale, { toValue: 0.95, duration: 80, useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, useNativeDriver: true, friction: 6 }),
    ]).start();
    router.push(item.route as any);
  }

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <TouchableOpacity
        style={[
          styles.primaryCard,
          { width: PRIMARY_W, backgroundColor: C.card, borderColor: item.color + "30" },
          shadow(0.06, 3, 10, 3),
        ]}
        onPress={handlePress}
        activeOpacity={1}
      >
        <View style={[styles.primaryIconBg, { backgroundColor: item.color + "18" }]}>
          <Text style={[styles.primaryIcon, { color: item.color }]}>{item.icon}</Text>
        </View>
        <Text style={[styles.primaryLabel, { color: C.text }]}>{item.label}</Text>
        <Text style={[styles.primarySub, { color: C.sub }]}>{item.sub}</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

function SecondaryCard({ item, C }: { item: (typeof SECONDARY)[number]; C: AppColors }) {
  const scale = useRef(new Animated.Value(1)).current;

  function handlePress() {
    Animated.sequence([
      Animated.timing(scale, { toValue: 0.93, duration: 70, useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, useNativeDriver: true, friction: 6 }),
    ]).start();
    router.push(item.route as any);
  }

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <TouchableOpacity
        style={[
          styles.secondaryCard,
          { width: SECONDARY_W, backgroundColor: C.card, borderColor: item.color + "25" },
          shadow(0.04, 2, 6, 2),
        ]}
        onPress={handlePress}
        activeOpacity={1}
      >
        <View style={[styles.secondaryIconBg, { backgroundColor: item.color + "15" }]}>
          <Text style={[styles.secondaryIcon, { color: item.color }]}>{item.icon}</Text>
        </View>
        <Text style={[styles.secondaryLabel, { color: C.text }]} numberOfLines={1}>
          {item.label}
        </Text>
        <Text style={[styles.secondarySub, { color: C.sub }]} numberOfLines={1}>
          {item.sub}
        </Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

export default function NewTransactionModal() {
  const { colors: C } = useTheme();

  return (
    <View
      style={[
        styles.root,
        {
          backgroundColor: C.headerBg,
          paddingTop: Platform.OS === "android" ? (StatusBar.currentHeight ?? 0) : 0,
        },
      ]}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backIcon}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Nuevo movimiento</Text>
        <View style={styles.backBtn} />
      </View>

      {/* Body */}
      <View style={[styles.body, { backgroundColor: C.bg }]}>
        <Text style={[styles.subtitle, { color: C.sub }]}>
          ¿Qué tipo de movimiento vas a registrar?
        </Text>

        {/* Primary row */}
        <View style={styles.primaryRow}>
          {PRIMARY.map((t) => (
            <PrimaryCard key={t.route} item={t} C={C} />
          ))}
        </View>

        {/* Secondary row */}
        <View style={styles.secondaryRow}>
          {SECONDARY.map((t) => (
            <SecondaryCard key={t.route} item={t} C={C} />
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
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
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: CARD_H_PAD,
    paddingTop: 28,
  },
  subtitle: {
    fontSize: 13,
    fontWeight: "500",
    marginBottom: 22,
    letterSpacing: 0.1,
  },
  primaryRow: {
    flexDirection: "row",
    gap: CARD_GAP,
    marginBottom: CARD_GAP,
  },
  primaryCard: {
    borderRadius: 20,
    borderWidth: 1.5,
    padding: 20,
    alignItems: "flex-start",
    gap: 10,
  },
  primaryIconBg: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  primaryIcon: { fontSize: 26, fontWeight: "700" },
  primaryLabel: { fontSize: 17, fontWeight: "700", letterSpacing: -0.2 },
  primarySub: { fontSize: 12, fontWeight: "500" },
  secondaryRow: {
    flexDirection: "row",
    gap: CARD_GAP,
  },
  secondaryCard: {
    borderRadius: 16,
    borderWidth: 1.5,
    padding: 14,
    alignItems: "flex-start",
    gap: 6,
  },
  secondaryIconBg: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },
  secondaryIcon: { fontSize: 18, fontWeight: "700" },
  secondaryLabel: { fontSize: 13, fontWeight: "700" },
  secondarySub: { fontSize: 11, fontWeight: "500" },
});
