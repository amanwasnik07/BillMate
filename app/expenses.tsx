import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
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

const CATEGORIES = [
  "Rent",
  "Electricity",
  "Salary",
  "Transport",
  "Stock Purchase",
  "Marketing",
  "Maintenance",
  "Miscellaneous",
];
const PAYMENT_METHODS = ["Cash", "UPI", "Card", "Bank Transfer"];

export default function ExpensesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { expenses, addExpense, deleteExpense, settings } = useApp();
  const t = getT(settings.language || "en");

  const [showAdd, setShowAdd] = useState(false);
  const [filterCat, setFilterCat] = useState("All");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const today = new Date();

  const stats = useMemo(() => {
    const todayStr = today.toDateString();
    const todayTotal = expenses
      .filter((e) => new Date(e.date).toDateString() === todayStr)
      .reduce((sum, e) => sum + e.amount, 0);
    const monthTotal = expenses
      .filter((e) => {
        const d = new Date(e.date);
        return (
          d.getMonth() === today.getMonth() &&
          d.getFullYear() === today.getFullYear()
        );
      })
      .reduce((sum, e) => sum + e.amount, 0);
    const totalAll = expenses.reduce((sum, e) => sum + e.amount, 0);
    return { todayTotal, monthTotal, totalAll };
  }, [expenses]);

  const filtered = useMemo(() => {
    if (filterCat === "All") return expenses;
    return expenses.filter((e) => e.category === filterCat);
  }, [expenses, filterCat]);

  const handleSave = async () => {
    if (!title.trim() || !amount.trim()) return;
    const amt = parseFloat(amount);
    if (isNaN(amt) || amt <= 0) return;
    setSaving(true);
    try {
      await addExpense({
        title: title.trim(),
        category,
        amount: amt,
        paymentMethod,
        date: new Date().toISOString(),
        notes: notes.trim(),
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setShowAdd(false);
      setTitle("");
      setAmount("");
      setNotes("");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (id: string) => {
    Alert.alert("Delete Expense", "Are you sure?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await deleteExpense(id);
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
    statsRow: {
      flexDirection: "row",
      gap: 10,
      paddingHorizontal: 20,
      paddingVertical: 16,
    },
    statCard: {
      flex: 1,
      backgroundColor: colors.card,
      borderRadius: 14,
      padding: 14,
      borderWidth: 1,
      borderColor: colors.border,
    },
    statLabel: {
      fontSize: 12,
      color: colors.mutedForeground,
      fontFamily: "Inter_400Regular",
      marginBottom: 4,
    },
    statValue: {
      fontSize: 18,
      fontWeight: "700",
      color: colors.foreground,
      fontFamily: "Inter_700Bold",
    },
    statRed: { color: colors.destructive },
    filters: {
      paddingHorizontal: 20,
      flexDirection: "row",
      gap: 8,
      marginBottom: 12,
    },
    filterBtn: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 20,
      backgroundColor: colors.muted,
    },
    filterActive: { backgroundColor: colors.primary },
    filterText: {
      fontSize: 12,
      color: colors.mutedForeground,
      fontFamily: "Inter_500Medium",
    },
    filterTextActive: { color: colors.primaryForeground },
    item: {
      marginHorizontal: 20,
      marginBottom: 10,
      backgroundColor: colors.card,
      borderRadius: 14,
      padding: 14,
      borderWidth: 1,
      borderColor: colors.border,
      flexDirection: "row",
      alignItems: "center",
    },
    itemIcon: {
      width: 44,
      height: 44,
      borderRadius: 12,
      backgroundColor: "#FEE2E2",
      alignItems: "center",
      justifyContent: "center",
      marginRight: 12,
    },
    itemInfo: { flex: 1 },
    itemTitle: {
      fontSize: 15,
      fontWeight: "600",
      color: colors.foreground,
      fontFamily: "Inter_600SemiBold",
    },
    itemMeta: {
      fontSize: 12,
      color: colors.mutedForeground,
      fontFamily: "Inter_400Regular",
      marginTop: 2,
    },
    itemAmount: {
      fontSize: 16,
      fontWeight: "700",
      color: colors.destructive,
      fontFamily: "Inter_700Bold",
    },
    deleteBtn: {
      padding: 8,
      marginLeft: 8,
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
      maxHeight: "90%",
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
    formContent: {
      paddingHorizontal: 20,
    },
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
    chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    chip: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 20,
      borderWidth: 1.5,
      borderColor: colors.border,
      backgroundColor: colors.card,
    },
    chipActive: {
      borderColor: colors.primary,
      backgroundColor: colors.primaryLight,
    },
    chipText: {
      fontSize: 13,
      color: colors.mutedForeground,
      fontFamily: "Inter_500Medium",
    },
    chipTextActive: { color: colors.primary },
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
          <Text style={s.headerTitle}>Expenses</Text>
          <TouchableOpacity style={s.addBtn} onPress={() => setShowAdd(true)}>
            <Feather name="plus" size={16} color={colors.primaryForeground} />
            <Text style={s.addBtnText}>Add</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={s.statsRow}>
        <View style={s.statCard}>
          <Text style={s.statLabel}>Today</Text>
          <Text style={[s.statValue, s.statRed]}>
            ₹{stats.todayTotal.toFixed(0)}
          </Text>
        </View>
        <View style={s.statCard}>
          <Text style={s.statLabel}>This Month</Text>
          <Text style={[s.statValue, s.statRed]}>
            ₹{stats.monthTotal.toFixed(0)}
          </Text>
        </View>
        <View style={s.statCard}>
          <Text style={s.statLabel}>Total</Text>
          <Text style={[s.statValue, s.statRed]}>
            ₹{stats.totalAll.toFixed(0)}
          </Text>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={s.filters}
      >
        {["All", ...CATEGORIES].map((cat) => (
          <TouchableOpacity
            key={cat}
            style={[s.filterBtn, filterCat === cat && s.filterActive]}
            onPress={() => setFilterCat(cat)}
          >
            <Text
              style={[s.filterText, filterCat === cat && s.filterTextActive]}
            >
              {cat}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{
          paddingTop: 4,
          paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 20,
        }}
        ListEmptyComponent={
          <View style={s.emptyContainer}>
            <View style={s.emptyIcon}>
              <Feather name="trending-down" size={28} color={colors.mutedForeground} />
            </View>
            <Text style={s.emptyText}>{t("no_expenses")}</Text>
          </View>
        }
        renderItem={({ item: exp }) => (
          <View style={s.item}>
            <View style={s.itemIcon}>
              <Feather name="trending-down" size={20} color={colors.destructive} />
            </View>
            <View style={s.itemInfo}>
              <Text style={s.itemTitle}>{exp.title}</Text>
              <Text style={s.itemMeta}>
                {exp.category} ·{" "}
                {new Date(exp.date).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                })}
              </Text>
            </View>
            <Text style={s.itemAmount}>₹{exp.amount.toFixed(2)}</Text>
            <TouchableOpacity
              style={s.deleteBtn}
              onPress={() => handleDelete(exp.id)}
            >
              <Feather name="trash-2" size={16} color={colors.mutedForeground} />
            </TouchableOpacity>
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
              <Text style={s.modalTitle}>Add Expense</Text>
              <TouchableOpacity
                style={s.closeBtn}
                onPress={() => setShowAdd(false)}
              >
                <Feather name="x" size={18} color={colors.foreground} />
              </TouchableOpacity>
            </View>
            <ScrollView style={s.formContent} keyboardShouldPersistTaps="handled">
              <Text style={s.inputLabel}>Title</Text>
              <TextInput
                style={s.input}
                value={title}
                onChangeText={setTitle}
                placeholder="e.g. Monthly Rent"
                placeholderTextColor={colors.mutedForeground}
                autoFocus
              />
              <Text style={s.inputLabel}>Amount (₹)</Text>
              <TextInput
                style={s.input}
                value={amount}
                onChangeText={setAmount}
                keyboardType="numeric"
                placeholder="0.00"
                placeholderTextColor={colors.mutedForeground}
              />
              <Text style={s.inputLabel}>Category</Text>
              <View style={s.chipRow}>
                {CATEGORIES.map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    style={[s.chip, category === cat && s.chipActive]}
                    onPress={() => setCategory(cat)}
                  >
                    <Text
                      style={[
                        s.chipText,
                        category === cat && s.chipTextActive,
                      ]}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={s.inputLabel}>Payment Method</Text>
              <View style={s.chipRow}>
                {PAYMENT_METHODS.map((pm) => (
                  <TouchableOpacity
                    key={pm}
                    style={[s.chip, paymentMethod === pm && s.chipActive]}
                    onPress={() => setPaymentMethod(pm)}
                  >
                    <Text
                      style={[
                        s.chipText,
                        paymentMethod === pm && s.chipTextActive,
                      ]}
                    >
                      {pm}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={s.inputLabel}>Notes (optional)</Text>
              <TextInput
                style={[s.input, { height: 80, paddingTop: 12, textAlignVertical: "top" }]}
                value={notes}
                onChangeText={setNotes}
                placeholder="Any additional notes..."
                placeholderTextColor={colors.mutedForeground}
                multiline
              />
              <View style={{ height: 16 }} />
            </ScrollView>
            <TouchableOpacity
              style={[s.saveBtn, (!title.trim() || !amount.trim()) && { opacity: 0.5 }]}
              onPress={handleSave}
              disabled={saving || !title.trim() || !amount.trim()}
            >
              <Text style={s.saveBtnText}>
                {saving ? "Saving..." : "Save Expense"}
              </Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
