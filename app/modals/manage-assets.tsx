/**
 * ManageAssetsScreen — Settings screen for managing tracked crypto assets.
 * Accessible from Settings → "Gestionar cryptos".
 *
 * - Shows all tracked FIAT and stablecoins (always on, non-removable)
 * - Shows user-added cryptos with option to remove
 * - Search CoinGecko to add new cryptos
 * - Triggers price refresh after changes
 */

import React, { useCallback, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Platform,
  StatusBar,
  Image,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { useFocusEffect } from "@react-navigation/native";
import {
  getAllSupportedAssets,
  addUserCrypto,
  removeUserCrypto,
  type SupportedAsset,
} from "../../src/repositories/assetRepository";
import { searchCoingecko, refreshAssetPrices, type CoinSearchResult } from "../../src/services/assetPriceService";
import { useTheme } from "../../src/theme/ThemeContext";
import type { AppColors } from "../../src/theme";
import { shadow } from "../../src/utils/shadow";

function makeStyles(C: AppColors) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: C.headerBg,
      paddingTop: Platform.OS === "android" ? (StatusBar.currentHeight ?? 0) : 0,
    },
    header: {
      backgroundColor: C.headerBg,
      paddingTop: 20,
      paddingBottom: 16,
      paddingHorizontal: 20,
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    backBtn: { padding: 4 },
    backIcon: { color: "#fff", fontSize: 26 },
    headerTitle: { color: "#fff", fontSize: 20, fontWeight: "800", flex: 1 },
    scroll: { flex: 1, backgroundColor: C.bg },
    content: { padding: 16, paddingBottom: 60 },
    sectionLabel: {
      fontSize: 11,
      fontWeight: "700",
      color: C.sub,
      letterSpacing: 1,
      textTransform: "uppercase",
      marginTop: 20,
      marginBottom: 8,
    },
    assetRow: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: C.card,
      borderRadius: 12,
      paddingHorizontal: 16,
      paddingVertical: 12,
      marginBottom: 8,
      ...shadow(0.04, 1, 4, 1),
    },
    assetEmoji: { fontSize: 22, marginRight: 12 },
    assetThumb: { width: 28, height: 28, borderRadius: 14, marginRight: 12 },
    assetInfo: { flex: 1 },
    assetName: { fontSize: 15, fontWeight: "600", color: C.text },
    assetTicker: { fontSize: 12, color: C.sub, marginTop: 1 },
    assetPrice: { fontSize: 13, color: C.accent, fontWeight: "600" },
    removeBtn: { paddingHorizontal: 10, paddingVertical: 6 },
    removeBtnText: { color: C.red ?? "#E53935", fontSize: 18 },
    lockedBadge: {
      backgroundColor: C.accentDim,
      borderRadius: 8,
      paddingHorizontal: 8,
      paddingVertical: 3,
    },
    lockedText: { fontSize: 11, color: C.accent, fontWeight: "600" },
    // Search
    searchBox: {
      backgroundColor: C.card,
      borderRadius: 12,
      marginTop: 20,
      marginBottom: 8,
      ...shadow(0.04, 1, 4, 1),
    },
    searchInput: {
      paddingHorizontal: 16,
      paddingVertical: 12,
      fontSize: 15,
      color: C.text,
    },
    searchResult: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderTopWidth: 1,
      borderTopColor: C.border,
    },
    searchResultName: { flex: 1, fontSize: 14, color: C.text, fontWeight: "500" },
    searchResultTicker: { fontSize: 12, color: C.sub },
    addBtn: {
      backgroundColor: C.accent,
      borderRadius: 8,
      paddingHorizontal: 12,
      paddingVertical: 6,
      marginLeft: 8,
    },
    addBtnText: { color: "#0A3D2E", fontWeight: "700", fontSize: 13 },
  });
}

