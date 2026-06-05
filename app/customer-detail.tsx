import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import {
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

import { useApp, Transaction } from "@/contexts/AppContext";
import { useColors } from "@/hooks/useColors";
import { getT } from "@/lib/translations";

export default function CustomerDetailScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const {
    customers,
    getCustomerTransactions,
    addTransaction,
    updateCustomer,
    settings,
  } = useApp();
  const t = getT(settings.language || "en");

  const customer = customers.find((c) => c.id === id);

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [txnType, setTxnType] = useState<"credit" | "payment">("credit");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (id) {
      getCustomerTransactions(id).then(setTransactions);
    }
  }, [id]);

  const totalBalance = useMemo(() => {
    if (!customer) return 0;
    return customer.balance;
  }, [customer]);

  const handleAdd = async () => {
    if (!amount.trim() || !id) return;
    const amt = parseFloat(amount);
    if (isNaN(amt) || amt <= 0) return;
    setSaving(true);
    try {
      const actualAmount = txnType === "payment" ? -amt : amt;
      await addTransaction({
        customerId: id,
        type: txnType,
        amount: actualAmount,
        note: note.trim(),
        date: new Date().toISOString(),
      });
      const newBalance = (customer?.balance || 0) + actualAmount;
      await updateCustomer(id, { balance: newBalance });
      const updated = await getCustomerTransactions(id);
      setTransactions(updated);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setShowAdd(false);
      setAmount("");
      setNote("");
    } finally {
      setSaving(false);
    }
  };

  const handleCall = () => {
    if (!customer?.phone) return;
    Linking.openURL(`tel:${customer.phone}`);
  };

  const handleWhatsApp = () => {
    if (!customer?.phone) return;
    let digits = customer.phone.replace(/\D/g, "");
    if (digits.startsWith("0")) digits = digits.slice(1);
    if (digits.length === 10) digits = "91" + digits;
    const balance = totalBalance;
    const msg =
      balance > 0
        ? `Hello ${customer.name}, your outstanding balance is ₹${balance.toFixed(2)}. Please clear when convenient. - ${settings.shopName}`
        : `Hello ${customer.name}, thank you for clearing your dues. - ${settings.shopName}`;
    Linking.openURL(
      `whatsapp://send?phone=${digits}&text=${encodeURIComponent(msg)}`
    ).catch(() =>
      Linking.openURL(
        `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`
      )
    );
  };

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
    headerRow: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 16,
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
    profileCard: {
      flexDirection: "row",
      alignItems: "center",
      gap: 14,
    },
    avatar: {
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: colors.primaryLight,
      alignItems: "center",
      justifyContent: "center",
    },
    avatarText: {
      fontSize: 22,
      fontWeight: "700",
      color: colors.primary,
      fontFamily: "Inter_700Bold",
    },
    profileInfo: { flex: 1 },
    profileName: {
      fontSize: 18,
      fontWeight: "700",
      color: colors.foreground,
      fontFamily: "Inter_700Bold",
    },
    profilePhone: {
      fontSize: 14,
      color: colors.mutedForeground,
      fontFamily: "Inter_400Regular",
      marginTop: 2,
    },
    balanceChip: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 12,
      alignItems: "center",
    },
    balanceLabel: {
      fontSize: 11,
      fontFamily: "Inter_500Medium",
      textTransform: "uppercase",
      letterSpacing: 0.5,
    },
    balanceAmount: {
      fontSize: 18,
      fontWeight: "700",
      fontFamily: "Inter_700Bold",
    },
    actionRow: {
      flexDirection: "row",
      gap: 10,
      paddingHorizontal: 20,
      paddingVertical: 14,
    },
    actionBtn: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      paddingVertical: 10,
      borderRadius: 12,
      backgroundColor: colors.muted,
    },
    waBtn: { backgroundColor: "#E8FFF1" },
    creditBtn: { backgroundColor: colors.warningLight },
    payBtn: { backgroundColor: colors.successLight },
    actionText: {
      fontSize: 13,
      fontWeight: "600",
      color: colors.foreground,
      fontFamily: "Inter_600SemiBold",
    },
    sectionTitle: {
      fontSize: 14,
      fontWeight: "700",
      color: colors.mutedForeground,
      fontFamily: "Inter_700Bold",
      textTransform: "uppercase",
      letterSpacing: 0.5,
      paddingHorizontal: 20,
      paddingVertical: 12,
    },
    txnItem: {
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
    txnIcon: {
      width: 40,
      height: 40,
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
      marginRight: 12,
    },
    txnInfo: { flex: 1 },
    txnType: {
      fontSize: 14,
      fontWeight: "600",
      color: colors.foreground,
      fontFamily: "Inter_600SemiBold",
      textTransform: "capitalize",
    },
    txnNote: {
      fontSize: 12,
      color: colors.mutedForeground,
      fontFamily: "Inter_400Regular",
      marginTop: 2,
    },
    txnDate: {
      fontSize: 12,
      color: colors.mutedForeground,
      fontFamily: "Inter_400Regular",
      marginTop: 2,
    },
    txnAmount: {
      fontSize: 15,
      fontWeight: "700",
      fontFamily: "Inter_700Bold",
    },
    emptyContainer: {
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 60,
    },
    emptyIcon: {
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: colors.muted,
      alignItems: "center",
      justifyContent: "center",
    },
    emptyText: {
      fontSize: 14,
      color: colors.mutedForeground,
      fontFamily: "Inter_400Regular",
      marginTop: 10,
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
    typeRow: { flexDirection: "row", gap: 10, marginBottom: 16 },
    typeBtn: {
      flex: 1,
      paddingVertical: 12,
      borderRadius: 12,
      alignItems: "center",
      borderWidth: 1.5,
      borderColor: colors.border,
    },
    typeBtnCredit: {
      borderColor: colors.warning,
      backgroundColor: colors.warningLight,
    },
    typeBtnPayment: {
      borderColor: colors.success,
      backgroundColor: colors.successLight,
    },
    typeBtnText: {
      fontSize: 14,
      fontWeight: "600",
      color: colors.mutedForeground,
      fontFamily: "Inter_600SemiBold",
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

  if (!customer) {
    return (
      <View style={[s.container, { alignItems: "center", justifyContent: "center" }]}>
        <Text style={{ color: colors.mutedForeground, fontFamily: "Inter_400Regular" }}>
          Customer not found
        </Text>
      </View>
    );
  }

  const isPositiveBalance = totalBalance > 0;

  return (
    <View style={s.container}>
      <View style={s.header}>
        <View style={s.headerRow}>
          <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
            <Feather name="arrow-left" size={20} color={colors.foreground} />
          </TouchableOpacity>
          <Text style={s.headerTitle}>Customer Ledger</Text>
        </View>
        <View style={s.profileCard}>
          <View style={s.avatar}>
            <Text style={s.avatarText}>
              {customer.name.charAt(0).toUpperCase()}
            </Text>
          </View>
          <View style={s.profileInfo}>
            <Text style={s.profileName}>{customer.name}</Text>
            {customer.phone ? (
              <Text style={s.profilePhone}>{customer.phone}</Text>
            ) : null}
          </View>
          <View
            style={[
              s.balanceChip,
              {
                backgroundColor: isPositiveBalance
                  ? colors.warningLight
                  : colors.successLight,
              },
            ]}
          >
            <Text
              style={[
                s.balanceLabel,
                {
                  color: isPositiveBalance ? colors.warning : colors.success,
                },
              ]}
            >
              {isPositiveBalance ? "Owes" : "Clear"}
            </Text>
            <Text
              style={[
                s.balanceAmount,
                {
                  color: isPositiveBalance ? colors.warning : colors.success,
                },
              ]}
            >
              ₹{Math.abs(totalBalance).toFixed(0)}
            </Text>
          </View>
        </View>
      </View>

      <View style={s.actionRow}>
        {customer.phone ? (
          <>
            <TouchableOpacity style={s.actionBtn} onPress={handleCall}>
              <Feather name="phone" size={16} color={colors.foreground} />
              <Text style={s.actionText}>Call</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[s.actionBtn, s.waBtn]} onPress={handleWhatsApp}>
              <MaterialCommunityIcons name="whatsapp" size={16} color="#25D366" />
              <Text style={[s.actionText, { color: "#25D366" }]}>WhatsApp</Text>
            </TouchableOpacity>
          </>
        ) : null}
        <TouchableOpacity
          style={[s.actionBtn, s.creditBtn]}
          onPress={() => { setTxnType("credit"); setShowAdd(true); }}
        >
          <Feather name="plus" size={16} color={colors.warning} />
          <Text style={[s.actionText, { color: colors.warning }]}>Credit</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[s.actionBtn, s.payBtn]}
          onPress={() => { setTxnType("payment"); setShowAdd(true); }}
        >
          <Feather name="check" size={16} color={colors.success} />
          <Text style={[s.actionText, { color: colors.success }]}>Payment</Text>
        </TouchableOpacity>
      </View>

      <Text style={s.sectionTitle}>Transaction History</Text>

      <FlatList
        data={transactions}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{
          paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 20,
        }}
        ListEmptyComponent={
          <View style={s.emptyContainer}>
            <View style={s.emptyIcon}>
              <Feather name="clock" size={24} color={colors.mutedForeground} />
            </View>
            <Text style={s.emptyText}>{t("no_transactions")}</Text>
          </View>
        }
        renderItem={({ item: txn }) => {
          const isNeg = txn.amount < 0;
          const isPayment = txn.type === "payment" || isNeg;
          return (
            <View style={s.txnItem}>
              <View
                style={[
                  s.txnIcon,
                  {
                    backgroundColor: isPayment
                      ? colors.successLight
                      : colors.warningLight,
                  },
                ]}
              >
                <Feather
                  name={isPayment ? "arrow-down-left" : "arrow-up-right"}
                  size={18}
                  color={isPayment ? colors.success : colors.warning}
                />
              </View>
              <View style={s.txnInfo}>
                <Text style={s.txnType}>
                  {txn.type === "sale" ? "Sale" : txn.type === "payment" ? "Payment" : "Credit"}
                </Text>
                {txn.note ? <Text style={s.txnNote}>{txn.note}</Text> : null}
                <Text style={s.txnDate}>
                  {new Date(txn.date).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </Text>
              </View>
              <Text
                style={[
                  s.txnAmount,
                  { color: isNeg ? colors.success : colors.warning },
                ]}
              >
                {isNeg ? "-" : "+"}₹{Math.abs(txn.amount).toFixed(2)}
              </Text>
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
              <Text style={s.modalTitle}>
                {txnType === "credit" ? "Add Credit" : "Record Payment"}
              </Text>
              <TouchableOpacity
                style={s.closeBtn}
                onPress={() => setShowAdd(false)}
              >
                <Feather name="x" size={18} color={colors.foreground} />
              </TouchableOpacity>
            </View>
            <View style={s.formContent}>
              <View style={s.typeRow}>
                <TouchableOpacity
                  style={[
                    s.typeBtn,
                    txnType === "credit" && s.typeBtnCredit,
                  ]}
                  onPress={() => setTxnType("credit")}
                >
                  <Text
                    style={[
                      s.typeBtnText,
                      txnType === "credit" && { color: colors.warning },
                    ]}
                  >
                    Add Credit
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    s.typeBtn,
                    txnType === "payment" && s.typeBtnPayment,
                  ]}
                  onPress={() => setTxnType("payment")}
                >
                  <Text
                    style={[
                      s.typeBtnText,
                      txnType === "payment" && { color: colors.success },
                    ]}
                  >
                    Record Payment
                  </Text>
                </TouchableOpacity>
              </View>
              <Text style={s.inputLabel}>Amount (₹)</Text>
              <TextInput
                style={s.input}
                value={amount}
                onChangeText={setAmount}
                keyboardType="numeric"
                placeholder="0.00"
                placeholderTextColor={colors.mutedForeground}
                autoFocus
              />
              <Text style={s.inputLabel}>Note (optional)</Text>
              <TextInput
                style={s.input}
                value={note}
                onChangeText={setNote}
                placeholder="Add a note..."
                placeholderTextColor={colors.mutedForeground}
              />
            </View>
            <TouchableOpacity
              style={[
                s.saveBtn,
                !amount.trim() && { opacity: 0.5 },
                {
                  backgroundColor:
                    txnType === "payment" ? colors.success : colors.primary,
                  marginTop: 20,
                },
              ]}
              onPress={handleAdd}
              disabled={saving || !amount.trim()}
            >
              <Text style={s.saveBtnText}>
                {saving
                  ? "Saving..."
                  : txnType === "payment"
                  ? "Record Payment"
                  : "Add Credit"}
              </Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
