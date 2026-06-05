import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useApp } from "@/contexts/AppContext";
import { useColors } from "@/hooks/useColors";
import { getT, LANGUAGES, BUSINESS_CATEGORIES } from "@/lib/translations";

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { settings, updateSettings } = useApp();
  const t = getT(settings.language || "en");

  const [activeModal, setActiveModal] = useState<
    | "profile"
    | "shop"
    | "gst"
    | "upi"
    | "language"
    | null
  >(null);

  const [shopName, setShopName] = useState(settings.shopName);
  const [ownerName, setOwnerName] = useState(settings.ownerName);
  const [phone, setPhone] = useState(settings.phone);
  const [address, setAddress] = useState(settings.address);
  const [category, setCategory] = useState(settings.category);
  const [gstEnabled, setGstEnabled] = useState(settings.gstEnabled);
  const [gstin, setGstin] = useState(settings.gstin);
  const [upiId, setUpiId] = useState(settings.upiId);
  const [paymentName, setPaymentName] = useState(settings.paymentName);
  const [language, setLanguage] = useState(settings.language);
  const [saving, setSaving] = useState(false);

  const handleSave = async (updates: Partial<typeof settings>) => {
    setSaving(true);
    try {
      await updateSettings(updates);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setActiveModal(null);
    } finally {
      setSaving(false);
    }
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
      flexDirection: "row",
      alignItems: "center",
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
    },
    shopCard: {
      margin: 20,
      padding: 16,
      backgroundColor: colors.primary,
      borderRadius: 16,
      flexDirection: "row",
      alignItems: "center",
      gap: 14,
    },
    shopAvatar: {
      width: 52,
      height: 52,
      borderRadius: 16,
      backgroundColor: "rgba(255,255,255,0.2)",
      alignItems: "center",
      justifyContent: "center",
    },
    shopAvatarText: {
      fontSize: 22,
      fontWeight: "700",
      color: "#FFFFFF",
      fontFamily: "Inter_700Bold",
    },
    shopInfo: { flex: 1 },
    shopName: {
      fontSize: 18,
      fontWeight: "700",
      color: "#FFFFFF",
      fontFamily: "Inter_700Bold",
    },
    shopCategory: {
      fontSize: 13,
      color: "rgba(255,255,255,0.75)",
      fontFamily: "Inter_400Regular",
      marginTop: 2,
    },
    editBtn: {
      width: 36,
      height: 36,
      borderRadius: 10,
      backgroundColor: "rgba(255,255,255,0.2)",
      alignItems: "center",
      justifyContent: "center",
    },
    sectionTitle: {
      fontSize: 12,
      fontWeight: "700",
      color: colors.mutedForeground,
      fontFamily: "Inter_700Bold",
      textTransform: "uppercase",
      letterSpacing: 1,
      paddingHorizontal: 20,
      paddingVertical: 8,
    },
    item: {
      backgroundColor: colors.card,
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 20,
      paddingVertical: 16,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    itemIcon: {
      width: 36,
      height: 36,
      borderRadius: 10,
      backgroundColor: colors.muted,
      alignItems: "center",
      justifyContent: "center",
      marginRight: 14,
    },
    itemContent: { flex: 1 },
    itemTitle: {
      fontSize: 15,
      fontWeight: "500",
      color: colors.foreground,
      fontFamily: "Inter_500Medium",
    },
    itemValue: {
      fontSize: 13,
      color: colors.mutedForeground,
      fontFamily: "Inter_400Regular",
      marginTop: 2,
    },
    sectionGroup: {
      marginHorizontal: 20,
      borderRadius: 14,
      overflow: "hidden",
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: 16,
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
    chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 4 },
    chip: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 20,
      borderWidth: 1.5,
      borderColor: colors.border,
      backgroundColor: colors.card,
    },
    chipActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
    chipText: { fontSize: 13, color: colors.mutedForeground, fontFamily: "Inter_500Medium" },
    chipTextActive: { color: colors.primary },
    switchRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingVertical: 4,
      marginTop: 16,
    },
    switchLabel: {
      fontSize: 15,
      color: colors.foreground,
      fontFamily: "Inter_500Medium",
    },
    langItem: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 14,
      paddingHorizontal: 20,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    langItemActive: { backgroundColor: colors.primaryLight },
    langNative: { fontSize: 16, fontWeight: "600", color: colors.foreground, fontFamily: "Inter_600SemiBold", flex: 1 },
    langEnglish: { fontSize: 13, color: colors.mutedForeground, fontFamily: "Inter_400Regular" },
  });

  return (
    <View style={s.container}>
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <Feather name="arrow-left" size={20} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={s.headerTitle}>{t("settings")}</Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 20, paddingTop: 8 }}
      >
        {/* Shop Card */}
        <TouchableOpacity
          style={s.shopCard}
          onPress={() => setActiveModal("shop")}
        >
          <View style={s.shopAvatar}>
            <Text style={s.shopAvatarText}>
              {(settings.shopName || "S").charAt(0).toUpperCase()}
            </Text>
          </View>
          <View style={s.shopInfo}>
            <Text style={s.shopName}>{settings.shopName || "My Shop"}</Text>
            <Text style={s.shopCategory}>{settings.category}</Text>
            {settings.ownerName ? (
              <Text style={s.shopCategory}>Owner: {settings.ownerName}</Text>
            ) : null}
          </View>
          <View style={s.editBtn}>
            <Feather name="edit-2" size={16} color="#FFFFFF" />
          </View>
        </TouchableOpacity>

        <Text style={s.sectionTitle}>Business Settings</Text>
        <View style={s.sectionGroup}>
          <TouchableOpacity style={s.item} onPress={() => setActiveModal("gst")}>
            <View style={[s.itemIcon, { backgroundColor: "#EEF2FF" }]}>
              <Feather name="percent" size={16} color={colors.primary} />
            </View>
            <View style={s.itemContent}>
              <Text style={s.itemTitle}>GST Settings</Text>
              <Text style={s.itemValue}>
                {settings.gstEnabled
                  ? `GSTIN: ${settings.gstin || "Not set"}`
                  : "GST disabled"}
              </Text>
            </View>
            <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
          </TouchableOpacity>
          <TouchableOpacity style={s.item} onPress={() => setActiveModal("upi")}>
            <View style={[s.itemIcon, { backgroundColor: "#F0FDF4" }]}>
              <Feather name="credit-card" size={16} color={colors.success} />
            </View>
            <View style={s.itemContent}>
              <Text style={s.itemTitle}>UPI / Payment</Text>
              <Text style={s.itemValue}>
                {settings.upiId || "Not configured"}
              </Text>
            </View>
            <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
          </TouchableOpacity>
        </View>

        <Text style={s.sectionTitle}>App Settings</Text>
        <View style={s.sectionGroup}>
          <TouchableOpacity style={s.item} onPress={() => setActiveModal("language")}>
            <View style={[s.itemIcon, { backgroundColor: "#FFF7ED" }]}>
              <Feather name="globe" size={16} color={colors.warning} />
            </View>
            <View style={s.itemContent}>
              <Text style={s.itemTitle}>Language</Text>
              <Text style={s.itemValue}>
                {LANGUAGES.find((l) => l.id === settings.language)?.native ||
                  "English"}
              </Text>
            </View>
            <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
          </TouchableOpacity>
        </View>

        <Text style={s.sectionTitle}>About</Text>
        <View style={s.sectionGroup}>
          <View style={s.item}>
            <View style={[s.itemIcon, { backgroundColor: colors.primaryLight }]}>
              <Feather name="info" size={16} color={colors.primary} />
            </View>
            <View style={s.itemContent}>
              <Text style={s.itemTitle}>BillMate</Text>
              <Text style={s.itemValue}>Version 1.0.0</Text>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Shop Profile Modal */}
      <Modal
        visible={activeModal === "shop"}
        animationType="slide"
        transparent
        onRequestClose={() => setActiveModal(null)}
      >
        <KeyboardAvoidingView
          style={s.modalOverlay}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <View style={s.modalContent}>
            <View style={s.modalHandle} />
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>Edit Shop Profile</Text>
              <TouchableOpacity style={s.closeBtn} onPress={() => setActiveModal(null)}>
                <Feather name="x" size={18} color={colors.foreground} />
              </TouchableOpacity>
            </View>
            <ScrollView style={s.formContent} keyboardShouldPersistTaps="handled">
              <Text style={s.inputLabel}>Shop Name</Text>
              <TextInput
                style={s.input}
                value={shopName}
                onChangeText={setShopName}
                placeholder="Shop name"
                placeholderTextColor={colors.mutedForeground}
              />
              <Text style={s.inputLabel}>Owner Name</Text>
              <TextInput
                style={s.input}
                value={ownerName}
                onChangeText={setOwnerName}
                placeholder="Your name"
                placeholderTextColor={colors.mutedForeground}
              />
              <Text style={s.inputLabel}>Phone</Text>
              <TextInput
                style={s.input}
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                placeholder="Phone number"
                placeholderTextColor={colors.mutedForeground}
              />
              <Text style={s.inputLabel}>Address</Text>
              <TextInput
                style={s.input}
                value={address}
                onChangeText={setAddress}
                placeholder="Shop address"
                placeholderTextColor={colors.mutedForeground}
              />
              <Text style={s.inputLabel}>Business Category</Text>
              <View style={s.chipRow}>
                {BUSINESS_CATEGORIES.map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    style={[s.chip, category === cat && s.chipActive]}
                    onPress={() => setCategory(cat)}
                  >
                    <Text style={[s.chipText, category === cat && s.chipTextActive]}>
                      {cat}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <View style={{ height: 16 }} />
            </ScrollView>
            <TouchableOpacity
              style={s.saveBtn}
              onPress={() =>
                handleSave({ shopName, ownerName, phone, address, category })
              }
              disabled={saving}
            >
              <Text style={s.saveBtnText}>
                {saving ? "Saving..." : "Save Changes"}
              </Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* GST Modal */}
      <Modal
        visible={activeModal === "gst"}
        animationType="slide"
        transparent
        onRequestClose={() => setActiveModal(null)}
      >
        <KeyboardAvoidingView
          style={s.modalOverlay}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <View style={s.modalContent}>
            <View style={s.modalHandle} />
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>GST Settings</Text>
              <TouchableOpacity style={s.closeBtn} onPress={() => setActiveModal(null)}>
                <Feather name="x" size={18} color={colors.foreground} />
              </TouchableOpacity>
            </View>
            <View style={s.formContent}>
              <View style={s.switchRow}>
                <Text style={s.switchLabel}>Enable GST</Text>
                <Switch
                  value={gstEnabled}
                  onValueChange={setGstEnabled}
                  trackColor={{ false: colors.border, true: colors.primary }}
                  thumbColor={colors.card}
                />
              </View>
              {gstEnabled && (
                <>
                  <Text style={s.inputLabel}>GSTIN</Text>
                  <TextInput
                    style={s.input}
                    value={gstin}
                    onChangeText={setGstin}
                    placeholder="15-digit GSTIN"
                    placeholderTextColor={colors.mutedForeground}
                    autoCapitalize="characters"
                    maxLength={15}
                  />
                </>
              )}
            </View>
            <TouchableOpacity
              style={[s.saveBtn, { marginTop: 24 }]}
              onPress={() => handleSave({ gstEnabled, gstin })}
              disabled={saving}
            >
              <Text style={s.saveBtnText}>
                {saving ? "Saving..." : "Save Changes"}
              </Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* UPI Modal */}
      <Modal
        visible={activeModal === "upi"}
        animationType="slide"
        transparent
        onRequestClose={() => setActiveModal(null)}
      >
        <KeyboardAvoidingView
          style={s.modalOverlay}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <View style={s.modalContent}>
            <View style={s.modalHandle} />
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>UPI / Payment Settings</Text>
              <TouchableOpacity style={s.closeBtn} onPress={() => setActiveModal(null)}>
                <Feather name="x" size={18} color={colors.foreground} />
              </TouchableOpacity>
            </View>
            <View style={s.formContent}>
              <Text style={s.inputLabel}>UPI ID</Text>
              <TextInput
                style={s.input}
                value={upiId}
                onChangeText={setUpiId}
                placeholder="yourname@upi"
                placeholderTextColor={colors.mutedForeground}
                autoCapitalize="none"
              />
              <Text style={s.inputLabel}>Payment Name</Text>
              <TextInput
                style={s.input}
                value={paymentName}
                onChangeText={setPaymentName}
                placeholder="Name shown on UPI"
                placeholderTextColor={colors.mutedForeground}
              />
            </View>
            <TouchableOpacity
              style={[s.saveBtn, { marginTop: 24 }]}
              onPress={() => handleSave({ upiId, paymentName })}
              disabled={saving}
            >
              <Text style={s.saveBtnText}>
                {saving ? "Saving..." : "Save Changes"}
              </Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Language Modal */}
      <Modal
        visible={activeModal === "language"}
        animationType="slide"
        transparent
        onRequestClose={() => setActiveModal(null)}
      >
        <View style={s.modalOverlay}>
          <View style={s.modalContent}>
            <View style={s.modalHandle} />
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>Select Language</Text>
              <TouchableOpacity style={s.closeBtn} onPress={() => setActiveModal(null)}>
                <Feather name="x" size={18} color={colors.foreground} />
              </TouchableOpacity>
            </View>
            <ScrollView>
              {LANGUAGES.map((lang) => (
                <TouchableOpacity
                  key={lang.id}
                  style={[s.langItem, language === lang.id && s.langItemActive]}
                  onPress={async () => {
                    setLanguage(lang.id);
                    await handleSave({ language: lang.id });
                  }}
                >
                  <Text style={s.langNative}>{lang.native}</Text>
                  <Text style={s.langEnglish}>{lang.label}</Text>
                  {language === lang.id && (
                    <Feather name="check" size={18} color={colors.primary} />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}
