import { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  Pressable,
  TextInput,
  Alert,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import Screen from "@/components/Screen";
import { colors } from "@/lib/theme";
import {
  getCart,
  updateCartQuantity,
  removeFromCart,
  clearCart,
} from "@/lib/cart";
import { validateCoupon, getSavedCoupon, saveCoupon } from "@/lib/coupons";
import { getCurrentUser } from "@/lib/auth";
import { onStorage } from "@/lib/events";
import { showToast } from "@/lib/toast";

const inr = (n) => `₹${Number(n).toLocaleString("en-IN")}`;
const qtyOf = (arr) => arr.reduce((s, i) => s + i.quantity, 0);
const sumOf = (arr) => arr.reduce((s, i) => s + i.price * i.quantity, 0);

function Section({ title, icon, color, items, hideQty, onQty, onRemove }) {
  return (
    <View style={styles.section}>
      <View style={[styles.sectionHead, { backgroundColor: color }]}>
        <Ionicons name={icon} size={18} color="#fff" />
        <Text style={styles.sectionTitle}>
          {title} ({qtyOf(items)})
        </Text>
      </View>

      {items.map((item, index) => (
        <View
          key={item.cartItemId}
          style={[styles.row, index > 0 && styles.rowBorder]}
        >
          <Image
            source={{ uri: item.image }}
            style={styles.img}
            contentFit="cover"
          />
          <View style={styles.rowBody}>
            <Text style={styles.name} numberOfLines={2}>
              {item.name}
            </Text>
            {item.isFreshDelivery ? (
              <Text style={styles.fresh}>⚡ 10-Min Delivery</Text>
            ) : item.seller ? (
              <Text style={styles.seller} numberOfLines={1}>
                {item.seller}
              </Text>
            ) : null}
            <Text style={styles.unit}>
              {item.price > 0 ? inr(item.price) : "—"}
            </Text>

            <View style={styles.rowFoot}>
              {!hideQty ? (
                <View style={styles.qty}>
                  <Pressable
                    style={styles.qtyBtn}
                    onPress={() => onQty(item.cartItemId, -1)}
                  >
                    <Text style={styles.qtyBtnText}>−</Text>
                  </Pressable>
                  <Text style={styles.qtyNum}>{item.quantity}</Text>
                  <Pressable
                    style={styles.qtyBtn}
                    onPress={() => onQty(item.cartItemId, 1)}
                  >
                    <Text style={styles.qtyBtnText}>+</Text>
                  </Pressable>
                </View>
              ) : (
                <View />
              )}
              <Text style={styles.lineTotal}>
                {item.price > 0 ? inr(item.price * item.quantity) : "—"}
              </Text>
            </View>
          </View>

          <Pressable onPress={() => onRemove(item.cartItemId)} hitSlop={8}>
            <Ionicons name="trash-outline" size={20} color="#d64545" />
          </Pressable>
        </View>
      ))}
    </View>
  );
}

export default function Cart() {
  const router = useRouter();
  const [user, setUser] = useState(getCurrentUser());
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [promoCode, setPromoCode] = useState("");
  const [applied, setApplied] = useState(null);
  const [promoMsg, setPromoMsg] = useState({ text: "", ok: false });

  const load = useCallback(async () => {
    const current = getCurrentUser();
    setUser(current);
    setItems(current ? await getCart() : []);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
    return onStorage(load);
  }, [load]);

  // Re-check the coupon whenever the cart changes (same as the website)
  useEffect(() => {
    const code = applied?.code || getSavedCoupon();
    if (!code || items.length === 0) return;
    let alive = true;
    validateCoupon(code, items).then((r) => {
      if (!alive) return;
      if (r.success) {
        setApplied({ code: r.code, title: r.title, discount: r.discount });
        setPromoCode(r.code);
      } else {
        setApplied(null);
        saveCoupon("");
        setPromoMsg({ text: r.message, ok: false });
      }
    });
    return () => {
      alive = false;
    };
  }, [items]);

  const handleApplyPromo = async () => {
    if (!promoCode.trim()) return;
    const r = await validateCoupon(promoCode.trim(), items);
    if (!r.success) {
      setApplied(null);
      saveCoupon("");
      setPromoMsg({ text: r.message, ok: false });
      return;
    }
    setApplied({ code: r.code, title: r.title, discount: r.discount });
    setPromoCode(r.code);
    saveCoupon(r.code);
    setPromoMsg({
      text: `${r.code} applied. You saved ${inr(r.discount)}.`,
      ok: true,
    });
  };

  const handleRemovePromo = () => {
    setApplied(null);
    setPromoCode("");
    saveCoupon("");
    setPromoMsg({ text: "", ok: false });
  };

  const handleQty = async (cartItemId, delta) => {
    const item = items.find((i) => i.cartItemId === cartItemId);
    if (!item || item.quantity + delta < 1) return;
    const r = await updateCartQuantity(cartItemId, item.quantity + delta);
    if (!r.success) showToast(r.message, "error");
  };

  const handleRemove = async (cartItemId) => {
    const r = await removeFromCart(cartItemId);
    if (!r.success) showToast(r.message, "error");
  };

  const handleClear = () => {
    Alert.alert("Clear cart", "Remove all items from your cart?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Clear",
        style: "destructive",
        onPress: async () => {
          await clearCart();
          handleRemovePromo();
        },
      },
    ]);
  };

  const handleCheckout = () => {
    if (items.length === 0) return;
    router.push("/checkout");
  };

  if (loading) {
    return (
      <Screen footer={false}>
        <View style={styles.center}>
          <ActivityIndicator color={colors.green} />
        </View>
      </Screen>
    );
  }

  if (!user) {
    return (
      <Screen>
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>🔒</Text>
          <Text style={styles.emptyTitle}>Sign in to view your cart</Text>
          <Text style={styles.emptyText}>
            Your cart is saved to your account.
          </Text>
          <Pressable
            style={styles.primaryBtn}
            onPress={() => router.push("/login")}
          >
            <Text style={styles.primaryText}>Sign in</Text>
          </Pressable>
        </View>
      </Screen>
    );
  }

  if (items.length === 0) {
    return (
      <Screen>
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>🛒</Text>
          <Text style={styles.emptyTitle}>Your cart is empty</Text>
          <Text style={styles.emptyText}>
            Looks like you have not added anything yet.
          </Text>
          <Pressable
            style={styles.primaryBtn}
            onPress={() => router.push("/shop")}
          >
            <Text style={styles.primaryText}>Start Shopping</Text>
          </Pressable>
        </View>
      </Screen>
    );
  }

  const productItems = items.filter(
    (i) => (i.type || "product") === "product" && !i.isFreshDelivery,
  );
  const serviceItems = items.filter((i) => i.type === "service");
  const tenMinItems = items.filter((i) => i.isFreshDelivery);
  const subtotal = sumOf(items);
  const deliveryFee = 0;
  const discount = applied ? applied.discount : 0;
  const total = subtotal + deliveryFee - discount;

  return (
    <Screen>
      <View style={styles.page}>
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>My Cart ({items.length})</Text>
            <Text style={styles.subtitle}>
              Review your items before checkout.
            </Text>
          </View>
          <Pressable onPress={() => router.push("/shop")}>
            <Text style={styles.link}>← Continue Shopping</Text>
          </Pressable>
        </View>

        {productItems.length > 0 && (
          <Section
            title="Products"
            icon="bag-handle-outline"
            color={colors.green}
            items={productItems}
            onQty={handleQty}
            onRemove={handleRemove}
          />
        )}
        {serviceItems.length > 0 && (
          <Section
            title="Services"
            icon="construct-outline"
            color="#2f5fd0"
            items={serviceItems}
            hideQty
            onQty={handleQty}
            onRemove={handleRemove}
          />
        )}
        {tenMinItems.length > 0 && (
          <Section
            title="10-Min Fresh Delivery"
            icon="flash-outline"
            color="#c97a2e"
            items={tenMinItems}
            onQty={handleQty}
            onRemove={handleRemove}
          />
        )}

        <View style={styles.card}>
          <View style={styles.promoRow}>
            <Ionicons name="pricetag-outline" size={20} color={colors.green} />
            <TextInput
              style={styles.promoInput}
              placeholder="Enter promo code"
              placeholderTextColor="#999"
              autoCapitalize="characters"
              value={promoCode}
              onChangeText={setPromoCode}
              editable={!applied}
            />
            <Pressable
              style={styles.applyBtn}
              onPress={applied ? handleRemovePromo : handleApplyPromo}
            >
              <Text style={styles.applyText}>
                {applied ? "Remove" : "Apply"}
              </Text>
            </Pressable>
          </View>
          {!!promoMsg.text && (
            <Text
              style={[
                styles.promoMsg,
                { color: promoMsg.ok ? colors.green : "#d64545" },
              ]}
            >
              {promoMsg.text}
            </Text>
          )}
          <Pressable style={styles.clearBtn} onPress={handleClear}>
            <Ionicons name="trash-outline" size={16} color="#d64545" />
            <Text style={styles.clearText}>Clear Cart</Text>
          </Pressable>
        </View>

        <View style={styles.card}>
          <Text style={styles.summaryTitle}>Order Summary</Text>

          {productItems.length > 0 && (
            <SummaryRow
              label={`Products (${qtyOf(productItems)})`}
              value={inr(sumOf(productItems))}
            />
          )}
          {serviceItems.length > 0 && (
            <SummaryRow
              label={`Services (${qtyOf(serviceItems)})`}
              value={inr(sumOf(serviceItems))}
            />
          )}
          {tenMinItems.length > 0 && (
            <SummaryRow
              label={`10-Min Delivery (${qtyOf(tenMinItems)})`}
              value={inr(sumOf(tenMinItems))}
            />
          )}

          <View style={styles.divider} />
          <SummaryRow label="Subtotal" value={inr(subtotal)} strong />
          <SummaryRow label="Delivery Fee" value={inr(deliveryFee)} />
          <SummaryRow label="Discount" value={`- ${inr(discount)}`} />

          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total Amount</Text>
            <Text style={styles.totalValue}>{inr(total)}</Text>
          </View>

          <Pressable style={styles.checkoutBtn} onPress={handleCheckout}>
            <Ionicons name="lock-closed" size={18} color="#fff" />
            <Text style={styles.checkoutText}>Proceed to Checkout</Text>
          </Pressable>
          <Text style={styles.secure}>
            🛡️ Your payment information is safe and secure.
          </Text>
        </View>
      </View>
    </Screen>
  );
}

