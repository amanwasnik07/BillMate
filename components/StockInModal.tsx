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
import { useApp } from "@/contexts/AppContext";
import { useStockHistory } from "@/contexts/StockHistoryContext";
import { useColors } from "@/hooks/useColors";

interface StockInModalProps {
  visible: boolean;
  productId?: string;
  onClose: () => void;\n  onSuccess?: () => void;
}

export function StockInModal({ visible, productId, onClose, onSuccess }: StockInModalProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { products, updateProduct } = useApp();
  const { recordStockIn } = useStockHistory();
  const [selectedProductId, setSelectedProductId] = useState(productId);
  const [quantity, setQuantity] = useState("");
  const [cost, setCost] = useState("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const selectedProduct = products.find((p) => p.id === selectedProductId);

  const handleClose = () => {
    setSelectedProductId(productId);
    setQuantity("");
    setCost("");
    setNote("");
    setError("");
    onClose();
  };

  const handleSubmit = async () => {
    if (!selectedProductId) {
      setError("Please select a product");
      return;
    }

    const qty = parseFloat(quantity);
    if (!quantity || isNaN(qty) || qty <= 0) {
      setError("Please enter a valid quantity");
      return;
    }

    setLoading(true);
    try {
      // Record stock in
      await recordStockIn(
        selectedProductId,
        qty,
        note || `Restock: ${qty} units`
      );

      // Update product cost if provided
      if (cost) {
        const costVal = parseFloat(cost);
        if (!isNaN(costVal)) {
          await updateProduct(selectedProductId, { cost: costVal });
        }
      }

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("Success", `Added ${qty} units to stock`);
      handleClose();
      onSuccess?.();
    } catch (e) {
      setError((e as Error).message);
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
    productSelector: {
      height: 48,
      borderWidth: 1.5,
      borderColor: colors.border,
      borderRadius: 12,
      paddingHorizontal: 14,
      backgroundColor: colors.background,
      justifyContent: "center",
    },
    productSelectorText: {
      fontSize: 16,
      color: colors.foreground,
      fontFamily: "Inter_400Regular",
    },
    productInfo: {
      marginTop: 12,
      padding: 12,
      backgroundColor: colors.primaryLight,
      borderRadius: 12,
    },
    productInfoText: {
      fontSize: 14,
      color: colors.primary,
      fontFamily: "Inter_500Medium",
      marginBottom: 4,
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
    error: {
      color: colors.destructive,
      fontSize: 13,
      fontFamily: "Inter_400Regular",
      marginTop: 8,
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
            <Text style={s.modalTitle}>Stock In / Restock</Text>
            <TouchableOpacity style={s.closeBtn} onPress={handleClose}>
              <Feather name="x" size={18} color={colors.foreground} />
            </TouchableOpacity>
          </View>

          <ScrollView style={s.formContent} keyboardShouldPersistTaps="handled">
            {!productId && (
              <>
                <Text style={s.inputLabel}>Select Product</Text>
                <ScrollView
                  style={[s.productSelector, { height: 200 }]}
                  nestedScrollEnabled
                >
                  {products.map((p) => (
                    <TouchableOpacity
                      key={p.id}
                      onPress={() => setSelectedProductId(p.id)}
                      style={{
                        paddingVertical: 12,
                        paddingHorizontal: 14,
                        borderBottomWidth: 1,
                        borderBottomColor: colors.border,
                        backgroundColor:
                          selectedProductId === p.id
                            ? colors.primaryLight
                            : "transparent",
                      }}
                    >
                      <Text
                        style={[
                          s.productSelectorText,
                          {
                            color:
                              selectedProductId === p.id
                                ? colors.primary
                                : colors.foreground,
                            fontWeight:
                              selectedProductId === p.id ? "600" : "400",
                          },
                        ]}
                      >
                        {p.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </>
            )}

            {selectedProduct && (
              <View style={s.productInfo}>
                <Text style={s.productInfoText}>
                  Current Stock: {selectedProduct.stock} {selectedProduct.unit}
                </Text>
                <Text style={s.productInfoText}>
                  Price: ₹{selectedProduct.price.toFixed(2)}
                </Text>
                {selectedProduct.cost && (
                  <Text style={s.productInfoText}>
                    Cost: ₹{selectedProduct.cost.toFixed(2)}
                  </Text>
                )}
              </View>
            )}

            <Text style={s.inputLabel}>Quantity to Add</Text>
            <TextInput
              style={s.input}
              value={quantity}
              onChangeText={(text) => {
                setQuantity(text);
                setError("");
              }}
              placeholder="Enter quantity"
              placeholderTextColor={colors.mutedForeground}
              keyboardType="decimal-pad"
              editable={!loading}
            />

            <Text style={s.inputLabel}>Cost per Unit (Optional)</Text>
            <TextInput
              style={s.input}
              value={cost}
              onChangeText={(text) => {
                setCost(text);
                setError("");
              }}
              placeholder="Enter cost"
              placeholderTextColor={colors.mutedForeground}
              keyboardType="decimal-pad"
              editable={!loading}
            />

            <Text style={s.inputLabel}>Notes (Optional)</Text>
            <TextInput
              style={[s.input, { height: 100, textAlignVertical: "top" }]}
              value={note}
              onChangeText={(text) => {
                setNote(text);
                setError("");
              }}
              placeholder="Add notes about this stock in"
              placeholderTextColor={colors.mutedForeground}
              multiline
              editable={!loading}
            />

            {error && <Text style={s.error}>{error}</Text>}

            <TouchableOpacity
              style={s.button}
              onPress={handleSubmit}
              disabled={loading}
            >
              <Text style={s.buttonText}>
                {loading ? "Recording..." : "Record Stock In"}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
