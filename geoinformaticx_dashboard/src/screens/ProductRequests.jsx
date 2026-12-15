import { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  Pressable,
  Image,
  RefreshControl,
  StyleSheet,
} from "react-native";
import adminApi from "@/lib/api";
import { colors } from "@/lib/theme";
import { showToast } from "@/lib/toast";
import { rupees } from "@/lib/format";
import { buildQuery } from "@/lib/productData";

const PLACEHOLDER = "https://placehold.co/100x100?text=No+Image";

export default function ProductRequests({
  productType = null,
  deliveryType = null,
  title = "Product Requests",
  subtitle = "Review and approve products submitted by sellers.",
}) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actioningId, setActioningId] = useState(null);

  const load = useCallback(async () => {
    try {
      const q = buildQuery({ productType, deliveryType });
      const res = await adminApi.get(`/products/requests${q}`);
      setRequests(res.data?.data?.products || []);
    } catch (err) {
      showToast(err.message || "Failed to load product requests.", "error");
    } finally {
      setLoading(false);
    }
  }, [productType, deliveryType]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const decide = async (id, action) => {
    setActioningId(id);
    try {
      await adminApi.patch(`/products/${id}/${action}`);
      setRequests((prev) => prev.filter((p) => p.id !== id));
      showToast(
        action === "approve" ? "Product approved." : "Product rejected.",
      );
    } catch (err) {
      showToast(err.message || `Failed to ${action} product.`, "error");
    } finally {
      setActioningId(null);
    }
  };

  const header = (
    <View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.muted}>{subtitle}</Text>
    </View>
  );

  const renderItem = ({ item: p }) => (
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
          <Text style={styles.muted} numberOfLines={1}>
            {p.seller?.store_name || p.seller?.full_name || "—"}
          </Text>
          <Text style={styles.muted}>{p.category}</Text>
        </View>
        <View style={{ alignItems: "flex-end", gap: 2 }}>
          <Text style={styles.price}>{rupees(p.price)}</Text>
          <Text style={styles.muted}>Stock: {p.stock}</Text>
        </View>
      </View>
      <View style={styles.row}>
        <Pressable
          style={[
            styles.btn,
            styles.approve,
            actioningId === p.id && styles.off,
          ]}
          disabled={actioningId === p.id}
          onPress={() => decide(p.id, "approve")}
        >
          <Text style={styles.approveText}>Approve</Text>
        </Pressable>
        <Pressable
          style={[
            styles.btn,
            styles.reject,
            actioningId === p.id && styles.off,
          ]}
          disabled={actioningId === p.id}
          onPress={() => decide(p.id, "reject")}
        >
          <Text style={styles.rejectText}>Reject</Text>
        </Pressable>
      </View>
    </View>
  );

  return (
    <FlatList
      data={requests}
      keyExtractor={(p) => String(p.id)}
      renderItem={renderItem}
      ListHeaderComponent={header}
      ListEmptyComponent={
        <Text style={[styles.muted, styles.center]}>
          {loading ? "Loading..." : "No pending product requests."}
        </Text>
      }
      contentContainerStyle={{ padding: 16, gap: 12 }}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    />
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 22, fontWeight: "800", color: colors.text },
  muted: { fontSize: 12.5, color: colors.muted },
  center: { textAlign: "center", paddingVertical: 30 },
  card: {
    padding: 14,
    gap: 12,
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  img: { width: 54, height: 54, borderRadius: 8, backgroundColor: "#eee" },
  name: { fontSize: 14.5, fontWeight: "700", color: colors.text },
  price: { fontSize: 15, fontWeight: "800", color: colors.text },
  btn: {
    flex: 1,
    height: 40,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  approve: { borderColor: "#2f8d46" },
  approveText: { color: "#2f8d46", fontSize: 13.5, fontWeight: "700" },
  reject: { borderColor: "#e63946" },
  rejectText: { color: "#e63946", fontSize: 13.5, fontWeight: "700" },
  off: { opacity: 0.5 },
});
