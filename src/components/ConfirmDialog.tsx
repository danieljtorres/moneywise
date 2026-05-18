/**
 * ConfirmDialog — Custom modal for confirmations and alerts.
 * Replaces native Alert.alert for a consistent themed experience.
 *
 * Usage:
 *   <ConfirmDialog
 *     visible={show}
 *     title="¿Eliminar?"
 *     message="Esta acción no se puede deshacer."
 *     confirmLabel="Eliminar"
 *     danger
 *     onConfirm={() => { doDelete(); setShow(false); }}
 *     onCancel={() => setShow(false)}
 *   />
 *
 * PIN variant (pinRequired=true):
 *   Shows a 4-digit PIN pad after pressing the confirm button.
 *   The onConfirm callback only fires when the correct PIN is entered.
 */
import { useMemo, useRef, useState } from "react";
import {
  Animated,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useTheme } from "../theme/ThemeContext";
import type { AppColors } from "../theme";

interface Props {
  visible: boolean;
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  /** If true, show a 4-digit PIN pad after pressing confirm */
  pinRequired?: boolean;
  /** The PIN to validate against (default "1234") */
  pin?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

function makeStyles(C: AppColors) {
  return StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.55)",
      justifyContent: "center",
      alignItems: "center",
      paddingHorizontal: 32,
    },
    card: {
      backgroundColor: C.card,
      borderRadius: 20,
      padding: 24,
      width: "100%",
      maxWidth: 360,
    },
    title: { fontSize: 18, fontWeight: "700", color: C.text, marginBottom: 8 },
    message: { fontSize: 14, color: C.sub, lineHeight: 20, marginBottom: 20 },
    btns: { flexDirection: "row", gap: 12, marginTop: 4 },
    btn: {
      flex: 1,
      paddingVertical: 14,
      borderRadius: 12,
      alignItems: "center",
      borderWidth: 1,
      borderColor: C.border,
      backgroundColor: C.bg,
    },
    btnConfirm: { backgroundColor: C.accent, borderColor: C.accent },
    btnDanger: { backgroundColor: "#EF4444", borderColor: "#EF4444" },
    btnText: { fontSize: 15, fontWeight: "700", color: C.sub },
    btnTextConfirm: { color: "#0A3D2E" },
    btnTextDanger: { color: "#FFFFFF" },
    pinLabel: { fontSize: 14, color: C.sub, marginBottom: 12, textAlign: "center" },
    pinRow: { flexDirection: "row", gap: 10, justifyContent: "center", marginBottom: 16 },
    pinDot: {
      width: 14, height: 14, borderRadius: 7,
      borderWidth: 2, borderColor: C.border, backgroundColor: "transparent",
    },
    pinDotFilled: { backgroundColor: C.accent, borderColor: C.accent },
    pinPad: { gap: 10 },
    pinPadRow: { flexDirection: "row", gap: 10, justifyContent: "center" },
    pinKey: {
      width: 72, height: 56, borderRadius: 14,
      backgroundColor: C.bg, borderWidth: 1, borderColor: C.border,
      alignItems: "center", justifyContent: "center",
    },
    pinKeyText: { fontSize: 20, fontWeight: "600", color: C.text },
    pinError: { color: "#EF4444", fontSize: 13, textAlign: "center", marginBottom: 8 },
  });
}

const PIN_ROWS = [["1","2","3"],["4","5","6"],["7","8","9"],["←","0","✓"]];

export default function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel = "Confirmar",
  cancelLabel = "Cancelar",
  danger = false,
  pinRequired = false,
  pin = "1234",
  onConfirm,
  onCancel,
}: Props) {
  const { colors: C } = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);
  const [phase, setPhase] = useState<"confirm" | "pin">("confirm");
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState(false);

  function handleConfirmPress() {
    if (pinRequired) {
      setPhase("pin");
      setPinInput("");
      setPinError(false);
    } else {
      onConfirm();
    }
  }

  function handleCancel() {
    setPhase("confirm");
    setPinInput("");
    setPinError(false);
    onCancel();
  }

  function handleKey(key: string) {
    if (key === "←") {
      setPinInput((p) => p.slice(0, -1));
      setPinError(false);
    } else if (key === "✓") {
      if (pinInput === pin) {
        setPhase("confirm");
        setPinInput("");
        onConfirm();
      } else {
        setPinError(true);
        setPinInput("");
      }
    } else if (pinInput.length < 4) {
      const next = pinInput + key;
      setPinInput(next);
      if (next.length === 4) {
        if (next === pin) {
          setPhase("confirm");
          setPinInput("");
          onConfirm();
        } else {
          setPinError(true);
          setPinInput("");
        }
      }
    }
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleCancel}>
      <View style={s.overlay}>
        <View style={s.card}>
          {phase === "confirm" ? (
            <>
              <Text style={s.title}>{title}</Text>
              {message ? <Text style={s.message}>{message}</Text> : null}
              <View style={s.btns}>
                <TouchableOpacity style={s.btn} onPress={handleCancel}>
                  <Text style={s.btnText}>{cancelLabel}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[s.btn, danger ? s.btnDanger : s.btnConfirm]}
                  onPress={handleConfirmPress}
                >
                  <Text style={[s.btnText, danger ? s.btnTextDanger : s.btnTextConfirm]}>
                    {confirmLabel}
                  </Text>
                </TouchableOpacity>
              </View>
            </>
          ) : (
            <>
              <Text style={s.title}>🔒 Ingresá tu PIN</Text>
              <Text style={s.pinLabel}>Para continuar, verificá tu identidad</Text>

              {/* dots */}
              <View style={s.pinRow}>
                {[0,1,2,3].map((i) => (
                  <View key={i} style={[s.pinDot, pinInput.length > i && s.pinDotFilled]} />
                ))}
              </View>

              {pinError && <Text style={s.pinError}>PIN incorrecto. Intentá de nuevo.</Text>}

              {/* pad */}
              <View style={s.pinPad}>
                {PIN_ROWS.map((row, ri) => (
                  <View key={ri} style={s.pinPadRow}>
                    {row.map((k) => (
                      <TouchableOpacity key={k} style={s.pinKey} onPress={() => handleKey(k)}>
                        <Text style={s.pinKeyText}>{k}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                ))}
              </View>

              <TouchableOpacity style={{ marginTop: 16, alignItems: "center" }} onPress={handleCancel}>
                <Text style={{ color: C.sub, fontSize: 14 }}>Cancelar</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}
