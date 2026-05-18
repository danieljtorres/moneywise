export const lightColors = {
  // Backgrounds
  bg: "#F2F7F5",
  headerBg: "#0A3D2E",
  card: "#FFFFFF",
  modalBg: "#F5F7FA",

  // Text
  text: "#1A2E25",
  sub: "#6B8C7E",
  placeholder: "#9CA3AF",

  // UI
  border: "#D4E8DF",
  inputBg: "#FFFFFF",
  inputBorder: "#D4E8DF",
  tabBar: "#FFFFFF",
  tabBarBorder: "#D8EDE7",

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
  bg: "#0D1512",
  headerBg: "#081510",
  card: "#1A2820",
  modalBg: "#0D1512",

  // Text
  text: "#E8F5F0",
  sub: "#7BA898",
  placeholder: "#4A7065",

  // UI
  border: "#2A4035",
  inputBg: "#1A2820",
  inputBorder: "#2A4035",
  tabBar: "#111F18",
  tabBarBorder: "#1E3028",

  // Brand (mostly unchanged — these are brand identity colors)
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
