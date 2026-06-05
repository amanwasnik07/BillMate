import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  Alert,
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
import { useAppLock } from "@/contexts/AppLockContext";
import { useColors } from "@/hooks/useColors";

interface PinSettingsModalProps {
  visible: boolean;
  onClose: () => void;
}

export function PinSettingsModal({ visible, onClose }: PinSettingsModalProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { isPinSet, setPin, removePin, verifyPin } = useAppLock();
  const [step, setStep] = useState<"verify" | "new" | "confirm">("verify");
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleClose = () => {
    setPin("");
    setConfirmPin("");
    setError("");
    setStep("verify");
    onClose();
  };

  const handleSetPin = async () => {
    if (pin.length < 4 || pin.length > 8) {
      setError("PIN must be between 4 and 8 digits");
      return;
    }

    if (!/^\d+$/.test(pin)) {
      setError("PIN must contain only digits");
      return;
    }

    if (pin !== confirmPin) {
      setError("PINs do not match");
      return;
    }

    setLoading(true);
    try {
      await setPin(pin);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("Success", "PIN has been set successfully");
      handleClose();
    } catch (e) {
      setError((e as Error).message);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyAndRemove = async () => {
    setLoading(true);
    try {
      const isValid = await verifyPin(pin);
      if (!isValid) {
        setError("Incorrect PIN");
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        return;
      }

      Alert.alert(
        "Remove PIN Lock?",
        "Are you sure you want to remove the PIN lock? Your app will no longer be protected.",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Remove",
            style: "destructive",
            onPress: async () => {
              try {
                await removePin();
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                Alert.alert("Success", "PIN lock has been removed");
                handleClose();
              } catch (e) {
                setError((e as Error).message);
              }
            },
          },
        ]
      );
    } catch (e) {
      setError("Error verifying PIN");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setLoading(false);
    }
  };

  const s = StyleSheet.create({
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
    button: {
      height: 52,
      borderRadius: 14,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
      marginHorizontal: 20,
      marginTop: 20,
    },
    buttonText: {
      fontSize: 16,
      fontWeight: "700",
      color: colors.primaryForeground,
      fontFamily: "Inter_700Bold",
    },
    destructiveButton: {
      backgroundColor: colors.destructive,
    },
    error: {
      color: colors.destructive,
      fontSize: 13,
      fontFamily: "Inter_400Regular",
      marginTop: 8,
    },
    info: {
      fontSize: 13,
      color: colors.mutedForeground,
      fontFamily: "Inter_400Regular",
      marginTop: 8,
      lineHeight: 20,
    },
  });

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        style={s.modalOverlay}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={s.modalContent}>
          <View style={s.modalHandle} />
          <View style={s.modalHeader}>
            <Text style={s.modalTitle}>
              {isPinSet ? "Manage PIN Lock" : "Set PIN Lock"}
            </Text>
            <TouchableOpacity style={s.closeBtn} onPress={handleClose}>
              <Feather name="x" size={18} color={colors.foreground} />
            </TouchableOpacity>
          </View>

          <ScrollView style={s.formContent} keyboardShouldPersistTaps="handled">
            {isPinSet && step === "verify" && (
              <>
                <Text style={s.inputLabel}>Current PIN</Text>
                <TextInput
                  style={s.input}
                  value={pin}
                  onChangeText={(text) => {
                    setPin(text);
                    setError("");
                  }}
                  placeholder="Enter your current PIN"
                  placeholderTextColor={colors.mutedForeground}
                  keyboardType="number-pad"
                  secureTextEntry
                  editable={!loading}
                />
                {error && <Text style={s.error}>{error}</Text>}
                <Text style={s.info}>
                  Enter your current PIN to remove the PIN lock.
                </Text>
                <TouchableOpacity
                  style={[s.button, s.destructiveButton]}
                  onPress={handleVerifyAndRemove}
                  disabled={loading}
                >
                  <Text style={s.buttonText}>
                    {loading ? "Verifying..." : "Remove PIN Lock"}
                  </Text>
                </TouchableOpacity>
              </>
            )}

            {!isPinSet && step === "new" && (
              <>
                <Text style={s.inputLabel}>New PIN</Text>
                <TextInput
                  style={s.input}
                  value={pin}
                  onChangeText={(text) => {
                    setPin(text);
                    setError("");
                  }}
                  placeholder="4-8 digits"
                  placeholderTextColor={colors.mutedForeground}
                  keyboardType="number-pad"
                  secureTextEntry
                  editable={!loading}
                />
                <Text style={s.inputLabel}>Confirm PIN</Text>
                <TextInput
                  style={s.input}
                  value={confirmPin}
                  onChangeText={(text) => {
                    setConfirmPin(text);
                    setError("");
                  }}
                  placeholder="Confirm PIN"
                  placeholderTextColor={colors.mutedForeground}
                  keyboardType="number-pad"
                  secureTextEntry
                  editable={!loading}
                />
                {error && <Text style={s.error}>{error}</Text>}
                <Text style={s.info}>
                  PIN must be 4-8 digits. This will lock your app on startup.
                </Text>
                <TouchableOpacity
                  style={s.button}
                  onPress={handleSetPin}
                  disabled={loading}
                >
                  <Text style={s.buttonText}>
                    {loading ? "Setting PIN..." : "Set PIN Lock"}
                  </Text>
                </TouchableOpacity>
              </>
            )}

            {!isPinSet && step === "verify" && (
              <>
                <TouchableOpacity
                  style={s.button}
                  onPress={() => setStep("new")}
                >
                  <Text style={s.buttonText}>Set PIN Lock</Text>
                </TouchableOpacity>
              </>
            )}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
