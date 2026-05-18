import { Platform } from "react-native";

/**
 * Returns cross-platform shadow styles.
 * On web, uses `boxShadow` (React Native Web ≥0.19 deprecates shadow* props).
 * On native, uses the standard shadow* + elevation props.
 */
export function shadow(
  opacity: number = 0.08,
  offsetY: number = 2,
  radius: number = 8,
  elevation: number = 2,
  color: string = "#000"
): object {
  if (Platform.OS === "web") {
    return { boxShadow: `0px ${offsetY}px ${radius}px rgba(0,0,0,${opacity})` };
  }
  return {
    shadowColor: color,
    shadowOpacity: opacity,
    shadowOffset: { width: 0, height: offsetY },
    shadowRadius: radius,
    elevation,
  };
}
