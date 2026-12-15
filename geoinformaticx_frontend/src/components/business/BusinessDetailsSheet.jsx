import { useState } from "react";
import {
  Modal,
  View,
  Text,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { addToCart, updateCartQuantity } from "@/lib/cart";
import { showToast } from "@/lib/toast";
import { colors } from "@/lib/theme";

const FEATURES = {
  vegetables: [
    "Farm Fresh",
    "Pesticide Free",
    "Rich in Nutrition",
    "Daily Supply",
  ],
  fruits: [
    "Naturally Ripe",
    "Chemical Free",
    "Rich in Vitamins",
    "Fresh Delivery",
  ],
  fish: [
    "Fresh Catch",
    "Hygienically Cleaned",
    "Properly Stored",
    "Same Day Delivery",
  ],
  milk: [
    "A2 Milk",
    "Rich Nutrition",
    "Hygienically Packed",
    "Pure Buffalo Milk",
  ],
};

export default function BusinessDetailsSheet({ biz, cartEntry, onClose }) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const [qty, setQty] = useState(cartEntry?.quantity || 1);
  const [imgIdx, setImgIdx] = useState(0);
  const [busy, setBusy] = useState(false);

  if (!biz) return null;

  const images = biz.images?.length ? biz.images : [biz.img];
  const features = FEATURES[biz.category?.toLowerCase()] || [];

  // returns true when the cart now holds this item
  const saveToCart = async () => {
    if (cartEntry) {
      const r = await updateCartQuantity(cartEntry.cartItemId, qty);
      if (!r.success) {
        showToast(r.message || "Could not update cart.", "error");
        return false;
      }
      showToast("Cart updated!");
      return true;
    }
    const r = await addToCart({ productId: biz.id, type: "product" }, qty);
    if (r.requiresLogin) {
      onClose();
      router.push("/login");
      return false;
    }
    if (!r.success) {
      showToast(r.message || "Could not add to cart.", "error");
      return false;
    }
    return true;
  };

  const handleAdd = async () => {
    if (busy) return;
    setBusy(true);
    await saveToCart();
    setBusy(false);
  };

  const handleBuyNow = async () => {
    if (busy) return;
    setBusy(true);
    const ok = await saveToCart();
    setBusy(false);
    if (ok) {
      onClose();
      router.push("/checkout");
    }
  };

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => {}}>
          <ScrollView showsVerticalScrollIndicator={false}>
            <View>
              <ScrollView
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onMomentumScrollEnd={(e) =>
                  setImgIdx(Math.round(e.nativeEvent.contentOffset.x / width))
                }
              >
                {images.map((src, i) => (
                  <Image
                    key={i}
                    source={{ uri: src }}
                    style={{ width, height: 240 }}
                    resizeMode="cover"
                  />
                ))}
              </ScrollView>
              <Pressable style={styles.close} onPress={onClose} hitSlop={10}>
                <Text style={styles.closeText}>×</Text>
              </Pressable>
              {images.length > 1 && (
                <View style={styles.counter}>
                  <Text style={styles.counterText}>
                    {imgIdx + 1} / {images.length}
                  </Text>
                </View>
              )}
            </View>

            <View style={styles.body}>
              <View style={styles.titleRow}>
                <Text style={styles.name}>{biz.name}</Text>
                {biz.rating != null && (
                  <Text style={styles.rating}>
                    ⭐ {biz.rating} ({biz.reviews} reviews)
                  </Text>
                )}
              </View>
              <Text style={styles.location}>
                📍 {biz.address || biz.distance || ""}
              </Text>

              {features.length > 0 && (
                <View style={styles.features}>
                  {features.map((f) => (
                    <View key={f} style={styles.feature}>
                      <Ionicons
                        name="checkmark-circle-outline"
                        size={16}
                        color={colors.green}
                      />
                      <Text style={styles.featureText}>{f}</Text>
                    </View>
                  ))}
                </View>
              )}

              <View style={styles.priceRow}>
                <View>
                  <Text style={styles.price}>
                    ₹{Number(biz.price || 0).toLocaleString("en-IN")}
                    {biz.unit ? (
                      <Text style={styles.unit}> {biz.unit}</Text>
                    ) : null}
                  </Text>
                  <Text style={styles.tax}>Inclusive of all taxes</Text>
                </View>
                <View style={styles.stepper}>
                  <Pressable
                    style={styles.stepBtn}
                    onPress={() => setQty((q) => Math.max(1, q - 1))}
                  >
                    <Text style={styles.stepText}>−</Text>
                  </Pressable>
                  <Text style={styles.stepVal}>{qty}</Text>
                  <Pressable
                    style={styles.stepBtn}
                    onPress={() => setQty((q) => q + 1)}
                  >
                    <Text style={styles.stepText}>+</Text>
                  </Pressable>
                </View>
              </View>

              <View style={styles.actionRow}>
                <Pressable
                  style={[styles.addBtn, busy && { opacity: 0.6 }]}
                  onPress={handleAdd}
                >
                  <Text style={styles.addText}>
                    🛒 {cartEntry ? "Update Cart" : "Add to Cart"}
                  </Text>
                </Pressable>
                <Pressable
                  style={[styles.buyBtn, busy && { opacity: 0.6 }]}
                  onPress={handleBuyNow}
                >
                  <Text style={styles.buyText}>Buy Now</Text>
                </Pressable>
              </View>
            </View>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    overflow: "hidden",
    maxHeight: "92%",
  },
  close: {
    position: "absolute",
    top: 12,
    right: 12,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "rgba(255,255,255,0.92)",
    alignItems: "center",
    justifyContent: "center",
  },
  closeText: { fontSize: 22, color: "#333", marginTop: -2 },
  counter: {
    position: "absolute",
    bottom: 10,
    right: 12,
    backgroundColor: "rgba(0,0,0,0.55)",
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  counterText: { color: "#fff", fontSize: 11.5 },
  body: { padding: 16, gap: 10 },
  titleRow: { gap: 4 },
  name: { fontSize: 19, fontWeight: "800", color: "#1a1a1a" },
  rating: { fontSize: 13, color: "#555" },
  location: { fontSize: 13, color: "#666" },
  features: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  feature: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.soft,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  featureText: { fontSize: 12, color: colors.green, fontWeight: "600" },
  priceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 4,
  },
  price: { fontSize: 22, fontWeight: "800", color: "#1a1a1a" },
  unit: { fontSize: 13, fontWeight: "500", color: "#777" },
  tax: { fontSize: 11.5, color: "#999", marginTop: 2 },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: colors.green,
  },
  stepBtn: {
    width: 38,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  stepText: { fontSize: 20, color: colors.green, fontWeight: "700" },
  stepVal: {
    minWidth: 26,
    textAlign: "center",
    fontSize: 15,
    fontWeight: "700",
  },
  actionRow: { flexDirection: "row", gap: 10, marginTop: 6, marginBottom: 14 },
  addBtn: {
    flex: 1,
    height: 48,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  addText: { color: colors.green, fontSize: 14, fontWeight: "700" },
  buyBtn: {
    flex: 1,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  buyText: { color: "#fff", fontSize: 14, fontWeight: "700" },
});
