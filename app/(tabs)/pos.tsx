/**
 * POS Billing Screen
 * ─────────────────
 * Features:
 *  - Product search + add to cart
 *  - Barcode / QR scanner
 *  - Cart with qty controls
 *  - Discount, GST, customer selection
 *  - Cash / UPI / Credit / Card payment
 *  - Invoice save + stock deduction
 *  - WhatsApp share (text)
 *  - PDF invoice (expo-print + expo-sharing)
 *  - Bluetooth thermal print (react-native-thermal-receipt-printer-image-qr)
 */

import AsyncStorage from "@react-native-async-storage/async-storage";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as Haptics from "expo-haptics";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  AppState,
  Dimensions,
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

import { useApp, CartItem, Customer, Invoice } from "@/contexts/AppContext";
import { logger } from "@/lib/logger";
import { useColors } from "@/hooks/useColors";
import { getT } from "@/lib/translations";
import { shareInvoicePDF } from "@/lib/invoicePDF";
import {
  getBluetoothDevices,
  printInvoiceBluetooth,
  BluetoothDevice,
  isThermalAvailable,
} from "@/lib/thermalPrinter";

const PAYMENT_METHODS = ["Cash", "UPI", "Credit", "Card"] as const;

const genId = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export default function POSScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { products, customers, addInvoice, settings, shopId, invoices } = useApp();
  const t = getT(settings.language || "en");

  /* ── POS state ────────────────────────────────────────────── */
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [showCart, setShowCart] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<(typeof PAYMENT_METHODS)[number]>("Cash");
  const [discount, setDiscount] = useState("0");
  const [showCustomerSelect, setShowCustomerSelect] = useState(false);
  const [customerSearch, setCustomerSearch] = useState("");
  const [creating, setCreating] = useState(false);

  /* ── Success / last invoice state ────────────────────────── */
  const [lastInvoice, setLastInvoice] = useState<Invoice | null>(null);
  const [lastCustomer, setLastCustomer] = useState<Customer | null>(null);
  const [lastPayment, setLastPayment] = useState("Cash");

  /* ── PDF state ────────────────────────────────────────────── */
  const [pdfLoading, setPdfLoading] = useState(false);

  /* ── Thermal printer state ────────────────────────────────── */
  const [showPrinterModal, setShowPrinterModal] = useState(false);
  const [btDevices, setBtDevices] = useState<BluetoothDevice[]>([]);
  const [btScanning, setBtScanning] = useState(false);
  const [btPrinting, setBtPrinting] = useState(false);

  /* ── Scanner state ────────────────────────────────────────── */
  const [showScanner, setShowScanner] = useState(false);
  const [scanFeedback, setScanFeedback] = useState<string | null>(null);
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const scanCooldown = useRef(false);

  // Close scanner when app goes to background
  useEffect(() => {
    if (!showScanner) return;
    const sub = AppState.addEventListener("change", (state) => {
      if (state !== "active") setShowScanner(false);
    });
    return () => sub.remove();
  }, [showScanner]);

  /* ── Derived values ───────────────────────────────────────── */
  const filteredProducts = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.variant || "").toLowerCase().includes(q) ||
        (p.sku || "").toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    );
  }, [products, search]);

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.toLowerCase().trim();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) || (c.phone || "").includes(q)
    );
  }, [customers, customerSearch]);

  const cartSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.qty, 0),
    [cart]
  );

  const discountAmount = useMemo(() => {
    const d = parseFloat(discount) || 0;
    return Math.min(d, cartSubtotal);
  }, [discount, cartSubtotal]);

  const taxAmount = useMemo(() => {
    if (!settings.gstEnabled) return 0;
    return (cartSubtotal - discountAmount) * 0.18;
  }, [cartSubtotal, discountAmount, settings.gstEnabled]);

  const totalAmount = cartSubtotal - discountAmount + taxAmount;
  const cartItemCount = cart.reduce((sum, item) => sum + item.qty, 0);

  /* ── Scanner ──────────────────────────────────────────────── */
  const openScanner = async () => {
    if (Platform.OS === "web") {
      Alert.alert("Scanner", "Use a mobile device to scan barcodes/QR codes.");
      return;
    }
    if (!cameraPermission?.granted) {
      const result = await requestCameraPermission();
      if (!result.granted) {
        Alert.alert("Camera Permission", "Please allow camera access to scan barcodes.");
        return;
      }
    }
    setScanFeedback(null);
    setShowScanner(true);
  };

  const handleBarcodeScanned = ({ data }: { data: string }) => {
    if (scanCooldown.current) return;
    scanCooldown.current = true;
    setTimeout(() => { scanCooldown.current = false; }, 1200);

    const scanned = data.trim();
    const match = products.find(
      (p) =>
        p.sku?.trim() === scanned ||
        p.name.toLowerCase() === scanned.toLowerCase()
    );

    if (match) {
      if (match.stock <= 0) {
        setScanFeedback(`❌ ${match.name} out of stock`);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        setTimeout(() => setScanFeedback(null), 1500);
      } else {
        addToCart(match.id);
        setScanFeedback(`✓ ${match.name} added`);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setTimeout(() => {
          setScanFeedback(null);
          setShowScanner(false);
        }, 900);
      }
    } else {
      setScanFeedback(`Not found: ${scanned.slice(0, 20)}`);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      setTimeout(() => setScanFeedback(null), 1500);
    }
  };

  /* ── Cart actions ─────────────────────────────────────────── */
  const addToCart = (productId: string) => {
    const product = products.find((p) => p.id === productId);
    if (!product) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === productId);
      if (existing) {
        return prev.map((i) =>
          i.productId === productId ? { ...i, qty: i.qty + 1 } : i
        );
      }
      return [
        ...prev,
        {
          cartId: genId(),
          productId: product.id,
          name: product.name,
          variant: product.variant,
          unit: product.unit,
          price: product.price,
          qty: 1,
        },
      ];
    });
  };

  const removeFromCart = (productId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === productId);
      if (!existing) return prev;
      if (existing.qty === 1)
        return prev.filter((i) => i.productId !== productId);
      return prev.map((i) =>
        i.productId === productId ? { ...i, qty: i.qty - 1 } : i
      );
    });
  };

  const getCartQty = (productId: string) =>
    cart.find((i) => i.productId === productId)?.qty || 0;

  /* ── Create bill ──────────────────────────────────────────── */
  const handleCreateBill = async () => {
    if (cart.length === 0) return;
    if (paymentMethod === "Credit" && !selectedCustomer) {
      Alert.alert("Select Customer", "Please select a customer for credit sale.");
      return;
    }
    setCreating(true);
    try {
      // Get next invoice number using a simple timestamp based counter or from context
      // For production, we'll use the count of existing invoices + 1
      const nextNum = invoices.length + 1;
      const invoiceNumber = `INV-${String(nextNum).padStart(5, "0")}`;

      const inv = await addInvoice({
        invoiceNumber,
        customerId: selectedCustomer?.id,
        customerName: selectedCustomer?.name,
        items: cart,
        subtotal: cartSubtotal,
        discount: discountAmount,
        tax: taxAmount,
        total: totalAmount,
        paymentMethod,
        date: new Date().toISOString(),
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      // Snapshot before clearing cart
      setLastInvoice(inv);
      setLastCustomer(selectedCustomer);
      setLastPayment(paymentMethod);

      // Reset POS state
      setCart([]);
      setDiscount("0");
      setSelectedCustomer(null);
      setPaymentMethod("Cash");
      setShowCart(false);
    } catch (e) {
      logger.error("handleCreateBill failed", e);
    } finally {
      setCreating(false);
    }
  };

  /* ── WhatsApp share ───────────────────────────────────────── */
  const shareOnWhatsApp = () => {
    if (!lastInvoice) return;

    const itemLines = lastInvoice.items
      .map(
        (i) =>
          `• ${i.name}${i.variant ? ` (${i.variant})` : ""} x${i.qty} = ₹${(
            i.price * i.qty
          ).toFixed(0)}`
      )
      .join("\n");

    const msg = [
      `*Bill from ${settings.shopName}*`,
      `Bill #: ${lastInvoice.invoiceNumber}`,
      `Date: ${new Date(lastInvoice.date).toLocaleDateString("en-IN")}`,
      "",
      itemLines,
      "",
      `Total: ₹${lastInvoice.total.toFixed(2)}`,
      `Payment: ${lastInvoice.paymentMethod}`,
      settings.upiId ? `UPI: ${settings.upiId}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    const phone = lastCustomer?.phone;
    const encoded = encodeURIComponent(msg);

    if (phone) {
      let digits = phone.replace(/\D/g, "");
      if (digits.startsWith("0")) digits = digits.slice(1);
      if (digits.length === 10) digits = "91" + digits;
      Linking.openURL(`whatsapp://send?phone=${digits}&text=${encoded}`).catch(
        () =>
          Linking.openURL(`https://wa.me/${digits}?text=${encoded}`)
      );
    } else {
      Linking.openURL(`whatsapp://send?text=${encoded}`).catch(() =>
        Linking.openURL(`https://wa.me/?text=${encoded}`)
      );
    }
  };

  /* ── PDF share ────────────────────────────────────────────── */
  const handleSharePDF = async () => {
    if (!lastInvoice) return;
    setPdfLoading(true);
    try {
      await shareInvoicePDF(lastInvoice, settings);
    } catch (e: any) {
      Alert.alert("PDF Error", e?.message || "Could not generate PDF.");
    } finally {
      setPdfLoading(false);
    }
  };

  /* ── Thermal printer ──────────────────────────────────────── */
  const handleOpenPrinterModal = async () => {
    if (!isThermalAvailable) {
      Alert.alert(
        "Bluetooth Printing",
        "Thermal printer support is only available in the installed APK (not in Expo Go).\n\nBuild the APK via EAS and install it to use this feature."
      );
      return;
    }
    setShowPrinterModal(true);
    setBtScanning(true);
    const devices = await getBluetoothDevices();
    setBtDevices(devices);
    setBtScanning(false);
  };

  const handlePrintBluetooth = async (device: BluetoothDevice) => {
    if (!lastInvoice) return;
    setBtPrinting(true);
    await printInvoiceBluetooth(lastInvoice, settings, device.address);
    setBtPrinting(false);
    setShowPrinterModal(false);
  };

  /* ── Styles ───────────────────────────────────────────────── */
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
    cartBtn: {
      width: 44,
      height: 44,
      borderRadius: 14,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
    },
    cartBadge: {
      position: "absolute",
      top: -4,
      right: -4,
      minWidth: 18,
      height: 18,
      borderRadius: 9,
      backgroundColor: colors.destructive,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 4,
      borderWidth: 2,
      borderColor: colors.card,
    },
    cartBadgeText: {
      fontSize: 10,
      fontWeight: "700",
      color: "#FFFFFF",
      fontFamily: "Inter_700Bold",
    },
    searchBox: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.muted,
      borderRadius: 14,
      paddingHorizontal: 14,
      height: 46,
      gap: 10,
    },
    searchInput: {
      flex: 1,
      fontSize: 15,
      color: colors.foreground,
      fontFamily: "Inter_400Regular",
    },
    productItem: {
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
    productIcon: {
      width: 44,
      height: 44,
      borderRadius: 12,
      backgroundColor: colors.muted,
      alignItems: "center",
      justifyContent: "center",
      marginRight: 12,
    },
    productInfo: { flex: 1 },
    productName: {
      fontSize: 15,
      fontWeight: "600",
      color: colors.foreground,
      fontFamily: "Inter_600SemiBold",
    },
    productMeta: {
      fontSize: 12,
      color: colors.mutedForeground,
      fontFamily: "Inter_400Regular",
      marginTop: 2,
    },
    productPrice: {
      fontSize: 15,
      fontWeight: "700",
      color: colors.foreground,
      fontFamily: "Inter_700Bold",
      marginRight: 10,
    },
    qtyControl: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      backgroundColor: colors.muted,
      borderRadius: 12,
      padding: 4,
    },
    qtyBtn: {
      width: 32,
      height: 32,
      borderRadius: 8,
      backgroundColor: colors.card,
      alignItems: "center",
      justifyContent: "center",
    },
    qtyBtnAdd: { backgroundColor: colors.primary },
    qtyText: {
      fontSize: 14,
      fontWeight: "700",
      color: colors.foreground,
      fontFamily: "Inter_700Bold",
      minWidth: 20,
      textAlign: "center",
    },
    addBtn: {
      width: 36,
      height: 36,
      borderRadius: 10,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
    },
    outOfStock: { fontSize: 11, color: colors.destructive, fontFamily: "Inter_500Medium" },
    lowStock:   { fontSize: 11, color: colors.warning,     fontFamily: "Inter_500Medium" },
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
      marginTop: 10,
    },
    bottomBar: {
      position: "absolute",
      bottom: Platform.OS === "web" ? 34 : insets.bottom + 80,
      left: 20,
      right: 20,
      backgroundColor: colors.primary,
      borderRadius: 16,
      padding: 16,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      shadowColor: colors.primary,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 12,
      elevation: 8,
    },
    bottomBarText: {
      fontSize: 16,
      fontWeight: "700",
      color: colors.primaryForeground,
      fontFamily: "Inter_700Bold",
    },
    bottomBarAmount: {
      fontSize: 18,
      fontWeight: "700",
      color: colors.primaryForeground,
      fontFamily: "Inter_700Bold",
    },
    // Modal
    modalOverlay: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.5)",
      justifyContent: "flex-end",
    },
    cartModal: {
      backgroundColor: colors.card,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      maxHeight: "90%",
      paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 16,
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
      paddingBottom: 12,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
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
    cartItemRow: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 12,
      paddingHorizontal: 20,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    cartItemInfo: { flex: 1 },
    cartItemName: {
      fontSize: 14,
      fontWeight: "600",
      color: colors.foreground,
      fontFamily: "Inter_600SemiBold",
    },
    cartItemPrice: {
      fontSize: 13,
      color: colors.mutedForeground,
      fontFamily: "Inter_400Regular",
      marginTop: 2,
    },
    cartItemTotal: {
      fontSize: 14,
      fontWeight: "700",
      color: colors.foreground,
      fontFamily: "Inter_700Bold",
      marginRight: 10,
    },
    summarySection: { paddingHorizontal: 20, paddingVertical: 12 },
    summaryRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginBottom: 8,
    },
    summaryLabel: { fontSize: 14, color: colors.mutedForeground, fontFamily: "Inter_400Regular" },
    summaryValue: { fontSize: 14, color: colors.foreground,       fontFamily: "Inter_500Medium" },
    totalRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      marginTop: 4,
    },
    totalLabel: { fontSize: 16, fontWeight: "700", color: colors.foreground, fontFamily: "Inter_700Bold" },
    totalValue: { fontSize: 20, fontWeight: "700", color: colors.primary,    fontFamily: "Inter_700Bold" },
    sectionLabel: {
      fontSize: 12,
      fontWeight: "700",
      color: colors.mutedForeground,
      fontFamily: "Inter_700Bold",
      textTransform: "uppercase",
      letterSpacing: 0.5,
      paddingHorizontal: 20,
      paddingTop: 12,
      paddingBottom: 8,
    },
    pmRow: { flexDirection: "row", paddingHorizontal: 20, gap: 8, marginBottom: 8 },
    pmBtn: {
      flex: 1,
      paddingVertical: 10,
      borderRadius: 12,
      alignItems: "center",
      borderWidth: 1.5,
      borderColor: colors.border,
      backgroundColor: colors.card,
    },
    pmBtnActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
    pmText:       { fontSize: 13, fontWeight: "600", color: colors.mutedForeground, fontFamily: "Inter_600SemiBold" },
    pmTextActive: { color: colors.primary },
    customerSelectBtn: {
      marginHorizontal: 20,
      marginBottom: 8,
      padding: 12,
      borderRadius: 12,
      borderWidth: 1.5,
      borderColor: colors.border,
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },
    customerSelectBtnActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
    customerSelectText: { flex: 1, fontSize: 14, color: colors.mutedForeground, fontFamily: "Inter_400Regular" },
    customerSelectTextActive: { color: colors.primary, fontWeight: "600", fontFamily: "Inter_600SemiBold" },
    discountRow: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 20,
      gap: 10,
      marginBottom: 8,
    },
    discountLabel: { fontSize: 14, color: colors.foreground, fontFamily: "Inter_400Regular" },
    discountInput: {
      flex: 1,
      height: 40,
      borderWidth: 1.5,
      borderColor: colors.border,
      borderRadius: 10,
      paddingHorizontal: 12,
      fontSize: 14,
      color: colors.foreground,
      fontFamily: "Inter_400Regular",
      textAlign: "right",
    },
    createBtn: {
      height: 54,
      borderRadius: 16,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
      marginHorizontal: 20,
      marginTop: 8,
    },
    createBtnText: { fontSize: 17, fontWeight: "700", color: colors.primaryForeground, fontFamily: "Inter_700Bold" },
    // Success modal
    successModal: {
      backgroundColor: colors.card,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 24,
      padding: 24,
      alignItems: "center",
    },
    successIcon: {
      width: 72,
      height: 72,
      borderRadius: 36,
      backgroundColor: colors.successLight,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 16,
    },
    successTitle:  { fontSize: 22, fontWeight: "700", color: colors.foreground, fontFamily: "Inter_700Bold", marginBottom: 8 },
    successAmount: { fontSize: 32, fontWeight: "700", color: colors.success,    fontFamily: "Inter_700Bold", marginBottom: 6 },
    successInvNum: { fontSize: 14, color: colors.mutedForeground, fontFamily: "Inter_400Regular", marginBottom: 24 },
    successBtns:   { width: "100%", gap: 10 },
    actionRow: { flexDirection: "row", gap: 10 },
    actionBtn: {
      flex: 1,
      height: 52,
      borderRadius: 14,
      alignItems: "center",
      justifyContent: "center",
      flexDirection: "row",
      gap: 6,
    },
    waShareBtn:  { height: 52, borderRadius: 14, backgroundColor: "#25D366", alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 8 },
    newBillBtn:  { height: 52, borderRadius: 14, backgroundColor: colors.muted, alignItems: "center", justifyContent: "center" },
    successBtnText: { fontSize: 15, fontWeight: "700", color: "#FFFFFF", fontFamily: "Inter_700Bold" },
    // Scanner
    scannerContainer: { flex: 1, backgroundColor: "#000" },
    scannerOverlay:   { ...StyleSheet.absoluteFillObject, flexDirection: "column" },
    scannerTop:       { flex: 1, backgroundColor: "rgba(0,0,0,0.65)" },
    scannerMiddleRow: { flexDirection: "row", height: 260 },
    scannerSide:      { flex: 1, backgroundColor: "rgba(0,0,0,0.65)" },
    scannerViewfinder: { width: 260, height: 260, position: "relative" },
    scannerCorner:    { position: "absolute", width: 28, height: 28, borderColor: "#FFFFFF" },
    scannerCornerTL:  { top: 0, left: 0,   borderTopWidth: 3, borderLeftWidth: 3,   borderTopLeftRadius: 4 },
    scannerCornerTR:  { top: 0, right: 0,  borderTopWidth: 3, borderRightWidth: 3,  borderTopRightRadius: 4 },
    scannerCornerBL:  { bottom: 0, left: 0,  borderBottomWidth: 3, borderLeftWidth: 3,  borderBottomLeftRadius: 4 },
    scannerCornerBR:  { bottom: 0, right: 0, borderBottomWidth: 3, borderRightWidth: 3, borderBottomRightRadius: 4 },
    scannerBottom:    { flex: 1, backgroundColor: "rgba(0,0,0,0.65)" },
    scannerHeader: {
      position: "absolute", top: 0, left: 0, right: 0,
      flexDirection: "row", alignItems: "center", justifyContent: "space-between",
      paddingHorizontal: 16, paddingBottom: 12,
    },
    scannerCloseBtn: {
      width: 44, height: 44, borderRadius: 22,
      backgroundColor: "rgba(0,0,0,0.5)", alignItems: "center", justifyContent: "center",
    },
    scannerTitle: { fontSize: 17, fontWeight: "600", color: "#FFFFFF", fontFamily: "Inter_600SemiBold" },
    scanFeedback: {
      position: "absolute", bottom: 160, left: 40, right: 40,
      backgroundColor: "rgba(0,0,0,0.85)", borderRadius: 14,
      paddingVertical: 14, paddingHorizontal: 20, alignItems: "center",
    },
    scanFeedbackText: { fontSize: 15, fontWeight: "600", color: "#FFFFFF", fontFamily: "Inter_600SemiBold", textAlign: "center" },
    scannerFooter: { position: "absolute", bottom: 0, left: 0, right: 0, alignItems: "center", paddingTop: 16 },
    scannerHint:    { fontSize: 14, color: "rgba(255,255,255,0.9)", fontFamily: "Inter_500Medium", marginBottom: 4 },
    scannerHintSub: { fontSize: 12, color: "rgba(255,255,255,0.55)", fontFamily: "Inter_400Regular" },
    // Printer modal
    deviceItem: {
      paddingHorizontal: 20, paddingVertical: 14,
      borderBottomWidth: 1, borderBottomColor: colors.border,
      flexDirection: "row", alignItems: "center", gap: 12,
    },
    deviceName: { fontSize: 15, fontWeight: "600", color: colors.foreground, fontFamily: "Inter_600SemiBold" },
    deviceAddr: { fontSize: 12, color: colors.mutedForeground, fontFamily: "Inter_400Regular", marginTop: 2 },
  });

  /* ─────────────────────────────────────────────────────────── */
  /*  RENDER                                                      */
  /* ─────────────────────────────────────────────────────────── */
  return (
    <View style={s.container}>
      {/* ── Header ── */}
      <View style={s.header}>
        <View style={s.headerRow}>
          <Text style={s.headerTitle}>{t("billing")}</Text>
          <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
            <TouchableOpacity
              style={[s.cartBtn, { backgroundColor: colors.muted }]}
              onPress={openScanner}
            >
              <MaterialCommunityIcons name="barcode-scan" size={22} color={colors.foreground} />
            </TouchableOpacity>
            <TouchableOpacity
              style={s.cartBtn}
              onPress={() => cart.length > 0 && setShowCart(true)}
            >
              <Feather name="shopping-cart" size={20} color={colors.primaryForeground} />
              {cartItemCount > 0 && (
                <View style={s.cartBadge}>
                  <Text style={s.cartBadgeText}>{cartItemCount}</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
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

      {/* ── Product list ── */}
      <FlatList
        data={filteredProducts}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{
          paddingTop: 12,
          paddingBottom: cartItemCount > 0
            ? (Platform.OS === "web" ? 120 : insets.bottom + 160)
            : (Platform.OS === "web" ? 34  : insets.bottom + 80),
        }}
        ListEmptyComponent={
          <View style={s.emptyContainer}>
            <Feather name="package" size={40} color={colors.border} />
            <Text style={s.emptyText}>
              {products.length === 0
                ? "No products yet. Add products in Inventory."
                : "No products found"}
            </Text>
          </View>
        }
        renderItem={({ item: product }) => {
          const qty = getCartQty(product.id);
          const isOutOfStock = product.stock <= 0;
          const isLow = product.stock > 0 && product.stock <= (product.lowStockThreshold || 5);
          return (
            <View style={s.productItem}>
              <View style={s.productIcon}>
                <Feather name="package" size={20} color={colors.mutedForeground} />
              </View>
              <View style={s.productInfo}>
                <Text style={s.productName}>{product.name}</Text>
                <Text style={s.productMeta}>
                  {product.variant ? `${product.variant} · ` : ""}
                  {product.category}
                </Text>
                {isOutOfStock ? (
                  <Text style={s.outOfStock}>Out of stock</Text>
                ) : isLow ? (
                  <Text style={s.lowStock}>Only {product.stock} {product.unit} left</Text>
                ) : (
                  <Text style={s.productMeta}>{product.stock} {product.unit}</Text>
                )}
              </View>
              <Text style={s.productPrice}>₹{product.price.toFixed(0)}</Text>
              {qty > 0 ? (
                <View style={s.qtyControl}>
                  <TouchableOpacity style={s.qtyBtn} onPress={() => removeFromCart(product.id)}>
                    <Feather name="minus" size={14} color={colors.foreground} />
                  </TouchableOpacity>
                  <Text style={s.qtyText}>{qty}</Text>
                  <TouchableOpacity
                    style={[s.qtyBtn, s.qtyBtnAdd]}
                    onPress={() => addToCart(product.id)}
                    disabled={isOutOfStock}
                  >
                    <Feather name="plus" size={14} color={colors.primaryForeground} />
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity
                  style={[s.addBtn, isOutOfStock && { opacity: 0.4 }]}
                  onPress={() => !isOutOfStock && addToCart(product.id)}
                  disabled={isOutOfStock}
                >
                  <Feather name="plus" size={18} color={colors.primaryForeground} />
                </TouchableOpacity>
              )}
            </View>
          );
        }}
      />

      {/* ── Floating cart bar ── */}
      {cartItemCount > 0 && (
        <TouchableOpacity style={s.bottomBar} onPress={() => setShowCart(true)}>
          <Text style={s.bottomBarText}>
            {cartItemCount} item{cartItemCount !== 1 ? "s" : ""} in cart
          </Text>
          <Text style={s.bottomBarAmount}>₹{cartSubtotal.toFixed(0)} →</Text>
        </TouchableOpacity>
      )}

      {/* ───────────────────────────────────────────────────────── */}
      {/* CART MODAL                                                */}
      {/* ───────────────────────────────────────────────────────── */}
      <Modal visible={showCart} animationType="slide" transparent onRequestClose={() => setShowCart(false)}>
        <KeyboardAvoidingView
          style={s.modalOverlay}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <View style={s.cartModal}>
            <View style={s.modalHandle} />
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>{t("cart")} ({cartItemCount})</Text>
              <TouchableOpacity style={s.closeBtn} onPress={() => setShowCart(false)}>
                <Feather name="x" size={18} color={colors.foreground} />
              </TouchableOpacity>
            </View>

            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              {cart.map((item) => (
                <View key={item.cartId} style={s.cartItemRow}>
                  <View style={s.cartItemInfo}>
                    <Text style={s.cartItemName}>
                      {item.name}{item.variant ? ` (${item.variant})` : ""}
                    </Text>
                    <Text style={s.cartItemPrice}>
                      ₹{item.price} × {item.qty} {item.unit}
                    </Text>
                  </View>
                  <Text style={s.cartItemTotal}>₹{(item.price * item.qty).toFixed(0)}</Text>
                  <View style={s.qtyControl}>
                    <TouchableOpacity style={s.qtyBtn} onPress={() => removeFromCart(item.productId)}>
                      <Feather name="minus" size={12} color={colors.foreground} />
                    </TouchableOpacity>
                    <Text style={s.qtyText}>{item.qty}</Text>
                    <TouchableOpacity style={[s.qtyBtn, s.qtyBtnAdd]} onPress={() => addToCart(item.productId)}>
                      <Feather name="plus" size={12} color={colors.primaryForeground} />
                    </TouchableOpacity>
                  </View>
                </View>
              ))}

              {/* Summary */}
              <View style={s.summarySection}>
                <View style={s.summaryRow}>
                  <Text style={s.summaryLabel}>Subtotal</Text>
                  <Text style={s.summaryValue}>₹{cartSubtotal.toFixed(2)}</Text>
                </View>
                {discountAmount > 0 && (
                  <View style={s.summaryRow}>
                    <Text style={s.summaryLabel}>Discount</Text>
                    <Text style={[s.summaryValue, { color: colors.success }]}>-₹{discountAmount.toFixed(2)}</Text>
                  </View>
                )}
                {taxAmount > 0 && (
                  <View style={s.summaryRow}>
                    <Text style={s.summaryLabel}>GST (18%)</Text>
                    <Text style={s.summaryValue}>₹{taxAmount.toFixed(2)}</Text>
                  </View>
                )}
                <View style={s.totalRow}>
                  <Text style={s.totalLabel}>Total</Text>
                  <Text style={s.totalValue}>₹{totalAmount.toFixed(2)}</Text>
                </View>
              </View>

              {/* Discount */}
              <Text style={s.sectionLabel}>Discount (₹)</Text>
              <View style={s.discountRow}>
                <Text style={s.discountLabel}>Discount</Text>
                <TextInput
                  style={s.discountInput}
                  value={discount}
                  onChangeText={setDiscount}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor={colors.mutedForeground}
                />
              </View>

              {/* Customer */}
              <Text style={s.sectionLabel}>Customer</Text>
              <TouchableOpacity
                style={[s.customerSelectBtn, selectedCustomer && s.customerSelectBtnActive]}
                onPress={() => setShowCustomerSelect(true)}
              >
                <Feather name="user" size={16} color={selectedCustomer ? colors.primary : colors.mutedForeground} />
                <Text style={[s.customerSelectText, selectedCustomer && s.customerSelectTextActive]}>
                  {selectedCustomer?.name || "Walk-in Customer"}
                </Text>
                {selectedCustomer && (
                  <TouchableOpacity onPress={() => setSelectedCustomer(null)}>
                    <Feather name="x" size={16} color={colors.primary} />
                  </TouchableOpacity>
                )}
              </TouchableOpacity>

              {/* Payment Method */}
              <Text style={s.sectionLabel}>Payment Method</Text>
              <View style={s.pmRow}>
                {PAYMENT_METHODS.map((pm) => (
                  <TouchableOpacity
                    key={pm}
                    style={[s.pmBtn, paymentMethod === pm && s.pmBtnActive]}
                    onPress={() => setPaymentMethod(pm)}
                  >
                    <Text style={[s.pmText, paymentMethod === pm && s.pmTextActive]}>{pm}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TouchableOpacity
                style={[s.createBtn, creating && { opacity: 0.7 }]}
                onPress={handleCreateBill}
                disabled={creating}
              >
                <Text style={s.createBtnText}>
                  {creating ? "Creating..." : `Create Bill · ₹${totalAmount.toFixed(2)}`}
                </Text>
              </TouchableOpacity>
              <View style={{ height: 8 }} />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ───────────────────────────────────────────────────────── */}
      {/* CUSTOMER SELECT MODAL                                     */}
      {/* ───────────────────────────────────────────────────────── */}
      <Modal visible={showCustomerSelect} animationType="slide" transparent onRequestClose={() => setShowCustomerSelect(false)}>
        <View style={s.modalOverlay}>
          <View style={[s.cartModal, { maxHeight: "70%" }]}>
            <View style={s.modalHandle} />
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>Select Customer</Text>
              <TouchableOpacity style={s.closeBtn} onPress={() => setShowCustomerSelect(false)}>
                <Feather name="x" size={18} color={colors.foreground} />
              </TouchableOpacity>
            </View>
            <View style={{ paddingHorizontal: 20, paddingBottom: 10 }}>
              <View style={[s.searchBox, { backgroundColor: colors.background }]}>
                <Feather name="search" size={16} color={colors.mutedForeground} />
                <TextInput
                  style={s.searchInput}
                  value={customerSearch}
                  onChangeText={setCustomerSearch}
                  placeholder="Search customers..."
                  placeholderTextColor={colors.mutedForeground}
                  autoFocus
                />
              </View>
            </View>
            <FlatList
              data={filteredCustomers}
              keyExtractor={(c) => c.id}
              renderItem={({ item: c }) => (
                <TouchableOpacity
                  style={{
                    paddingHorizontal: 20, paddingVertical: 14,
                    borderBottomWidth: 1, borderBottomColor: colors.border,
                    flexDirection: "row", alignItems: "center", gap: 12,
                    backgroundColor: selectedCustomer?.id === c.id ? colors.primaryLight : colors.card,
                  }}
                  onPress={() => {
                    setSelectedCustomer(c);
                    setShowCustomerSelect(false);
                    setCustomerSearch("");
                  }}
                >
                  <View style={[s.productIcon, { backgroundColor: colors.primaryLight }]}>
                    <Text style={{ fontSize: 16, fontWeight: "700", color: colors.primary, fontFamily: "Inter_700Bold" }}>
                      {c.name.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.cartItemName}>{c.name}</Text>
                    {c.phone ? <Text style={s.cartItemPrice}>{c.phone}</Text> : null}
                  </View>
                  {c.balance > 0 && (
                    <Text style={{ fontSize: 13, fontWeight: "600", color: colors.warning, fontFamily: "Inter_600SemiBold" }}>
                      ₹{c.balance.toFixed(0)} due
                    </Text>
                  )}
                </TouchableOpacity>
              )}
              ListEmptyComponent={
                <View style={{ padding: 40, alignItems: "center" }}>
                  <Text style={{ color: colors.mutedForeground, fontFamily: "Inter_400Regular" }}>No customers found</Text>
                </View>
              }
            />
          </View>
        </View>
      </Modal>

      {/* ───────────────────────────────────────────────────────── */}
      {/* BARCODE SCANNER                                           */}
      {/* ───────────────────────────────────────────────────────── */}
      <Modal visible={showScanner} animationType="slide" onRequestClose={() => setShowScanner(false)}>
        <View style={s.scannerContainer}>
          <CameraView
            style={StyleSheet.absoluteFill}
            facing="back"
            barcodeScannerSettings={{
              barcodeTypes: ["qr","ean13","ean8","code128","code39","code93","upc_a","upc_e","pdf417","datamatrix","itf14"],
            }}
            onBarcodeScanned={handleBarcodeScanned}
          />
          <View style={s.scannerOverlay} pointerEvents="none">
            <View style={s.scannerTop} />
            <View style={s.scannerMiddleRow}>
              <View style={s.scannerSide} />
              <View style={s.scannerViewfinder}>
                <View style={[s.scannerCorner, s.scannerCornerTL]} />
                <View style={[s.scannerCorner, s.scannerCornerTR]} />
                <View style={[s.scannerCorner, s.scannerCornerBL]} />
                <View style={[s.scannerCorner, s.scannerCornerBR]} />
              </View>
              <View style={s.scannerSide} />
            </View>
            <View style={s.scannerBottom} />
          </View>
          <View style={[s.scannerHeader, { paddingTop: insets.top + 12 }]}>
            <TouchableOpacity style={s.scannerCloseBtn} onPress={() => setShowScanner(false)}>
              <Feather name="x" size={22} color="#FFFFFF" />
            </TouchableOpacity>
            <Text style={s.scannerTitle}>Scan Barcode / QR</Text>
            <View style={{ width: 44 }} />
          </View>
          {scanFeedback && (
            <View style={s.scanFeedback}>
              <Text style={s.scanFeedbackText}>{scanFeedback}</Text>
            </View>
          )}
          <View style={[s.scannerFooter, { paddingBottom: insets.bottom + 24 }]}>
            <Text style={s.scannerHint}>Point camera at barcode or QR code</Text>
            <Text style={s.scannerHintSub}>Products must have a matching SKU saved</Text>
          </View>
        </View>
      </Modal>

      {/* ───────────────────────────────────────────────────────── */}
      {/* BILL SUCCESS MODAL                                        */}
      {/* ───────────────────────────────────────────────────────── */}
      <Modal
        visible={lastInvoice !== null}
        animationType="slide"
        transparent
        onRequestClose={() => setLastInvoice(null)}
      >
        <View style={[s.modalOverlay, { justifyContent: "flex-end" }]}>
          <View style={s.successModal}>
            <View style={s.modalHandle} />
            <View style={s.successIcon}>
              <Feather name="check-circle" size={32} color={colors.success} />
            </View>
            <Text style={s.successTitle}>Bill Created!</Text>
            <Text style={s.successAmount}>₹{lastInvoice?.total.toFixed(2)}</Text>
            <Text style={s.successInvNum}>#{lastInvoice?.invoiceNumber}</Text>

            <View style={s.successBtns}>
              {/* WhatsApp */}
              <TouchableOpacity style={s.waShareBtn} onPress={shareOnWhatsApp}>
                <MaterialCommunityIcons name="whatsapp" size={20} color="#FFFFFF" />
                <Text style={s.successBtnText}>Share via WhatsApp</Text>
              </TouchableOpacity>

              {/* PDF + Thermal row */}
              <View style={s.actionRow}>
                {/* PDF */}
                <TouchableOpacity
                  style={[s.actionBtn, { backgroundColor: colors.info, opacity: pdfLoading ? 0.7 : 1 }]}
                  onPress={handleSharePDF}
                  disabled={pdfLoading}
                >
                  {pdfLoading ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Feather name="file-text" size={16} color="#FFFFFF" />
                  )}
                  <Text style={s.successBtnText}>{pdfLoading ? "Saving..." : "PDF"}</Text>
                </TouchableOpacity>

                {/* Thermal Print */}
                <TouchableOpacity
                  style={[s.actionBtn, { backgroundColor: "#7C3AED" }]}
                  onPress={handleOpenPrinterModal}
                  disabled={btPrinting}
                >
                  <MaterialCommunityIcons name="printer" size={16} color="#FFFFFF" />
                  <Text style={s.successBtnText}>Print</Text>
                </TouchableOpacity>
              </View>

              {/* New Bill */}
              <TouchableOpacity style={s.newBillBtn} onPress={() => setLastInvoice(null)}>
                <Text style={[s.successBtnText, { color: colors.foreground }]}>New Bill</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ───────────────────────────────────────────────────────── */}
      {/* BLUETOOTH PRINTER SELECT MODAL                            */}
      {/* ───────────────────────────────────────────────────────── */}
      <Modal
        visible={showPrinterModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowPrinterModal(false)}
      >
        <View style={s.modalOverlay}>
          <View style={[s.cartModal, { maxHeight: "60%" }]}>
            <View style={s.modalHandle} />
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>Select Printer</Text>
              <TouchableOpacity style={s.closeBtn} onPress={() => setShowPrinterModal(false)}>
                <Feather name="x" size={18} color={colors.foreground} />
              </TouchableOpacity>
            </View>

            {btScanning ? (
              <View style={{ padding: 40, alignItems: "center" }}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={{ marginTop: 12, color: colors.mutedForeground, fontFamily: "Inter_400Regular" }}>
                  Scanning for Bluetooth printers...
                </Text>
              </View>
            ) : btDevices.length === 0 ? (
              <View style={{ padding: 40, alignItems: "center" }}>
                <MaterialCommunityIcons name="printer-off" size={40} color={colors.border} />
                <Text style={{ marginTop: 12, color: colors.mutedForeground, fontFamily: "Inter_400Regular", textAlign: "center" }}>
                  No paired printers found.{"\n"}Pair your printer in Android Bluetooth Settings first.
                </Text>
              </View>
            ) : (
              <FlatList
                data={btDevices}
                keyExtractor={(d) => d.id}
                renderItem={({ item: device }) => (
                  <TouchableOpacity
                    style={s.deviceItem}
                    onPress={() => handlePrintBluetooth(device)}
                    disabled={btPrinting}
                  >
                    <MaterialCommunityIcons name="printer" size={24} color={colors.primary} />
                    <View style={{ flex: 1 }}>
                      <Text style={s.deviceName}>{device.name}</Text>
                      <Text style={s.deviceAddr}>{device.address}</Text>
                    </View>
                    {btPrinting ? (
                      <ActivityIndicator size="small" color={colors.primary} />
                    ) : (
                      <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
                    )}
                  </TouchableOpacity>
                )}
              />
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}
