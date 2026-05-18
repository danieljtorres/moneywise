import { useCallback, useMemo, useState } from "react";
import {
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import { getAllAccounts } from "../../src/repositories/accountRepository";
import { getAccountAssetBalances, type AssetBalanceEntry } from "../../src/services/balanceService";
import { refreshAssetPrices } from "../../src/services/assetPriceService";
import type { Account } from "../../src/models/types";
import { formatAmount } from "../../src/utils/helpers";
import { shadow } from "../../src/utils/shadow";
import { useTheme } from "../../src/theme/ThemeContext";
import type { AppColors } from "../../src/theme";
import BottomNav from "../../src/components/BottomNav";
import AppIcon, { ACCOUNT_ICON } from "../../src/components/AppIcon";

type AccountWithAssets = {
  account: Account;
  assets: AssetBalanceEntry[];
  totalUsd: number;
};

const TYPE_LABELS: Record<Account["type"], string> = {
  bank: "Banco", cash: "Efectivo", wallet: "Billetera", card: "Tarjeta", broker: "Broker", other: "Otro",
};

const ACCOUNT_TYPE_STYLE: Record<Account["type"], { bg: string; accent: string }> = {
  bank:   { bg: "#0C2444", accent: "#5B9CF6" },
  cash:   { bg: "#07281A", accent: "#00C897" },
  wallet: { bg: "#1A0C3D", accent: "#A78BFA" },
  card:   { bg: "#09203C", accent: "#38BDF8" },
  broker: { bg: "#251200", accent: "#F59E0B" },
  other:  { bg: "#111920", accent: "#94A3B8" },
};

function makeStyles(C: AppColors) {
  return StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: C.headerBg,
      paddingTop: Platform.OS === "android" ? (StatusBar.currentHeight ?? 0) : 0,
    },
    scroll: { flex: 1, backgroundColor: C.bg },
    scrollContent: { paddingBottom: 40 },
    header: {
      backgroundColor: C.headerBg,
      paddingHorizontal: 24,
      paddingTop: 20,
      paddingBottom: 24,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    headerTitle: { color: "#FFF", fontSize: 26, fontWeight: "800" },
    newBtn: { backgroundColor: C.accent, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
    newBtnText: { color: "#0A3D2E", fontWeight: "700", fontSize: 13 },
    summaryStrip: {
      backgroundColor: C.headerBg,
      paddingHorizontal: 24,
      paddingBottom: 20,
      flexDirection: "row",
      gap: 12,
    },
    summaryPill: { backgroundColor: "rgba(255,255,255,0.1)", borderRadius: 12, paddingHorizontal: 14, paddingVertical: 8 },
    summaryPillLabel: { color: "rgba(255,255,255,0.55)", fontSize: 10, fontWeight: "700", letterSpacing: 0.6 },
    summaryPillValue: { color: "#FFF", fontSize: 16, fontWeight: "800", marginTop: 2 },
    sectionHeader: {
      paddingHorizontal: 20, paddingTop: 20, paddingBottom: 10,
      flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    },
    sectionTitle: { fontSize: 11, fontWeight: "700", color: C.sub, textTransform: "uppercase", letterSpacing: 1.0 },
    sectionCount: { fontSize: 12, color: C.sub, fontWeight: "600" },
    toggleArchived: { fontSize: 12, color: C.accent, fontWeight: "700" },
    card: {
      backgroundColor: C.card, borderRadius: 16, padding: 16,
      marginHorizontal: 16, marginBottom: 10,
      flexDirection: "row", alignItems: "center", gap: 14,
      ...shadow(0.05, 2, 8, 2),
    },
    archivedCard: { opacity: 0.6 },
    iconCircle: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.accentDim, alignItems: "center", justifyContent: "center" },
    cardBody: { flex: 1 },
    cardName: { fontSize: 15, fontWeight: "700", color: C.text },
    cardMeta: { fontSize: 12, color: C.sub, marginTop: 2 },
    cardRight: { alignItems: "flex-end" },
    cardBalance: { fontSize: 18, fontWeight: "800", color: C.text },
    cardBalanceNeg: { color: "#FF6B6B" },
    cardCurrency: { fontSize: 11, color: C.sub, fontWeight: "600", marginTop: 2 },
    archivedBadge: { backgroundColor: "#FF8F0022", paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, marginTop: 4 },
    archivedBadgeText: { color: "#FF8F00", fontSize: 10, fontWeight: "700" },
    emptyBox: { alignItems: "center", paddingVertical: 32 },
    emptyText: { color: C.sub, fontSize: 14 },
    arrowText: { color: C.sub, fontSize: 20 },
    assetPills: { flexDirection: "row", flexWrap: "wrap", gap: 4, marginTop: 6 },
    assetPill: { backgroundColor: C.accentDim, borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2 },
    assetPillText: { fontSize: 11, color: C.accent, fontWeight: "700" },
    assetBalRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 2 },
    assetBalTicker: { fontSize: 11, color: C.sub, fontWeight: "700", minWidth: 38, textAlign: "right" },
    assetBalAmt: { fontSize: 13, fontWeight: "800", color: C.text },
    assetBalTotal: { fontSize: 11, color: C.sub, marginTop: 3, fontWeight: "600" },
    sectionSummary: {
      flexDirection: "row", gap: 10, paddingHorizontal: 16, paddingBottom: 10, flexWrap: "wrap",
    },
    sectionSummaryPill: {
      backgroundColor: C.card, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 8,
      ...shadow(0.04, 1, 4, 1),
    },
    sectionSummaryLabel: { fontSize: 10, fontWeight: "700", color: C.sub, letterSpacing: 0.6, textTransform: "uppercase" },
    sectionSummaryValue: { fontSize: 15, fontWeight: "800", color: C.text, marginTop: 2 },
  });
}

