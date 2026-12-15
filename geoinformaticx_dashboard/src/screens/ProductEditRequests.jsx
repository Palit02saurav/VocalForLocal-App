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
import { FIELD_LABELS, formatValue } from "@/lib/productData";

const PLACEHOLDER = "https://placehold.co/60x60?text=No+Image";

export default function ProductEditRequests() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actioningId, setActioningId] = useState(null);

  const load = useCallback(async () => {
    try {
      const res = await adminApi.get("/products/edit-requests");
      setRequests(res.data?.data?.requests || []);
    } catch (err) {
      showToast(err.message || "Failed to load edit requests.", "error");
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

  const decide = async (id, action) => {
    setActioningId(id);
    try {
      await adminApi.patch(`/products/edit-requests/${id}/${action}`);
      setRequests((prev) => prev.filter((r) => r.id !== id));
      showToast(action === "approve" ? "Edit approved." : "Edit rejected.");
    } catch (err) {
      showToast(err.message || `Failed to ${action} edit request.`, "error");
    } finally {
      setActioningId(null);
    }
  };

  const header = (
    <View>
      <Text style={styles.title}>Product Edit Requests</Text>
      <Text style={styles.muted}>
        Review changes sellers want to make to already-approved products.
      </Text>
    </View>
  );

  const renderItem = ({ item: r }) => (
    <View style={styles.card}>
      <View style={styles.row}>
        <Image
          source={{ uri: r.product?.image_url || PLACEHOLDER }}
          style={styles.img}
        />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.name} numberOfLines={2}>
            {r.product?.name}
          </Text>
          <Text style={styles.muted} numberOfLines={1}>
            {r.seller?.store_name || r.seller?.full_name || "—"}
          </Text>
        </View>
      </View>

      <View style={{ gap: 4 }}>
        <Text style={styles.sectionLabel}>Requested Changes</Text>
        {Object.entries(r.changes || {}).map(([field, change]) => (
          <Text key={field} style={styles.change}>
            <Text style={{ fontWeight: "700" }}>
              {FIELD_LABELS[field] || field}:{" "}
            </Text>
            <Text style={styles.oldVal}>{formatValue(field, change?.old)}</Text>
            {"  →  "}
            <Text style={styles.newVal}>{formatValue(field, change?.new)}</Text>
          </Text>
        ))}
      </View>

      <View style={styles.row}>
        <Pressable
          style={[
            styles.btn,
            styles.approve,
            actioningId === r.id && styles.off,
          ]}
          disabled={actioningId === r.id}
          onPress={() => decide(r.id, "approve")}
        >
          <Text style={styles.approveText}>Approve</Text>
        </Pressable>
        <Pressable
          style={[
            styles.btn,
            styles.reject,
            actioningId === r.id && styles.off,
          ]}
          disabled={actioningId === r.id}
          onPress={() => decide(r.id, "reject")}
        >
          <Text style={styles.rejectText}>Reject</Text>
        </Pressable>
      </View>
    </View>
  );

  return (
    <FlatList
      data={requests}
      keyExtractor={(r) => String(r.id)}
      renderItem={renderItem}
      ListHeaderComponent={header}
      ListEmptyComponent={
        <Text style={[styles.muted, styles.center]}>
          {loading ? "Loading..." : "No pending edit requests."}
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
  sectionLabel: { fontSize: 13, fontWeight: "800", color: colors.text },
  change: { fontSize: 13, color: "#333" },
  oldVal: { color: "#999", textDecorationLine: "line-through" },
  newVal: { color: "#2f8d46", fontWeight: "700" },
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
