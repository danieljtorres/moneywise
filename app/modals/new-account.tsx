import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { router } from "expo-router";
import CustomSelect from "../../src/components/CustomSelect";
import { createAccount } from "../../src/repositories/accountRepository";
import { getUserTrackedAssets, addUserCrypto, addAccountAsset, type SupportedAsset } from "../../src/repositories/assetRepository";
import { searchCoingecko, type CoinSearchResult } from "../../src/services/assetPriceService";
import { Account } from "../../src/models/types";
import { useTheme } from "../../src/theme/ThemeContext";
import type { AppColors } from "../../src/theme";

function makeStyles(C: AppColors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: C.bg },
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      backgroundColor: C.headerBg,
      paddingHorizontal: 20,
      paddingTop: Platform.OS === "ios" ? 56 : 48,
      paddingBottom: 20,
    },
    backBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
    backText: { color: "#FFFFFF", fontSize: 30, lineHeight: 34 },
    title: { color: "#FFFFFF", fontSize: 17, fontWeight: "700" },
    saveBtn: { backgroundColor: C.accent, borderRadius: 18, paddingHorizontal: 16, paddingVertical: 8 },
    saveBtnDisabled: { opacity: 0.5 },
    saveBtnText: { color: "#0A3D2E", fontWeight: "700", fontSize: 14 },
    form: { flex: 1 },
    scroll: { flex: 1 },
    scrollContent: { padding: 16, paddingBottom: 60 },
    section: { backgroundColor: C.card, borderRadius: 16, marginBottom: 14, overflow: "hidden" },
    sectionTitle: { color: C.sub, fontSize: 11, fontWeight: "700", textTransform: "uppercase", letterSpacing: 1.0, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 12 },
    divider: { height: 1, backgroundColor: C.border, marginHorizontal: 16 },
    inputRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 14 },
    inputText: { fontSize: 15, color: C.text, flex: 1 },
    chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingHorizontal: 16, paddingBottom: 16 },
    chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1.5, borderColor: C.border, backgroundColor: C.bg },
    chipActive: { borderColor: C.accent, backgroundColor: C.accent + "22" },
    chipText: { color: C.sub, fontSize: 13, fontWeight: "600" },
    chipTextActive: { color: C.accent, fontWeight: "700" },
    assetsSection: { backgroundColor: C.card, borderRadius: 16, marginBottom: 14, overflow: "hidden" },
    label: { fontSize: 11, fontWeight: "700", color: C.sub, textTransform: "uppercase", letterSpacing: 1.0, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 12 },
    input: { fontSize: 15, color: C.text, flex: 1 },
    sectionHead: { fontSize: 11, fontWeight: "700", color: C.sub, letterSpacing: 1, textTransform: "uppercase", paddingHorizontal: 16, paddingTop: 14, paddingBottom: 8 },
    assetRow: { flexDirection: "row", alignItems: "center", paddingVertical: 12, paddingHorizontal: 16 },
    assetDivider: { height: 1, backgroundColor: C.border, marginHorizontal: 16 },
    assetCheck: { width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: C.border, marginRight: 12, alignItems: "center", justifyContent: "center" },
    assetCheckActive: { backgroundColor: C.accent, borderColor: C.accent },
    assetCheckMark: { color: "#fff", fontSize: 14, fontWeight: "700" },
    assetEmoji: { fontSize: 18, marginRight: 8 },
    assetBadge: { width: 36, height: 36, borderRadius: 18, alignItems: "center" as const, justifyContent: "center" as const, marginRight: 8 },
    assetBadgeText: { fontSize: 12, fontWeight: "700" as const },
    assetName: { flex: 1, fontSize: 15, color: C.text },
    assetTicker: { fontSize: 13, color: C.text, fontWeight: "600", marginRight: 8, opacity: 0.55 },
    assetBalInput: { backgroundColor: C.inputBg, borderWidth: 1, borderColor: C.border, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, width: 100, fontSize: 14, color: C.text, textAlign: "right" },
    // ── Crypto search ───────────────────────────────────────────────────────
    searchSection: { marginTop: 16, borderTopWidth: 1, borderTopColor: C.border, paddingTop: 14, paddingBottom: 16 },
    searchSectionLabel: { fontSize: 11, fontWeight: "700", color: C.sub, letterSpacing: 1, textTransform: "uppercase", marginBottom: 8, paddingHorizontal: 16 },
    searchInputWrap: {
      flexDirection: "row", alignItems: "center",
      backgroundColor: C.inputBg, borderRadius: 12, borderWidth: 1, borderColor: C.inputBorder,
      paddingHorizontal: 14, paddingVertical: 2,
      marginHorizontal: 16,
    },
    searchIcon: { fontSize: 16, marginRight: 8, color: C.sub },
    searchInput: { flex: 1, fontSize: 15, color: C.text, paddingVertical: Platform.OS === "ios" ? 12 : 10 },
    searchHint: { fontSize: 12, color: C.sub, marginTop: 6, marginLeft: 4 },
    searchResultsList: { marginTop: 8, borderRadius: 12, overflow: "hidden", borderWidth: 1, borderColor: C.border },
    searchResultItem: {
      flexDirection: "row", alignItems: "center",
      backgroundColor: C.card, paddingHorizontal: 14, paddingVertical: 10,
      borderBottomWidth: 1, borderBottomColor: C.border,
    },
    searchResultItemLast: { borderBottomWidth: 0 },
    searchResultThumb: { width: 30, height: 30, borderRadius: 15, marginRight: 12 },
    searchResultEmoji: { fontSize: 24, marginRight: 12, width: 30, textAlign: "center" },
    searchResultInfo: { flex: 1 },
    searchResultName: { fontSize: 14, fontWeight: "600", color: C.text },
    searchResultTicker: { fontSize: 12, color: C.sub, marginTop: 2 },
    searchResultBtn: { backgroundColor: C.accent, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
    searchResultBtnAdded: { backgroundColor: C.accentDim },
    searchResultBtnText: { color: "#0A3D2E", fontWeight: "700", fontSize: 13 },
    searchResultBtnTextAdded: { color: C.accent },
    searchEmpty: { padding: 16, alignItems: "center" },
    searchEmptyText: { color: C.sub, fontSize: 13 },
  });
}

