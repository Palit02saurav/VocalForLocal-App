import { useState } from "react";
import {
  View,
  Text,
  Pressable,
  ActivityIndicator,
  StyleSheet,
} from "react-native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { addToCart } from "@/lib/cart";
import { showToast } from "@/lib/toast";
import { colors } from "@/lib/theme";

export default function ShopProductCard({
  product,
  width,
  wishlistItemId,
  onToggleWishlist,
}) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const wishlisted = !!wishlistItemId;

  const handleAddToCart = async () => {
    if (adding) return;
    setAdding(true);
    const result = await addToCart({ productId: product.id, type: "product" });
    setAdding(false);
    if (result.requiresLogin) router.push("/login");
    else if (!result.success)
      showToast(result.message || "Could not add to cart.", "error");
  };

  const sellerName =
    product.seller?.store_name || product.vendor?.full_name || "";

  return (
    <View style={[styles.card, { width }]}>
      <View style={styles.imgWrap}>
        <Image
          source={{ uri: product.img }}
          style={styles.img}
          contentFit="cover"
        />
        {product.badge ? (
          <View
            style={[
              styles.badge,
              {
                backgroundColor:
                  product.badge === "Bestseller" ? "#e07b2a" : "#2d6a4f",
              },
            ]}
          >
            <Text style={styles.badgeText}>{product.badge}</Text>
          </View>
        ) : null}
        {product.delivery_type === "Fresh" ? (
          <View style={styles.fresh}>
            <Text style={styles.freshText}>⚡ 10-Min Delivery</Text>
          </View>
        ) : null}
        <Pressable
          style={styles.heart}
          onPress={() => onToggleWishlist(product)}
          hitSlop={6}
        >
          <Ionicons
            name={wishlisted ? "heart" : "heart-outline"}
            size={17}
            color={wishlisted ? "#e63946" : "#666"}
          />
        </Pressable>
      </View>

      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={2}>
          {product.name}
        </Text>
        <View style={styles.sellerRow}>
          <Text style={styles.seller} numberOfLines={1}>
            {sellerName}
          </Text>
          <Ionicons name="checkmark-circle" size={13} color={colors.green} />
        </View>
        <View style={styles.meta}>
          <Text style={styles.price}>
            ₹{Number(product.price || 0).toLocaleString("en-IN")}
          </Text>
          <Text style={styles.rating}>
            ⭐ {product.rating} ({product.reviews})
          </Text>
        </View>
        <Text style={styles.distance}>📍 {product.distance}</Text>

        <Pressable
          style={styles.cartBtn}
          onPress={handleAddToCart}
          disabled={adding}
        >
          {adding ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.cartText}>🛒 Add to Cart</Text>
          )}
        </Pressable>
        <Pressable
          style={styles.detailsBtn}
          onPress={() => router.push(`/shop/${product.slug}`)}
        >
          <Text style={styles.detailsText}>View Details</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#eee",
    borderRadius: 10,
    overflow: "hidden",
  },
  imgWrap: { width: "100%", height: 140, backgroundColor: "#f3f3f3" },
  img: { width: "100%", height: "100%" },
  badge: {
    position: "absolute",
    top: 8,
    left: 8,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 4,
  },
  badgeText: { color: "#fff", fontSize: 10.5, fontWeight: "700" },
  fresh: {
    position: "absolute",
    left: 8,
    bottom: 8,
    backgroundColor: "#fff",
    borderRadius: 10,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  freshText: { fontSize: 10, fontWeight: "700", color: "#2d6a4f" },
  heart: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    elevation: 2,
  },
  info: { padding: 10, gap: 3 },
  name: { fontSize: 13.5, fontWeight: "600", color: "#1a1a1a", minHeight: 36 },
  sellerRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  seller: { fontSize: 11.5, color: "#888", flexShrink: 1 },
  meta: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 3,
  },
  price: { fontSize: 14, fontWeight: "700", color: "#1a1a1a" },
  rating: { fontSize: 10.5, color: "#666" },
  distance: { fontSize: 11, color: "#888" },
  cartBtn: {
    marginTop: 8,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  cartText: { color: "#fff", fontSize: 12.5, fontWeight: "600" },
  detailsBtn: {
    marginTop: 6,
    height: 32,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: "#ddd",
    alignItems: "center",
    justifyContent: "center",
  },
  detailsText: { color: "#555", fontSize: 12, fontWeight: "600" },
});
