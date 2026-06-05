import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  Alert,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAppLock } from "@/contexts/AppLockContext";
import { useColors } from "@/hooks/useColors";

export default function AppLockScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { verifyPin, unlockApp } = useAppLock();
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [attempts, setAttempts] = useState(0);

  const handlePinPress = (digit: string) => {
    if (pin.length < 8) {
      const newPin = pin + digit;
      setPin(newPin);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const handleBackspace = () => {
    setPin(pin.slice(0, -1));
    setError("");
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleSubmit = async () => {
    if (pin.length < 4) {
      setError("PIN must be at least 4 digits");
      return;
    }

    try {
      const isValid = await verifyPin(pin);
      if (isValid) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setPin("");
        setError("");
        setAttempts(0);
        unlockApp();
      } else {
        const newAttempts = attempts + 1;
        setAttempts(newAttempts);
        setError("Incorrect PIN");
        setPin("");
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);

        if (newAttempts >= 5) {
          Alert.alert(
            "Too Many Attempts",
            "Please try again later.",
            [{ text: "OK" }]
          );
          setAttempts(0);
        }
      }
    } catch (e) {
      setError("Error verifying PIN");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  const s = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
      paddingTop: Platform.OS === "web" ? 67 : insets.top,
      paddingBottom: Platform.OS === "web" ? 34 : insets.bottom,
    },
    content: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      paddingHorizontal: 20,
    },
    header: {
      alignItems: "center",
      marginBottom: 40,
    },
    icon: {
      width: 64,
      height: 64,
      borderRadius: 32,
      backgroundColor: colors.primaryLight,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 16,
    },
    title: {
      fontSize: 24,
      fontWeight: "700",
      color: colors.foreground,
      fontFamily: "Inter_700Bold",
      marginBottom: 8,
    },
    subtitle: {
      fontSize: 14,
      color: colors.mutedForeground,
      fontFamily: "Inter_400Regular",
    },
    pinDisplay: {
      flexDirection: "row",
      justifyContent: "center",
      gap: 12,
      marginBottom: 32,
    },
    pinDot: {
      width: 16,
      height: 16,
      borderRadius: 8,
      backgroundColor: colors.border,
    },
    pinDotFilled: {
      backgroundColor: colors.primary,
    },
    keypad: {
      width: "100%",
      maxWidth: 280,
    },
    row: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginBottom: 12,
    },
    key: {
      width: "31%",
      aspectRatio: 1,
      borderRadius: 16,
      backgroundColor: colors.card,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: colors.border,
    },
    keyText: {
      fontSize: 24,
      fontWeight: "600",
      color: colors.foreground,
      fontFamily: "Inter_600SemiBold",
    },
    backspaceKey: {
      width: "31%",
      aspectRatio: 1,
    },
    submitBtn: {
      width: "100%",
      height: 52,
      borderRadius: 14,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
      marginTop: 20,
    },
    submitBtnText: {
      fontSize: 16,
      fontWeight: "700",
      color: colors.primaryForeground,
      fontFamily: "Inter_700Bold",
    },
    error: {
      color: colors.destructive,
      fontSize: 14,
      fontFamily: "Inter_500Medium",
      marginBottom: 16,
      textAlign: "center",
    },
    attempts: {
      color: colors.mutedForeground,
      fontSize: 12,
      fontFamily: "Inter_400Regular",
      marginTop: 16,
    },
  });

  return (
    <View style={s.container}>
      <View style={s.content}>
        <View style={s.header}>
          <View style={s.icon}>
            <Feather name="lock" size={32} color={colors.primary} />
          </View>
          <Text style={s.title}>App Locked</Text>
          <Text style={s.subtitle}>Enter your PIN to unlock</Text>
        </View>

        <View style={s.pinDisplay}>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <View
              key={i}
              style={[s.pinDot, i < pin.length && s.pinDotFilled]}
            />
          ))}
        </View>

        {error && <Text style={s.error}>{error}</Text>}

        <View style={s.keypad}>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num, idx) => {
            if (idx % 3 === 0) {
              return (
                <View key={`row-${idx}`} style={s.row}>
                  {[num, num + 1, num + 2].map((n) => (
                    <TouchableOpacity
                      key={n}
                      style={s.key}
                      onPress={() => handlePinPress(n.toString())}
                    >
                      <Text style={s.keyText}>{n}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              );
            }
            return null;
          })}

          <View style={s.row}>
            <TouchableOpacity
              style={s.key}
              onPress={() => handlePinPress("0")}
            >
              <Text style={s.keyText}>0</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[s.key, s.backspaceKey]}
              onPress={handleBackspace}
            >
              <Feather name="delete" size={20} color={colors.foreground} />
            </TouchableOpacity>
            <View style={[s.key, { backgroundColor: "transparent", borderColor: "transparent" }]} />
          </View>
        </View>

        <TouchableOpacity style={s.submitBtn} onPress={handleSubmit}>
          <Text style={s.submitBtnText}>Unlock</Text>
        </TouchableOpacity>

        {attempts > 0 && (
          <Text style={s.attempts}>Attempts: {attempts}/5</Text>
        )}
      </View>
    </View>
  );
}
