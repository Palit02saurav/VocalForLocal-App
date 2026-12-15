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

export default function ServiceCard({
  service,
  width,
  wishlistItemId,
  booked,
  onToggleWishlist,
}) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const wishlisted = !!wishlistItemId;

  const handleBook = async () => {
    if (adding || booked) return;
    setAdding(true);
    const result = await addToCart({ productId: service.id, type: "service" });
    setAdding(false);
    if (result.requiresLogin) router.push("/login");
    else if (!result.success)
      showToast(result.message || "Could not book service.", "error");
  };

  return (
    <View style={[styles.card, { width }]}>
      <View style={styles.imgWrap}>
        <Image
          source={{ uri: service.img }}
          style={styles.img}
          contentFit="cover"
        />
        <Pressable
          style={styles.heart}
          onPress={() => onToggleWishlist(service)}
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
          {service.name}
        </Text>
        <Text style={styles.seller} numberOfLines={1}>
          {service.seller?.store_name || ""}
        </Text>
        <View style={styles.meta}>
          <Text style={styles.price}>
            ₹{Number(service.price || 0).toLocaleString("en-IN")}
          </Text>
          <Text style={styles.rating}>
            ⭐ {service.avg_rating ?? 0} ({service.review_count ?? 0})
          </Text>
        </View>

        <Pressable
          style={[styles.bookBtn, booked && styles.bookedBtn]}
          onPress={handleBook}
          disabled={adding || booked}
        >
          {adding ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.bookText}>
              {booked ? "✓ Booked" : "📋 Book Now"}
            </Text>
          )}
        </Pressable>
        <Pressable
          style={styles.detailsBtn}
          onPress={() => router.push(`/services/${service.slug}`)}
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
  seller: { fontSize: 11.5, color: "#888" },
  meta: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 3,
  },
  price: { fontSize: 14, fontWeight: "700", color: "#1a1a1a" },
  rating: { fontSize: 10.5, color: "#666" },
  bookBtn: {
    marginTop: 8,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  bookedBtn: { backgroundColor: "#9bbfac" },
  bookText: { color: "#fff", fontSize: 12.5, fontWeight: "600" },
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
