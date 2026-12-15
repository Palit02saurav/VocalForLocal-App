import { useCallback, useMemo, useState } from "react";
import {
  View,
  Text,
  Pressable,
  TextInput,
  Modal,
  Alert,
  RefreshControl,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from "react-native";
import { Image } from "expo-image";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import Screen from "@/components/Screen";
import RateForm from "@/components/orders/RateForm";
import { colors } from "@/lib/theme";
import { showToast } from "@/lib/toast";
import {
  getProductOrders,
  cancelOrder,
  submitReview,
  createReturnRequest,
} from "@/lib/orders";

/* ---------- stages ---------- */

const ALL_STAGES = [
  { label: "Order Placed", icon: "cube-outline" },
  { label: "Confirmed", icon: "checkmark" },
  { label: "Shipped", icon: "car-outline" },
  { label: "Out for Delivery", icon: "bicycle-outline" },
  { label: "Delivered", icon: "checkmark" },
];

// Fresh delivery has no "Shipped" step
const getStages = (isFresh) =>
  isFresh ? ALL_STAGES.filter((s) => s.label !== "Shipped") : ALL_STAGES;

const STATUS_TO_STAGE = {
  Pending: "Order Placed",
  Confirmed: "Confirmed",
  Processing: "Confirmed",
  Shipped: "Shipped",
  "Out for Delivery": "Out for Delivery",
  Delivered: "Delivered",
};

const RETURN_STAGES = [
  { label: "Return Requested", status: "Requested", icon: "cube-outline" },
  { label: "Return Initiated", status: "Initiated", icon: "checkmark" },
  { label: "Shipped", status: "Shipped", icon: "car-outline" },
  {
    label: "Out for Delivery",
    status: "Out for Delivery",
    icon: "bicycle-outline",
  },
  { label: "Delivered", status: "Delivered", icon: "checkmark" },
];

const RETURN_TYPES = [
  { value: "return", label: "Return" },
  { value: "replace", label: "Replace" },
  { value: "refund", label: "Refund" },
];

const AMBER = ["#fdf3de", "#b9840e"];
const BLUE = ["#e6f0fc", "#2563c9"];
const STATUS_COLORS = {
  Pending: AMBER,
  Confirmed: AMBER,
  Processing: AMBER,
  Shipped: BLUE,
  "Out for Delivery": BLUE,
  Delivered: ["#e3f3e8", "#1b5e3b"],
  Cancelled: ["#fde8e8", "#d64545"],
};

const fmt = (d) =>
  new Date(d).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

const isTransit = (o) =>
  o.status === "Shipped" || o.status === "Out for Delivery";

/* ---------- vertical timeline ---------- */

function Timeline({ stages, idx, firstDate, doneDate }) {
  return (
    <View style={styles.timeline}>
      {stages.map((stage, i) => {
        const isDone = i <= idx;
        const isCurrent = i === idx && idx !== stages.length - 1;
        const date = i === 0 ? firstDate : isDone ? doneDate : null;
        return (
          <View key={stage.label} style={styles.step}>
            <View style={styles.stepLeft}>
              <View
                style={[
                  styles.stepCircle,
                  isDone && styles.stepDone,
                  isCurrent && styles.stepCurrent,
                ]}
              >
                <Ionicons
                  name={isDone && !isCurrent ? "checkmark" : stage.icon}
                  size={14}
                  color={isDone ? "#fff" : "#9aa5a0"}
                />
              </View>
              {i < stages.length - 1 && (
                <View
                  style={[styles.stepLine, i < idx && styles.stepLineDone]}
                />
              )}
            </View>
            <View style={styles.stepBody}>
              <Text style={[styles.stepLabel, isDone && styles.stepLabelDone]}>
                {stage.label}
              </Text>
              {date ? <Text style={styles.stepDate}>{fmt(date)}</Text> : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

/* ---------- screen ---------- */

export default function TrackOrder() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const isMixed =
    (Array.isArray(params.mixed) ? params.mixed[0] : params.mixed) === "1";

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [requiresLogin, setRequiresLogin] = useState(false);

  const [expandedId, setExpandedId] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);
  const [ratingId, setRatingId] = useState(null);
  const [submittingRating, setSubmittingRating] = useState(false);
  const [query, setQuery] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [filter, setFilter] = useState("all"); // all | transit | delivered

  const [returnTarget, setReturnTarget] = useState(null);
  const [returnType, setReturnType] = useState("return");
  const [returnReason, setReturnReason] = useState("");
  const [returnError, setReturnError] = useState("");
  const [submittingReturn, setSubmittingReturn] = useState(false);

  /* ---------- data (reload on focus, refresh every 15s while open) ---------- */

  const loadOrders = useCallback(async () => {
    const res = await getProductOrders();
    setOrders(res.orders);
    setRequiresLogin(res.requiresLogin);
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadOrders();
      const poll = setInterval(loadOrders, 15000);
      return () => clearInterval(poll);
    }, [loadOrders]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadOrders();
    setRefreshing(false);
  };

  /* ---------- actions ---------- */

  const confirmCancel = (groupId) => {
    Alert.alert("Cancel this order?", "This can't be undone.", [
      { text: "Keep Order", style: "cancel" },
      {
        text: "Cancel Order",
        style: "destructive",
        onPress: async () => {
          setCancellingId(groupId);
          const result = await cancelOrder(groupId);
          setCancellingId(null);
          if (result.success) {
            showToast("Order cancelled.");
            loadOrders();
          } else {
            showToast(
              result.message || "Could not cancel this order.",
              "error",
            );
          }
        },
      },
    ]);
  };

  const handleRateSubmit = async (orderId, rating, comment) => {
    setSubmittingRating(true);
    const result = await submitReview(orderId, rating, comment);
    setSubmittingRating(false);
    if (result.success) {
      showToast("Thanks for your rating!");
      setRatingId(null);
      loadOrders();
    } else {
      showToast(result.message || "Could not submit your rating.", "error");
    }
  };

  const openReturn = (order) => {
    setReturnTarget(order);
    setReturnType("return");
    setReturnReason("");
    setReturnError("");
  };

  const handleReturnSubmit = async () => {
    if (returnReason.trim().length < 10) {
      setReturnError("Please describe the issue (at least 10 characters).");
      return;
    }
    setSubmittingReturn(true);
    const result = await createReturnRequest(
      returnTarget.orderId,
      returnType,
      returnReason.trim(),
    );
    setSubmittingReturn(false);
    if (result.success) {
      setReturnTarget(null);
      showToast("Request submitted.");
      loadOrders();
    } else {
      setReturnError(result.message || "Could not submit your request.");
    }
  };

  /* ---------- counts / filtering ---------- */

  const totalCount = orders.length;
  const transitCount = orders.filter(isTransit).length;
  const deliveredCount = orders.filter((o) => o.status === "Delivered").length;

  const visible = useMemo(
    () =>
      orders.filter((o) => {
        if (filter === "transit" && !isTransit(o)) return false;
        if (filter === "delivered" && o.status !== "Delivered") return false;
        if (appliedQuery) {
          const q = appliedQuery.toLowerCase().replace(/^#/, "");
          const matches =
            String(o.groupId).includes(q) ||
            (o.name || "").toLowerCase().includes(q) ||
            (o.seller || "").toLowerCase().includes(q);
          if (!matches) return false;
        }
        return true;
      }),
    [orders, filter, appliedQuery],
  );

  const runSearch = () => setAppliedQuery(query.trim());

  /* ---------- render ---------- */

  const renderOrder = (order) => {
    const isExpanded = expandedId === order.orderId;
    const stages = getStages(order.isFreshDelivery);
    const idx = stages.findIndex(
      (s) => s.label === STATUS_TO_STAGE[order.status],
    );
    const isCancelled = order.status === "Cancelled";
    const canCancel = !isCancelled && idx >= 0 && idx <= 1; // only before Shipped
    const [pillBg, pillFg] = STATUS_COLORS[order.status] || AMBER;
    const deliveredOn = order.updatedAt ? new Date(order.updatedAt) : null;
    const canReturn =
      order.status === "Delivered" &&
      order.returnAccepted &&
      deliveredOn &&
      Date.now() - deliveredOn.getTime() <=
        (order.returnDays || 7) * 24 * 60 * 60 * 1000;
    const rr = order.returnRequest;
    const rIdx = rr
      ? RETURN_STAGES.findIndex((s) => s.status === rr.status)
      : -1;
    const returnLabel = rr
      ? RETURN_TYPES.find((t) => t.value === rr.type)?.label
      : "";

    return (
      <View key={order.orderId} style={styles.card}>
        <View style={styles.cardTop}>
          <Image
            source={{ uri: order.image }}
            style={styles.cardImg}
            contentFit="cover"
          />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={styles.cardName} numberOfLines={2}>
              {order.name}
            </Text>
            <View style={styles.sellerRow}>
              <Ionicons name="storefront-outline" size={14} color="#777" />
              <Text style={styles.sellerText} numberOfLines={1}>
                {order.seller}
              </Text>
            </View>
            <View style={[styles.pill, { backgroundColor: pillBg }]}>
              <Ionicons
                name={
                  order.status === "Delivered" ? "checkmark" : "car-outline"
                }
                size={13}
                color={pillFg}
              />
              <Text style={[styles.pillText, { color: pillFg }]}>
                {order.status}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.meta}>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Order ID</Text>
            <Text style={styles.metaValue}>{order.groupId}</Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Order Date</Text>
            <Text style={styles.metaValue}>{fmt(order.date)}</Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Quantity</Text>
            <Text style={styles.metaValue}>{order.quantity}</Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Total</Text>
            <Text style={styles.metaValue}>
              ₹{order.payable.toLocaleString("en-IN")}
            </Text>
          </View>
        </View>

        {isCancelled ? (
          <Text style={styles.cancelledNote}>This order was cancelled.</Text>
        ) : (
          isExpanded && (
            <Timeline
              stages={stages}
              idx={idx}
              firstDate={order.date}
              doneDate={order.updatedAt || order.date}
            />
          )
        )}

        {isExpanded && rr && (
          <View style={styles.returnBox}>
            <Text style={styles.returnTitle}>{returnLabel} request</Text>
            {rr.status === "Rejected" ? (
              <Text style={styles.cancelledNote}>
                This request was rejected by the seller.
              </Text>
            ) : (
              <Timeline
                stages={RETURN_STAGES}
                idx={rIdx}
                firstDate={rr.createdAt}
                doneDate={rr.updatedAt}
              />
            )}
          </View>
        )}

        <View style={styles.footer}>
          {order.status === "Delivered" && !order.isRated && (
            <Pressable
              style={styles.rateBtn}
              onPress={() => {
                setExpandedId(order.orderId);
                setRatingId(order.orderId);
              }}
            >
              <Ionicons name="star-outline" size={16} color="#a8601f" />
              <Text style={styles.rateBtnText}>Rate Now</Text>
            </Pressable>
          )}

          {canReturn &&
            (rr && rr.status !== "Rejected" ? (
              <View style={[styles.outlineBtn, { opacity: 0.6 }]}>
                <Ionicons name="cube-outline" size={16} color={colors.green} />
                <Text
                  style={styles.outlineBtnText}
                >{`${returnLabel} Initiated`}</Text>
              </View>
            ) : (
              <Pressable
                style={styles.outlineBtn}
                onPress={() => openReturn(order)}
              >
                <Ionicons name="cube-outline" size={16} color={colors.green} />
                <Text style={styles.outlineBtnText}>
                  {rr ? "Request Again" : "Return / Replace"}
                </Text>
              </Pressable>
            ))}

          <Pressable
            style={styles.solidBtn}
            onPress={() => setExpandedId(isExpanded ? null : order.orderId)}
          >
            <Ionicons name="location-outline" size={16} color="#fff" />
            <Text style={styles.solidBtnText}>
              {isExpanded ? "Hide Details" : "Track Shipment"}
            </Text>
          </Pressable>
        </View>

        {isExpanded && (
          <View style={styles.panel}>
            <View style={styles.detailGrid}>
              <View style={styles.detailItem}>
                <Text style={styles.metaLabel}>Seller</Text>
                <Text style={styles.metaValue}>{order.seller}</Text>
              </View>
              <View style={styles.detailItem}>
                <Text style={styles.metaLabel}>Last Updated</Text>
                <Text style={styles.metaValue}>
                  {fmt(order.updatedAt || order.date)}
                </Text>
              </View>
            </View>

            {canCancel && (
              <Pressable
                style={[
                  styles.cancelBtn,
                  cancellingId === order.groupId && { opacity: 0.6 },
                ]}
                disabled={cancellingId === order.groupId}
                onPress={() => confirmCancel(order.groupId)}
              >
                <Text style={styles.cancelBtnText}>
                  {cancellingId === order.groupId
                    ? "Cancelling..."
                    : "Cancel Order"}
                </Text>
              </Pressable>
            )}

            {order.status === "Delivered" &&
              !order.isRated &&
              (ratingId === order.orderId ? (
                <RateForm
                  placeholder="Say something about this product (optional)"
                  submitting={submittingRating}
                  onSubmit={(rating, comment) =>
                    handleRateSubmit(order.orderId, rating, comment)
                  }
                  onCancel={() => setRatingId(null)}
                />
              ) : (
                <Pressable
                  style={styles.outlineBtn}
                  onPress={() => setRatingId(order.orderId)}
                >
                  <Text style={styles.outlineBtnText}>Rate This Product</Text>
                </Pressable>
              ))}

            {order.status === "Delivered" && order.isRated && (
              <Text style={styles.ratedNote}>
                ✓ You&apos;ve rated this product.
              </Text>
            )}
          </View>
        )}
      </View>
    );
  };

  return (
    <Screen
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={colors.green}
          colors={[colors.green]}
        />
      }
    >
      <View style={styles.header}>
        <Text style={styles.title}>
          Track <Text style={{ color: colors.green }}>Order</Text>
        </Text>
        <Text style={styles.subtitle}>
          View and track all your product orders in one place.
        </Text>
      </View>

      {isMixed && (
        <Pressable
          style={styles.mixed}
          onPress={() => router.push("/trackservice")}
        >
          <Text style={styles.mixedText}>
            🎉 Your order also included services — tap to check Track Services.
          </Text>
        </Pressable>
      )}

      {/* search */}
      <View style={styles.searchCard}>
        <Text style={styles.searchTitle}>Track Your Order</Text>
        <Text style={styles.searchSub}>
          Search by order ID or product name to track the latest status
        </Text>
        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <Ionicons name="search" size={17} color="#888" />
            <TextInput
              style={styles.searchInput}
              placeholder="Order ID or product name"
              placeholderTextColor="#999"
              value={query}
              onChangeText={(t) => {
                setQuery(t);
                if (t.trim() === "") setAppliedQuery("");
              }}
              onSubmitEditing={runSearch}
              returnKeyType="search"
            />
          </View>
          <Pressable style={styles.searchBtn} onPress={runSearch}>
            <Text style={styles.searchBtnText}>Track</Text>
          </Pressable>
        </View>
      </View>

      {/* stats */}
      <View style={styles.stats}>
        {[
          {
            key: "all",
            label: "Total Orders",
            num: totalCount,
            icon: "bag-handle-outline",
          },
          {
            key: "transit",
            label: "In Transit",
            num: transitCount,
            icon: "car-outline",
          },
          {
            key: "delivered",
            label: "Delivered",
            num: deliveredCount,
            icon: "cube-outline",
          },
        ].map((s) => (
          <Pressable
            key={s.key}
            style={[
              styles.stat,
              s.key === "transit" && { backgroundColor: "#eef5fc" },
              filter === s.key && styles.statActive,
            ]}
            onPress={() => setFilter(s.key)}
          >
            <Ionicons
              name={s.icon}
              size={22}
              color={s.key === "transit" ? "#2563c9" : colors.green}
            />
            <Text style={styles.statNum}>{s.num}</Text>
            <Text style={styles.statLabel}>{s.label}</Text>
          </Pressable>
        ))}
      </View>

      {/* list */}
      <View style={styles.list}>
        {loading ? (
          <View style={styles.empty}>
            <ActivityIndicator color={colors.green} />
          </View>
        ) : requiresLogin ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>Please log in</Text>
            <Text style={styles.emptyText}>Log in to see your orders.</Text>
            <Pressable
              style={styles.emptyBtn}
              onPress={() => router.push("/login")}
            >
              <Text style={styles.emptyBtnText}>Log In</Text>
            </Pressable>
          </View>
        ) : orders.length === 0 ? (
          <View style={styles.empty}>
            <Text style={{ fontSize: 40 }}>📦</Text>
            <Text style={styles.emptyTitle}>No orders yet</Text>
            <Text style={styles.emptyText}>
              Products you order will show up here.
            </Text>
            <Pressable
              style={styles.emptyBtn}
              onPress={() => router.push("/shop")}
            >
              <Text style={styles.emptyBtnText}>Start Shopping</Text>
            </Pressable>
          </View>
        ) : visible.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No matching orders</Text>
            <Text style={styles.emptyText}>
              Try a different order ID or filter.
            </Text>
          </View>
        ) : (
          visible.map(renderOrder)
        )}
      </View>

      {/* return / replace modal */}
      <Modal
        visible={!!returnTarget}
        transparent
        animationType="fade"
        onRequestClose={() => !submittingReturn && setReturnTarget(null)}
      >
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => !submittingReturn && setReturnTarget(null)}
          />
          {returnTarget && (
            <View style={styles.modal}>
              <View style={styles.modalHead}>
                <Text style={styles.modalTitle}>Return / Replace</Text>
                <Pressable onPress={() => setReturnTarget(null)} hitSlop={8}>
                  <Ionicons name="close" size={24} color="#555" />
                </Pressable>
              </View>

              <View style={styles.modalProduct}>
                <Image
                  source={{ uri: returnTarget.image }}
                  style={styles.modalImg}
                  contentFit="cover"
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardName} numberOfLines={2}>
                    {returnTarget.name}
                  </Text>
                  <Text style={styles.sellerText}>
                    Order #{returnTarget.groupId} · ₹
                    {returnTarget.payable.toLocaleString("en-IN")}
                  </Text>
                </View>
              </View>

              <Text style={styles.modalLabel}>What would you like?</Text>
              <View style={styles.types}>
                {RETURN_TYPES.map((t) => (
                  <Pressable
                    key={t.value}
                    style={[
                      styles.type,
                      returnType === t.value && styles.typeActive,
                    ]}
                    onPress={() => setReturnType(t.value)}
                  >
                    <Text
                      style={[
                        styles.typeText,
                        returnType === t.value && { color: "#fff" },
                      ]}
                    >
                      {t.label}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text style={styles.modalLabel}>What is the issue?</Text>
              <TextInput
                style={styles.modalInput}
                multiline
                maxLength={1000}
                placeholder="Tell us what went wrong with this product"
                placeholderTextColor="#999"
                value={returnReason}
                onChangeText={setReturnReason}
              />
              {returnError ? (
                <Text style={styles.modalError}>{returnError}</Text>
              ) : null}

              <View style={styles.modalActions}>
                <Pressable
                  style={styles.modalCancel}
                  disabled={submittingReturn}
                  onPress={() => setReturnTarget(null)}
                >
                  <Text style={styles.modalCancelText}>Cancel</Text>
                </Pressable>
                <Pressable
                  style={[
                    styles.modalSubmit,
                    submittingReturn && { opacity: 0.6 },
                  ]}
                  disabled={submittingReturn}
                  onPress={handleReturnSubmit}
                >
                  {submittingReturn ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Text style={styles.modalSubmitText}>Submit Request</Text>
                  )}
                </Pressable>
              </View>
            </View>
          )}
        </KeyboardAvoidingView>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: "#fff",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: { fontSize: 26, fontWeight: "800", color: "#1a1a1a" },
  subtitle: { fontSize: 13.5, color: "#666", marginTop: 4, lineHeight: 19 },

  mixed: {
    margin: 14,
    marginBottom: 0,
    padding: 12,
    borderRadius: 12,
    backgroundColor: "#e3f3e8",
  },
  mixedText: {
    fontSize: 13,
    color: "#1b5e3b",
    fontWeight: "600",
    lineHeight: 19,
  },

  searchCard: {
    margin: 14,
    padding: 16,
    gap: 6,
    borderRadius: 14,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#eee",
  },
  searchTitle: { fontSize: 16, fontWeight: "800", color: "#1a1a1a" },
  searchSub: { fontSize: 12.5, color: "#777", lineHeight: 18 },
  searchRow: { flexDirection: "row", gap: 8, marginTop: 8 },
  searchBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.soft,
  },
  searchInput: { flex: 1, fontSize: 14, color: "#222", paddingVertical: 0 },
  searchBtn: {
    paddingHorizontal: 18,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  searchBtnText: { color: "#fff", fontWeight: "700", fontSize: 14 },

  stats: { flexDirection: "row", gap: 10, paddingHorizontal: 14 },
  stat: {
    flex: 1,
    alignItems: "center",
    gap: 2,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: colors.soft,
    borderWidth: 1,
    borderColor: "#e3ece6",
  },
  statActive: { borderColor: colors.green, borderWidth: 2 },
  statNum: { fontSize: 22, fontWeight: "800", color: "#1a1a1a" },
  statLabel: { fontSize: 11.5, color: "#555", fontWeight: "600" },

  list: { padding: 14, gap: 14 },
  empty: { paddingVertical: 40, alignItems: "center", gap: 8 },
  emptyTitle: { fontSize: 17, fontWeight: "800", color: "#1a1a1a" },
  emptyText: { fontSize: 13, color: "#777" },
  emptyBtn: {
    marginTop: 8,
    paddingHorizontal: 22,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyBtnText: { color: "#fff", fontWeight: "700" },

  card: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 14,
    gap: 12,
    borderWidth: 1,
    borderColor: "#eee",
  },
  cardTop: { flexDirection: "row", gap: 12 },
  cardImg: {
    width: 84,
    height: 84,
    borderRadius: 10,
    backgroundColor: "#f3f3f3",
  },
  cardName: { fontSize: 14.5, fontWeight: "700", color: "#1a1a1a" },
  sellerRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  sellerText: { fontSize: 12, color: "#777", flexShrink: 1 },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  pillText: { fontSize: 12, fontWeight: "700" },

  meta: {
    flexDirection: "row",
    flexWrap: "wrap",
    padding: 12,
    borderRadius: 10,
    backgroundColor: colors.soft,
    rowGap: 10,
  },
  metaItem: { width: "50%", gap: 2 },
  metaLabel: { fontSize: 11, color: "#888" },
  metaValue: { fontSize: 13.5, fontWeight: "700", color: "#222" },

  cancelledNote: { fontSize: 13, color: "#d64545", fontWeight: "600" },

  timeline: { paddingTop: 4 },
  step: { flexDirection: "row", gap: 12 },
  stepLeft: { alignItems: "center", width: 28 },
  stepCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#eef1ef",
    alignItems: "center",
    justifyContent: "center",
  },
  stepDone: { backgroundColor: colors.green },
  stepCurrent: { backgroundColor: "#2563c9" },
  stepLine: { flex: 1, width: 2, minHeight: 22, backgroundColor: "#e1e6e3" },
  stepLineDone: { backgroundColor: colors.green },
  stepBody: { flex: 1, paddingBottom: 14, paddingTop: 4 },
  stepLabel: { fontSize: 13.5, color: "#999", fontWeight: "600" },
  stepLabelDone: { color: "#1a1a1a", fontWeight: "700" },
  stepDate: { fontSize: 11.5, color: "#888", marginTop: 2 },

  returnBox: {
    gap: 8,
    padding: 12,
    borderRadius: 10,
    backgroundColor: "#fafbfa",
    borderWidth: 1,
    borderColor: "#eee",
  },
  returnTitle: { fontSize: 14, fontWeight: "800", color: "#1a1a1a" },

  footer: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  rateBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#fff6ee",
    borderWidth: 1,
    borderColor: "#fbe3cc",
  },
  rateBtnText: { color: "#a8601f", fontWeight: "700", fontSize: 13 },
  outlineBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 14,
    height: 40,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: colors.green,
  },
  outlineBtnText: { color: colors.green, fontWeight: "700", fontSize: 13 },
  solidBtn: {
    flex: 1,
    minWidth: 130,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.green,
  },
  solidBtnText: { color: "#fff", fontWeight: "700", fontSize: 13 },

  panel: {
    gap: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
  },
  detailGrid: { flexDirection: "row", gap: 12 },
  detailItem: { flex: 1, gap: 2 },
  cancelBtn: {
    height: 42,
    borderRadius: 21,
    borderWidth: 1.5,
    borderColor: "#d64545",
    alignItems: "center",
    justifyContent: "center",
  },
  cancelBtnText: { color: "#d64545", fontWeight: "700", fontSize: 14 },
  ratedNote: { fontSize: 13, color: colors.green, fontWeight: "600" },

  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    padding: 18,
  },
  modal: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 18,
    gap: 10,
  },
  modalHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  modalTitle: { fontSize: 18, fontWeight: "800", color: "#1a1a1a" },
  modalProduct: {
    flexDirection: "row",
    gap: 12,
    padding: 10,
    borderRadius: 10,
    backgroundColor: colors.soft,
  },
  modalImg: { width: 52, height: 52, borderRadius: 8 },
  modalLabel: { fontSize: 14, fontWeight: "700", color: "#222", marginTop: 4 },
  types: { flexDirection: "row", gap: 8 },
  type: {
    flex: 1,
    height: 40,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  typeActive: { backgroundColor: colors.green, borderColor: colors.green },
  typeText: { fontSize: 13, fontWeight: "700", color: "#444" },
  modalInput: {
    minHeight: 100,
    textAlignVertical: "top",
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    fontSize: 14,
    color: "#222",
  },
  modalError: { fontSize: 12.5, color: "#d64545" },
  modalActions: { flexDirection: "row", gap: 10, marginTop: 4 },
  modalCancel: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: "#ccc",
    alignItems: "center",
    justifyContent: "center",
  },
  modalCancelText: { color: "#555", fontWeight: "600" },
  modalSubmit: {
    flex: 1.4,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  modalSubmitText: { color: "#fff", fontWeight: "700" },
});