function SummaryRow({ label, value, strong }) {
  return (
    <View style={styles.sumRow}>
      <Text style={[styles.sumLabel, strong && styles.sumStrong]}>{label}</Text>
      <Text style={[styles.sumValue, strong && styles.sumStrong]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 40,
  },
  page: { padding: 14, gap: 14 },
  header: { flexDirection: "row", alignItems: "center", gap: 10 },
  title: { fontSize: 22, fontWeight: "800", color: colors.text },
  subtitle: { fontSize: 13, color: colors.muted, marginTop: 2 },
  link: { fontSize: 13, fontWeight: "700", color: colors.green },

  section: {
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  sectionHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  sectionTitle: { color: "#fff", fontSize: 15, fontWeight: "800" },
  row: { flexDirection: "row", gap: 12, padding: 12, alignItems: "flex-start" },
  rowBorder: { borderTopWidth: 1, borderTopColor: "#eee" },
  img: { width: 72, height: 72, borderRadius: 8, backgroundColor: "#f3f3f3" },
  rowBody: { flex: 1, gap: 3 },
  name: { fontSize: 14, fontWeight: "700", color: colors.text },
  seller: { fontSize: 12, color: "#888" },
  fresh: { fontSize: 11.5, fontWeight: "700", color: "#c97a2e" },
  unit: { fontSize: 13, color: "#555" },
  rowFoot: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 4,
  },
  qty: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
  },
  qtyBtn: {
    width: 32,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  qtyBtnText: { fontSize: 18, fontWeight: "700", color: colors.green },
  qtyNum: {
    minWidth: 28,
    textAlign: "center",
    fontSize: 14,
    fontWeight: "700",
  },
  lineTotal: { fontSize: 15, fontWeight: "800", color: colors.text },

  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    gap: 10,
  },
  promoRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  promoInput: {
    flex: 1,
    height: 42,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    fontSize: 14,
    color: colors.text,
  },
  applyBtn: {
    height: 42,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  applyText: { color: "#fff", fontWeight: "700", fontSize: 13.5 },
  promoMsg: { fontSize: 13 },
  clearBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
  },
  clearText: { color: "#d64545", fontWeight: "700", fontSize: 13.5 },

  summaryTitle: { fontSize: 17, fontWeight: "800", color: colors.text },
  sumRow: { flexDirection: "row", justifyContent: "space-between" },
  sumLabel: { fontSize: 14, color: "#555" },
  sumValue: { fontSize: 14, color: "#333" },
  sumStrong: { fontWeight: "800", color: colors.text },
  divider: { height: 1, backgroundColor: "#eee" },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#eee",
  },
  totalLabel: { fontSize: 16, fontWeight: "800", color: colors.text },
  totalValue: { fontSize: 22, fontWeight: "800", color: colors.green },
  checkoutBtn: {
    height: 50,
    borderRadius: 10,
    backgroundColor: colors.green,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  checkoutText: { color: "#fff", fontSize: 15.5, fontWeight: "800" },
  secure: { textAlign: "center", fontSize: 12, color: colors.muted },

  empty: { alignItems: "center", padding: 40, gap: 10 },
  emptyIcon: { fontSize: 48 },
  emptyTitle: { fontSize: 20, fontWeight: "800", color: colors.text },
  emptyText: { fontSize: 14, color: colors.muted, textAlign: "center" },
  primaryBtn: {
    marginTop: 8,
    height: 46,
    paddingHorizontal: 28,
    borderRadius: 10,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryText: { color: "#fff", fontWeight: "700", fontSize: 15 },
});
