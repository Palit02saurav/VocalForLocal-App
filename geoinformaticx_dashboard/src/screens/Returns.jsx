import { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  Pressable,
  Modal,
  ScrollView,
  Image,
  RefreshControl,
  StyleSheet,
} from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import adminApi from "@/lib/api";
import { colors } from "@/lib/theme";
import { showToast } from "@/lib/toast";
import { rupees, fmtDate, fmtTime } from "@/lib/format";
import { Pill, Thumb } from "@/components/ui";

const TITLES = { return: "Returns", refund: "Refunds", replace: "Replaced" };

const PILL = {
  Requested: { bg: "#fff4e5", color: "#b9770e" },
  Initiated: { bg: "#e8f1ff", color: "#2563eb" },
  Shipped: { bg: "#e8f1ff", color: "#2563eb" },
  "Out for Delivery": { bg: "#e8f1ff", color: "#2563eb" },
  Delivered: { bg: "#e6f7ee", color: "#1e9e5a" },
  Rejected: { bg: "#fdeaea", color: "#d64545" },
};
const pill = (s) => PILL[s] || { bg: "#eef0f2", color: "#555555" };

const NEXT_ACTION = {
  Requested: { label: "Initiate", status: "Initiated" },
  Initiated: { label: "Mark Shipped", status: "Shipped" },
  Shipped: { label: "Out for Delivery", status: "Out for Delivery" },
  "Out for Delivery": { label: "Mark Delivered", status: "Delivered" },
};