export default function AccountsScreen() {
  const { colors: C, hideBalances } = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);
  const [items, setItems] = useState<AccountWithAssets[]>([]);
  const [showArchived, setShowArchived] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    await refreshAssetPrices();
    const accounts = await getAllAccounts();
    const withAssets: AccountWithAssets[] = await Promise.all(
      accounts.map(async (account) => {
        const assets = await getAccountAssetBalances(account);
        const totalUsd = assets.reduce((s, e) => s + e.balanceUsd, 0);
        return { account, assets, totalUsd };
      })
    );
    setItems(withAssets);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const active = items.filter((i) => i.account.isActive);
  const archived = items.filter((i) => !i.account.isActive);
  const liquidActive = active.filter((i) => i.account.type !== "broker");
  const investActive = active.filter((i) => i.account.type === "broker");
  const totalUSD = active.reduce((sum, i) => sum + i.totalUsd, 0);
  const investTotalUSD = investActive.reduce((sum, i) => sum + i.totalUsd, 0);
  const investTotalARS = investActive.reduce((sum, i) => {
    const arsEntry = i.assets.find((e) => e.asset.ticker === "ARS");
    return sum + (arsEntry?.balance ?? 0);
  }, 0);

  function renderCard(item: AccountWithAssets) {
    const typeStyle = ACCOUNT_TYPE_STYLE[item.account.type];
    const primaryAsset = item.assets.find((e) => e.asset.ticker === item.account.currency) ?? item.assets[0];
    const primaryBalance = primaryAsset?.balance ?? 0;
    const primaryTicker = primaryAsset?.asset.ticker ?? item.account.currency;
    const multiAsset = item.assets.length > 1;
    return (
      <TouchableOpacity
        key={item.account.id}
        style={[s.card, !item.account.isActive && s.archivedCard]}
        onPress={() => router.push(`/modals/account-detail?id=${item.account.id}` as any)}
        activeOpacity={0.75}
      >
        <View style={[s.iconCircle, { backgroundColor: typeStyle.bg }]}>
          <AppIcon name={ACCOUNT_ICON[item.account.type]} size={22} color={typeStyle.accent} />
        </View>
        <View style={s.cardBody}>
          <Text style={s.cardName} numberOfLines={1}>{item.account.name}</Text>
          <Text style={s.cardMeta}>{TYPE_LABELS[item.account.type]} · {item.account.owner}</Text>
          {multiAsset && (
            <View style={s.assetPills}>
              {item.assets.map((e) => (
                <View key={e.asset.ticker} style={s.assetPill}>
                  <Text style={s.assetPillText}>{e.asset.ticker}</Text>
                </View>
              ))}
            </View>
          )}
          {!item.account.isActive && (
            <View style={s.archivedBadge}><Text style={s.archivedBadgeText}>Archivada</Text></View>
          )}
        </View>
        <View style={s.cardRight}>
          {multiAsset ? (
            <View style={{ alignItems: "flex-end" }}>
              {item.assets.slice(0, 3).map((e) => (
                <View key={e.asset.ticker} style={s.assetBalRow}>
                  <Text style={s.assetBalTicker}>{e.asset.ticker}</Text>
                  <Text style={s.assetBalAmt}>
                    {hideBalances ? "••••" : formatAmount(e.balance, e.asset.ticker)}
                  </Text>
                </View>
              ))}
              {item.assets.length > 3 && (
                <Text style={s.assetBalTotal}>+{item.assets.length - 3} más</Text>
              )}
              <Text style={s.assetBalTotal}>
                ≈ ${item.totalUsd.toLocaleString("en-US", { maximumFractionDigits: 0 })} USD
              </Text>
            </View>
          ) : (
            <>
              <Text style={[s.cardBalance, primaryBalance < 0 && s.cardBalanceNeg]}>
                {hideBalances ? "••••••" : formatAmount(primaryBalance, primaryTicker)}
              </Text>
              <Text style={s.cardCurrency}>{primaryTicker}</Text>
            </>
          )}
        </View>
        <Text style={s.arrowText}>›</Text>
      </TouchableOpacity>
    );
  }

  return (
    <View style={s.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor={C.headerBg} />

      {/* ── Sticky header ── */}
      <View style={s.header}>
        <Text style={s.headerTitle}>Cuentas</Text>
        <TouchableOpacity style={s.newBtn} onPress={() => router.push("/modals/new-account" as any)}>
          <Text style={s.newBtnText}>+ Nueva</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={s.scroll}
        contentContainerStyle={s.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.accent} colors={[C.accent]} />}
        showsVerticalScrollIndicator={false}
      >
        <View style={s.summaryStrip}>
          <View style={s.summaryPill}>
            <Text style={s.summaryPillLabel}>TOTAL PATRIMONIO</Text>
            <Text style={s.summaryPillValue}>{hideBalances ? "••••••" : `≈ $${totalUSD.toLocaleString("en-US", { maximumFractionDigits: 0 })} USD`}</Text>
          </View>
          <View style={s.summaryPill}>
            <Text style={s.summaryPillLabel}>CUENTAS ACTIVAS</Text>
            <Text style={s.summaryPillValue}>{active.length}</Text>
          </View>
        </View>

        {/* ── Activos Líquidos ── */}
        <View style={s.sectionHeader}>
          <Text style={s.sectionTitle}>Activos Líquidos</Text>
          <Text style={s.sectionCount}>{liquidActive.length} cuenta{liquidActive.length !== 1 ? "s" : ""}</Text>
        </View>
        {liquidActive.length === 0 ? (
          <View style={s.emptyBox}>
            <AppIcon name="bank" size={36} color={C.sub} />
            <Text style={s.emptyText}>No tenés cuentas activas.</Text>
          </View>
        ) : (
          liquidActive.map(renderCard)
        )}

        {/* ── Inversiones ── */}
        <View style={s.sectionHeader}>
          <Text style={s.sectionTitle}>Inversiones</Text>
          <Text style={s.sectionCount}>{investActive.length} cuenta{investActive.length !== 1 ? "s" : ""}</Text>
        </View>
        {investActive.length > 0 && (
          <View style={s.sectionSummary}>
            {investTotalUSD > 0 && (
              <View style={s.sectionSummaryPill}>
                <Text style={s.sectionSummaryLabel}>Total USD</Text>
                <Text style={s.sectionSummaryValue}>{hideBalances ? "••••••" : formatAmount(investTotalUSD, "USD")}</Text>
              </View>
            )}
            {investTotalARS > 0 && (
              <View style={s.sectionSummaryPill}>
                <Text style={s.sectionSummaryLabel}>Total ARS</Text>
                <Text style={s.sectionSummaryValue}>{hideBalances ? "••••••" : formatAmount(investTotalARS, "ARS")}</Text>
              </View>
            )}
          </View>
        )}
        {investActive.length === 0 ? (
          <View style={s.emptyBox}>
            <AppIcon name="broker" size={36} color={C.sub} />
            <Text style={s.emptyText}>No tenés cuentas broker activas.</Text>
          </View>
        ) : (
          investActive.map(renderCard)
        )}
        {archived.length > 0 && (
          <>
            <View style={s.sectionHeader}>
              <Text style={s.sectionTitle}>Archivadas</Text>
              <TouchableOpacity onPress={() => setShowArchived((v) => !v)}>
                <Text style={s.toggleArchived}>{showArchived ? "Ocultar" : `Ver ${archived.length}`}</Text>
              </TouchableOpacity>
            </View>
            {showArchived && archived.map(renderCard)}
          </>
        )}
      </ScrollView>
      <BottomNav activeTab="accounts" />
    </View>
  );
}