function formatPrice(usd?: number): string {
  if (usd == null) return "—";
  if (usd >= 1000) return `$${usd.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
  if (usd >= 1) return `$${usd.toFixed(2)}`;
  return `$${usd.toFixed(6)}`;
}

export default function ManageAssetsScreen() {
  const router = useRouter();
  const { colors: C } = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);

  const [assets, setAssets] = useState<SupportedAsset[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<CoinSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const all = await getAllSupportedAssets();
    setAssets(all);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const handleRefreshPrices = async () => {
    setRefreshing(true);
    try {
      // Force refresh by clearing USD cache (hacky but effective)
      await refreshAssetPrices();
      await load();
    } finally {
      setRefreshing(false);
    }
  };

  const handleSearch = async (q: string) => {
    setSearchQuery(q);
    if (q.trim().length < 2) { setSearchResults([]); return; }
    setSearching(true);
    try {
      const results = await searchCoingecko(q.trim());
      setSearchResults(results);
    } finally {
      setSearching(false);
    }
  };

  const handleAdd = async (coin: CoinSearchResult) => {
    const existing = assets.find((a) => a.ticker === coin.ticker);
    if (existing) {
      Alert.alert("Ya existe", `${coin.ticker} ya está en tu lista.`);
      return;
    }
    await addUserCrypto(coin.ticker, coin.name, coin.coingeckoId);
    setSearchQuery("");
    setSearchResults([]);
    await load();
    await refreshAssetPrices();
    await load();
  };

  const handleRemove = async (ticker: string) => {
    Alert.alert("Eliminar", `¿Eliminar ${ticker} de tus activos?`, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Eliminar",
        style: "destructive",
        onPress: async () => {
          const ok = await removeUserCrypto(ticker);
          if (!ok) Alert.alert("En uso", `${ticker} está vinculado a cuentas y no puede eliminarse.`);
          await load();
        },
      },
    ]);
  };

  const fiat = assets.filter((a) => a.type === "fiat");
  const stablecoins = assets.filter((a) => a.type === "stablecoin");
  const crypto = assets.filter((a) => a.type === "crypto");

  const renderFixed = (asset: SupportedAsset) => (
    <View key={asset.ticker} style={s.assetRow}>
      <Text style={s.assetEmoji}>{asset.flagEmoji ?? "💵"}</Text>
      <View style={s.assetInfo}>
        <Text style={s.assetName}>{asset.name}</Text>
        <Text style={s.assetTicker}>{asset.ticker} · {formatPrice(asset.priceUsd)}</Text>
      </View>
      <View style={s.lockedBadge}><Text style={s.lockedText}>Incluido</Text></View>
    </View>
  );

  const renderCrypto = (asset: SupportedAsset) => (
    <View key={asset.ticker} style={s.assetRow}>
      <Text style={s.assetEmoji}>🔷</Text>
      <View style={s.assetInfo}>
        <Text style={s.assetName}>{asset.name}</Text>
        <Text style={s.assetTicker}>{asset.ticker} · {formatPrice(asset.priceUsd)}</Text>
      </View>
      <TouchableOpacity style={s.removeBtn} onPress={() => handleRemove(asset.ticker)}>
        <Text style={s.removeBtnText}>×</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={s.container}>
      <StatusBar barStyle="light-content" backgroundColor={C.headerBg} />
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <Text style={s.backIcon}>‹</Text>
        </TouchableOpacity>
        <Text style={s.headerTitle}>Activos y Divisas</Text>
        <TouchableOpacity onPress={handleRefreshPrices} disabled={refreshing}>
          {refreshing
            ? <ActivityIndicator size="small" color={C.accent} />
            : <Text style={{ color: C.accent, fontWeight: "700" }}>Actualizar</Text>}
        </TouchableOpacity>
      </View>

      <ScrollView style={s.scroll} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <Text style={{ color: C.sub, fontSize: 13 }}>
          Los activos seleccionados acá están disponibles al crear o editar cuentas. Los precios se actualizan automáticamente cada 5 minutos.
        </Text>

        {fiat.length > 0 && (
          <>
            <Text style={s.sectionLabel}>Fiat</Text>
            {fiat.map(renderFixed)}
          </>
        )}

        {stablecoins.length > 0 && (
          <>
            <Text style={s.sectionLabel}>Stablecoins</Text>
            {stablecoins.map(renderFixed)}
          </>
        )}

        {crypto.length > 0 && (
          <>
            <Text style={s.sectionLabel}>Crypto ({crypto.length})</Text>
            {crypto.map(renderCrypto)}
          </>
        )}

        <Text style={s.sectionLabel}>Agregar Crypto</Text>
        <View style={s.searchBox}>
          <TextInput
            style={s.searchInput}
            value={searchQuery}
            onChangeText={handleSearch}
            placeholder="Buscar por nombre o ticker (ej: Bitcoin, BTC)"
            placeholderTextColor={C.sub}
          />
          {searching && <ActivityIndicator style={{ paddingBottom: 12 }} color={C.accent} />}
          {searchResults.map((coin) => (
            <View key={coin.coingeckoId} style={s.searchResult}>
              {coin.thumb ? (
                <Image source={{ uri: coin.thumb }} style={s.assetThumb} />
              ) : (
                <Text style={s.assetEmoji}>🔷</Text>
              )}
              <View style={{ flex: 1 }}>
                <Text style={s.searchResultName}>{coin.name}</Text>
                <Text style={s.searchResultTicker}>{coin.ticker}</Text>
              </View>
              <TouchableOpacity style={s.addBtn} onPress={() => handleAdd(coin)}>
                <Text style={s.addBtnText}>+ Agregar</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
