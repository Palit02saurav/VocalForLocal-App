import { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import Screen from "@/components/Screen";
import { colors } from "@/lib/theme";
import { getWishlist, removeFromWishlist } from "@/lib/wishlist";
import { addToCart } from "@/lib/cart";
import { getCurrentUser } from "@/lib/auth";
import { onStorage } from "@/lib/events";

const inr = (n) => `₹${Number(n).toLocaleString("en-IN")}`;

const SORTS = [
  { key: "recent", label: "Recently Added" },
  { key: "low", label: "Price: Low to High" },
  { key: "high", label: "Price: High to Low" },
];

export default function Wishlist() {
  const router = useRouter();
  const [user, setUser] = useState(getCurrentUser());
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState("recent");
  const [selected, setSelected] = useState({});

  const load = useCallback(async () => {
    const current = getCurrentUser();
    setUser(current);
    setItems(current ? await getWishlist() : []);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
    return onStorage(load);
  }, [load]);

  const sorted = [...items].sort((a, b) => {
    if (sortBy === "low") return a.price - b.price;
    if (sortBy === "high") return b.price - a.price;
    return 0;
  });

  const selectedItems = items.filter((i) => selected[i.wishlistItemId]);
  const allSelected = items.length > 0 && selectedItems.length === items.length;

  const toggle = (id) => setSelected((p) => ({ ...p, [id]: !p[id] }));
  const toggleAll = () => {
    const map = {};
    items.forEach((i) => (map[i.wishlistItemId] = !allSelected));
    setSelected(map);
  };

  const add = async (item) => {
    const r = await addToCart({
      productId: item.id,
      type: item.type || "product",
    });
    if (r.requiresLogin) router.push("/login");
  };

  const addSelected = async () => {
    for (const item of selectedItems) {
      await addToCart({ productId: item.id, type: item.type || "product" });
    }
    setSelected({});
  };

  const openDetails = (item) =>
    router.push(
      item.type === "service" ? `/services/${item.slug}` : `/shop/${item.slug}`,
    );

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
          <Text style={styles.emptyTitle}>Sign in to view your wishlist</Text>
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
          <Text style={styles.emptyIcon}>🤍</Text>
          <Text style={styles.emptyTitle}>Your wishlist is empty</Text>
          <Text style={styles.emptyText}>
            Tap the heart on any product to save it here.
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

  return (
    <Screen>
      <View style={styles.page}>
        <Text style={styles.title}>
          My <Text style={{ color: colors.green }}>Wishlist</Text>
        </Text>
        <Text style={styles.subtitle}>
          Your favorite products and services, all in one place.
        </Text>

        <View style={styles.sortRow}>
          {SORTS.map((s) => (
            <Pressable
              key={s.key}
              style={[
                styles.sortChip,
                sortBy === s.key && styles.sortChipActive,
              ]}
              onPress={() => setSortBy(s.key)}
            >
              <Text
                style={[
                  styles.sortText,
                  sortBy === s.key && styles.sortTextActive,
                ]}
              >
                {s.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.controls}>
          <Pressable style={styles.selectAll} onPress={toggleAll}>
            <Ionicons
              name={allSelected ? "checkbox" : "square-outline"}
              size={22}
              color={colors.green}
            />
            <Text style={styles.selectAllText}>
              Select All ({items.length})
            </Text>
          </Pressable>
          {selectedItems.length > 0 && (
            <Pressable style={styles.selectedBtn} onPress={addSelected}>
              <Text style={styles.selectedBtnText}>
                🛒 Add Selected ({selectedItems.length})
              </Text>
            </Pressable>
          )}
        </View>

        {sorted.map((item) => {
          const isService = item.type === "service";
          return (
            <View key={item.wishlistItemId} style={styles.card}>
              <Pressable
                onPress={() => toggle(item.wishlistItemId)}
                hitSlop={6}
              >
                <Ionicons
                  name={
                    selected[item.wishlistItemId]
                      ? "checkbox"
                      : "square-outline"
                  }
                  size={22}
                  color={colors.green}
                />
              </Pressable>

              <Pressable onPress={() => openDetails(item)}>
                <Image
                  source={{ uri: item.img }}
                  style={styles.img}
                  contentFit="cover"
                />
              </Pressable>

              <View style={styles.body}>
                <Pressable onPress={() => openDetails(item)}>
                  <Text style={styles.name} numberOfLines={2}>
                    {item.name}
                  </Text>
                </Pressable>
                <Text style={styles.price}>{inr(item.price)}</Text>
                <View style={styles.metaRow}>
                  {!isService && (
                    <Text
                      style={[
                        styles.stock,
                        { color: item.stock > 0 ? "#2d8a4e" : "#d64545" },
                      ]}
                    >
                      ● {item.stock > 0 ? "In Stock" : "Out of Stock"}
                    </Text>
                  )}
                  {item.reviewCount > 0 && (
                    <Text style={styles.rating}>
                      ⭐ {item.rating.toFixed(1)} ({item.reviewCount})
                    </Text>
                  )}
                </View>
                <Pressable style={styles.addBtn} onPress={() => add(item)}>
                  <Text style={styles.addText}>🛒 Add to Cart</Text>
                </Pressable>
              </View>

              <Pressable
                onPress={() => removeFromWishlist(item.wishlistItemId)}
                hitSlop={8}
              >
                <Ionicons name="heart" size={22} color="#e5483b" />
              </Pressable>
            </View>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 40,
  },
  page: { padding: 14, gap: 12 },
  title: { fontSize: 24, fontWeight: "800", color: colors.text },
  subtitle: { fontSize: 13, color: colors.muted },
  sortRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  sortChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "#fff",
  },
  sortChipActive: { backgroundColor: colors.green, borderColor: colors.green },
  sortText: { fontSize: 12.5, fontWeight: "600", color: "#333" },
  sortTextActive: { color: "#fff" },
  controls: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  selectAll: { flexDirection: "row", alignItems: "center", gap: 8 },
  selectAllText: { fontSize: 14, fontWeight: "700", color: colors.text },
  selectedBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: colors.green,
  },
  selectedBtnText: { color: "#fff", fontSize: 12.5, fontWeight: "700" },
  card: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    padding: 12,
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  img: { width: 78, height: 78, borderRadius: 8, backgroundColor: "#f3f3f3" },
  body: { flex: 1, gap: 4 },
  name: { fontSize: 14, fontWeight: "700", color: colors.text },
  price: { fontSize: 15, fontWeight: "800", color: colors.text },
  metaRow: { flexDirection: "row", gap: 10, alignItems: "center" },
  stock: { fontSize: 12, fontWeight: "700" },
  rating: { fontSize: 12, color: "#666" },
  addBtn: {
    marginTop: 4,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  addText: { color: "#fff", fontSize: 12.5, fontWeight: "700" },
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
