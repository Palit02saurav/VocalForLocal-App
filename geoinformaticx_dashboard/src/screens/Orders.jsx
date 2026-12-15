import { useCallback, useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  FlatList,
  Pressable,
  TextInput,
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
import { getAdminUser } from "@/lib/auth";
import { colors } from "@/lib/theme";
import { showToast } from "@/lib/toast";
import { rupees } from "@/lib/format";
import { Pill, Thumb } from "@/components/ui";
import {
  STATUS_MAP,
  STAT_CONFIG,
  statusStyle,
  normalizeOrder,
  quickAction,
  detailActions,
} from "@/lib/orderData";

export default function Orders() {
  const insets = useSafeAreaInsets();
  const user = getAdminUser();
  const flags = {
    isVendor: user?.role === "VENDOR",
    isServiceProvider:
      user?.role === "SELLER" && user?.seller_type === "service",
  };
  const params = useLocalSearchParams();
  const initialStatus = STATUS_MAP[params.status] || "All Status";

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [selectedIdx, setSelectedIdx] = useState(null);

  useEffect(() => {
    setStatusFilter(initialStatus);
  }, [initialStatus]);

  const load = useCallback(async () => {
    try {
      const res = await adminApi.get("/orders");
      const raw = res.data?.data?.orders || [];
      const isSellerRow = raw.length > 0 && raw[0].item_type !== undefined;
      setOrders(raw.map((o) => normalizeOrder(o, isSellerRow)));
    } catch (err) {
      showToast(err.message || "Failed to load orders.", "error");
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

  const updateStatus = async (orderId, status) => {
    const numericId = orderId.replace(/^ORD/, "");
    try {
      await adminApi.patch(`/orders/${numericId}/status`, { status });
      setOrders((prev) =>
        prev.map((o) => (o.orderId === orderId ? { ...o, status } : o)),
      );
      showToast(`Order marked as ${status}.`);
    } catch (err) {
      showToast(err.message || "Failed to update status.", "error");
    }
  };

  const stats = useMemo(() => {
    const total = orders.length;
    return STAT_CONFIG.map((s) => {
      const count =
        s.key === "all"
          ? total
          : orders.filter((o) => o.status === s.key).length;
      const pct = total ? ((count / total) * 100).toFixed(1) : "0.0";
      return { ...s, count, pct };
    });
  }, [orders]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders
      .map((o, i) => ({ o, i }))
      .filter(({ o }) => {
        if (statusFilter !== "All Status" && o.status !== statusFilter)
          return false;
        if (q) {
          const hay =
            `${o.orderId} ${o.customerName} ${o.customerEmail} ${o.itemName}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [orders, statusFilter, search]);

  const selected = selectedIdx !== null ? orders[selectedIdx] : null;
  const notReady = () => showToast("This feature is not available yet.");

  const header = (
    <View style={{ gap: 14, marginBottom: 4 }}>
      <View>
        <Text style={styles.title}>Orders</Text>
        <Text style={styles.muted}>Manage and track all customer orders.</Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={{ flexDirection: "row", gap: 10 }}>
          {stats.map((s) => (
            <View key={s.key} style={styles.statCard}>
              <View style={[styles.statIcon, { backgroundColor: s.bg }]}>
                <Ionicons name={s.icon} size={20} color={s.color} />
              </View>
              <Text style={styles.statLabel}>{s.label}</Text>
              <Text style={styles.statCount}>{s.count}</Text>
              <Text style={styles.statPct}>
                {s.key === "all" ? "View all" : `${s.pct}%`}
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>

      <View style={styles.searchBox}>
        <Ionicons name="search-outline" size={17} color="#888" />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by Order ID, Customer, Product..."
          placeholderTextColor="#999"
          value={search}
          onChangeText={setSearch}
          autoCapitalize="none"
        />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
          {["All Status", "Pending", "Shipped", "Delivered", "Cancelled"].map(
            (s) => (
              <Pressable
                key={s}
                onPress={() => setStatusFilter(s)}
                style={[styles.chip, statusFilter === s && styles.chipOn]}
              >
                <Text
                  style={[
                    styles.chipText,
                    statusFilter === s && styles.chipTextOn,
                  ]}
                >
                  {s}
                </Text>
              </Pressable>
            ),
          )}
          <Pressable
            style={styles.resetBtn}
            onPress={() => {
              setSearch("");
              setStatusFilter("All Status");
            }}
          >
            <Ionicons name="refresh-outline" size={14} color={colors.green} />
            <Text style={styles.resetText}>Reset</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );

  const renderItem = ({ item: { o, i } }) => {
    const quick = quickAction(o.status, flags);
    const st = statusStyle(o.status);
    return (
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.orderId}>{o.orderId}</Text>
          <Pill text={o.status} bg={st.bg} color={st.color} />
        </View>
        <Text style={styles.muted}>
          {o.date} · {o.time}
        </Text>

        <View style={styles.itemRow}>
          {o.itemImage ? <Thumb uri={o.itemImage} /> : null}
          <View style={{ flex: 1 }}>
            <Text style={styles.itemName} numberOfLines={1}>
              {o.itemCount > 1 ? `${o.itemCount} items` : o.itemName}
            </Text>
            <Text style={styles.muted} numberOfLines={1}>
              {o.customerName}
            </Text>
            <Text style={styles.muted} numberOfLines={1}>
              {o.customerEmail}
            </Text>
          </View>
          <Text style={styles.amount}>{rupees(o.amount)}</Text>
        </View>

        <View style={styles.rowBetween}>
          <Text style={[styles.muted, { flex: 1 }]} numberOfLines={1}>
            Seller: {o.sellerName || "—"}
          </Text>
          <Text style={styles.muted}>{o.payment || "—"}</Text>
        </View>

        <View style={styles.actions}>
          {quick ? (
            <Pressable
              style={styles.primaryBtn}
              onPress={() => updateStatus(o.orderId, quick)}
            >
              <Text style={styles.primaryText}>{quick}</Text>
            </Pressable>
          ) : null}
          <Pressable
            style={styles.outlineBtn}
            onPress={() => setSelectedIdx(i)}
          >
            <Text style={styles.outlineText}>Details</Text>
          </Pressable>
        </View>
      </View>
    );
  };

  const actions = selected ? detailActions(selected.status, flags) : [];
  const mainActions = actions.filter((a) => !a.danger);
  const cancelAction = actions.find((a) => a.danger);

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        data={filtered}
        keyExtractor={({ o, i }) => `${o.orderId}-${i}`}
        renderItem={renderItem}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <Text
            style={[styles.muted, { textAlign: "center", paddingVertical: 30 }]}
          >
            {loading ? "Loading orders…" : "No orders found."}
          </Text>
        }
        ListFooterComponent={
          <Text style={[styles.muted, { textAlign: "center" }]}>
            Showing {filtered.length} of {orders.length} orders
          </Text>
        }
        contentContainerStyle={{ padding: 16, gap: 12 }}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      />

      <Modal
        visible={!!selected}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedIdx(null)}
      >
        <View style={styles.backdrop}>
          <Pressable style={{ flex: 1 }} onPress={() => setSelectedIdx(null)} />
          <View style={[styles.sheet, { paddingBottom: insets.bottom + 12 }]}>
            {selected && (
              <ScrollView contentContainerStyle={{ gap: 16 }}>
                <View style={styles.rowBetween}>
                  <View style={{ gap: 6, flex: 1 }}>
                    <Text style={styles.sheetTitle}>
                      Order #{selected.orderId}
                    </Text>
                    <View style={{ flexDirection: "row" }}>
                      <Pill
                        text={selected.status}
                        bg={statusStyle(selected.status).bg}
                        color={statusStyle(selected.status).color}
                      />
                    </View>
                  </View>
                  <Pressable onPress={() => setSelectedIdx(null)} hitSlop={10}>
                    <Ionicons name="close" size={26} color="#444" />
                  </Pressable>
                </View>
                <Text style={styles.muted}>
                  {selected.date} at {selected.time}
                </Text>

                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Customer Details</Text>
                  <Text style={styles.strong}>{selected.customerName}</Text>
                  <Text style={styles.body}>{selected.customerEmail}</Text>
                  <Text style={styles.body}>{selected.customerPhone}</Text>
                  <Text style={styles.body}>{selected.customerAddress}</Text>
                </View>

                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>
                    Order Items ({selected.items?.length || 0})
                  </Text>
                  {(selected.items || []).map((it, idx) => (
                    <View key={idx} style={styles.itemRow}>
                      {it.image ? (
                        <Image
                          source={{ uri: it.image }}
                          style={styles.itemImg}
                        />
                      ) : null}
                      <Text style={[styles.body, { flex: 1 }]}>{it.name}</Text>
                      <Text style={styles.strong}>{rupees(it.price)}</Text>
                    </View>
                  ))}
                </View>

                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Pricing Details</Text>
                  <View style={styles.rowBetween}>
                    <Text style={styles.body}>Subtotal</Text>
                    <Text style={styles.body}>{rupees(selected.subtotal)}</Text>
                  </View>
                  {selected.discount > 0 && (
                    <View style={styles.rowBetween}>
                      <Text style={styles.body}>
                        Coupon Discount
                        {selected.couponCode ? ` (${selected.couponCode})` : ""}
                      </Text>
                      <Text style={styles.body}>
                        -{rupees(selected.discount)}
                      </Text>
                    </View>
                  )}
                  <View style={styles.rowBetween}>
                    <Text style={styles.body}>Delivery Charges</Text>
                    <Text style={styles.body}>
                      {rupees(selected.deliveryCharge)}
                    </Text>
                  </View>
                  <View style={styles.rowBetween}>
                    <Text style={styles.body}>Packaging Charges</Text>
                    <Text style={styles.body}>
                      {rupees(selected.packagingCharge)}
                    </Text>
                  </View>
                  <View style={[styles.rowBetween, styles.totalRow]}>
                    <Text style={styles.strong}>Total Amount</Text>
                    <Text style={styles.strong}>{rupees(selected.amount)}</Text>
                  </View>
                  <Text style={styles.muted}>
                    Paid via {selected.payment} · Txn ID:{" "}
                    {selected.txnId || "—"}
                  </Text>
                </View>

                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Shipping Address</Text>
                  <Text style={styles.body}>{selected.shippingAddress}</Text>
                </View>

                <View style={{ gap: 10 }}>
                  {mainActions.map((a) => (
                    <Pressable
                      key={a.status}
                      style={styles.bigPrimary}
                      onPress={() => updateStatus(selected.orderId, a.status)}
                    >
                      <Text style={styles.primaryText}>{a.label}</Text>
                    </Pressable>
                  ))}
                  {!flags.isVendor && (
                    <>
                      <Pressable style={styles.bigOutline} onPress={notReady}>
                        <Text style={styles.outlineText}>View Invoice</Text>
                      </Pressable>
                      <Pressable style={styles.bigOutline} onPress={notReady}>
                        <Text style={styles.outlineText}>Track Order</Text>
                      </Pressable>
                      {cancelAction && (
                        <Pressable
                          style={styles.bigDanger}
                          onPress={() =>
                            updateStatus(selected.orderId, "Cancelled")
                          }
                        >
                          <Text style={styles.dangerText}>Cancel Order</Text>
                        </Pressable>
                      )}
                      <Pressable style={styles.bigDanger} onPress={notReady}>
                        <Text style={styles.dangerText}>Refund Order</Text>
                      </Pressable>
                    </>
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
  statCard: {
    width: 118,
    padding: 12,
    gap: 3,
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  statLabel: { fontSize: 12, color: colors.muted },
  statCount: { fontSize: 20, fontWeight: "800", color: colors.text },
  statPct: { fontSize: 12, fontWeight: "600", color: colors.green },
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
  resetBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  resetText: { fontSize: 13, fontWeight: "700", color: colors.green },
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
  orderId: { fontSize: 15, fontWeight: "800", color: colors.green },
  itemRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  itemImg: { width: 42, height: 42, borderRadius: 8, backgroundColor: "#eee" },
  itemName: { fontSize: 14, fontWeight: "700", color: colors.text },
  amount: { fontSize: 15, fontWeight: "800", color: colors.text },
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
  totalRow: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#eef2ef",
  },
  bigPrimary: {
    height: 46,
    borderRadius: 10,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  bigOutline: {
    height: 46,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  bigDanger: {
    height: 46,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#d64545",
    alignItems: "center",
    justifyContent: "center",
  },
  dangerText: { color: "#d64545", fontSize: 14, fontWeight: "700" },
});
