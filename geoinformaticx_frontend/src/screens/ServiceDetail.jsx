import { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  Pressable,
  ActivityIndicator,
  StyleSheet,
  useWindowDimensions,
} from "react-native";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import Screen from "@/components/Screen";
import api from "@/lib/api";
import { colors } from "@/lib/theme";
import { showToast } from "@/lib/toast";
import { addToCart, getCart } from "@/lib/cart";
import { getWishlist, addToWishlist, removeFromWishlist } from "@/lib/wishlist";
import { onStorage } from "@/lib/events";

function ReadMoreText({ text, limit = 260 }) {
  const [expanded, setExpanded] = useState(false);
  if (!text) return null;
  const isLong = text.length > limit;
  const shown =
    expanded || !isLong ? text : text.slice(0, limit).trimEnd() + "…";

  return (
    <Text style={styles.body}>
      {shown}
      {isLong && (
        <Text style={styles.readMore} onPress={() => setExpanded((e) => !e)}>
          {expanded ? " Read less" : " Read more"}
        </Text>
      )}
    </Text>
  );
}

function formatPriceLabel(service) {
  const amount = `₹${service.price.toLocaleString("en-IN")}`;
  switch (service.priceType) {
    case "Starting From":
      return `Starting from ${amount}`;
    case "Per Unit":
      return `${amount} ${service.priceUnit ? `/ ${service.priceUnit}` : "/ unit"}`;
    case "Hourly":
      return `${amount} / hour`;
    case "Monthly":
      return `${amount} / month`;
    default:
      return amount;
  }
}

const toService = (s) => ({
  id: s.id,
  name: s.name,
  slug: s.sku,
  seller: s.seller?.store_name || s.seller?.full_name || "Geomaticx",
  location: s.seller?.location || null,
  price: Number(s.price || 0),
  priceType: s.price_type || "Fixed",
  priceUnit: s.price_unit || null,
  duration: s.duration || null,
  coverageAreas: s.coverage_areas
    ? s.coverage_areas
        .split(",")
        .map((a) => a.trim())
        .filter(Boolean)
    : [],
  requirements: s.requirements || null,
  category: s.category,
  description: s.description || "No description provided.",
  img: s.image_url || "https://placehold.co/600x400/png?text=No+Image",
});

