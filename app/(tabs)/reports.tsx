import { Feather } from "@expo/vector-icons";
import React, { useMemo, useState } from "react";
import {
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

type Period = "today" | "week" | "month" | "year";

const PERIODS: { key: Period; label: string }[] = [
  { key: "today", label: "Today" },
  { key: "week", label: "Week" },
  { key: "month", label: "Month" },
  { key: "year", label: "Year" },
];

function getDateRange(period: Period): { start: Date; end: Date } {
  const now = new Date();
  const start = new Date(now);
  if (period === "today") {
    start.setHours(0, 0, 0, 0);
  } else if (period === "week") {
    start.setDate(now.getDate() - 7);
  } else if (period === "month") {
    start.setDate(1);
    start.setHours(0, 0, 0, 0);
  } else {
    start.setMonth(0, 1);
    start.setHours(0, 0, 0, 0);
  }
  return { start, end: now };
}

export default function ReportsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { invoices, expenses, products, settings } = useApp();
  const t = getT(settings.language || "en");
  const [period, setPeriod] = useState<Period>("month");

  const { start, end } = getDateRange(period);

  const periodInvoices = useMemo(
    () =>
      invoices.filter((inv) => {
        const d = new Date(inv.date);
        return d >= start && d <= end;
      }),
    [invoices, start, end]
  );

  const periodExpenses = useMemo(
    () =>
      expenses.filter((exp) => {
        const d = new Date(exp.date);
        return d >= start && d <= end;
      }),
    [expenses, start, end]
  );

  const totalRevenue = useMemo(
    () => periodInvoices.reduce((sum, inv) => sum + inv.total, 0),
    [periodInvoices]
  );

  const totalExpenses = useMemo(
    () => periodExpenses.reduce((sum, exp) => sum + exp.amount, 0),
    [periodExpenses]
  );

  const netProfit = totalRevenue - totalExpenses;

  const totalBills = periodInvoices.length;
  const avgBillValue = totalBills > 0 ? totalRevenue / totalBills : 0;

  // Payment breakdown
  const paymentBreakdown = useMemo(() => {
    const breakdown: Record<string, number> = {};
    periodInvoices.forEach((inv) => {
      breakdown[inv.paymentMethod] =
        (breakdown[inv.paymentMethod] || 0) + inv.total;
    });
    return breakdown;
  }, [periodInvoices]);

  // Top products
  const topProducts = useMemo(() => {
    const counts: Record<string, { name: string; qty: number; revenue: number }> = {};
    periodInvoices.forEach((inv) => {
      inv.items.forEach((item) => {
        if (!counts[item.productId]) {
          counts[item.productId] = {
            name: item.name + (item.variant ? ` (${item.variant})` : ""),
            qty: 0,
            revenue: 0,
          };
        }
        counts[item.productId].qty += item.qty;
        counts[item.productId].revenue += item.price * item.qty;
      });
    });
    return Object.values(counts)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);
  }, [periodInvoices]);

  // Daily revenue for bar chart (last 7 days if week/month, or hours if today)
  const chartData = useMemo(() => {
    const days: { label: string; value: number }[] = [];
    if (period === "today") {
      for (let h = 0; h < 24; h += 4) {
        const label = `${h.toString().padStart(2, "0")}h`;
        const value = periodInvoices
          .filter((inv) => {
            const d = new Date(inv.date);
            return d.getHours() >= h && d.getHours() < h + 4;
          })
          .reduce((sum, inv) => sum + inv.total, 0);
        days.push({ label, value });
      }
    } else {
      const numDays = period === "week" ? 7 : period === "month" ? 30 : 12;
      const isYear = period === "year";
      const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      for (let i = numDays - 1; i >= 0; i--) {
        let label: string;
        let value: number;
        if (isYear) {
          const monthIdx = (new Date().getMonth() - (11 - i) + 12) % 12;
          label = MONTHS[monthIdx];
          value = invoices
            .filter((inv) => {
              const d = new Date(inv.date);
              return d.getMonth() === monthIdx && d.getFullYear() === new Date().getFullYear();
            })
            .reduce((sum, inv) => sum + inv.total, 0);
        } else {
          const d = new Date();
          d.setDate(d.getDate() - i);
          label = `${d.getDate()}/${d.getMonth() + 1}`;
          const dStr = d.toDateString();
          value = periodInvoices
            .filter((inv) => new Date(inv.date).toDateString() === dStr)
            .reduce((sum, inv) => sum + inv.total, 0);
        }
        days.push({ label, value });
      }
    }
    return days;
  }, [period, periodInvoices, invoices]);

  const maxChartValue = useMemo(
    () => Math.max(1, ...chartData.map((d) => d.value)),
    [chartData]
  );

  const lowStockProducts = useMemo(
    () =>
      products
        .filter((p) => p.stock <= (p.lowStockThreshold || 5))
        .sort((a, b) => a.stock - b.stock)
        .slice(0, 5),
    [products]
  );

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
      paddingTop: Platform.OS === "web" ? 67 : insets.top + 12,
      paddingHorizontal: 20,
      paddingBottom: 16,
      backgroundColor: colors.card,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    headerTitle: {
      fontSize: 22,
      fontWeight: "700",
      color: colors.foreground,
      fontFamily: "Inter_700Bold",
      marginBottom: 14,
    },
    periodRow: {
      flexDirection: "row",
      backgroundColor: colors.muted,
      borderRadius: 14,
      padding: 4,
      gap: 2,
    },
    periodBtn: {
      flex: 1,
      paddingVertical: 8,
      borderRadius: 11,
      alignItems: "center",
    },
    periodBtnActive: {
      backgroundColor: colors.card,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.1,
      shadowRadius: 3,
      elevation: 2,
    },
    periodText: {
      fontSize: 13,
      fontWeight: "500",
      color: colors.mutedForeground,
      fontFamily: "Inter_500Medium",
    },
    periodTextActive: {
      color: colors.foreground,
      fontWeight: "700",
      fontFamily: "Inter_700Bold",
    },
    statsGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 12,
      padding: 20,
    },
    statCard: {
      width: "47%",
      backgroundColor: colors.card,
      borderRadius: 16,
      padding: 16,
      borderWidth: 1,
      borderColor: colors.border,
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
    statValue: {
      fontSize: 20,
      fontWeight: "700",
      color: colors.foreground,
      fontFamily: "Inter_700Bold",
    },
    statValueGreen: { color: colors.success },
    statValueRed: { color: colors.destructive },
    section: {
      marginHorizontal: 20,
      marginBottom: 20,
      backgroundColor: colors.card,
      borderRadius: 16,
      padding: 16,
      borderWidth: 1,
      borderColor: colors.border,
    },
    sectionTitle: {
      fontSize: 15,
      fontWeight: "700",
      color: colors.foreground,
      fontFamily: "Inter_700Bold",
      marginBottom: 14,
    },
    chartContainer: {
      flexDirection: "row",
      alignItems: "flex-end",
      height: 100,
      gap: 4,
    },
    barWrapper: {
      flex: 1,
      alignItems: "center",
      justifyContent: "flex-end",
    },
    bar: {
      width: "70%",
      borderRadius: 4,
      minHeight: 2,
    },
    barLabel: {
      fontSize: 9,
      color: colors.mutedForeground,
      fontFamily: "Inter_400Regular",
      marginTop: 4,
      textAlign: "center",
    },
    productItem: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 8,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    productRank: {
      width: 24,
      height: 24,
      borderRadius: 12,
      backgroundColor: colors.primaryLight,
      alignItems: "center",
      justifyContent: "center",
      marginRight: 10,
    },
    productRankText: {
      fontSize: 11,
      fontWeight: "700",
      color: colors.primary,
      fontFamily: "Inter_700Bold",
    },
    productName: {
      flex: 1,
      fontSize: 14,
      color: colors.foreground,
      fontFamily: "Inter_500Medium",
    },
    productQty: {
      fontSize: 12,
      color: colors.mutedForeground,
      fontFamily: "Inter_400Regular",
      marginRight: 8,
    },
    productRevenue: {
      fontSize: 13,
      fontWeight: "700",
      color: colors.foreground,
      fontFamily: "Inter_700Bold",
    },
    pmItem: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 8,
    },
    pmLabel: {
      flex: 1,
      fontSize: 14,
      color: colors.foreground,
      fontFamily: "Inter_500Medium",
    },
    pmBar: {
      height: 8,
      borderRadius: 4,
      backgroundColor: colors.primary,
      marginRight: 8,
    },
    pmValue: {
      fontSize: 13,
      fontWeight: "700",
      color: colors.foreground,
      fontFamily: "Inter_700Bold",
    },
    lowStockItem: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 8,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    lowStockDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      marginRight: 10,
    },
    lowStockName: {
      flex: 1,
      fontSize: 14,
      color: colors.foreground,
      fontFamily: "Inter_500Medium",
    },
    lowStockQty: {
      fontSize: 13,
      fontWeight: "700",
      fontFamily: "Inter_700Bold",
    },
    emptyChart: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 30,
    },
    emptyText: {
      fontSize: 13,
      color: colors.mutedForeground,
      fontFamily: "Inter_400Regular",
      marginTop: 8,
    },
  });

  return (
    <View style={s.container}>
      <View style={s.header}>
        <Text style={s.headerTitle}>{t("reports")}</Text>
        <View style={s.periodRow}>
          {PERIODS.map((p) => (
            <TouchableOpacity
              key={p.key}
              style={[s.periodBtn, period === p.key && s.periodBtnActive]}
              onPress={() => setPeriod(p.key)}
            >
              <Text
                style={[s.periodText, period === p.key && s.periodTextActive]}
              >
                {p.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 80,
        }}
      >
        {/* Stats Grid */}
        <View style={s.statsGrid}>
          <View style={s.statCard}>
            <View style={[s.statIconBg, { backgroundColor: "#EEF2FF" }]}>
              <Feather name="trending-up" size={18} color={colors.primary} />
            </View>
            <Text style={s.statLabel}>Revenue</Text>
            <Text style={s.statValue}>₹{totalRevenue.toFixed(0)}</Text>
          </View>
          <View style={s.statCard}>
            <View style={[s.statIconBg, { backgroundColor: "#FEE2E2" }]}>
              <Feather name="trending-down" size={18} color={colors.destructive} />
            </View>
            <Text style={s.statLabel}>Expenses</Text>
            <Text style={[s.statValue, s.statValueRed]}>
              ₹{totalExpenses.toFixed(0)}
            </Text>
          </View>
          <View style={s.statCard}>
            <View
              style={[
                s.statIconBg,
                { backgroundColor: netProfit >= 0 ? "#D1FAE5" : "#FEE2E2" },
              ]}
            >
              <Feather
                name="dollar-sign"
                size={18}
                color={netProfit >= 0 ? colors.success : colors.destructive}
              />
            </View>
            <Text style={s.statLabel}>Net Profit</Text>
            <Text
              style={[
                s.statValue,
                netProfit >= 0 ? s.statValueGreen : s.statValueRed,
              ]}
            >
              ₹{Math.abs(netProfit).toFixed(0)}
            </Text>
          </View>
          <View style={s.statCard}>
            <View style={[s.statIconBg, { backgroundColor: "#FFF7ED" }]}>
              <Feather name="file-text" size={18} color={colors.warning} />
            </View>
            <Text style={s.statLabel}>Avg Bill</Text>
            <Text style={s.statValue}>₹{avgBillValue.toFixed(0)}</Text>
          </View>
        </View>

        {/* Revenue Chart */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>Revenue Trend</Text>
          {totalRevenue === 0 ? (
            <View style={s.emptyChart}>
              <Feather name="bar-chart-2" size={32} color={colors.border} />
              <Text style={s.emptyText}>No sales data for this period</Text>
            </View>
          ) : (
            <View style={s.chartContainer}>
              {chartData.map((d, i) => (
                <View key={i} style={s.barWrapper}>
                  <View
                    style={[
                      s.bar,
                      {
                        height: Math.max(
                          2,
                          (d.value / maxChartValue) * 90
                        ),
                        backgroundColor:
                          d.value === maxChartValue
                            ? colors.primary
                            : colors.primaryLight,
                      },
                    ]}
                  />
                  {chartData.length <= 12 && (
                    <Text style={s.barLabel}>{d.label}</Text>
                  )}
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Top Products */}
        {topProducts.length > 0 && (
          <View style={s.section}>
            <Text style={s.sectionTitle}>Top Products</Text>
            {topProducts.map((p, i) => (
              <View key={p.name} style={[s.productItem, i === topProducts.length - 1 && { borderBottomWidth: 0 }]}>
                <View style={s.productRank}>
                  <Text style={s.productRankText}>{i + 1}</Text>
                </View>
                <Text style={s.productName} numberOfLines={1}>
                  {p.name}
                </Text>
                <Text style={s.productQty}>×{p.qty}</Text>
                <Text style={s.productRevenue}>₹{p.revenue.toFixed(0)}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Payment Breakdown */}
        {Object.keys(paymentBreakdown).length > 0 && (
          <View style={s.section}>
            <Text style={s.sectionTitle}>Payment Methods</Text>
            {Object.entries(paymentBreakdown).map(([pm, amount]) => (
              <View key={pm} style={s.pmItem}>
                <Text style={s.pmLabel}>{pm}</Text>
                <View
                  style={[
                    s.pmBar,
                    { width: (amount / totalRevenue) * 100 },
                  ]}
                />
                <Text style={s.pmValue}>₹{amount.toFixed(0)}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Low Stock Alert */}
        {lowStockProducts.length > 0 && (
          <View style={s.section}>
            <Text style={s.sectionTitle}>Low Stock Alert</Text>
            {lowStockProducts.map((p, i) => (
              <View
                key={p.id}
                style={[
                  s.lowStockItem,
                  i === lowStockProducts.length - 1 && { borderBottomWidth: 0 },
                ]}
              >
                <View
                  style={[
                    s.lowStockDot,
                    { backgroundColor: p.stock <= 0 ? colors.destructive : colors.warning },
                  ]}
                />
                <Text style={s.lowStockName} numberOfLines={1}>
                  {p.name}
                  {p.variant ? ` · ${p.variant}` : ""}
                </Text>
                <Text
                  style={[
                    s.lowStockQty,
                    { color: p.stock <= 0 ? colors.destructive : colors.warning },
                  ]}
                >
                  {p.stock <= 0 ? "Out" : `${p.stock} ${p.unit}`}
                </Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
