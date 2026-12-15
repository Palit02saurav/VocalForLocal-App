import { useCallback, useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  FlatList,
  Pressable,
  TextInput,
  Image,
  RefreshControl,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import adminApi from "@/lib/api";
import { getAdminUser } from "@/lib/auth";
import { colors } from "@/lib/theme";
import { stockLevel, getSellerName } from "@/lib/productData";
import { Pill } from "@/components/ui";

const PLACEHOLDER = "https://placehold.co/100x100?text=No+Image";
const LEVELS = ["All", "In Stock", "Low Stock", "Out of Stock"];

export default function Inventory() {
  const isAdmin = getAdminUser()?.role === "SUPER_ADMIN";

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [levelFilter, setLevelFilter] = useState("All");

  const load = useCallback(async () => {
    setError("");
    try {
      const res = await adminApi.get("/products");
      setProducts(res.data?.data?.products || []);
    } catch (err) {
      setError(
        err.status
          ? err.message
          : "Could not reach the server. Is the backend running?",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchesSearch =
        !q ||
        p.name?.toLowerCase().includes(q) ||
        p.sku?.toLowerCase().includes(q);
      if (!matchesSearch) return false;
      if (levelFilter === "All") return true;
      return stockLevel(p.stock, p.low_stock_threshold).label === levelFilter;
    });
  }, [products, search, levelFilter]);

  const summary = useMemo(() => {
    const count = (label) =>
      products.filter(
        (p) => stockLevel(p.stock, p.low_stock_threshold).label === label,
      ).length;
    return {
      total: products.length,
      inStock: count("In Stock"),
      lowStock: count("Low Stock"),
      outOfStock: count("Out of Stock"),
    };
  }, [products]);

  const cards = [
    { label: "Total Products", value: summary.total, color: colors.text },
    { label: "In Stock", value: summary.inStock, color: "#2f8d46" },
    { label: "Low Stock", value: summary.lowStock, color: "#e07b2a" },
    { label: "Out of Stock", value: summary.outOfStock, color: "#e63946" },
  ];

  const header = (
    <View style={{ gap: 14, marginBottom: 4 }}>
      <View>
        <Text style={styles.title}>Inventory</Text>
        <Text style={styles.muted}>
          {isAdmin
            ? "Track stock levels across all sellers in your marketplace."
            : "Track stock levels for your listed products."}
        </Text>
      </View>

      <View style={styles.statsGrid}>
        {cards.map((c) => (
          <View key={c.label} style={styles.statCard}>
            <Text style={styles.statLabel}>{c.label}</Text>
            <Text style={[styles.statValue, { color: c.color }]}>
              {c.value}
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.searchBox}>
        <Ionicons name="search-outline" size={17} color="#888" />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by product name, SKU..."
          placeholderTextColor="#999"
          value={search}
          onChangeText={setSearch}
          autoCapitalize="none"
        />
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {LEVELS.map((l) => (
          <Pressable
            key={l}
            onPress={() => setLevelFilter(l)}
            style={[styles.chip, levelFilter === l && styles.chipOn]}
          >
            <Text
              style={[styles.chipText, levelFilter === l && styles.chipTextOn]}
            >
              {l}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );

  const renderItem = ({ item: p }) => {
    const level = stockLevel(p.stock, p.low_stock_threshold);
    return (
      <View style={styles.card}>
        <View style={styles.row}>
          <Image
            source={{ uri: p.image_url || PLACEHOLDER }}
            style={styles.img}
          />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.name} numberOfLines={2}>
              {p.name}
            </Text>
            <Text style={styles.muted}>SKU: {p.sku || "—"}</Text>
            {isAdmin && (
              <Text style={styles.muted} numberOfLines={1}>
                {getSellerName(p)}
              </Text>
            )}
          </View>
          <Pill text={level.label} bg={level.bg} color={level.color} />
        </View>
        <View style={styles.rowBetween}>
          <Text style={styles.muted}>
            Stock: <Text style={styles.strong}>{p.stock}</Text>
          </Text>
          <Text style={styles.muted}>
            Low stock threshold:{" "}
            <Text style={styles.strong}>{p.low_stock_threshold ?? "—"}</Text>
          </Text>
        </View>
      </View>
    );
  };

  const empty = loading ? (
    <Text style={[styles.muted, styles.center]}>Loading inventory…</Text>
  ) : error ? (
    <View style={{ alignItems: "center", gap: 10, paddingVertical: 24 }}>
      <Text style={[styles.muted, { color: "#d64545", textAlign: "center" }]}>
        {error}
      </Text>
      <Pressable style={styles.retry} onPress={load}>
        <Text style={styles.retryText}>Retry</Text>
      </Pressable>
    </View>
  ) : (
    <Text style={[styles.muted, styles.center]}>No products found.</Text>
  );

  return (
    <FlatList
      data={filtered}
      keyExtractor={(p) => String(p.id)}
      renderItem={renderItem}
      ListHeaderComponent={header}
      ListEmptyComponent={empty}
      contentContainerStyle={{ padding: 16, gap: 12 }}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    />
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 22, fontWeight: "800", color: colors.text },
  muted: { fontSize: 12.5, color: colors.muted },
  strong: { fontWeight: "800", color: colors.text },
  center: { textAlign: "center", paddingVertical: 30 },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  statCard: {
    width: "48%",
    padding: 12,
    gap: 2,
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statLabel: { fontSize: 12, color: colors.muted },
  statValue: { fontSize: 22, fontWeight: "800" },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 44,
    paddingHorizontal: 12,
    backgroundColor: "#fff",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: { flex: 1, fontSize: 14, color: colors.text },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "#fff",
  },
  chipOn: { backgroundColor: colors.green, borderColor: colors.green },
  chipText: { fontSize: 13, color: "#444", fontWeight: "600" },
  chipTextOn: { color: "#fff" },
  card: {
    padding: 14,
    gap: 10,
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  img: { width: 54, height: 54, borderRadius: 8, backgroundColor: "#eee" },
  name: { fontSize: 14.5, fontWeight: "700", color: colors.text },
  retry: {
    paddingHorizontal: 16,
    height: 38,
    borderRadius: 9,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  retryText: { color: "#fff", fontSize: 13.5, fontWeight: "700" },
});