export default function ServiceDetail() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const slug = Array.isArray(params.slug) ? params.slug[0] : params.slug;
  const { width } = useWindowDimensions();

  const [service, setService] = useState(null);
  const [loading, setLoading] = useState(true);
  const [wishlistItemId, setWishlistItemId] = useState(null);
  const [booked, setBooked] = useState(false);
  const [booking, setBooking] = useState(false);

  /* ---------- data ---------- */

  useEffect(() => {
    let alive = true;
    setLoading(true);
    (async () => {
      try {
        const res = await api.get(`/services/public/${slug}`);
        const s = res.data.data?.service;
        if (alive) setService(s ? toService(s) : null);
      } catch (err) {
        console.log("Failed to load service:", err.message);
        if (alive) setService(null);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [slug]);

  const syncState = useCallback(async () => {
    if (!service) return;
    const [list, cart] = await Promise.all([getWishlist(), getCart()]);
    const match = list.find(
      (i) => i.type === "service" && String(i.id) === String(service.id),
    );
    setWishlistItemId(match ? match.wishlistItemId : null);
    setBooked(
      cart.some(
        (c) => c.type === "service" && String(c.id) === String(service.id),
      ),
    );
  }, [service]);

  useEffect(() => {
    syncState();
    return onStorage(syncState);
  }, [syncState]);

  /* ---------- loading / not found ---------- */

  if (loading) {
    return (
      <Screen>
        <View style={styles.center}>
          <ActivityIndicator color={colors.green} />
        </View>
      </Screen>
    );
  }

  if (!service) {
    return (
      <Screen>
        <View style={styles.center}>
          <Text style={styles.muted}>Service not found.</Text>
          <Pressable
            style={styles.outlineBtn}
            onPress={() => router.replace("/services")}
          >
            <Text style={styles.outlineBtnText}>Back to Services</Text>
          </Pressable>
        </View>
      </Screen>
    );
  }

  /* ---------- actions ---------- */

  const goBack = () =>
    router.canGoBack() ? router.back() : router.replace("/services");

  const toggleWishlist = async () => {
    if (wishlistItemId) {
      await removeFromWishlist(wishlistItemId);
    } else {
      const result = await addToWishlist({
        productId: service.id,
        type: "service",
      });
      if (result.requiresLogin) {
        router.push("/login");
        return;
      }
      if (!result.success) {
        showToast(result.message || "Could not update wishlist.", "error");
        return;
      }
    }
    syncState();
  };

  const handleBookNow = async () => {
    if (booking || booked) return;
    setBooking(true);
    const result = await addToCart({ productId: service.id, type: "service" });
    setBooking(false);
    if (result.requiresLogin) router.push("/login");
    else if (!result.success)
      showToast(result.message || "Could not book service.", "error");
  };

  /* ---------- render ---------- */

  return (
    <Screen>
      <View style={styles.crumb}>
        <Pressable onPress={goBack} hitSlop={8} style={styles.crumbBack}>
          <Ionicons name="chevron-back" size={18} color={colors.green} />
          <Text style={styles.crumbText}>Back</Text>
        </Pressable>
        <Pressable
          onPress={() =>
            router.push(
              `/services?category=${encodeURIComponent(service.category)}`,
            )
          }
          hitSlop={8}
        >
          <Text style={styles.crumbText} numberOfLines={1}>
            More in {service.category} ›
          </Text>
        </Pressable>
      </View>

      <View>
        <Image
          source={{ uri: service.img }}
          style={{ width, height: width * 0.7, backgroundColor: "#f3f3f3" }}
          contentFit="cover"
        />
        <Pressable style={styles.heart} onPress={toggleWishlist} hitSlop={6}>
          <Ionicons
            name={wishlistItemId ? "heart" : "heart-outline"}
            size={22}
            color={wishlistItemId ? "#e74c3c" : "#444"}
          />
        </Pressable>
      </View>

      <View style={styles.info}>
        <Text style={styles.name}>{service.name}</Text>
        <Text style={styles.seller}>By {service.seller}</Text>

        <View style={styles.metaRow}>
          {service.location ? (
            <Text style={styles.distance}>📍 {service.location}</Text>
          ) : null}
          <View style={styles.categoryPill}>
            <Text style={styles.categoryText}>{service.category}</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>About This Service</Text>
        <ReadMoreText text={service.description} />

        {service.duration ? (
          <View style={styles.infoRow}>
            <Text style={styles.infoIcon}>⏱️</Text>
            <Text style={styles.infoText}>
              <Text style={styles.strong}>Turnaround:</Text> {service.duration}
            </Text>
          </View>
        ) : null}

        {service.coverageAreas.length > 0 && (
          <View style={styles.infoRow}>
            <Text style={styles.infoIcon}>📍</Text>
            <Text style={styles.infoText}>
              <Text style={styles.strong}>Areas Served:</Text>{" "}
              {service.coverageAreas.join(", ")}
            </Text>
          </View>
        )}

        {service.requirements ? (
          <View style={{ gap: 8 }}>
            <Text style={styles.sectionTitle}>
              What You&apos;ll Need to Provide
            </Text>
            <ReadMoreText text={service.requirements} limit={150} />
          </View>
        ) : null}
      </View>

      <View style={styles.priceCard}>
        <View style={styles.priceRow}>
          <Text style={styles.priceLabel}>Price</Text>
          <Text style={styles.priceValue}>{formatPriceLabel(service)}</Text>
        </View>
        <Pressable
          style={[styles.bookBtn, booked && styles.bookedBtn]}
          onPress={handleBookNow}
          disabled={booking || booked}
        >
          {booking ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.bookText}>
              {booked ? "✓ Booked" : "📋 Book Now"}
            </Text>
          )}
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { paddingVertical: 80, alignItems: "center", gap: 14 },
  muted: { fontSize: 13, color: "#777" },
  outlineBtn: {
    paddingHorizontal: 18,
    height: 38,
    borderRadius: 19,
    borderWidth: 1.5,
    borderColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  outlineBtnText: { color: colors.green, fontWeight: "600" },

  crumb: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: colors.page,
  },
  crumbBack: { flexDirection: "row", alignItems: "center" },
  crumbText: { fontSize: 13, color: colors.green, fontWeight: "600" },

  heart: {
    position: "absolute",
    top: 12,
    right: 12,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    elevation: 3,
  },

  info: { backgroundColor: "#fff", padding: 16, gap: 10 },
  name: { fontSize: 22, fontWeight: "800", color: "#1a1a1a", lineHeight: 28 },
  seller: { fontSize: 13.5, color: "#666" },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 10,
  },
  distance: { fontSize: 12.5, color: "#777" },
  categoryPill: {
    backgroundColor: colors.soft,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  categoryText: { fontSize: 11.5, color: colors.green, fontWeight: "700" },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#1a1a1a",
    marginTop: 6,
  },
  body: { fontSize: 14, color: "#444", lineHeight: 21 },
  readMore: { color: colors.green, fontWeight: "700" },
  infoRow: {
    flexDirection: "row",
    gap: 10,
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.soft,
  },
  infoIcon: { fontSize: 16 },
  infoText: { flex: 1, fontSize: 13.5, color: "#333", lineHeight: 20 },
  strong: { fontWeight: "700" },

  priceCard: {
    margin: 14,
    padding: 16,
    gap: 14,
    borderRadius: 14,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#eee",
  },
  priceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  priceLabel: { fontSize: 14, color: "#777", fontWeight: "600" },
  priceValue: { fontSize: 20, fontWeight: "800", color: "#1a1a1a" },
  bookBtn: {
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  bookedBtn: { backgroundColor: "#9bbfac" },
  bookText: { color: "#fff", fontSize: 15, fontWeight: "700" },
});
