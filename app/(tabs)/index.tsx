import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useMemo } from "react";
import {
  FlatList,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useApp } from "@/contexts/AppContext";
import { useColors } from "@/hooks/useColors";
import { getT } from "@/lib/translations";

export default function DashboardScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { invoices, customers, products, expenses, settings } = useApp();
  const t = getT(settings.language || "en");

  const today = new Date();

  const stats = useMemo(() => {
    const todayStr = today.toDateString();
    const todayRevenue = invoices
      .filter((inv) => new Date(inv.date).toDateString() === todayStr)
      .reduce((sum, inv) => sum + inv.total, 0);

    const monthRevenue = invoices
      .filter((inv) => {
        const d = new Date(inv.date);
        return (
          d.getMonth() === today.getMonth() &&
          d.getFullYear() === today.getFullYear()
        );
      })
      .reduce((sum, inv) => sum + inv.total, 0);

    const totalOutstanding = customers
      .filter((c) => c.balance > 0)
      .reduce((sum, c) => sum + c.balance, 0);

    const lowStockCount = products.filter(
      (p) => p.stock <= (p.lowStockThreshold || 5)
    ).length;

    const todayBills = invoices.filter(
      (inv) => new Date(inv.date).toDateString() === todayStr
    ).length;

    return {
      todayRevenue,
      monthRevenue,
      totalOutstanding,
      lowStockCount,
      todayBills,
    };
  }, [invoices, customers, products]);

  const recentInvoices = useMemo(
    () =>
      invoices
        .slice()
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
        .slice(0, 8),
    [invoices]
  );

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
      paddingTop: Platform.OS === "web" ? 67 : insets.top + 16,
      paddingHorizontal: 20,
      paddingBottom: 16,
      backgroundColor: colors.card,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    headerRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    headerLeft: {},
    greeting: {
      fontSize: 14,
      color: colors.mutedForeground,
      fontFamily: "Inter_400Regular",
    },
    shopName: {
      fontSize: 22,
      fontWeight: "700",
      color: colors.foreground,
      fontFamily: "Inter_700Bold",
    },
    settingsBtn: {
      width: 44,
      height: 44,
      borderRadius: 14,
      backgroundColor: colors.muted,
      alignItems: "center",
      justifyContent: "center",
    },
    statsGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 12,
      padding: 20,
      paddingBottom: 8,
    },
    statCard: {
      width: "47%",
      backgroundColor: colors.card,
      borderRadius: 16,
      padding: 14,
      borderWidth: 1,
      borderColor: colors.border,
    },
    statCardPrimary: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    statCardWarning: {
      backgroundColor: "#FFF7ED",
      borderColor: colors.warningLight,
    },
    statCardDanger: {
      backgroundColor: "#FEF2F2",
      borderColor: "#FECACA",
    },
    statIconBg: {
      width: 36,
      height: 36,
      borderRadius: 10,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 10,
    },
    statLabel: {
      fontSize: 12,
      color: colors.mutedForeground,
      fontFamily: "Inter_400Regular",
      marginBottom: 4,
    },
    statLabelLight: { color: "rgba(255,255,255,0.75)" },
    statLabelWarning: { color: colors.warning },
    statLabelDanger: { color: colors.destructive },
    statValue: {
      fontSize: 20,
      fontWeight: "700",
      color: colors.foreground,
      fontFamily: "Inter_700Bold",
    },
    statValueLight: { color: "#FFFFFF" },
    statValueWarning: { color: colors.warning },
    statValueDanger: { color: colors.destructive },
    quickActionsTitle: {
      fontSize: 16,
      fontWeight: "700",
      color: colors.foreground,
      fontFamily: "Inter_700Bold",
      paddingHorizontal: 20,
      paddingVertical: 8,
    },
    quickActions: {
      flexDirection: "row",
      paddingHorizontal: 20,
      gap: 10,
      marginBottom: 20,
    },
    qaBtn: {
      flex: 1,
      backgroundColor: colors.card,
      borderRadius: 14,
      padding: 14,
      alignItems: "center",
      gap: 8,
      borderWidth: 1,
      borderColor: colors.border,
    },
    qaBtnPrimary: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    qaIcon: {
      width: 40,
      height: 40,
      borderRadius: 12,
      backgroundColor: colors.muted,
      alignItems: "center",
      justifyContent: "center",
    },
    qaIconPrimary: {
      backgroundColor: "rgba(255,255,255,0.2)",
    },
    qaText: {
      fontSize: 12,
      fontWeight: "600",
      color: colors.foreground,
      fontFamily: "Inter_600SemiBold",
      textAlign: "center",
    },
    qaTextLight: { color: "#FFFFFF" },
    sectionHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 20,
      paddingVertical: 10,
    },
    sectionTitle: {
      fontSize: 16,
      fontWeight: "700",
      color: colors.foreground,
      fontFamily: "Inter_700Bold",
    },
    viewAllText: {
      fontSize: 13,
      color: colors.primary,
      fontFamily: "Inter_500Medium",
    },
    billItem: {
      marginHorizontal: 20,
      marginBottom: 8,
      backgroundColor: colors.card,
      borderRadius: 14,
      padding: 14,
      borderWidth: 1,
      borderColor: colors.border,
      flexDirection: "row",
      alignItems: "center",
    },
    billLeft: { flex: 1 },
    billNumber: {
      fontSize: 14,
      fontWeight: "600",
      color: colors.foreground,
      fontFamily: "Inter_600SemiBold",
    },
    billCustomer: {
      fontSize: 12,
      color: colors.mutedForeground,
      fontFamily: "Inter_400Regular",
      marginTop: 2,
    },
    billDate: {
      fontSize: 12,
      color: colors.mutedForeground,
      fontFamily: "Inter_400Regular",
      marginTop: 2,
    },
    billAmount: {
      fontSize: 16,
      fontWeight: "700",
      color: colors.foreground,
      fontFamily: "Inter_700Bold",
    },
    pmBadge: {
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 10,
      backgroundColor: colors.muted,
      marginTop: 4,
      alignSelf: "flex-end",
    },
    pmBadgeText: {
      fontSize: 11,
      color: colors.mutedForeground,
      fontFamily: "Inter_500Medium",
    },
    emptyBills: {
      alignItems: "center",
      paddingVertical: 40,
    },
    emptyBillsText: {
      fontSize: 14,
      color: colors.mutedForeground,
      fontFamily: "Inter_400Regular",
      marginTop: 10,
    },
  });

  const dateGreeting = () => {
    const h = today.getHours();
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    return "Good evening";
  };

  return (
    <View style={s.container}>
      <View style={s.header}>
        <View style={s.headerRow}>
          <View style={s.headerLeft}>
            <Text style={s.greeting}>{dateGreeting()}</Text>
            <Text style={s.shopName}>
              {settings.shopName || "My Shop"}
            </Text>
          </View>
          <TouchableOpacity
            style={s.settingsBtn}
            onPress={() => router.push("/settings")}
          >
            <Feather name="settings" size={20} color={colors.foreground} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 80,
        }}
      >
        {/* Stats */}
        <View style={s.statsGrid}>
          <View style={[s.statCard, s.statCardPrimary]}>
            <View style={[s.statIconBg, { backgroundColor: "rgba(255,255,255,0.2)" }]}>
              <Feather name="trending-up" size={18} color="#FFFFFF" />
            </View>
            <Text style={[s.statLabel, s.statLabelLight]}>Today's Sales</Text>
            <Text style={[s.statValue, s.statValueLight]}>
              ₹{stats.todayRevenue.toFixed(0)}
            </Text>
          </View>
          <View style={s.statCard}>
            <View style={[s.statIconBg, { backgroundColor: colors.primaryLight }]}>
              <Feather name="calendar" size={18} color={colors.primary} />
            </View>
            <Text style={s.statLabel}>This Month</Text>
            <Text style={s.statValue}>
              ₹{stats.monthRevenue.toFixed(0)}
            </Text>
          </View>
          {stats.totalOutstanding > 0 ? (
            <View style={[s.statCard, s.statCardWarning]}>
              <View style={[s.statIconBg, { backgroundColor: colors.warningLight }]}>
                <Feather name="clock" size={18} color={colors.warning} />
              </View>
              <Text style={[s.statLabel, s.statLabelWarning]}>
                Pending Credit
              </Text>
              <Text style={[s.statValue, s.statValueWarning]}>
                ₹{stats.totalOutstanding.toFixed(0)}
              </Text>
            </View>
          ) : (
            <View style={s.statCard}>
              <View style={[s.statIconBg, { backgroundColor: colors.successLight }]}>
                <Feather name="users" size={18} color={colors.success} />
              </View>
              <Text style={s.statLabel}>Customers</Text>
              <Text style={s.statValue}>{customers.length}</Text>
            </View>
          )}
          {stats.lowStockCount > 0 ? (
            <View style={[s.statCard, s.statCardDanger]}>
              <View style={[s.statIconBg, { backgroundColor: "#FEE2E2" }]}>
                <Feather name="alert-circle" size={18} color={colors.destructive} />
              </View>
              <Text style={[s.statLabel, s.statLabelDanger]}>Low Stock</Text>
              <Text style={[s.statValue, s.statValueDanger]}>
                {stats.lowStockCount}
              </Text>
            </View>
          ) : (
            <View style={s.statCard}>
              <View style={[s.statIconBg, { backgroundColor: colors.muted }]}>
                <Feather name="package" size={18} color={colors.mutedForeground} />
              </View>
              <Text style={s.statLabel}>Products</Text>
              <Text style={s.statValue}>{products.length}</Text>
            </View>
          )}
        </View>

        {/* Quick Actions */}
        <Text style={s.quickActionsTitle}>Quick Actions</Text>
        <View style={s.quickActions}>
          <TouchableOpacity
            style={[s.qaBtn, s.qaBtnPrimary]}
            onPress={() => router.push("/(tabs)/pos")}
          >
            <View style={[s.qaIcon, s.qaIconPrimary]}>
              <Feather name="shopping-cart" size={20} color="#FFFFFF" />
            </View>
            <Text style={[s.qaText, s.qaTextLight]}>New Bill</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={s.qaBtn}
            onPress={() => router.push("/bills")}
          >
            <View style={s.qaIcon}>
              <Feather name="file-text" size={20} color={colors.foreground} />
            </View>
            <Text style={s.qaText}>Bills</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={s.qaBtn}
            onPress={() => router.push("/expenses")}
          >
            <View style={s.qaIcon}>
              <Feather name="trending-down" size={20} color={colors.destructive} />
            </View>
            <Text style={s.qaText}>Expenses</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={s.qaBtn}
            onPress={() => router.push("/suppliers")}
          >
            <View style={s.qaIcon}>
              <Feather name="truck" size={20} color={colors.foreground} />
            </View>
            <Text style={s.qaText}>Suppliers</Text>
          </TouchableOpacity>
        </View>

        {/* Recent Bills */}
        <View style={s.sectionHeader}>
          <Text style={s.sectionTitle}>Recent Bills</Text>
          <TouchableOpacity onPress={() => router.push("/bills")}>
            <Text style={s.viewAllText}>View All</Text>
          </TouchableOpacity>
        </View>

        {recentInvoices.length === 0 ? (
          <View style={s.emptyBills}>
            <Feather name="file-text" size={32} color={colors.border} />
            <Text style={s.emptyBillsText}>No bills yet. Create your first bill!</Text>
          </View>
        ) : (
          recentInvoices.map((inv) => (
            <View key={inv.id} style={s.billItem}>
              <View style={s.billLeft}>
                <Text style={s.billNumber}>#{inv.invoiceNumber}</Text>
                <Text style={s.billCustomer}>
                  {inv.customerName || "Walk-in Customer"}
                </Text>
                <Text style={s.billDate}>
                  {new Date(inv.date).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </Text>
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <Text style={s.billAmount}>₹{inv.total.toFixed(0)}</Text>
                <View style={[
                  s.pmBadge,
                  inv.paymentMethod === "Credit" && { backgroundColor: colors.warningLight },
                  inv.paymentMethod === "Cash" && { backgroundColor: colors.successLight },
                ]}>
                  <Text style={[
                    s.pmBadgeText,
                    inv.paymentMethod === "Credit" && { color: colors.warning },
                    inv.paymentMethod === "Cash" && { color: colors.success },
                  ]}>
                    {inv.paymentMethod}
                  </Text>
                </View>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}
