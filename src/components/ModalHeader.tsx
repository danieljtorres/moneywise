/**
 * ModalHeader — Consistent dark header used by all transaction/form modals.
 * Matches the header style of settings, account-detail, broker-detail, etc.
 */
import { useMemo } from "react";
import { Platform, StatusBar, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { router } from "expo-router";
import { useTheme } from "../theme/ThemeContext";
import type { AppColors } from "../theme";

interface Props {
  title: string;
  onBack?: () => void;
  right?: React.ReactNode;
}

function makeStyles(C: AppColors) {
  return StyleSheet.create({
    safeTop: {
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
    title: { color: "#FFFFFF", fontSize: 18, fontWeight: "700" },
  });
}

export default function ModalHeader({ title, onBack, right }: Props) {
  const { colors: C } = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);
  return (
    <View style={s.safeTop}>
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={onBack ?? (() => router.back())}>
          <Text style={s.backIcon}>‹</Text>
        </TouchableOpacity>
        <Text style={s.title}>{title}</Text>
        <View style={[s.backBtn, { alignItems: "flex-end" }]}>
          {right ?? null}
        </View>
      </View>
    </View>
  );
}
