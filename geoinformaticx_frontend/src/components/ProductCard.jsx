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

export default function ProductCard({
  item,
  type = "product",
  wishlistItemId,
  onToggleWishlist,
  inCart = false,
}) {
  const router = useRouter();
  const wishlisted = !!wishlistItemId;
  const [adding, setAdding] = useState(false);

  const handleAddToCart = async () => {
    if (adding) return;
    setAdding(true);
    const result = await addToCart({ productId: item.id, type });
    setAdding(false);
    if (result.requiresLogin) router.push("/login");
    else if (!result.success) {
      showToast(result.message || "Could not add to cart.", "error");
    }
  };

  const isService = type === "service";
  const disabled = isService && inCart;

  return (
    <View style={styles.card}>
      <View style={styles.imgWrap}>
        <Image
          source={{ uri: item.img }}
          style={styles.img}
          contentFit="cover"
        />
        {item.badge ? (
          <View
            style={[
              styles.badge,
              {
                backgroundColor:
                  item.badge === "Bestseller" ? "#e07b2a" : "#2d6a4f",
              },
            ]}
          >
            <Text style={styles.badgeText}>{item.badge}</Text>
          </View>
        ) : null}
        <Pressable
          style={styles.heartBtn}
          onPress={() => onToggleWishlist?.(item, type)}
          hitSlop={6}
        >
          <Ionicons
            name={wishlisted ? "heart" : "heart-outline"}
            size={18}
            color={wishlisted ? "#e74c3c" : "#666"}
          />
        </Pressable>
        {item.district ? (
          <View style={styles.district}>
            <Text style={styles.districtText} numberOfLines={1}>
              Famous in {item.district}
            </Text>
          </View>
        ) : null}
      </View>

      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={2}>
          {item.name}
        </Text>
        <Text style={styles.seller} numberOfLines={1}>
          By {item.seller}
        </Text>
        <View style={styles.meta}>
          <Text style={styles.price}>{item.price}</Text>
          <Text style={styles.rating}>
            ⭐ {item.rating} ({item.reviews})
          </Text>
        </View>

        <Pressable
          style={[styles.cartBtn, disabled && { opacity: 0.6 }]}
          onPress={handleAddToCart}
          disabled={disabled || adding}
        >
          {adding ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.cartBtnText}>
              {isService
                ? inCart
                  ? "✓ Booked"
                  : "📋 Book Now"
                : "🛒 Add to Cart"}
            </Text>
          )}
        </Pressable>

        <Pressable
          style={styles.detailsBtn}
          onPress={() =>
            router.push(
              isService ? `/services/${item.slug}` : `/shop/${item.slug}`,
            )
          }
        >
          <Text style={styles.detailsText}>View Details</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 172,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#eee",
    borderRadius: 10,
    overflow: "hidden",
  },
  imgWrap: { width: "100%", height: 150, backgroundColor: "#f3f3f3" },
  img: { width: "100%", height: "100%" },
  badge: {
    position: "absolute",
    top: 8,
    left: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  badgeText: { color: "#fff", fontSize: 10.5, fontWeight: "700" },
  heartBtn: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    elevation: 2,
  },
  district: {
    position: "absolute",
    left: 8,
    right: 8,
    bottom: 8,
    backgroundColor: "rgba(31,41,55,0.88)",
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  districtText: { color: "#fff", fontSize: 10.5 },
  info: { padding: 10, gap: 3 },
  name: {
    fontSize: 13.5,
    fontWeight: "600",
    color: colors.text,
    minHeight: 36,
  },
  seller: { fontSize: 11.5, color: "#888" },
  meta: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 4,
  },
  price: { fontSize: 14, fontWeight: "700", color: colors.text },
  rating: { fontSize: 11, color: "#666" },
  cartBtn: {
    marginTop: 8,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  cartBtnText: { color: "#fff", fontSize: 13, fontWeight: "600" },
  detailsBtn: {
    marginTop: 6,
    height: 34,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: "#ddd",
    alignItems: "center",
    justifyContent: "center",
  },
  detailsText: { color: "#555", fontSize: 12.5, fontWeight: "600" },
});
