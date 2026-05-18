import React, { useMemo, useState } from "react";
import {
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
  ViewStyle,
} from "react-native";
import { useTheme } from "../theme/ThemeContext";
import type { AppColors } from "../theme";
import { shadow } from "../utils/shadow";

export interface SelectOption {
  label: string;
  value: string;
}

interface CustomSelectProps {
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  style?: ViewStyle;
  accentColor?: string;
}

function makeStyles(C: AppColors) {
  return StyleSheet.create({
    trigger: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: C.inputBg,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: C.inputBorder,
      paddingHorizontal: 16,
      paddingVertical: 14,
      gap: 8,
    },
    triggerText: { flex: 1, fontSize: 16, color: C.text },
    placeholder: { color: C.placeholder },
    chevron: { fontSize: 10, color: C.sub },
    backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.4)" },
    sheet: {
      position: "absolute",
      bottom: 0,
      left: 0,
      right: 0,
      backgroundColor: C.card,
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      paddingBottom: 32,
      maxHeight: "60%",
      ...shadow(0.15, 2, 12, 10),
    },
    sheetHandle: {
      width: 40,
      height: 4,
      backgroundColor: C.border,
      borderRadius: 2,
      alignSelf: "center",
      marginVertical: 12,
    },
    option: { flexDirection: "row", alignItems: "center", paddingHorizontal: 20, paddingVertical: 16 },
    optionText: { flex: 1, fontSize: 16, color: C.text },
    checkmark: { fontSize: 16, fontWeight: "700" },
    separator: { height: 1, backgroundColor: C.border, marginHorizontal: 20 },
  });
}

export default function CustomSelect({
  options,
  value,
  onChange,
  placeholder = "Seleccionar...",
  style,
  accentColor = "#0A3D2E",
}: CustomSelectProps) {
  const { colors: C } = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);
  const [open, setOpen] = useState(false);

  const selectedLabel = options.find((o) => o.value === value)?.label ?? placeholder;

  return (
    <>
      <TouchableOpacity
        style={[s.trigger, style]}
        onPress={() => setOpen(true)}
        activeOpacity={0.7}
      >
        <Text style={[s.triggerText, !value && s.placeholder]} numberOfLines={1}>
          {selectedLabel}
        </Text>
        <Text style={s.chevron}>▼</Text>
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <TouchableWithoutFeedback onPress={() => setOpen(false)}>
          <View style={s.backdrop} />
        </TouchableWithoutFeedback>

        <View style={s.sheet}>
          <View style={s.sheetHandle} />
          <FlatList
            data={options}
            keyExtractor={(item) => item.value}
            renderItem={({ item }) => {
              const isSelected = item.value === value;
              return (
                <TouchableOpacity
                  style={[s.option, isSelected && { backgroundColor: accentColor + "14" }]}
                  onPress={() => {
                    onChange(item.value);
                    setOpen(false);
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={[s.optionText, isSelected && { color: accentColor, fontWeight: "700" }]}>
                    {item.label}
                  </Text>
                  {isSelected && (
                    <Text style={[s.checkmark, { color: accentColor }]}>✓</Text>
                  )}
                </TouchableOpacity>
              );
            }}
            ItemSeparatorComponent={() => <View style={s.separator} />}
          />
        </View>
      </Modal>
    </>
  );
};