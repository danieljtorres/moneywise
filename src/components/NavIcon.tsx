/**
 * NavIcon — stroke-based SVG icons for the bottom navigation bar.
 * Uses react-native-svg (already a project dependency).
 */
import React from "react";
import Svg, { Path, Rect, Circle } from "react-native-svg";

export type IconName = "home" | "analytics" | "accounts" | "cards" | "debts" | "goals";

interface NavIconProps {
  name: IconName;
  color: string;
  size?: number;
}

export default function NavIcon({ name, color, size = 22 }: NavIconProps) {
  const p = {
    stroke: color,
    strokeWidth: "1.8",
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    fill: "none",
  };

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === "home" && (
        <Path d="M3 12L12 3L21 12V21H15V15H9V21H3V12Z" {...p} />
      )}

      {name === "analytics" && (
        <>
          <Path d="M4 20V14H8V20" {...p} />
          <Path d="M10 20V5H14V20" {...p} />
          <Path d="M16 20V9H20V20" {...p} />
        </>
      )}

      {name === "accounts" && (
        <>
          <Path d="M3 21H21" {...p} />
          <Path d="M3 9.5L12 3L21 9.5" {...p} />
          <Path d="M5 9.5V21" {...p} />
          <Path d="M19 9.5V21" {...p} />
          <Path d="M9 21V15H15V21" {...p} />
        </>
      )}

      {name === "cards" && (
        <>
          <Rect x="2" y="6" width="20" height="14" rx="2" {...p} />
          <Path d="M2 11H22" {...p} />
          <Path d="M6 15.5H9" {...p} />
          <Path d="M13 15.5H15" {...p} />
        </>
      )}

      {name === "debts" && (
        <>
          <Circle cx="12" cy="12" r="9" {...p} />
          <Path d="M14.5 9.5H11.5A1.5 1.5 0 0 0 11.5 12.5H12.5A1.5 1.5 0 0 1 12.5 15.5H9.5" {...p} />
          <Path d="M12 8V9.5" {...p} />
          <Path d="M12 15.5V17" {...p} />
        </>
      )}

      {name === "goals" && (
        <>
          <Circle cx="12" cy="12" r="9" {...p} />
          <Circle cx="12" cy="12" r="5" {...p} />
          <Circle cx="12" cy="12" r="1.5" fill={color} stroke="none" />
        </>
      )}
    </Svg>
  );
}
