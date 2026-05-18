/**
 * MoneyInput — formatted currency text input
 * When blurred: shows thousands-separated number (1.500.000,50)
 * When focused: shows raw input to avoid cursor-jump issues
 * Supports optional decimals (up to 2).
 */
import React, { useEffect, useState } from "react";
import {
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
  ViewStyle,
} from "react-native";

interface MoneyInputProps {
  value: string; // raw numeric string e.g. "1500000" or "1500000.50"
  onChangeValue: (raw: string) => void;
  currency?: string; // optional prefix e.g. "ARS" or "USD"
  placeholder?: string;
  style?: ViewStyle;
  inputStyle?: ViewStyle;
  labelStyle?: object;
  label?: string;
  textColor?: string;
  bgColor?: string;
  borderColor?: string;
  editable?: boolean;
}

/** Format raw numeric string → localized display (e.g. "1500000.5" → "1.500.000,5") */
function formatDisplay(raw: string): string {
  if (!raw) return "";
  const num = parseFloat(raw);
  if (isNaN(num)) return raw;
  return num.toLocaleString("es-AR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

/** Normalize typed input → raw numeric string (digits + optional single dot) */
function toRaw(input: string): string {
  // Allow digits, dots (.), commas (,)
  const filtered = input.replace(/[^\d.,]/g, "");
  // Treat the last . or , as decimal separator; everything else is formatting
  const lastDot = filtered.lastIndexOf(".");
  const lastComma = filtered.lastIndexOf(",");
  const lastSep = Math.max(lastDot, lastComma);

  if (lastSep === -1) {
    return filtered; // pure integer
  }
  const intPart = filtered.slice(0, lastSep).replace(/[.,]/g, "");
  const decPart = filtered.slice(lastSep + 1).replace(/[.,]/g, "").slice(0, 2);
  return decPart.length ? `${intPart}.${decPart}` : intPart;
}

export default function MoneyInput({
  value,
  onChangeValue,
  currency,
  placeholder = "0",
  style,
  inputStyle,
  labelStyle,
  label,
  textColor = "#1A2820",
  bgColor = "#F2F7F5",
  borderColor = "#C5D9D0",
  editable = true,
}: MoneyInputProps) {
  const [focused, setFocused] = useState(false);
  // While focused we show whatever the user typed; while blurred we show formatted
  const [rawInput, setRawInput] = useState(value);

  // Sync if parent changes value externally (e.g. form reset)
  useEffect(() => {
    if (!focused) setRawInput(value);
  }, [value, focused]);

  function handleFocus() {
    setRawInput(value); // start editing from current raw value
    setFocused(true);
  }

  function handleBlur() {
    setFocused(false);
    const normalized = toRaw(rawInput);
    onChangeValue(normalized);
  }

  function handleChange(text: string) {
    // Filter to only allow numeric chars and separators
    const filtered = text.replace(/[^\d.,]/g, "");
    setRawInput(filtered);
    onChangeValue(toRaw(filtered));
  }

  const displayValue = focused ? rawInput : formatDisplay(value);

  const inputContent = (
    <View style={[styles.row, { backgroundColor: bgColor, borderColor }, inputStyle]}>
      {currency ? (
        <Text style={[styles.currency, { color: textColor, opacity: 0.5 }]}>{currency}</Text>
      ) : null}
      <TextInput
        style={[styles.input, { color: textColor }]}
        value={displayValue}
        onChangeText={handleChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
        keyboardType={Platform.OS === "ios" ? "decimal-pad" : "numeric"}
        placeholder={placeholder}
        placeholderTextColor="#999"
        editable={editable}
        selectTextOnFocus
      />
    </View>
  );

  if (label) {
    return (
      <View style={style}>
        <Text style={[styles.label, labelStyle]}>{label}</Text>
        {inputContent}
      </View>
    );
  }

  return <View style={style}>{inputContent}</View>;
}

const styles = StyleSheet.create({
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: "#5A7A6A",
    marginBottom: 6,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 6,
  },
  currency: {
    fontSize: 14,
    fontWeight: "700",
  },
  input: {
    flex: 1,
    fontSize: 17,
    fontWeight: "600",
    padding: 0,
    margin: 0,
  },
});
