import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useApp, Customer } from "@/contexts/AppContext";
import { useColors } from "@/hooks/useColors";
import { getT } from "@/lib/translations";

export default function CustomersScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const {
    customers,
    addCustomer,
    deleteCustomer,
    settings,
  } = useApp();
  const t = getT(settings.language || "en");

  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.phone || "").includes(q)
    );
  }, [customers, search]);

  const totalOutstanding = useMemo(
    () => customers.filter((c) => c.balance > 0).reduce((sum, c) => sum + c.balance, 0),
    [customers]
  );

  const handleSave = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      await addCustomer({ name: name.trim(), phone: phone.trim(), address: address.trim() });
      ;
      setShowAdd(false);
      setName("");
      setPhone("");
      setAddress("");
    } finally {
      setSaving(false);
    }
  };

  const handleCall = (c: Customer) => {
    if (!c.phone) return;
    Linking.openURL(`tel:${c.phone}`).catch(() =>
      Alert.alert("Error", "Cannot make call")
    );
  };

  const handleWhatsApp = (c: Customer) => {
    if (!c.phone) return;
    let digits = c.phone.replace(/\D/g, "");
    if (digits.startsWith("0")) digits = digits.slice(1);
    if (digits.length === 10) digits = "91" + digits;
    const balance = c.balance;
    const msg =
      balance > 0
        ? `Hello ${c.name}, your outstanding balance is ₹${balance.toFixed(2)}. Please clear when convenient. - ${settings.shopName}`
        : `Hello ${c.name}! - ${settings.shopName}`;
    Linking.openURL(
      `whatsapp://send?phone=${digits}&text=${encodeURIComponent(msg)}`
    ).catch(() =>
      Linking.openURL(
        `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`
      )
    );
  };

  const handleDelete = (id: string) => {
    Alert.alert("Delete Customer", "Are you sure?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await deleteCustomer(id);
          ;
        },
      },
    ]);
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
      justifyContent: "space-between",
      marginBottom: 12,
    },
    headerTitle: {
      fontSize: 22,
      fontWeight: "700",
      color: colors.foreground,
      fontFamily: "Inter_700Bold",
    },
    addBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: colors.primary,
      paddingHorizontal: 14,
      paddingVertical: 9,
      borderRadius: 12,
    },
    addBtnText: {
      fontSize: 14,
      fontWeight: "600",
      color: colors.primaryForeground,
      fontFamily: "Inter_600SemiBold",
    },
    searchBox: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.muted,
      borderRadius: 14,
      paddingHorizontal: 14,
      height: 46,
      gap: 10,
    },
    searchInput: {
      flex: 1,
      fontSize: 15,
      color: colors.foreground,
      fontFamily: "Inter_400Regular",
    },
    summaryBanner: {
      margin: 20,
      marginBottom: 12,
      padding: 14,
      backgroundColor: "#FFF7ED",
      borderRadius: 14,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    summaryLabel: {
      fontSize: 13,
      color: colors.warning,
      fontFamily: "Inter_500Medium",
    },
    summaryValue: {
      fontSize: 20,
      fontWeight: "700",
      color: colors.warning,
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
      alignItems: "center",
      marginBottom: 10,
    },
    avatar: {
      width: 46,
      height: 46,
      borderRadius: 23,
      backgroundColor: colors.primaryLight,
      alignItems: "center",
      justifyContent: "center",
      marginRight: 12,
    },
    avatarText: {
      fontSize: 18,
      fontWeight: "700",
      color: colors.primary,
      fontFamily: "Inter_700Bold",
    },
    itemInfo: { flex: 1 },
    itemName: {
      fontSize: 16,
      fontWeight: "600",
      color: colors.foreground,
      fontFamily: "Inter_600SemiBold",
    },
    itemPhone: {
      fontSize: 13,
      color: colors.mutedForeground,
      fontFamily: "Inter_400Regular",
      marginTop: 2,
    },
    balanceChip: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 10,
      alignItems: "center",
    },
    balanceLabel: {
      fontSize: 11,
      fontFamily: "Inter_500Medium",
    },
    balanceAmount: {
      fontSize: 15,
      fontWeight: "700",
      fontFamily: "Inter_700Bold",
    },
    actionRow: {
      flexDirection: "row",
      gap: 8,
    },
    actionBtn: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      paddingVertical: 8,
      borderRadius: 10,
      backgroundColor: colors.muted,
    },
    waBtn: { backgroundColor: "#E8FFF1" },
    ledgerBtn: { backgroundColor: colors.primaryLight },
    actionText: {
      fontSize: 12,
      fontWeight: "600",
      color: colors.foreground,
      fontFamily: "Inter_600SemiBold",
    },
    emptyContainer: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 80,
    },
    emptyIcon: {
      width: 72,
      height: 72,
      borderRadius: 36,
      backgroundColor: colors.muted,
      alignItems: "center",
      justifyContent: "center",
    },
    emptyText: {
      fontSize: 15,
      color: colors.mutedForeground,
      fontFamily: "Inter_400Regular",
      marginTop: 12,
    },
    emptySubText: {
      fontSize: 13,
      color: colors.mutedForeground,
      fontFamily: "Inter_400Regular",
      marginTop: 4,
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.5)",
      justifyContent: "flex-end",
    },
    modalContent: {
      backgroundColor: colors.card,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 24,
    },
    modalHandle: {
      width: 40,
      height: 4,
      borderRadius: 2,
      backgroundColor: colors.border,
      alignSelf: "center",
      marginVertical: 12,
    },
    modalHeader: {
      paddingHorizontal: 20,
      paddingBottom: 16,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    modalTitle: {
      fontSize: 18,
      fontWeight: "700",
      color: colors.foreground,
      fontFamily: "Inter_700Bold",
    },
    closeBtn: {
      width: 36,
      height: 36,
      borderRadius: 10,
      backgroundColor: colors.muted,
      alignItems: "center",
      justifyContent: "center",
    },
    formContent: { paddingHorizontal: 20 },
    inputLabel: {
      fontSize: 13,
      fontWeight: "600",
      color: colors.mutedForeground,
      fontFamily: "Inter_600SemiBold",
      textTransform: "uppercase",
      letterSpacing: 0.5,
      marginBottom: 8,
      marginTop: 16,
    },
    input: {
      height: 48,
      borderWidth: 1.5,
      borderColor: colors.border,
      borderRadius: 12,
      paddingHorizontal: 14,
      fontSize: 16,
      color: colors.foreground,
      backgroundColor: colors.background,
      fontFamily: "Inter_400Regular",
    },
    saveBtn: {
      height: 52,
      borderRadius: 14,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
      marginHorizontal: 20,
      marginTop: 20,
    },
    saveBtnText: {
      fontSize: 16,
      fontWeight: "700",
      color: colors.primaryForeground,
      fontFamily: "Inter_700Bold",
    },
  });

  return (
    <View style={s.container}>
      <View style={s.header}>
        <View style={s.headerRow}>
          <Text style={s.headerTitle}>{t("udhari")}</Text>
          <TouchableOpacity style={s.addBtn} onPress={() => setShowAdd(true)}>
            <Feather name="plus" size={16} color={colors.primaryForeground} />
            <Text style={s.addBtnText}>{t("add_customer")}</Text>
          </TouchableOpacity>
        </View>
        <View style={s.searchBox}>
          <Feather name="search" size={16} color={colors.mutedForeground} />
          <TextInput
            style={s.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder={t("search_customers")}
            placeholderTextColor={colors.mutedForeground}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch("")}>
              <Feather name="x" size={16} color={colors.mutedForeground} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {totalOutstanding > 0 && (
        <View style={s.summaryBanner}>
          <Text style={s.summaryLabel}>
            Total Outstanding ({customers.filter((c) => c.balance > 0).length} customers)
          </Text>
          <Text style={s.summaryValue}>₹{totalOutstanding.toFixed(0)}</Text>
        </View>
      )}

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{
          paddingTop: totalOutstanding > 0 ? 0 : 12,
          paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 80,
        }}
        ListEmptyComponent={
          <View style={s.emptyContainer}>
            <View style={s.emptyIcon}>
              <Feather name="users" size={28} color={colors.mutedForeground} />
            </View>
            <Text style={s.emptyText}>{t("no_customers")}</Text>
            <Text style={s.emptySubText}>Add customers to track credit & payments</Text>
          </View>
        }
        renderItem={({ item: c }) => {
          const isPositive = c.balance > 0;
          return (
            <View style={s.item}>
              <View style={s.itemTop}>
                <View style={s.avatar}>
                  <Text style={s.avatarText}>
                    {c.name.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={s.itemInfo}>
                  <Text style={s.itemName}>{c.name}</Text>
                  {c.phone ? (
                    <Text style={s.itemPhone}>{c.phone}</Text>
                  ) : null}
                </View>
                <View
                  style={[
                    s.balanceChip,
                    {
                      backgroundColor: isPositive
                        ? colors.warningLight
                        : colors.successLight,
                    },
                  ]}
                >
                  <Text
                    style={[
                      s.balanceLabel,
                      { color: isPositive ? colors.warning : colors.success },
                    ]}
                  >
                    {isPositive ? "Owes" : "Clear"}
                  </Text>
                  <Text
                    style={[
                      s.balanceAmount,
                      { color: isPositive ? colors.warning : colors.success },
                    ]}
                  >
                    ₹{Math.abs(c.balance).toFixed(0)}
                  </Text>
                </View>
              </View>
              <View style={s.actionRow}>
                {c.phone ? (
                  <>
                    <TouchableOpacity
                      style={s.actionBtn}
                      onPress={() => handleCall(c)}
                    >
                      <Feather name="phone" size={14} color={colors.foreground} />
                      <Text style={s.actionText}>Call</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[s.actionBtn, s.waBtn]}
                      onPress={() => handleWhatsApp(c)}
                    >
                      <MaterialCommunityIcons name="whatsapp" size={14} color="#25D366" />
                      <Text style={[s.actionText, { color: "#25D366" }]}>
                        WhatsApp
                      </Text>
                    </TouchableOpacity>
                  </>
                ) : null}
                <TouchableOpacity
                  style={[s.actionBtn, s.ledgerBtn]}
                  onPress={() => router.push(`/customer-detail?id=${c.id}`)}
                >
                  <Feather name="book" size={14} color={colors.primary} />
                  <Text style={[s.actionText, { color: colors.primary }]}>
                    Ledger
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[s.actionBtn, { backgroundColor: "#FEE2E2", flex: 0, paddingHorizontal: 10 }]}
                  onPress={() => handleDelete(c.id)}
                >
                  <Feather name="trash-2" size={14} color={colors.destructive} />
                </TouchableOpacity>
              </View>
            </View>
          );
        }}
      />

      <Modal
        visible={showAdd}
        animationType="slide"
        transparent
        onRequestClose={() => setShowAdd(false)}
      >
        <KeyboardAvoidingView
          style={s.modalOverlay}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <View style={s.modalContent}>
            <View style={s.modalHandle} />
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>Add Customer</Text>
              <TouchableOpacity
                style={s.closeBtn}
                onPress={() => setShowAdd(false)}
              >
                <Feather name="x" size={18} color={colors.foreground} />
              </TouchableOpacity>
            </View>
            <View style={s.formContent}>
              <Text style={s.inputLabel}>Customer Name *</Text>
              <TextInput
                style={s.input}
                value={name}
                onChangeText={setName}
                placeholder="Full name"
                placeholderTextColor={colors.mutedForeground}
                autoFocus
              />
              <Text style={s.inputLabel}>Phone Number</Text>
              <TextInput
                style={s.input}
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                placeholder="Mobile number"
                placeholderTextColor={colors.mutedForeground}
              />
              <Text style={s.inputLabel}>Address</Text>
              <TextInput
                style={s.input}
                value={address}
                onChangeText={setAddress}
                placeholder="Address (optional)"
                placeholderTextColor={colors.mutedForeground}
              />
            </View>
            <TouchableOpacity
              style={[s.saveBtn, !name.trim() && { opacity: 0.5 }]}
              onPress={handleSave}
              disabled={saving || !name.trim()}
            >
              <Text style={s.saveBtnText}>
                {saving ? "Saving..." : "Add Customer"}
              </Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
