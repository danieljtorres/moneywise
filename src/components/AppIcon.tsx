/**
 * AppIcon — Unified stroke-based SVG icon system for the whole app.
 * Same visual language as NavIcon: 24×24 viewBox, strokeWidth 1.8,
 * strokeLinecap/joinRound, fill none.
 *
 * Usage:
 *   <AppIcon name="bank" size={22} color={C.accent} />
 *
 * Helper maps (import alongside AppIcon):
 *   ACCOUNT_ICON[account.type]  → AppIconName
 *   GOAL_ICON[goal.type]        → AppIconName
 */
import React from "react";
import Svg, { Path, Rect, Circle } from "react-native-svg";

// ── Public types ──────────────────────────────────────────────────────────────

export type AppIconName =
  // Account types
  | "bank" | "cash" | "wallet" | "card" | "broker" | "other"
  // Goal types
  | "shopping-bag" | "airplane" | "home" | "car" | "shield"
  | "trending-up" | "book" | "target"
  // Analytics tabs
  | "arrow-down" | "arrow-up"
  // Settings rows
  | "bell" | "calendar" | "exchange" | "globe" | "moon" | "eye"
  | "lock" | "fingerprint" | "person" | "tag" | "refresh"
  | "upload" | "download" | "play" | "trash" | "phone" | "bug" | "document"
  // Utility
  | "chart-bar" | "settings";

export const ACCOUNT_ICON: Record<string, AppIconName> = {
  bank:   "bank",
  cash:   "cash",
  wallet: "wallet",
  card:   "card",
  broker: "broker",
  other:  "other",
};

export const GOAL_ICON: Record<string, AppIconName> = {
  compra:     "shopping-bag",
  viaje:      "airplane",
  casa:       "home",
  auto:       "car",
  emergencia: "shield",
  inversion:  "trending-up",
  educacion:  "book",
  otro:       "target",
};

// ── Component ─────────────────────────────────────────────────────────────────

interface AppIconProps {
  name: AppIconName;
  size?: number;
  color?: string;
}

