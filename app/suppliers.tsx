import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  ScrollView,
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

export default function SuppliersScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { suppliers, addSupplier, updateSupplier, deleteSupplier, settings } = useApp();
  const t = getT(settings.language || "en");

  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [gstin, setGstin] = useState("");
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    if (!search.trim()) return suppliers;
    const q = search.toLowerCase();
    return suppliers.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.phone || "").includes(q)
    );
  }, [suppliers, search]);

  const totalPayable = useMemo(
    () => suppliers.reduce((sum, s) => sum + s.balance, 0),
    [suppliers]
  );

  const handleSave = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      await addSupplier({
        name: name.trim(),
        phone: phone.trim(),
        address: address.trim(),
        gstin: gstin.trim(),
        balance: 0,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setShowAdd(false);
      setName("");
      setPhone("");
      setAddress("");
      setGstin("");
    } finally {
      setSaving(false);
    }
  };

  const handleCall = (phone: string) => {
    if (!phone) return;
    Linking.openURL(`tel:${phone}`).catch(() =>
      Alert.alert("Error", "Cannot make call")
    );
  };

  const handleWhatsApp = (phone: string, supplierName: string) => {
    if (!phone) return;
    let digits = phone.replace(/\D/g, "");
    if (digits.startsWith("0")) digits = digits.slice(1);
    if (digits.length === 10) digits = "91" + digits;
    const msg = `Hello ${supplierName},`;
    Linking.openURL(
      `whatsapp://send?phone=${digits}&text=${encodeURIComponent(msg)}`
    ).catch(() =>
      Linking.openURL(
        `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`
      )
    );
  };

  const handleDelete = (id: string) => {
    Alert.alert("Delete Supplier", "Are you sure?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await deleteSupplier(id);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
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
    addBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: colors.primary,
      paddingHorizontal: 14,
      paddingVertical: 8,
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
      borderRadius: 12,
      paddingHorizontal: 12,
      height: 44,
      gap: 8,
    },
    searchInput: {
      flex: 1,
      fontSize: 15,
      color: colors.foreground,
      fontFamily: "Inter_400Regular",
    },
    summaryCard: {
      margin: 20,
      marginBottom: 12,
      padding: 16,
      backgroundColor: colors.card,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    summaryLabel: {
      fontSize: 13,
      color: colors.mutedForeground,
      fontFamily: "Inter_400Regular",
    },
    summaryValue: {
      fontSize: 20,
      fontWeight: "700",
      color: colors.destructive,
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
    itemRow: {
      flexDirection: "row",
      alignItems: "flex-start",
      marginBottom: 10,
    },
    itemAvatar: {
      width: 44,
      height: 44,
      borderRadius: 22,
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
      fontSize: 15,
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
    itemBalance: {
      fontSize: 15,
      fontWeight: "700",
      fontFamily: "Inter_700Bold",
    },
    balancePositive: { color: colors.destructive },
    balanceZero: { color: colors.mutedForeground },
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
    actionText: {
      fontSize: 13,
      fontWeight: "600",
      color: colors.foreground,
      fontFamily: "Inter_600SemiBold",
    },
    deleteBtn: {
      width: 36,
      height: 36,
      borderRadius: 10,
      backgroundColor: "#FEE2E2",
      alignItems: "center",
      justifyContent: "center",
    },
    emptyContainer: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 80,
    },
    emptyIcon: {
      width: 64,
      height: 64,
      borderRadius: 32,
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
    // Modal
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
      maxHeight: "80%",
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
          <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
            <Feather name="arrow-left" size={20} color={colors.foreground} />
          </TouchableOpacity>
          <Text style={s.headerTitle}>{t("suppliers")}</Text>
          <TouchableOpacity style={s.addBtn} onPress={() => setShowAdd(true)}>
            <Feather name="plus" size={16} color={colors.primaryForeground} />
            <Text style={s.addBtnText}>Add</Text>
          </TouchableOpacity>
        </View>
        <View style={s.searchBox}>
          <Feather name="search" size={16} color={colors.mutedForeground} />
          <TextInput
            style={s.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search suppliers..."
            placeholderTextColor={colors.mutedForeground}
          />
        </View>
      </View>

      {suppliers.length > 0 && (
        <View style={s.summaryCard}>
          <View>
            <Text style={s.summaryLabel}>{suppliers.length} suppliers</Text>
            <Text style={s.summaryLabel}>Total Payable</Text>
          </View>
          <Text style={s.summaryValue}>₹{totalPayable.toFixed(0)}</Text>
        </View>
      )}

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{
          paddingTop: suppliers.length > 0 ? 0 : 12,
          paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 20,
        }}
        ListEmptyComponent={
          <View style={s.emptyContainer}>
            <View style={s.emptyIcon}>
              <Feather name="truck" size={28} color={colors.mutedForeground} />
            </View>
            <Text style={s.emptyText}>{t("no_suppliers")}</Text>
          </View>
        }
        renderItem={({ item: sup }) => (
          <View style={s.item}>
            <View style={s.itemRow}>
              <View style={s.itemAvatar}>
                <Text style={s.avatarText}>
                  {sup.name.charAt(0).toUpperCase()}
                </Text>
              </View>
              <View style={s.itemInfo}>
                <Text style={s.itemName}>{sup.name}</Text>
                {sup.phone ? (
                  <Text style={s.itemPhone}>{sup.phone}</Text>
                ) : null}
                {sup.gstin ? (
                  <Text style={s.itemPhone}>GST: {sup.gstin}</Text>
                ) : null}
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <Text
                  style={[
                    s.itemBalance,
                    sup.balance > 0 ? s.balancePositive : s.balanceZero,
                  ]}
                >
                  ₹{sup.balance.toFixed(0)}
                </Text>
                <Text style={s.summaryLabel}>payable</Text>
              </View>
            </View>
            <View style={[s.actionRow, { alignItems: "center" }]}>
              {sup.phone ? (
                <>
                  <TouchableOpacity
                    style={s.actionBtn}
                    onPress={() => handleCall(sup.phone || "")}
                  >
                    <Feather name="phone" size={14} color={colors.foreground} />
                    <Text style={s.actionText}>Call</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[s.actionBtn, s.waBtn]}
                    onPress={() => handleWhatsApp(sup.phone || "", sup.name)}
                  >
                    <MaterialCommunityIcons
                      name="whatsapp"
                      size={14}
                      color="#25D366"
                    />
                    <Text style={[s.actionText, { color: "#25D366" }]}>
                      WhatsApp
                    </Text>
                  </TouchableOpacity>
                </>
              ) : null}
              <TouchableOpacity
                style={s.deleteBtn}
                onPress={() => handleDelete(sup.id)}
              >
                <Feather name="trash-2" size={16} color={colors.destructive} />
              </TouchableOpacity>
            </View>
          </View>
        )}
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
              <Text style={s.modalTitle}>Add Supplier</Text>
              <TouchableOpacity
                style={s.closeBtn}
                onPress={() => setShowAdd(false)}
              >
                <Feather name="x" size={18} color={colors.foreground} />
              </TouchableOpacity>
            </View>
            <ScrollView style={s.formContent} keyboardShouldPersistTaps="handled">
              <Text style={s.inputLabel}>Supplier Name *</Text>
              <TextInput
                style={s.input}
                value={name}
                onChangeText={setName}
                placeholder="Supplier name"
                placeholderTextColor={colors.mutedForeground}
                autoFocus
              />
              <Text style={s.inputLabel}>Phone</Text>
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
                placeholder="Address"
                placeholderTextColor={colors.mutedForeground}
              />
              <Text style={s.inputLabel}>GSTIN (optional)</Text>
              <TextInput
                style={s.input}
                value={gstin}
                onChangeText={setGstin}
                placeholder="GST Number"
                placeholderTextColor={colors.mutedForeground}
                autoCapitalize="characters"
              />
              <View style={{ height: 16 }} />
            </ScrollView>
            <TouchableOpacity
              style={[s.saveBtn, !name.trim() && { opacity: 0.5 }]}
              onPress={handleSave}
              disabled={saving || !name.trim()}
            >
              <Text style={s.saveBtnText}>
                {saving ? "Saving..." : "Save Supplier"}
              </Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
