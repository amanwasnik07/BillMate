import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

export interface ErrorFallbackProps {
  error: Error;
  resetError: () => void;
}

export function ErrorFallback({ error, resetError }: ErrorFallbackProps) {
  return (
    <View style={s.container}>
      <Text style={s.emoji}>⚠️</Text>
      <Text style={s.title}>Something went wrong</Text>
      <Text style={s.message}>
        {__DEV__ ? error?.message : "The app ran into a problem. Please try again."}
      </Text>
      <TouchableOpacity style={s.btn} onPress={resetError}>
        <Text style={s.btnText}>Try Again</Text>
      </TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 32,
    backgroundColor: "#F8FAFC",
  },
  emoji: { fontSize: 48, marginBottom: 16 },
  title: { fontSize: 20, fontWeight: "700", color: "#1E293B", marginBottom: 8 },
  message: {
    fontSize: 14,
    color: "#64748B",
    textAlign: "center",
    marginBottom: 32,
    lineHeight: 22,
  },
  btn: {
    backgroundColor: "#3B82F6",
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 12,
  },
  btnText: { color: "#fff", fontSize: 16, fontWeight: "600" },
});
