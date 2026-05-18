/**
 * DateInput — date picker component
 * Web: renders <input type="date"> natively (gives calendar picker in browser)
 * Native: TextInput with YYYY-MM-DD format
 */
import React, { useRef } from "react";
import {
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ViewStyle,
} from "react-native";

interface DateInputProps {
  value: string; // always "YYYY-MM-DD"
  onChange: (date: string) => void;
  label?: string;
  style?: ViewStyle;
  inputStyle?: ViewStyle;
  labelStyle?: object;
  accentColor?: string;
  textColor?: string;
  bgColor?: string;
  borderColor?: string;
}

export default function DateInput({
  value,
  onChange,
  label,
  style,
  inputStyle,
  labelStyle,
  accentColor = "#00C897",
  textColor = "#1A2820",
  bgColor = "#F2F7F5",
  borderColor = "#C5D9D0",
}: DateInputProps) {
  const webInputRef = useRef<any>(null);

  if (Platform.OS === "web") {
    return (
      <View style={style}>
        {label ? <Text style={[styles.label, labelStyle]}>{label}</Text> : null}
        <View style={[styles.webWrapper, { backgroundColor: bgColor, borderColor }, inputStyle]}>
          {/* Hidden native date input — full-width overlay */}
          <input
            ref={webInputRef}
            type="date"
            value={value}
            onChange={(e) => {
              const v = e.target.value;
              if (v) onChange(v);
            }}
            style={{
              position: "absolute",
              inset: 0,
              opacity: 0,
              cursor: "pointer",
              width: "100%",
              height: "100%",
              border: "none",
              padding: 0,
              margin: 0,
              zIndex: 2,
            }}
          />
          {/* Visible display */}
          <Text style={[styles.webDisplayText, { color: value ? textColor : "#999" }]}>
            📅  {value ? formatDisplay(value) : "Seleccionar fecha"}
          </Text>
        </View>
      </View>
    );
  }

  // Native fallback: TextInput
  return (
    <View style={style}>
      {label ? <Text style={[styles.label, labelStyle]}>{label}</Text> : null}
      <TextInput
        style={[
          styles.nativeInput,
          { color: textColor, backgroundColor: bgColor, borderColor },
          inputStyle,
        ]}
        value={value}
        onChangeText={onChange}
        placeholder="YYYY-MM-DD"
        placeholderTextColor="#999"
        keyboardType="numeric"
        maxLength={10}
      />
    </View>
  );
}

/** Format "2026-05-17" → "17/05/2026" */
function formatDisplay(iso: string): string {
  const parts = iso.split("-");
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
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
  webWrapper: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    position: "relative",
    overflow: "hidden",
    minHeight: 46,
    justifyContent: "center",
  },
  webDisplayText: {
    fontSize: 15,
    fontWeight: "500",
  },
  nativeInput: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
});
