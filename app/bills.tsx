import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  FlatList,
  Linking,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useApp } from "@/contexts/AppContext";
import { useColors } from "@/hooks/useColors";
import { getT } from "@/lib/translations";

const FILTERS = ["All", "Today", "This Week", "This Month"] as const;

export default function BillsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { invoices, settings } = useApp();
  const t = getT(settings.language || "en");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");

  const filtered = useMemo(() => {
    const now = new Date();
    let list = [...invoices];

    if (filter !== "All") {
      list = list.filter((inv) => {
        const d = new Date(inv.date);
        if (filter === "Today") {
          return d.toDateString() === now.toDateString();
        } else if (filter === "This Week") {
          const weekAgo = new Date(now);
          weekAgo.setDate(now.getDate() - 7);
          return d >= weekAgo;
        } else if (filter === "This Month") {
          return (
            d.getMonth() === now.getMonth() &&
            d.getFullYear() === now.getFullYear()
          );
        }
        return true;
      });
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (inv) =>
          inv.invoiceNumber.toLowerCase().includes(q) ||
          (inv.customerName || "").toLowerCase().includes(q)
      );
    }

    return list.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [invoices, filter, search]);

  const totalAmount = useMemo(
    () => filtered.reduce((s, inv) => s + inv.total, 0),
    [filtered]
  );

  const shareOnWhatsApp = (inv: (typeof invoices)[0]) => {
    const items = inv.items
      .map((i) => `• ${i.name}${i.variant ? ` (${i.variant})` : ""} x${i.qty} = ₹${(i.price * i.qty).toFixed(2)}`)
      .join("\n");
    const msg = `*Bill from ${settings.shopName}*\nBill #: ${inv.invoiceNumber}\nDate: ${new Date(inv.date).toLocaleDateString("en-IN")}\n\n${items}\n\nTotal: ₹${inv.total.toFixed(2)}\nPayment: ${inv.paymentMethod}`;
    Linking.openURL(
      `whatsapp://send?text=${encodeURIComponent(msg)}`
    ).catch(() => Linking.openURL(`https://wa.me/?text=${encodeURIComponent(msg)}`));
  };

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
      paddingTop: Platform.OS === "web" ? 67 : insets.top + 12,
      paddingHorizontal: 20,
      paddingBottom: 12,
      backgroundColor: colors.card,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    headerRow: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 12,
    },
    backBtn: {
      width: 40,
      height: 40,
      borderRadius: 12,
      backgroundColor: colors.muted,
      alignItems: "center",
      justifyContent: "center",
      marginRight: 12,
    },
    headerTitle: {
      fontSize: 20,
      fontWeight: "700",
      color: colors.foreground,
      fontFamily: "Inter_700Bold",
      flex: 1,
    },
    searchBox: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.muted,
      borderRadius: 12,
      paddingHorizontal: 12,
      height: 44,
      gap: 8,
      marginBottom: 12,
    },
    searchInput: {
      flex: 1,
      fontSize: 15,
      color: colors.foreground,
      fontFamily: "Inter_400Regular",
    },
    filters: {
      flexDirection: "row",
      gap: 8,
    },
    filterBtn: {
      paddingHorizontal: 14,
      paddingVertical: 7,
      borderRadius: 20,
      backgroundColor: colors.muted,
    },
    filterBtnActive: {
      backgroundColor: colors.primary,
    },
    filterText: {
      fontSize: 13,
      color: colors.mutedForeground,
      fontFamily: "Inter_500Medium",
    },
    filterTextActive: {
      color: colors.primaryForeground,
    },
    summary: {
      marginHorizontal: 20,
      marginVertical: 12,
      padding: 14,
      backgroundColor: colors.primaryLight,
      borderRadius: 14,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    summaryLabel: {
      fontSize: 13,
      color: colors.primary,
      fontFamily: "Inter_500Medium",
    },
    summaryAmount: {
      fontSize: 18,
      fontWeight: "700",
      color: colors.primary,
      fontFamily: "Inter_700Bold",
    },
    item: {
      marginHorizontal: 20,
      marginBottom: 10,
      backgroundColor: colors.card,
      borderRadius: 14,
      padding: 14,
      borderWidth: 1,
      borderColor: colors.border,
    },
    itemTop: {
      flexDirection: "row",
      alignItems: "flex-start",
      justifyContent: "space-between",
      marginBottom: 8,
    },
    invNumber: {
      fontSize: 14,
      fontWeight: "700",
      color: colors.foreground,
      fontFamily: "Inter_700Bold",
    },
    custName: {
      fontSize: 13,
      color: colors.mutedForeground,
      fontFamily: "Inter_400Regular",
      marginTop: 2,
    },
    amount: {
      fontSize: 16,
      fontWeight: "700",
      color: colors.foreground,
      fontFamily: "Inter_700Bold",
    },
    itemBottom: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    dateText: {
      fontSize: 12,
      color: colors.mutedForeground,
      fontFamily: "Inter_400Regular",
    },
    badge: {
      paddingHorizontal: 10,
      paddingVertical: 3,
      borderRadius: 20,
      backgroundColor: colors.muted,
    },
    badgeCash: { backgroundColor: colors.successLight },
    badgeCredit: { backgroundColor: colors.warningLight },
    badgeText: {
      fontSize: 11,
      fontWeight: "600",
      color: colors.mutedForeground,
      fontFamily: "Inter_600SemiBold",
    },
    badgeCashText: { color: colors.success },
    badgeCreditText: { color: colors.warning },
    waBtn: {
      width: 32,
      height: 32,
      borderRadius: 10,
      backgroundColor: "#25D366",
      alignItems: "center",
      justifyContent: "center",
    },
    itemCount: {
      fontSize: 12,
      color: colors.mutedForeground,
      fontFamily: "Inter_400Regular",
    },
    emptyContainer: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 80,
    },
    emptyText: {
      fontSize: 16,
      color: colors.mutedForeground,
      fontFamily: "Inter_400Regular",
      marginTop: 12,
    },
    emptyIcon: {
      width: 64,
      height: 64,
      borderRadius: 32,
      backgroundColor: colors.muted,
      alignItems: "center",
      justifyContent: "center",
    },
  });

  return (
    <View style={s.container}>
      <View style={s.header}>
        <View style={s.headerRow}>
          <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
            <Feather name="arrow-left" size={20} color={colors.foreground} />
          </TouchableOpacity>
          <Text style={s.headerTitle}>{t("bills_history")}</Text>
          <Text style={{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 14 }}>
            {filtered.length} bills
          </Text>
        </View>
        <View style={s.searchBox}>
          <Feather name="search" size={16} color={colors.mutedForeground} />
          <TextInput
            style={s.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search bills..."
            placeholderTextColor={colors.mutedForeground}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch("")}>
              <Feather name="x" size={16} color={colors.mutedForeground} />
            </TouchableOpacity>
          )}
        </View>
        <FlatList
          data={FILTERS}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyExtractor={(item) => item}
          contentContainerStyle={s.filters}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[s.filterBtn, filter === item && s.filterBtnActive]}
              onPress={() => setFilter(item)}
            >
              <Text
                style={[s.filterText, filter === item && s.filterTextActive]}
              >
                {item}
              </Text>
            </TouchableOpacity>
          )}
        />
      </View>

      {filtered.length > 0 && (
        <View style={s.summary}>
          <Text style={s.summaryLabel}>
            {filtered.length} bills
          </Text>
          <Text style={s.summaryAmount}>₹{totalAmount.toFixed(2)}</Text>
        </View>
      )}

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingTop: filtered.length > 0 ? 0 : 12, paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 20 }}
        ListEmptyComponent={
          <View style={s.emptyContainer}>
            <View style={s.emptyIcon}>
              <Feather name="file-text" size={28} color={colors.mutedForeground} />
            </View>
            <Text style={s.emptyText}>{t("no_bills")}</Text>
          </View>
        }
        renderItem={({ item: inv }) => (
          <View style={s.item}>
            <View style={s.itemTop}>
              <View style={{ flex: 1 }}>
                <Text style={s.invNumber}>#{inv.invoiceNumber}</Text>
                <Text style={s.custName}>
                  {inv.customerName || "Walk-in Customer"}
                </Text>
              </View>
              <View style={{ alignItems: "flex-end", gap: 6 }}>
                <Text style={s.amount}>₹{inv.total.toFixed(2)}</Text>
                <TouchableOpacity
                  style={s.waBtn}
                  onPress={() => shareOnWhatsApp(inv)}
                >
                  <MaterialCommunityIcons
                    name="whatsapp"
                    size={16}
                    color="#fff"
                  />
                </TouchableOpacity>
              </View>
            </View>
            <View style={s.itemBottom}>
              <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
                <Text style={s.dateText}>
                  {new Date(inv.date).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </Text>
                <Text style={s.itemCount}>
                  · {inv.items.length} {t("items")}
                </Text>
              </View>
              <View
                style={[
                  s.badge,
                  inv.paymentMethod === "Cash" && s.badgeCash,
                  inv.paymentMethod === "Credit" && s.badgeCredit,
                ]}
              >
                <Text
                  style={[
                    s.badgeText,
                    inv.paymentMethod === "Cash" && s.badgeCashText,
                    inv.paymentMethod === "Credit" && s.badgeCreditText,
                  ]}
                >
                  {inv.paymentMethod}
                </Text>
              </View>
            </View>
          </View>
        )}
      />
    </View>
  );
}