export default function AppIcon({ name, size = 22, color = "#FFFFFF" }: AppIconProps) {
  // Stroke-only props (uniform across all icons)
  const p = {
    stroke: color,
    strokeWidth: "1.8",
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    fill: "none",
  };
  // Filled variant (for tiny solid dots)
  const filled = { fill: color, stroke: "none" } as const;

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">

      {/* ── Account types ── */}

      {name === "bank" && (
        // Institutional building with columns
        <>
          <Path d="M3 21H21" {...p} />
          <Path d="M3 9.5L12 3L21 9.5" {...p} />
          <Path d="M5 9.5V21" {...p} />
          <Path d="M19 9.5V21" {...p} />
          <Path d="M9 21V15H15V21" {...p} />
        </>
      )}

      {name === "cash" && (
        // Banknote rectangle with center medallion
        <>
          <Rect x="2" y="6" width="20" height="13" rx="1.5" {...p} />
          <Circle cx="12" cy="12.5" r="2.5" {...p} />
          <Path d="M5 9.5H6M18 9.5H19M5 15.5H6M18 15.5H19" {...p} />
        </>
      )}

      {name === "wallet" && (
        // Open wallet with coin slot
        <>
          <Path d="M20 12V8H6a2 2 0 0 1 0-4h14v4" {...p} />
          <Path d="M4 6v14a2 2 0 0 0 2 2h14v-4" {...p} />
          <Path d="M18 12a2 2 0 0 0 0 4h4v-4h-4z" {...p} />
        </>
      )}

      {name === "card" && (
        // Credit card with chip and stripe
        <>
          <Rect x="2" y="5" width="20" height="14" rx="2" {...p} />
          <Path d="M2 10H22" {...p} />
          <Path d="M6 14.5h3" {...p} />
          <Path d="M14 14.5h4" {...p} />
        </>
      )}

      {name === "broker" && (
        // Trending-up line with arrow head
        <>
          <Path d="M3 17L9 11L13 15L21 7" {...p} />
          <Path d="M16 7H21V12" {...p} />
        </>
      )}

      {name === "other" && (
        // Folder
        <>
          <Path d="M22 19H2V5h7l2 3h11v11z" {...p} />
        </>
      )}

      {/* ── Goal types ── */}

      {name === "shopping-bag" && (
        // Classic shopping bag with handle arc
        <>
          <Path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4H6z" {...p} />
          <Path d="M3 6h18" {...p} />
          <Path d="M16 10a4 4 0 0 1-8 0" {...p} />
        </>
      )}

      {name === "airplane" && (
        // Paper-plane / send
        <>
          <Path d="M22 2L11 13" {...p} />
          <Path d="M22 2L15 22L11 13L2 9L22 2z" {...p} />
        </>
      )}

      {name === "home" && (
        // House silhouette — same as NavIcon "home"
        <Path d="M3 12L12 3L21 12V21H15V15H9V21H3V12Z" {...p} />
      )}

      {name === "car" && (
        // Simplified car: body + two wheels
        <>
          <Path d="M3 15V12L6.5 8H17.5L21 12V15H3z" {...p} />
          <Circle cx="7.5" cy="15" r="2" {...p} />
          <Circle cx="16.5" cy="15" r="2" {...p} />
          <Path d="M3 12h18" {...p} />
        </>
      )}

      {name === "shield" && (
        // Shield with exclamation mark
        <>
          <Path d="M12 2L3 7v5c0 5.25 3.75 10.17 9 11.38C17.25 22.17 21 17.25 21 12V7L12 2z" {...p} />
          <Path d="M12 9v4" {...p} />
          <Circle cx="12" cy="15.5" r="0.7" {...filled} />
        </>
      )}

      {name === "trending-up" && (
        // Same as broker — line chart going up
        <>
          <Path d="M3 17L9 11L13 15L21 7" {...p} />
          <Path d="M16 7H21V12" {...p} />
        </>
      )}

      {name === "book" && (
        // Open book / notebook
        <>
          <Path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" {...p} />
          <Path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" {...p} />
        </>
      )}

      {name === "target" && (
        // Bullseye / concentric circles — same as NavIcon "goals"
        <>
          <Circle cx="12" cy="12" r="9" {...p} />
          <Circle cx="12" cy="12" r="5" {...p} />
          <Circle cx="12" cy="12" r="1.5" {...filled} />
        </>
      )}

      {/* ── Utility ── */}

      {name === "chart-bar" && (
        // Bar chart — same as NavIcon "analytics"
        <>
          <Path d="M4 20V14H8V20" {...p} />
          <Path d="M10 20V5H14V20" {...p} />
          <Path d="M16 20V9H20V20" {...p} />
          <Path d="M2 20H22" {...p} />
        </>
      )}

      {/* ── Analytics tabs ── */}

      {name === "arrow-down" && (
        <>
          <Path d="M12 5v14" {...p} />
          <Path d="M5 12l7 7 7-7" {...p} />
        </>
      )}

      {name === "arrow-up" && (
        <>
          <Path d="M12 19V5" {...p} />
          <Path d="M5 12l7-7 7 7" {...p} />
        </>
      )}

      {/* ── Settings icons ── */}

      {name === "bell" && (
        <>
          <Path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" {...p} />
          <Path d="M13.73 21a2 2 0 0 1-3.46 0" {...p} />
        </>
      )}

      {name === "calendar" && (
        <>
          <Rect x="3" y="4" width="18" height="18" rx="2" {...p} />
          <Path d="M16 2v4M8 2v4" {...p} />
          <Path d="M3 10h18" {...p} />
        </>
      )}

      {name === "exchange" && (
        <>
          <Path d="M7 16h14M7 16l4-4M7 16l4 4" {...p} />
          <Path d="M17 8H3M17 8l-4-4M17 8l-4 4" {...p} />
        </>
      )}

      {name === "globe" && (
        <>
          <Circle cx="12" cy="12" r="9" {...p} />
          <Path d="M2 12h20" {...p} />
          <Path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" {...p} />
        </>
      )}

      {name === "moon" && (
        <Path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" {...p} />
      )}

      {name === "eye" && (
        <>
          <Path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" {...p} />
          <Circle cx="12" cy="12" r="3" {...p} />
        </>
      )}

      {name === "lock" && (
        <>
          <Rect x="5" y="11" width="14" height="11" rx="2" {...p} />
          <Path d="M7 11V7a5 5 0 0 1 10 0v4" {...p} />
        </>
      )}

      {name === "fingerprint" && (
        // Face-scan icon representing biometrics
        <>
          <Path d="M3 7V5a2 2 0 0 1 2-2h2" {...p} />
          <Path d="M21 7V5a2 2 0 0 0-2-2h-2" {...p} />
          <Path d="M3 17v2a2 2 0 0 0 2 2h2" {...p} />
          <Path d="M21 17v2a2 2 0 1 1-2 2h-2" {...p} />
          <Path d="M9 10h.01M15 10h.01" {...p} />
          <Path d="M9 14s1 2 3 2 3-2 3-2" {...p} />
        </>
      )}

      {name === "person" && (
        <>
          <Circle cx="12" cy="8" r="4" {...p} />
          <Path d="M4 20c0-4 3.58-7 8-7s8 3 8 7" {...p} />
        </>
      )}

      {name === "tag" && (
        <>
          <Path d="M20.59 13.41L13.42 20.58a2 2 0 0 1-2.83 0L2.42 13.41A2 2 0 0 1 2 12V5a2 2 0 0 1 2-2h7a2 2 0 0 1 1.41.59l7.17 7.17a2 2 0 0 1-.01 2.65z" {...p} />
          <Circle cx="7" cy="9" r="0.7" {...filled} />
        </>
      )}

      {name === "refresh" && (
        <>
          <Path d="M23 4v6h-6" {...p} />
          <Path d="M1 20v-6h6" {...p} />
          <Path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" {...p} />
        </>
      )}

      {name === "upload" && (
        <>
          <Path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" {...p} />
          <Path d="M17 8L12 3 7 8" {...p} />
          <Path d="M12 3v12" {...p} />
        </>
      )}

      {name === "download" && (
        <>
          <Path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" {...p} />
          <Path d="M7 10l5 5 5-5" {...p} />
          <Path d="M12 15V3" {...p} />
        </>
      )}

      {name === "play" && (
        <Path d="M5 3l14 9-14 9V3z" {...p} />
      )}

      {name === "trash" && (
        <>
          <Path d="M3 6h18" {...p} />
          <Path d="M19 6l-1 14H6L5 6" {...p} />
          <Path d="M8 6V4h8v2" {...p} />
          <Path d="M10 11v6M14 11v6" {...p} />
        </>
      )}

      {name === "phone" && (
        <>
          <Rect x="5" y="2" width="14" height="20" rx="2" {...p} />
          <Circle cx="12" cy="18" r="0.7" {...filled} />
        </>
      )}

      {name === "bug" && (
        <>
          <Circle cx="12" cy="13" r="4" {...p} />
          <Path d="M12 9V7" {...p} />
          <Path d="M8.5 11.5L6 9.5M15.5 11.5L18 9.5" {...p} />
          <Path d="M8.5 14.5L6 16.5M15.5 14.5L18 16.5" {...p} />
          <Path d="M8 13H5M19 13h-3" {...p} />
        </>
      )}

      {name === "document" && (
        <>
          <Path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" {...p} />
          <Path d="M14 2v6h6" {...p} />
          <Path d="M8 13h8M8 17h5" {...p} />
        </>
      )}

      {name === "settings" && (
        <>
          <Circle cx="12" cy="12" r="3" {...p} />
          <Path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" {...p} />
        </>
      )}

    </Svg>
  );
}
