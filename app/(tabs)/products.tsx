import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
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

import { useApp, Product } from "@/contexts/AppContext";
import { useColors } from "@/hooks/useColors";
import { getT } from "@/lib/translations";

const UNITS = ["kg", "g", "L", "ml", "piece", "pack", "box", "dozen", "strip"];
const PRODUCT_CATEGORIES = [
  "General",
  "Grocery Staples",
  "Dairy",
  "Snacks",
  "Beverages",
  "Oils",
  "Pulses",
  "Rice",
  "Personal Care",
  "Cleaning",
  "Medicines",
  "Others",
];

export default function ProductsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { products, addProduct, updateProduct, deleteProduct, settings } = useApp();
  const t = getT(settings.language || "en");

  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [showAdd, setShowAdd] = useState(false);
  const [editProduct, setEditProduct] = useState<Product | null>(null);

  // Form state
  const [formName, setFormName] = useState("");
  const [formVariant, setFormVariant] = useState("");
  const [formPrice, setFormPrice] = useState("");
  const [formCost, setFormCost] = useState("");
  const [formStock, setFormStock] = useState("");
  const [formUnit, setFormUnit] = useState("piece");
  const [formCategory, setFormCategory] = useState("General");
  const [formSku, setFormSku] = useState("");
  const [saving, setSaving] = useState(false);

  const categories = useMemo(() => {
    const cats = new Set<string>();
    products.forEach((p) => cats.add(p.category));
    return ["All", ...Array.from(cats)];
  }, [products]);

  const filtered = useMemo(() => {
    let list = products;
    if (activeCategory !== "All") {
      list = list.filter((p) => p.category === activeCategory);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.variant || "").toLowerCase().includes(q) ||
          (p.sku || "").toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
      );
    }
    return list.sort((a, b) => a.name.localeCompare(b.name));
  }, [products, search, activeCategory]);

  const stats = useMemo(() => {
    const lowStock = products.filter(
      (p) => p.stock <= (p.lowStockThreshold || 5) && p.stock > 0
    ).length;
    const outOfStock = products.filter((p) => p.stock <= 0).length;
    const totalValue = products.reduce((sum, p) => sum + p.price * p.stock, 0);
    return { lowStock, outOfStock, totalValue };
  }, [products]);

  const openAdd = () => {
    setEditProduct(null);
    setFormName("");
    setFormVariant("");
    setFormPrice("");
    setFormCost("");
    setFormStock("0");
    setFormUnit("piece");
    setFormCategory("General");
    setFormSku("");
    setShowAdd(true);
  };

  const openEdit = (product: Product) => {
    setEditProduct(product);
    setFormName(product.name);
    setFormVariant(product.variant || "");
    setFormPrice(product.price.toString());
    setFormCost((product.cost || 0).toString());
    setFormStock(product.stock.toString());
    setFormUnit(product.unit);
    setFormCategory(product.category);
    setFormSku(product.sku || "");
    setShowAdd(true);
  };

  const handleSave = async () => {
    if (!formName.trim() || !formPrice.trim()) return;
    const price = parseFloat(formPrice);
    const cost = parseFloat(formCost) || 0;
    const stock = parseFloat(formStock) || 0;
    if (isNaN(price)) return;
    setSaving(true);
    try {
      if (editProduct) {
        await updateProduct(editProduct.id, {
          name: formName.trim(),
          variant: formVariant.trim() || undefined,
          price,
          cost,
          stock,
          unit: formUnit,
          category: formCategory,
          sku: formSku.trim() || undefined,
        });
      } else {
        await addProduct({
          name: formName.trim(),
          variant: formVariant.trim() || undefined,
          price,
          cost,
          stock,
          unit: formUnit,
          category: formCategory,
          sku: formSku.trim() || undefined,
          lowStockThreshold: 5,
        });
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setShowAdd(false);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (id: string) => {
    Alert.alert("Delete Product", "Are you sure?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await deleteProduct(id);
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
      marginBottom: 10,
    },
    searchInput: {
      flex: 1,
      fontSize: 15,
      color: colors.foreground,
      fontFamily: "Inter_400Regular",
    },
    statsRow: {
      flexDirection: "row",
      gap: 10,
      paddingHorizontal: 20,
      paddingVertical: 12,
    },
    statCard: {
      flex: 1,
      backgroundColor: colors.card,
      borderRadius: 12,
      padding: 12,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
    },
    statValue: {
      fontSize: 18,
      fontWeight: "700",
      color: colors.foreground,
      fontFamily: "Inter_700Bold",
    },
    statLabel: {
      fontSize: 11,
      color: colors.mutedForeground,
      fontFamily: "Inter_400Regular",
      marginTop: 2,
      textAlign: "center",
    },
    catFilter: {
      paddingHorizontal: 20,
      flexDirection: "row",
      gap: 8,
      marginBottom: 12,
    },
    catBtn: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 20,
      backgroundColor: colors.muted,
    },
    catBtnActive: { backgroundColor: colors.primary },
    catText: {
      fontSize: 13,
      color: colors.mutedForeground,
      fontFamily: "Inter_500Medium",
    },
    catTextActive: { color: colors.primaryForeground },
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
    itemLowStock: { borderColor: colors.warning },
    itemOutStock: { borderColor: colors.destructive },
    itemIcon: {
      width: 46,
      height: 46,
      borderRadius: 12,
      backgroundColor: colors.muted,
      alignItems: "center",
      justifyContent: "center",
      marginRight: 12,
    },
    itemInfo: { flex: 1 },
    itemName: {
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
    stockText: {
      fontSize: 11,
      fontFamily: "Inter_500Medium",
      marginTop: 2,
    },
    stockNormal: { color: colors.success },
    stockLow: { color: colors.warning },
    stockOut: { color: colors.destructive },
    itemRight: { alignItems: "flex-end", gap: 6 },
    itemPrice: {
      fontSize: 15,
      fontWeight: "700",
      color: colors.foreground,
      fontFamily: "Inter_700Bold",
    },
    itemActions: {
      flexDirection: "row",
      gap: 6,
    },
    editBtn: {
      width: 32,
      height: 32,
      borderRadius: 8,
      backgroundColor: colors.primaryLight,
      alignItems: "center",
      justifyContent: "center",
    },
    deleteBtn: {
      width: 32,
      height: 32,
      borderRadius: 8,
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
    twoCol: { flexDirection: "row", gap: 12 },
    chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    chip: {
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 20,
      borderWidth: 1.5,
      borderColor: colors.border,
    },
    chipActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
    chipText: { fontSize: 13, color: colors.mutedForeground, fontFamily: "Inter_500Medium" },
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
          <Text style={s.headerTitle}>{t("inventory")}</Text>
          <TouchableOpacity style={s.addBtn} onPress={openAdd}>
            <Feather name="plus" size={16} color={colors.primaryForeground} />
            <Text style={s.addBtnText}>{t("add_product")}</Text>
          </TouchableOpacity>
        </View>
        <View style={s.searchBox}>
          <Feather name="search" size={16} color={colors.mutedForeground} />
          <TextInput
            style={s.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder={t("search_products")}
            placeholderTextColor={colors.mutedForeground}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch("")}>
              <Feather name="x" size={16} color={colors.mutedForeground} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {products.length > 0 && (
        <View style={s.statsRow}>
          <View style={s.statCard}>
            <Text style={s.statValue}>{products.length}</Text>
            <Text style={s.statLabel}>Products</Text>
          </View>
          <View style={[s.statCard, stats.lowStock > 0 && { borderColor: colors.warning }]}>
            <Text style={[s.statValue, stats.lowStock > 0 && { color: colors.warning }]}>
              {stats.lowStock}
            </Text>
            <Text style={s.statLabel}>Low Stock</Text>
          </View>
          <View style={[s.statCard, stats.outOfStock > 0 && { borderColor: colors.destructive }]}>
            <Text style={[s.statValue, stats.outOfStock > 0 && { color: colors.destructive }]}>
              {stats.outOfStock}
            </Text>
            <Text style={s.statLabel}>Out of Stock</Text>
          </View>
        </View>
      )}

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={s.catFilter}
      >
        {categories.map((cat) => (
          <TouchableOpacity
            key={cat}
            style={[s.catBtn, activeCategory === cat && s.catBtnActive]}
            onPress={() => setActiveCategory(cat)}
          >
            <Text
              style={[s.catText, activeCategory === cat && s.catTextActive]}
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
          paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 80,
        }}
        ListEmptyComponent={
          <View style={s.emptyContainer}>
            <Feather name="package" size={40} color={colors.border} />
            <Text style={s.emptyText}>{t("no_products")}</Text>
          </View>
        }
        renderItem={({ item: product }) => {
          const isOutOfStock = product.stock <= 0;
          const isLow =
            product.stock > 0 &&
            product.stock <= (product.lowStockThreshold || 5);
          return (
            <TouchableOpacity
              style={[
                s.item,
                isLow && s.itemLowStock,
                isOutOfStock && s.itemOutStock,
              ]}
              onPress={() => openEdit(product)}
              activeOpacity={0.8}
            >
              <View style={s.itemIcon}>
                <Feather name="package" size={20} color={colors.mutedForeground} />
              </View>
              <View style={s.itemInfo}>
                <Text style={s.itemName}>
                  {product.name}
                  {product.variant ? ` · ${product.variant}` : ""}
                </Text>
                <Text style={s.itemMeta}>{product.category}</Text>
                <Text
                  style={[
                    s.stockText,
                    isOutOfStock
                      ? s.stockOut
                      : isLow
                      ? s.stockLow
                      : s.stockNormal,
                  ]}
                >
                  {isOutOfStock
                    ? "Out of stock"
                    : `${product.stock} ${product.unit}`}
                </Text>
              </View>
              <View style={s.itemRight}>
                <Text style={s.itemPrice}>₹{product.price.toFixed(0)}</Text>
                <View style={s.itemActions}>
                  <TouchableOpacity
                    style={s.editBtn}
                    onPress={() => openEdit(product)}
                  >
                    <Feather name="edit-2" size={14} color={colors.primary} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={s.deleteBtn}
                    onPress={() => handleDelete(product.id)}
                  >
                    <Feather name="trash-2" size={14} color={colors.destructive} />
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableOpacity>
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
                {editProduct ? "Edit Product" : "Add Product"}
              </Text>
              <TouchableOpacity
                style={s.closeBtn}
                onPress={() => setShowAdd(false)}
              >
                <Feather name="x" size={18} color={colors.foreground} />
              </TouchableOpacity>
            </View>
            <ScrollView style={s.formContent} keyboardShouldPersistTaps="handled">
              <Text style={s.inputLabel}>Product Name *</Text>
              <TextInput
                style={s.input}
                value={formName}
                onChangeText={setFormName}
                placeholder="e.g. Aashirvaad Atta"
                placeholderTextColor={colors.mutedForeground}
                autoFocus={!editProduct}
              />
              <Text style={s.inputLabel}>Variant</Text>
              <TextInput
                style={s.input}
                value={formVariant}
                onChangeText={setFormVariant}
                placeholder="e.g. 1kg, 500ml"
                placeholderTextColor={colors.mutedForeground}
              />
              <Text style={s.inputLabel}>Selling Price (₹) *</Text>
              <View style={s.twoCol}>
                <TextInput
                  style={[s.input, { flex: 1 }]}
                  value={formPrice}
                  onChangeText={setFormPrice}
                  keyboardType="numeric"
                  placeholder="0.00"
                  placeholderTextColor={colors.mutedForeground}
                />
                <TextInput
                  style={[s.input, { flex: 1 }]}
                  value={formCost}
                  onChangeText={setFormCost}
                  keyboardType="numeric"
                  placeholder="Cost price"
                  placeholderTextColor={colors.mutedForeground}
                />
              </View>
              <Text style={s.inputLabel}>Stock Quantity</Text>
              <View style={s.twoCol}>
                <TextInput
                  style={[s.input, { flex: 1 }]}
                  value={formStock}
                  onChangeText={setFormStock}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor={colors.mutedForeground}
                />
                <View style={{ flex: 1 }} />
              </View>
              <Text style={s.inputLabel}>Unit</Text>
              <View style={s.chipRow}>
                {UNITS.map((u) => (
                  <TouchableOpacity
                    key={u}
                    style={[s.chip, formUnit === u && s.chipActive]}
                    onPress={() => setFormUnit(u)}
                  >
                    <Text
                      style={[s.chipText, formUnit === u && s.chipTextActive]}
                    >
                      {u}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={s.inputLabel}>Category</Text>
              <View style={s.chipRow}>
                {PRODUCT_CATEGORIES.map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    style={[s.chip, formCategory === cat && s.chipActive]}
                    onPress={() => setFormCategory(cat)}
                  >
                    <Text
                      style={[s.chipText, formCategory === cat && s.chipTextActive]}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={s.inputLabel}>SKU (optional)</Text>
              <TextInput
                style={s.input}
                value={formSku}
                onChangeText={setFormSku}
                placeholder="Product SKU or barcode"
                placeholderTextColor={colors.mutedForeground}
                autoCapitalize="characters"
              />
              <View style={{ height: 16 }} />
            </ScrollView>
            <TouchableOpacity
              style={[
                s.saveBtn,
                (!formName.trim() || !formPrice.trim()) && { opacity: 0.5 },
              ]}
              onPress={handleSave}
              disabled={saving || !formName.trim() || !formPrice.trim()}
            >
              <Text style={s.saveBtnText}>
                {saving ? "Saving..." : editProduct ? "Save Changes" : "Add Product"}
              </Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