export default function NewAccountModal() {
  const { colors: C } = useTheme();
  const styles = useMemo(() => makeStyles(C), [C]);
  const [name, setName] = useState("");
  const [owner, setOwner] = useState<Account["owner"]>("Daniel");
  const [type, setType] = useState<Account["type"]>("bank");
  const [saving, setSaving] = useState(false);

  // Multi-asset selection
  const [allAssets, setAllAssets] = useState<SupportedAsset[]>([]);
  const [selectedTickers, setSelectedTickers] = useState<Set<string>>(new Set(["ARS"]));
  const [initialBalances, setInitialBalances] = useState<Record<string, string>>({});

  // Crypto search
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<CoinSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [addingTicker, setAddingTicker] = useState<string | null>(null);
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadAssets = () => getUserTrackedAssets().then(setAllAssets);

  useEffect(() => { loadAssets(); }, []);

  // Debounced CoinGecko search
  useEffect(() => {
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    const q = searchQuery.trim();
    if (q.length < 2) { setSearchResults([]); setSearching(false); return; }
    setSearching(true);
    searchTimerRef.current = setTimeout(async () => {
      try {
        const results = await searchCoingecko(q);
        setSearchResults(results);
      } catch {
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 500);
    return () => { if (searchTimerRef.current) clearTimeout(searchTimerRef.current); };
  }, [searchQuery]);

  // Default selection based on account type
  useEffect(() => {
    const defaults: Record<string, string[]> = {
      bank: ["ARS"],
      cash: ["ARS"],
      wallet: ["ARS", "USD"],
      card: ["ARS"],
      broker: ["USD"],
      other: ["ARS"],
    };
    setSelectedTickers(new Set(defaults[type] ?? ["ARS"]));
  }, [type]);

  const toggleAsset = (ticker: string) => {
    setSelectedTickers((prev) => {
      const next = new Set(prev);
      if (next.has(ticker)) {
        if (next.size === 1) return prev; // keep at least one
        next.delete(ticker);
      } else {
        next.add(ticker);
      }
      return next;
    });
  };

  /** Add crypto from search results: persist to DB, reload tracked list, select it. */
  async function handleSelectFromSearch(coin: CoinSearchResult) {
    setAddingTicker(coin.ticker);
    try {
      const alreadyTracked = allAssets.some((a) => a.ticker === coin.ticker);
      if (!alreadyTracked) {
        await addUserCrypto(coin.ticker, coin.name, coin.coingeckoId);
        await loadAssets(); // reload so the asset appears in the main list
      }
      setSelectedTickers((prev) => new Set([...prev, coin.ticker]));
      setSearchQuery("");
      setSearchResults([]);
    } finally {
      setAddingTicker(null);
    }
  }

  // Primary currency = first selected (fiat preferred)
  const primaryCurrency = useMemo(() => {
    const fiats = allAssets.filter((a) => a.type === "fiat" && selectedTickers.has(a.ticker));
    if (fiats.length) return fiats[0].ticker;
    const stable = allAssets.filter((a) => a.type === "stablecoin" && selectedTickers.has(a.ticker));
    if (stable.length) return stable[0].ticker;
    const crypto = allAssets.filter((a) => a.type === "crypto" && selectedTickers.has(a.ticker));
    return crypto[0]?.ticker ?? "ARS";
  }, [selectedTickers, allAssets]);

  async function handleSave() {
    if (!name.trim()) {
      Alert.alert("Error", "El nombre de la cuenta es requerido.");
      return;
    }
    if (selectedTickers.size === 0) {
      Alert.alert("Error", "Seleccioná al menos un activo.");
      return;
    }
    setSaving(true);
    try {
      const primaryBal = parseFloat((initialBalances[primaryCurrency] ?? "0").replace(",", ".")) || 0;
      const account = await createAccount({
        name: name.trim(),
        owner,
        currency: primaryCurrency,
        type,
        initialBalance: primaryBal,
        isActive: true,
      });
      // Create account_assets entries for each selected asset
      for (const ticker of selectedTickers) {
        const bal = parseFloat((initialBalances[ticker] ?? "0").replace(",", ".")) || 0;
        await addAccountAsset(account.id, ticker, bal);
      }
      router.back();
    } catch (e) {
      Alert.alert("Error", "No se pudo crear la cuenta.");
    } finally {
      setSaving(false);
    }
  }

  const grouped = useMemo(() => {
    const fiat = allAssets.filter((a) => a.type === "fiat");
    const stable = allAssets.filter((a) => a.type === "stablecoin");
    const crypto = allAssets.filter((a) => a.type === "crypto");
    return { fiat, stable, crypto };
  }, [allAssets]);

  const renderAsset = (asset: SupportedAsset, index: number, arr: SupportedAsset[]) => {
    const selected = selectedTickers.has(asset.ticker);
    const badgeBg = asset.type === "fiat" ? C.accent + "22" : asset.type === "stablecoin" ? C.gold + "22" : C.blue + "22";
    const badgeColor = asset.type === "fiat" ? C.accent : asset.type === "stablecoin" ? C.gold : C.blue;
    const badgeLabel = asset.type === "fiat" ? asset.ticker.slice(0, 2) : asset.type === "stablecoin" ? "$" : asset.ticker.slice(0, 3);
    return (
      <View key={asset.ticker}>
        {index > 0 && <View style={styles.assetDivider} />}
        <View style={styles.assetRow}>
        <TouchableOpacity
          style={[styles.assetCheck, selected && styles.assetCheckActive]}
          onPress={() => toggleAsset(asset.ticker)}
        >
          {selected && <Text style={styles.assetCheckMark}>✓</Text>}
        </TouchableOpacity>
        <View style={[styles.assetBadge, { backgroundColor: badgeBg }]}>
          <Text style={[styles.assetBadgeText, { color: badgeColor }]}>{badgeLabel}</Text>
        </View>
        <Text style={styles.assetName}>{asset.name}</Text>
        <Text style={styles.assetTicker}>{asset.ticker}</Text>
        {selected && (
          <TextInput
            style={styles.assetBalInput}
            value={initialBalances[asset.ticker] ?? ""}
            onChangeText={(v) => setInitialBalances((prev) => ({ ...prev, [asset.ticker]: v }))}
            keyboardType="decimal-pad"
            placeholder="0"
            placeholderTextColor={C.sub}
          />
        )}
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Nueva Cuenta</Text>
        <TouchableOpacity
          onPress={handleSave}
          style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
          disabled={saving}
        >
          <Text style={styles.saveBtnText}>{saving ? "..." : "Guardar"}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">

        {/* ── Datos ── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Datos de la cuenta</Text>
          <View style={styles.divider} />
          <View style={styles.inputRow}>
            <TextInput
              style={styles.inputText}
              value={name}
              onChangeText={setName}
              placeholder="Ej: Binance, Santander, Wise..."
              placeholderTextColor={C.sub}
            />
          </View>
        </View>

        {/* ── Titular ── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Titular</Text>
          <View style={styles.chipRow}>
            {(["Daniel", "Alejandra", "Shared"] as Account["owner"][]).map((o) => (
              <TouchableOpacity key={o} style={[styles.chip, owner === o && styles.chipActive]} onPress={() => setOwner(o)}>
                <Text style={[styles.chipText, owner === o && styles.chipTextActive]}>{o === "Shared" ? "Compartida" : o}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* ── Tipo ── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Tipo de cuenta</Text>
          <View style={styles.chipRow}>
            {(["bank", "cash", "wallet", "broker", "other"] as Account["type"][]).map((t) => {
              const labels: Record<string, string> = { bank: "Banco", cash: "Efectivo", wallet: "Billetera", broker: "Broker", other: "Otro" };
              return (
                <TouchableOpacity key={t} style={[styles.chip, type === t && styles.chipActive]} onPress={() => setType(t)}>
                  <Text style={[styles.chipText, type === t && styles.chipTextActive]}>{labels[t]}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* ── Divisas y activos ── */}
        <View style={styles.assetsSection}>
          <Text style={styles.sectionTitle}>Divisas y activos</Text>
          <View style={{ paddingHorizontal: 16, paddingBottom: 8 }}>
            <Text style={{ color: C.sub, fontSize: 12 }}>Seleccioná todas las monedas o cryptos que maneja esta cuenta. Podés ingresar el saldo inicial de cada una.</Text>
          </View>

        {grouped.fiat.length > 0 && (
          <>
            <Text style={styles.sectionHead}>Fiat</Text>
            {grouped.fiat.map((a, i, arr) => renderAsset(a, i, arr))}
          </>
        )}
        {grouped.stable.length > 0 && (
          <>
            <Text style={styles.sectionHead}>Stablecoins</Text>
            {grouped.stable.map((a, i, arr) => renderAsset(a, i, arr))}
          </>
        )}
        {grouped.crypto.length > 0 && (
          <>
            <Text style={styles.sectionHead}>Crypto</Text>
            {grouped.crypto.map((a, i, arr) => renderAsset(a, i, arr))}
          </>
        )}

        {/* ── Inline crypto search ── */}
        <View style={styles.searchSection}>
          <Text style={styles.searchSectionLabel}>Buscar crypto</Text>
          <View style={styles.searchInputWrap}>
            <Text style={[styles.searchIcon, { fontSize: 14 }]}>◎</Text>
            <TextInput
              style={styles.searchInput}
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Bitcoin, ETH, SOL…"
              placeholderTextColor={C.sub}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
            />
            {searching && <ActivityIndicator size="small" color={C.accent} style={{ marginLeft: 8 }} />}
            {!searching && searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => { setSearchQuery(""); setSearchResults([]); }}>
                <Text style={{ color: C.sub, fontSize: 18, paddingHorizontal: 4 }}>✕</Text>
              </TouchableOpacity>
            )}
          </View>
          {searchQuery.trim().length > 0 && searchQuery.trim().length < 2 && (
            <Text style={styles.searchHint}>Escribí al menos 2 caracteres…</Text>
          )}

          {searchResults.length > 0 && (
            <View style={styles.searchResultsList}>
              {searchResults.map((coin, idx) => {
                const alreadyTracked = allAssets.some((a) => a.ticker === coin.ticker);
                const isSelected = selectedTickers.has(coin.ticker);
                const isAdding = addingTicker === coin.ticker;
                return (
                  <View
                    key={coin.coingeckoId}
                    style={[
                      styles.searchResultItem,
                      idx === searchResults.length - 1 && styles.searchResultItemLast,
                    ]}
                  >
                    {coin.thumb ? (
                      <Image source={{ uri: coin.thumb }} style={styles.searchResultThumb} />
                    ) : (
                      <Text style={styles.searchResultEmoji}>🔷</Text>
                    )}
                    <View style={styles.searchResultInfo}>
                      <Text style={styles.searchResultName} numberOfLines={1}>{coin.name}</Text>
                      <Text style={styles.searchResultTicker}>{coin.ticker}</Text>
                    </View>
                    <TouchableOpacity
                      style={[styles.searchResultBtn, isSelected && styles.searchResultBtnAdded]}
                      onPress={() => !isSelected && handleSelectFromSearch(coin)}
                      disabled={isSelected || isAdding}
                    >
                      {isAdding ? (
                        <ActivityIndicator size="small" color={C.accent} />
                      ) : (
                        <Text style={[styles.searchResultBtnText, isSelected && styles.searchResultBtnTextAdded]}>
                          {isSelected ? "✓ Seleccionado" : alreadyTracked ? "+ Seleccionar" : "+ Agregar"}
                        </Text>
                      )}
                    </TouchableOpacity>
                  </View>
                );
              })}
            </View>
          )}

          {searchResults.length === 0 && !searching && searchQuery.trim().length >= 2 && (
            <View style={styles.searchEmpty}>
              <Text style={styles.searchEmptyText}>Sin resultados para "{searchQuery.trim()}"</Text>
            </View>
          )}
        </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}


