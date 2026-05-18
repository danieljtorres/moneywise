export const lightColors = {
  // Backgrounds
  bg: "#F0F5F2",
  headerBg: "#0A3D2E",
  card: "#FFFFFF",
  modalBg: "#F5F7FA",

  // Text
  text: "#0F1F18",
  sub: "#5C7A6E",
  placeholder: "#9CA3AF",

  // UI
  border: "#D0E8DC",
  inputBg: "#FFFFFF",
  inputBorder: "#D0E8DC",
  tabBar: "#FFFFFF",
  tabBarBorder: "#E4EFE9",

  // Brand
  accent: "#00C897",
  accentDim: "#00C89720",
  red: "#E53935",
  orange: "#FF8F00",
  blue: "#3B82F6",
  gold: "#FFB300",

  // Transaction types
  income: "#00C897",
  expense: "#FF6B6B",
  transfer: "#4E9AF1",
  exchange: "#FF9F43",
  adjustment: "#9B59B6",
};

export const darkColors: typeof lightColors = {
  // Backgrounds
  bg: "#08110D",
  headerBg: "#060E09",
  card: "#101A14",
  modalBg: "#08110D",

  // Text
  text: "#E2F0EA",
  sub: "#6A9080",
  placeholder: "#3D5E52",

  // UI
  border: "#1E3228",
  inputBg: "#101A14",
  inputBorder: "#1E3228",
  tabBar: "#0B1510",
  tabBarBorder: "#172B1F",

  // Brand (brand identity — unchanged)
  accent: "#00C897",
  accentDim: "#00C89720",
  red: "#EF5350",
  orange: "#FFB74D",
  blue: "#60A5FA",
  gold: "#FFD54F",

  // Transaction types (unchanged)
  income: "#00C897",
  expense: "#FF6B6B",
  transfer: "#4E9AF1",
  exchange: "#FF9F43",
  adjustment: "#9B59B6",
};

export type AppColors = typeof lightColors;

// ── Shared type scale — import and spread into StyleSheet.create ──────────────
export const T = {
  // Screen & modal headers
  screenTitle:   { fontSize: 26, fontWeight: "800" as const },
  modalTitle:    { fontSize: 17, fontWeight: "700" as const },

  // Section dividers
  sectionLabel:  { fontSize: 11, fontWeight: "700" as const, textTransform: "uppercase" as const, letterSpacing: 1.0 },
  stripLabel:    { fontSize: 10, fontWeight: "700" as const, textTransform: "uppercase" as const, letterSpacing: 0.8 },

  // List / card content
  cardName:      { fontSize: 15, fontWeight: "700" as const },
  cardMeta:      { fontSize: 12, fontWeight: "400" as const },

  // Amounts
  heroAmount:    { fontSize: 22, fontWeight: "800" as const },   // primary number in a focused card
  listAmountPri: { fontSize: 18, fontWeight: "800" as const },   // account balance in a list row
  listAmountSec: { fontSize: 15, fontWeight: "700" as const },   // secondary (installment, remaining)

  // Micro text
  labelMicro:    { fontSize: 10, fontWeight: "700" as const, textTransform: "uppercase" as const, letterSpacing: 0.8 },
  metaMicro:     { fontSize: 11, fontWeight: "500" as const },

  // UI chrome
  badge:         { fontSize: 11, fontWeight: "700" as const },
  btnPrimary:    { fontSize: 13, fontWeight: "700" as const },
  filterPill:    { fontSize: 13, fontWeight: "600" as const },

  // Empty states
  emptyTitle:    { fontSize: 17, fontWeight: "700" as const },
  emptySub:      { fontSize: 13, fontWeight: "400" as const, lineHeight: 20 },

  // Analytics stat cards
  statValue:     { fontSize: 16, fontWeight: "700" as const },
  statLabel:     { fontSize: 11, fontWeight: "600" as const },
} as const;