export default function Returns() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams();
  const type = typeof params.type === "string" ? params.type : "return";

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const selected = rows.find((r) => r.id === selectedId) || null;

  const load = useCallback(async () => {
    try {
      const res = await adminApi.get(`/returns?type=${type}`);
      setRows(res.data?.data?.requests || []);
    } catch (err) {
      showToast(err.message || "Failed to load requests.", "error");
    } finally {
      setLoading(false);
    }
  }, [type]);

  useEffect(() => {
    setSelectedId(null);
    setLoading(true);
    load();
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const update = async (id, status) => {
    try {
      await adminApi.patch(`/returns/${id}/status`, { status });
      showToast(`Request marked as ${status}.`);
      load();
    } catch (err) {
      showToast(err.message || "Could not update this request.", "error");
    }
  };

  const header = (
    <View>
      <Text style={styles.title}>{TITLES[type] || "Returns"}</Text>
      <Text style={styles.muted}>Manage customer {type} requests.</Text>
    </View>
  );

  const renderItem = ({ item: r }) => {
    const next = NEXT_ACTION[r.status];
    const st = pill(r.status);
    return (
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.reqId}>RET{r.id}</Text>
          <Pill text={r.status} bg={st.bg} color={st.color} />
        </View>
        <Text style={styles.muted}>
          Order ORD{r.order_id} · {fmtDate(r.created_at)}
        </Text>

        <View style={styles.itemRow}>
          {r.orderItem?.image_url ? (
            <Thumb uri={r.orderItem.image_url} />
          ) : null}
          <View style={{ flex: 1 }}>
            <Text style={styles.itemName} numberOfLines={1}>
              {r.orderItem?.name}
            </Text>
            <Text style={styles.muted} numberOfLines={1}>
              {r.customer?.name || "—"}
            </Text>
            <Text style={styles.muted} numberOfLines={1}>
              {r.customer?.email}
            </Text>
          </View>
          <Text style={styles.typeText}>{r.type}</Text>
        </View>

        {r.reason ? <Text style={styles.body}>{r.reason}</Text> : null}

        <View style={styles.actions}>
          {next ? (
            <Pressable
              style={styles.primaryBtn}
              onPress={() => update(r.id, next.status)}
            >
              <Text style={styles.primaryText}>{next.label}</Text>
            </Pressable>
          ) : null}
          {r.status === "Requested" ? (
            <Pressable
              style={[styles.primaryBtn, { backgroundColor: "#d64545" }]}
              onPress={() => update(r.id, "Rejected")}
            >
              <Text style={styles.primaryText}>Reject</Text>
            </Pressable>
          ) : null}
          <Pressable
            style={styles.outlineBtn}
            onPress={() => setSelectedId(r.id)}
          >
            <Text style={styles.outlineText}>Details</Text>
          </Pressable>
        </View>
      </View>
    );
  };

  const next = selected ? NEXT_ACTION[selected.status] : null;
  const item = selected?.orderItem || {};
  const qty = item.quantity || 1;

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        data={rows}
        keyExtractor={(r) => String(r.id)}
        renderItem={renderItem}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <Text
            style={[styles.muted, { textAlign: "center", paddingVertical: 30 }]}
          >
            {loading ? "Loading…" : "No requests found."}
          </Text>
        }
        ListFooterComponent={
          <Text style={[styles.muted, { textAlign: "center" }]}>
            Showing {rows.length} requests
          </Text>
        }
        contentContainerStyle={{ padding: 16, gap: 12 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      />

      <Modal
        visible={!!selected}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedId(null)}
      >
        <View style={styles.backdrop}>
          <Pressable style={{ flex: 1 }} onPress={() => setSelectedId(null)} />
          <View style={[styles.sheet, { paddingBottom: insets.bottom + 12 }]}>
            {selected && (
              <ScrollView contentContainerStyle={{ gap: 16 }}>
                <View style={styles.rowBetween}>
                  <View style={{ gap: 6, flex: 1 }}>
                    <Text style={styles.sheetTitle}>
                      Request #RET{selected.id}
                    </Text>
                    <View style={{ flexDirection: "row" }}>
                      <Pill
                        text={selected.status}
                        bg={pill(selected.status).bg}
                        color={pill(selected.status).color}
                      />
                    </View>
                  </View>
                  <Pressable onPress={() => setSelectedId(null)} hitSlop={10}>
                    <Ionicons name="close" size={26} color="#444" />
                  </Pressable>
                </View>
                <Text style={styles.muted}>
                  {fmtDate(selected.created_at)} at{" "}
                  {fmtTime(selected.created_at)}
                </Text>

                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Request Details</Text>
                  <Text
                    style={[styles.strong, { textTransform: "capitalize" }]}
                  >
                    {selected.type}
                  </Text>
                  <Text style={styles.body}>{selected.reason}</Text>
                </View>

                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Customer Details</Text>
                  <Text style={styles.strong}>
                    {selected.customer?.name || "—"}
                  </Text>
                  <Text style={styles.body}>{selected.customer?.email}</Text>
                  <Text style={styles.body}>{selected.order?.phone}</Text>
                  <Text style={styles.body}>{selected.order?.address}</Text>
                </View>

                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Item</Text>
                  <View style={styles.itemRow}>
                    {item.image_url ? (
                      <Image
                        source={{ uri: item.image_url }}
                        style={styles.itemImg}
                      />
                    ) : null}
                    <Text style={[styles.body, { flex: 1 }]}>
                      {item.name}
                      {qty > 1 ? ` × ${qty}` : ""}
                    </Text>
                    <Text style={styles.strong}>{rupees(item.price)}</Text>
                  </View>
                </View>

                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Order</Text>
                  <View style={styles.rowBetween}>
                    <Text style={styles.body}>Order ID</Text>
                    <Text style={styles.body}>ORD{selected.order_id}</Text>
                  </View>
                  <View style={styles.rowBetween}>
                    <Text style={styles.body}>Payment</Text>
                    <Text style={styles.body}>
                      {selected.order?.payment_method || "—"}
                    </Text>
                  </View>
                </View>

                <View style={{ gap: 10 }}>
                  {next && (
                    <Pressable
                      style={styles.bigPrimary}
                      onPress={() => update(selected.id, next.status)}
                    >
                      <Text style={styles.primaryText}>{next.label}</Text>
                    </Pressable>
                  )}
                  {selected.status === "Requested" && (
                    <Pressable
                      style={[
                        styles.bigPrimary,
                        { backgroundColor: "#d64545" },
                      ]}
                      onPress={() => update(selected.id, "Rejected")}
                    >
                      <Text style={styles.primaryText}>Reject</Text>
                    </Pressable>
                  )}
                  {!next && selected.status !== "Requested" && (
                    <Text style={styles.muted}>
                      No further actions for this request.
                    </Text>
                  )}
                </View>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 22, fontWeight: "800", color: colors.text },
  muted: { fontSize: 12.5, color: colors.muted },
  body: { fontSize: 13.5, color: "#444" },
  strong: { fontSize: 14, fontWeight: "700", color: colors.text },
  card: {
    padding: 14,
    gap: 8,
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  reqId: { fontSize: 15, fontWeight: "800", color: colors.green },
  itemRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  itemImg: { width: 42, height: 42, borderRadius: 8, backgroundColor: "#eee" },
  itemName: { fontSize: 14, fontWeight: "700", color: colors.text },
  typeText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: colors.muted,
    textTransform: "capitalize",
  },
  actions: { flexDirection: "row", gap: 10, marginTop: 4 },
  primaryBtn: {
    flex: 1,
    height: 40,
    borderRadius: 8,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryText: { color: "#fff", fontSize: 13.5, fontWeight: "700" },
  outlineBtn: {
    flex: 1,
    height: 40,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  outlineText: { color: colors.green, fontSize: 13.5, fontWeight: "700" },
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)" },
  sheet: {
    maxHeight: "88%",
    padding: 18,
    backgroundColor: "#fff",
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
  },
  sheetTitle: { fontSize: 18, fontWeight: "800", color: colors.text },
  section: {
    gap: 6,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#eef2ef",
  },
  sectionTitle: { fontSize: 14, fontWeight: "800", color: colors.text },
  bigPrimary: {
    height: 46,
    borderRadius: 10,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
});
