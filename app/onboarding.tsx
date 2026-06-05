import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  KeyboardAvoidingView,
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
import { BUSINESS_CATEGORIES, LANGUAGES } from "@/lib/translations";
import { useColors } from "@/hooks/useColors";

const STEPS = ["language", "business", "profile"] as const;

export default function OnboardingScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { settings, updateSettings, completeSetup } = useApp();
  const [step, setStep] = useState(0);
  const [lang, setLang] = useState("en");
  const [category, setCategory] = useState("General Store");
  const [shopName, setShopName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);

  const progress = (step + 1) / STEPS.length;

  const handleNext = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (step < STEPS.length - 1) {
      setStep((s) => s + 1);
    } else {
      if (!shopName.trim()) return;
      setLoading(true);
      await updateSettings({
        language: lang,
        category,
        shopName: shopName.trim(),
        ownerName: ownerName.trim(),
        phone: phone.trim(),
      });
      await completeSetup();
      router.replace("/");
    }
  };

  const handleBack = () => {
    if (step > 0) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setStep((s) => s - 1);
    }
  };

  const s = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      paddingTop: insets.top + 16,
      paddingHorizontal: 24,
      paddingBottom: 16,
    },
    backBtn: {
      width: 40,
      height: 40,
      borderRadius: 12,
      backgroundColor: colors.muted,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 20,
    },
    progressBar: {
      height: 4,
      backgroundColor: colors.border,
      borderRadius: 2,
      overflow: "hidden",
    },
    progressFill: {
      height: "100%",
      backgroundColor: colors.primary,
      borderRadius: 2,
      width: `${progress * 100}%`,
    },
    content: {
      flex: 1,
      paddingHorizontal: 24,
      paddingTop: 24,
    },
    title: {
      fontSize: 26,
      fontWeight: "700",
      color: colors.foreground,
      marginBottom: 8,
      fontFamily: "Inter_700Bold",
    },
    subtitle: {
      fontSize: 15,
      color: colors.mutedForeground,
      marginBottom: 28,
      lineHeight: 22,
      fontFamily: "Inter_400Regular",
    },
    langGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 10,
    },
    langItem: {
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderRadius: 12,
      borderWidth: 1.5,
      borderColor: colors.border,
      backgroundColor: colors.card,
      alignItems: "center",
      minWidth: "28%",
    },
    langItemActive: {
      borderColor: colors.primary,
      backgroundColor: colors.primaryLight,
    },
    langNative: {
      fontSize: 16,
      fontWeight: "600",
      color: colors.foreground,
      fontFamily: "Inter_600SemiBold",
    },
    langNativeActive: {
      color: colors.primary,
    },
    langLabel: {
      fontSize: 11,
      color: colors.mutedForeground,
      marginTop: 2,
      fontFamily: "Inter_400Regular",
    },
    catGrid: {
      gap: 10,
    },
    catItem: {
      paddingHorizontal: 16,
      paddingVertical: 14,
      borderRadius: 14,
      borderWidth: 1.5,
      borderColor: colors.border,
      backgroundColor: colors.card,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    catItemActive: {
      borderColor: colors.primary,
      backgroundColor: colors.primaryLight,
    },
    catText: {
      fontSize: 15,
      fontWeight: "500",
      color: colors.foreground,
      fontFamily: "Inter_500Medium",
    },
    catTextActive: {
      color: colors.primary,
    },
    inputGroup: {
      marginBottom: 16,
    },
    label: {
      fontSize: 13,
      fontWeight: "600",
      color: colors.mutedForeground,
      marginBottom: 8,
      fontFamily: "Inter_600SemiBold",
      textTransform: "uppercase",
      letterSpacing: 0.5,
    },
    input: {
      height: 52,
      borderWidth: 1.5,
      borderColor: colors.border,
      borderRadius: 14,
      paddingHorizontal: 16,
      fontSize: 16,
      color: colors.foreground,
      backgroundColor: colors.card,
      fontFamily: "Inter_400Regular",
    },
    footer: {
      paddingHorizontal: 24,
      paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 16,
      paddingTop: 16,
    },
    btn: {
      height: 56,
      borderRadius: 16,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
      flexDirection: "row",
      gap: 8,
    },
    btnDisabled: {
      opacity: 0.5,
    },
    btnText: {
      fontSize: 17,
      fontWeight: "700",
      color: colors.primaryForeground,
      fontFamily: "Inter_700Bold",
    },
    stepIndicator: {
      flexDirection: "row",
      gap: 6,
      justifyContent: "center",
      marginBottom: 12,
    },
    dot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: colors.border,
    },
    dotActive: {
      backgroundColor: colors.primary,
      width: 20,
    },
  });

  const isDisabled =
    step === 2 && !shopName.trim();

  return (
    <View style={s.container}>
      <View style={s.header}>
        {step > 0 && (
          <TouchableOpacity style={s.backBtn} onPress={handleBack}>
            <Feather name="arrow-left" size={20} color={colors.foreground} />
          </TouchableOpacity>
        )}
        <View style={s.progressBar}>
          <View style={s.progressFill} />
        </View>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          style={s.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {step === 0 && (
            <>
              <Text style={s.title}>Select Language</Text>
              <Text style={s.subtitle}>Choose your preferred language</Text>
              <View style={s.langGrid}>
                {LANGUAGES.map((l) => (
                  <TouchableOpacity
                    key={l.id}
                    style={[s.langItem, lang === l.id && s.langItemActive]}
                    onPress={() => {
                      setLang(l.id);
                      Haptics.selectionAsync();
                    }}
                  >
                    <Text
                      style={[
                        s.langNative,
                        lang === l.id && s.langNativeActive,
                      ]}
                    >
                      {l.native}
                    </Text>
                    <Text style={s.langLabel}>{l.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <View style={{ height: 100 }} />
            </>
          )}

          {step === 1 && (
            <>
              <Text style={s.title}>Business Type</Text>
              <Text style={s.subtitle}>Select your business category</Text>
              <View style={s.catGrid}>
                {BUSINESS_CATEGORIES.map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    style={[
                      s.catItem,
                      category === cat && s.catItemActive,
                    ]}
                    onPress={() => {
                      setCategory(cat);
                      Haptics.selectionAsync();
                    }}
                  >
                    <Text
                      style={[
                        s.catText,
                        category === cat && s.catTextActive,
                      ]}
                    >
                      {cat}
                    </Text>
                    {category === cat && (
                      <Feather
                        name="check-circle"
                        size={20}
                        color={colors.primary}
                      />
                    )}
                  </TouchableOpacity>
                ))}
              </View>
              <View style={{ height: 100 }} />
            </>
          )}

          {step === 2 && (
            <>
              <Text style={s.title}>Business Profile</Text>
              <Text style={s.subtitle}>
                Set up your shop details to get started
              </Text>
              <View style={s.inputGroup}>
                <Text style={s.label}>Shop Name *</Text>
                <TextInput
                  style={s.input}
                  value={shopName}
                  onChangeText={setShopName}
                  placeholder="e.g. Sharma General Store"
                  placeholderTextColor={colors.mutedForeground}
                  autoFocus
                />
              </View>
              <View style={s.inputGroup}>
                <Text style={s.label}>Owner Name</Text>
                <TextInput
                  style={s.input}
                  value={ownerName}
                  onChangeText={setOwnerName}
                  placeholder="Your name"
                  placeholderTextColor={colors.mutedForeground}
                />
              </View>
              <View style={s.inputGroup}>
                <Text style={s.label}>Phone Number</Text>
                <TextInput
                  style={s.input}
                  value={phone}
                  onChangeText={setPhone}
                  placeholder="10-digit mobile number"
                  placeholderTextColor={colors.mutedForeground}
                  keyboardType="phone-pad"
                />
              </View>
              <View style={{ height: 100 }} />
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      <View style={s.footer}>
        <View style={s.stepIndicator}>
          {STEPS.map((_, i) => (
            <View
              key={i}
              style={[s.dot, i === step && s.dotActive]}
            />
          ))}
        </View>
        <TouchableOpacity
          style={[s.btn, isDisabled && s.btnDisabled]}
          onPress={handleNext}
          disabled={isDisabled || loading}
        >
          <Text style={s.btnText}>
            {step < STEPS.length - 1
              ? "Continue"
              : loading
              ? "Setting up..."
              : "Finish Setup"}
          </Text>
          {!loading && (
            <Feather
              name={step < STEPS.length - 1 ? "arrow-right" : "check"}
              size={20}
              color={colors.primaryForeground}
            />
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}
