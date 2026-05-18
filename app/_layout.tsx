import { Stack } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Platform, Text, View } from "react-native";

// Suppress known react-native-chart-kit / react-native-svg web compat warnings
if (Platform.OS === "web" && typeof console !== "undefined") {
  const _origError = console.error.bind(console);
  console.error = (...args: any[]) => {
    const all = args.map((a) => (typeof a === "string" ? a : "")).join(" ");
    if (
      all.includes("transform-origin") ||
      all.includes("transformOrigin") ||
      all.includes("onStartShouldSetResponder") ||
      all.includes("onResponderTerminationRequest") ||
      all.includes("onResponderGrant") ||
      all.includes("onResponderMove") ||
      all.includes("onResponderRelease") ||
      all.includes("onResponderTerminate") ||
      all.includes("onPressIn")
    ) return;
    _origError(...args);
  };
}
import { initDatabase } from "../src/db/client";
import { runMigrations } from "../src/db/migrations";
import { seedInitialData } from "../src/db/seed";
import { ThemeProvider } from "../src/theme/ThemeContext";

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);

  useEffect(() => {
    initDatabase()
      .then(() => runMigrations())
      .then(() => seedInitialData())
      .then(() => setReady(true))
      .catch((e) => {
        console.error("[init]", e);
        setInitError(String(e?.message ?? e));
        setReady(true); // show app even on error so it doesn't hang
      });
  }, []);

  if (!ready) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#0D1512" }}>
        <ActivityIndicator size="large" color="#00C897" />
      </View>
    );
  }

  if (initError) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#0D1512", padding: 24 }}>
        <Text style={{ color: "#FF6B6B", fontSize: 16, fontWeight: "700", marginBottom: 12 }}>Error al inicializar</Text>
        <Text style={{ color: "#AAA", fontSize: 13, textAlign: "center" }}>{initError}</Text>
      </View>
    );
  }

  return (
    <ThemeProvider>
      <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen
        name="modals/new-expense"
        options={{ presentation: "modal", title: "Nuevo Gasto" }}
      />
      <Stack.Screen
        name="modals/new-income"
        options={{ presentation: "modal", title: "Nuevo Ingreso" }}
      />
      <Stack.Screen
        name="modals/new-exchange"
        options={{ presentation: "modal", title: "Cambio de Divisa" }}
      />
      <Stack.Screen
        name="modals/new-transfer"
        options={{ presentation: "modal", title: "Transferencia" }}
      />
      <Stack.Screen
        name="modals/new-adjustment"
        options={{ presentation: "modal", title: "Ajuste de Saldo" }}
      />
      <Stack.Screen
        name="modals/new-account"
        options={{ presentation: "modal", title: "Nueva Cuenta" }}
      />
      <Stack.Screen
        name="modals/new-category"
        options={{ presentation: "modal", title: "Nueva Categoría" }}
      />
      <Stack.Screen
        name="modals/new-transaction"
        options={{ presentation: "modal", title: "Nueva Transacción" }}
      />
      <Stack.Screen
        name="modals/new-debt"
        options={{ presentation: "modal", title: "Nueva Deuda" }}
      />
      <Stack.Screen
        name="modals/new-credit-card"
        options={{ presentation: "modal", title: "Nueva Tarjeta" }}
      />
      <Stack.Screen
        name="modals/debt-detail"
        options={{ presentation: "modal", title: "Detalle de Deuda" }}
      />
      <Stack.Screen
        name="modals/account-detail"
        options={{ presentation: "modal", title: "Detalle de Cuenta" }}
      />
      <Stack.Screen
        name="modals/new-goal"
        options={{ presentation: "modal", title: "Nuevo Objetivo" }}
      />
      <Stack.Screen
        name="modals/edit-goal"
        options={{ presentation: "modal", title: "Editar Objetivo" }}
      />
      <Stack.Screen
        name="modals/manage-assets"
        options={{ presentation: "modal", title: "Activos y Divisas" }}
      />
      <Stack.Screen
        name="modals/settings"
        options={{ presentation: "modal", title: "Configuración" }}
      />
      <Stack.Screen
        name="modals/transactions"
        options={{ presentation: "modal", title: "Movimientos" }}
      />
      <Stack.Screen
        name="modals/import"
        options={{ presentation: "modal", title: "Importar" }}
      />
      <Stack.Screen
        name="modals/broker-detail"
        options={{ presentation: "modal", title: "Portafolio" }}
      />
      <Stack.Screen
        name="modals/new-investment-buy"
        options={{ presentation: "modal", title: "Registrar compra" }}
      />
      <Stack.Screen
        name="modals/statement-detail"
        options={{ presentation: "card", title: "Detalle de resumen" }}
      />
      </Stack>
    </ThemeProvider>
  );
}
