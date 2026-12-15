import { useCallback, useState } from "react";
import {
  View,
  Text,
  Pressable,
  RefreshControl,
  ActivityIndicator,
  StyleSheet,
} from "react-native";
import { Image } from "expo-image";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import Screen from "@/components/Screen";
import RateForm from "@/components/orders/RateForm";
import { colors } from "@/lib/theme";
import { showToast } from "@/lib/toast";
import {
  getServiceOrders,
  submitReview,
  startProviderCall,
} from "@/lib/orders";

/* ---------- status config ---------- */

const STATUS = {
  Pending: {
    label: "Pending",
    box: "Booking Pending",
    tone: "amber",
    group: "upcoming",
  },
  Confirmed: {
    label: "Booked",
    box: "Booking Confirmed",
    tone: "green",
    group: "upcoming",
  },
  Processing: {
    label: "In Progress",
    box: "Service In Progress",
    tone: "blue",
    group: "ongoing",
  },
  Shipped: {
    label: "In Progress",
    box: "Service In Progress",
    tone: "blue",
    group: "ongoing",
  },
  "Out for Delivery": {
    label: "In Progress",
    box: "Service In Progress",
    tone: "blue",
    group: "ongoing",
  },
  Delivered: {
    label: "Completed",
    box: "Service Completed",
    tone: "green",
    group: "completed",
  },
  Cancelled: {
    label: "Cancelled",
    box: "Booking Cancelled",
    tone: "red",
    group: "cancelled",
  },
};

const TONES = {
  amber: { bg: "#fdf3de", fg: "#b9840e" },
  green: { bg: "#e3f3e8", fg: "#1b5e3b" },
  blue: { bg: "#e6f0fc", fg: "#2563c9" },
  red: { bg: "#fde8e8", fg: "#d64545" },
};

const RATE_STATUSES = [
  "Confirmed",
  "Processing",
  "Shipped",
  "Out for Delivery",
  "Delivered",
];

const fmtDate = (d) =>
  new Date(d).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

const fmtTime = (d) =>
  new Date(d)
    .toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    })
    .toUpperCase();

const groupOf = (o) => (STATUS[o.status] || STATUS.Pending).group;

/* ---------- screen ---------- */

export default function TrackService() {
  const router = useRouter();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [requiresLogin, setRequiresLogin] = useState(false);

  const [filter, setFilter] = useState("all"); // all | upcoming | ongoing | completed
  const [openId, setOpenId] = useState(null);
  const [ratingId, setRatingId] = useState(null);
  const [submittingRating, setSubmittingRating] = useState(false);
  const [callingId, setCallingId] = useState(null);

  /* ---------- data (reload every time the screen is focused) ---------- */

  const loadOrders = useCallback(async () => {
    const res = await getServiceOrders();
    setOrders(res.orders);
    setRequiresLogin(res.requiresLogin);
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadOrders();
    }, [loadOrders]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadOrders();
    setRefreshing(false);
  };

  /* ---------- actions ---------- */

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

  const handleContact = async (order) => {
    if (callingId) return;
    setCallingId(order.orderId);
    const r = await startProviderCall(order.orderId);
    setCallingId(null);
    showToast(
      r.message || "Could not start the call.",
      r.success ? "info" : "error",
    );
  };

  /* ---------- counts / filtering ---------- */

  const total = orders.length;
  const upcoming = orders.filter((o) => groupOf(o) === "upcoming").length;
  const ongoing = orders.filter((o) => groupOf(o) === "ongoing").length;
  const completed = orders.filter((o) => groupOf(o) === "completed").length;

  const visible = orders.filter(
    (o) => filter === "all" || groupOf(o) === filter,
  );

  const STATS = [
    {
      key: "all",
      label: "Total Bookings",
      num: total,
      icon: "document-text-outline",
      bg: colors.soft,
      fg: colors.green,
    },
    {
      key: "upcoming",
      label: "Upcoming",
      num: upcoming,
      icon: "calendar-outline",
      bg: "#eef5fc",
      fg: "#2563c9",
    },
    {
      key: "ongoing",
      label: "Ongoing",
      num: ongoing,
      icon: "settings-outline",
      bg: "#fff6ee",
      fg: "#a8601f",
    },
    {
      key: "completed",
      label: "Completed",
      num: completed,
      icon: "checkmark-circle-outline",
      bg: colors.soft,
      fg: colors.green,
    },
  ];

  /* ---------- render ---------- */

  const renderOrder = (order) => {
    const cfg = STATUS[order.status] || STATUS.Pending;
    const tone = TONES[cfg.tone];
    const isOpen = openId === order.orderId;
    const canRate = RATE_STATUSES.includes(order.status);
    const callOpen = order.hasProvider && new Date() < order.callExpiresAt;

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
            <View style={styles.iconRow}>
              <Ionicons name="storefront-outline" size={14} color="#777" />
              <Text style={styles.subText} numberOfLines={1}>
                {order.seller}
              </Text>
            </View>
            {order.location ? (
              <View style={styles.iconRow}>
                <Ionicons name="location-outline" size={14} color="#777" />
                <Text style={styles.subText} numberOfLines={1}>
                  {order.location}
                </Text>
              </View>
            ) : null}
            <View style={[styles.pill, { backgroundColor: tone.bg }]}>
              {cfg.tone === "green" && (
                <Ionicons name="checkmark-circle" size={14} color={tone.fg} />
              )}
              <Text style={[styles.pillText, { color: tone.fg }]}>
                {cfg.label}
              </Text>
            </View>
          </View>
        </View>

        {/* status box */}
        <View style={[styles.confirm, { backgroundColor: tone.bg }]}>
          {cfg.tone === "green" ? (
            <Ionicons name="checkmark-circle" size={30} color="#1b5e3b" />
          ) : (
            <View style={[styles.confirmDot, { backgroundColor: tone.fg }]} />
          )}
          <View style={{ flex: 1 }}>
            <Text style={[styles.confirmTitle, { color: tone.fg }]}>
              {cfg.box}
            </Text>
            <Text style={styles.confirmDate}>
              {fmtDate(order.date)}, {fmtTime(order.date)}
            </Text>
          </View>
        </View>

        {/* facts */}
        <View style={styles.facts}>
          <View style={styles.fact}>
            <Text style={styles.factLabel}>Booking ID</Text>
            <Text style={styles.factValue}>#{order.groupId}</Text>
          </View>
          <View style={styles.fact}>
            <Text style={styles.factLabel}>Service Date</Text>
            <Text style={styles.factValue}>{fmtDate(order.date)}</Text>
          </View>
          <View style={styles.fact}>
            <Text style={styles.factLabel}>Quantity</Text>
            <Text style={styles.factValue}>{order.quantity}</Text>
          </View>
          <View style={styles.fact}>
            <Text style={styles.factLabel}>Total Amount</Text>
            <Text style={[styles.factValue, { color: colors.green }]}>
              ₹{order.payable.toLocaleString("en-IN")}
            </Text>
          </View>
        </View>

        {/* contact + address */}
        <View style={styles.contactBox}>
          <View style={styles.contactRow}>
            <Ionicons name="call-outline" size={19} color={colors.green} />
            <View style={{ flex: 1 }}>
              <Text style={styles.contactTitle}>Provider Contact</Text>
              <Text style={styles.contactText}>
                {callOpen
                  ? `Private call · valid till ${order.callExpiresAt.toLocaleString(
                      "en-IN",
                      {
                        day: "numeric",
                        month: "short",
                        hour: "numeric",
                        minute: "2-digit",
                      },
                    )}`
                  : "Call window closed"}
              </Text>
            </View>
          </View>
          <View style={styles.contactSep} />
          <View style={styles.contactRow}>
            <Ionicons name="location-outline" size={19} color={colors.green} />
            <View style={{ flex: 1 }}>
              <Text style={styles.contactTitle}>Service Address</Text>
              <Text style={styles.contactText}>
                {order.serviceAddress || "Not available"}
              </Text>
            </View>
          </View>
        </View>

        {/* buttons */}
        <View style={styles.footer}>
          {canRate && !order.isRated && (
            <Pressable
              style={styles.rateBtn}
              onPress={() => {
                setOpenId(order.orderId);
                setRatingId(order.orderId);
              }}
            >
              <Ionicons name="star-outline" size={16} color="#a8601f" />
              <Text style={styles.rateBtnText}>Rate Now</Text>
            </Pressable>
          )}
          <Pressable
            style={[styles.outlineBtn, !callOpen && { opacity: 0.45 }]}
            disabled={!callOpen || !!callingId}
            onPress={() => handleContact(order)}
          >
            {callingId === order.orderId ? (
              <ActivityIndicator size="small" color={colors.green} />
            ) : (
              <>
                <Ionicons
                  name="chatbubble-outline"
                  size={16}
                  color={colors.green}
                />
                <Text style={styles.outlineBtnText}>Contact Provider</Text>
              </>
            )}
          </Pressable>
          <Pressable
            style={styles.solidBtn}
            onPress={() => setOpenId(isOpen ? null : order.orderId)}
          >
            <Ionicons name="eye-outline" size={16} color="#fff" />
            <Text style={styles.solidBtnText}>
              {isOpen ? "Hide Details" : "View Details"}
            </Text>
          </Pressable>
        </View>

        {isOpen && (
          <View style={styles.details}>
            <View style={styles.detailItem}>
              <Text style={styles.factLabel}>Service</Text>
              <Text style={styles.factValue}>{order.name}</Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.factLabel}>Unit Price</Text>
              <Text style={styles.factValue}>
                ₹{order.price.toLocaleString("en-IN")}
              </Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.factLabel}>Booked On</Text>
              <Text style={styles.factValue}>
                {fmtDate(order.date)}, {fmtTime(order.date)}
              </Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.factLabel}>Last Updated</Text>
              <Text style={styles.factValue}>
                {fmtDate(order.updatedAt || order.date)}
              </Text>
            </View>
          </View>
        )}

        {canRate && ratingId === order.orderId && !order.isRated && (
          <RateForm
            placeholder="Tell us about this service (optional)"
            submitting={submittingRating}
            onSubmit={(rating, comment) =>
              handleRateSubmit(order.orderId, rating, comment)
            }
            onCancel={() => setRatingId(null)}
          />
        )}

        {canRate && order.isRated && (
          <Text style={styles.ratedNote}>
            ✓ You&apos;ve rated this service.
          </Text>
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
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>
            Track <Text style={{ color: colors.green }}>Service</Text>
          </Text>
          <Text style={styles.subtitle}>
            View and track all your booked services.
          </Text>
        </View>
        <View style={styles.trusted}>
          <Ionicons name="shield-checkmark" size={30} color="#1b5e3b" />
          <View>
            <Text style={styles.trustedTop}>Trusted</Text>
            <Text style={styles.trustedSub}>Local Services</Text>
          </View>
        </View>
      </View>

      <View style={styles.stats}>
        {STATS.map((s) => (
          <Pressable
            key={s.key}
            style={[
              styles.stat,
              { backgroundColor: s.bg },
              filter === s.key && styles.statActive,
            ]}
            onPress={() => setFilter(s.key)}
          >
            <Ionicons name={s.icon} size={24} color={s.fg} />
            <View>
              <Text style={styles.statLabel}>{s.label}</Text>
              <Text style={styles.statNum}>{s.num}</Text>
            </View>
          </Pressable>
        ))}
      </View>

      <View style={styles.list}>
        {loading ? (
          <View style={styles.empty}>
            <ActivityIndicator color={colors.green} />
          </View>
        ) : requiresLogin ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>Please log in</Text>
            <Text style={styles.emptyText}>Log in to see your bookings.</Text>
            <Pressable
              style={styles.emptyBtn}
              onPress={() => router.push("/login")}
            >
              <Text style={styles.emptyBtnText}>Log In</Text>
            </Pressable>
          </View>
        ) : orders.length === 0 ? (
          <View style={styles.empty}>
            <Text style={{ fontSize: 40 }}>📋</Text>
            <Text style={styles.emptyTitle}>No bookings yet</Text>
            <Text style={styles.emptyText}>
              Services you book will show up here.
            </Text>
            <Pressable
              style={styles.emptyBtn}
              onPress={() => router.push("/services")}
            >
              <Text style={styles.emptyBtnText}>Browse Services</Text>
            </Pressable>
          </View>
        ) : visible.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No bookings in this category</Text>
            <Text style={styles.emptyText}>Try another filter above.</Text>
          </View>
        ) : (
          visible.map(renderOrder)
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#fff",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: { fontSize: 26, fontWeight: "800", color: "#1a1a1a" },
  subtitle: { fontSize: 13.5, color: "#666", marginTop: 4, lineHeight: 19 },
  trusted: { flexDirection: "row", alignItems: "center", gap: 6 },
  trustedTop: { fontSize: 13, fontWeight: "800", color: "#1b5e3b" },
  trustedSub: { fontSize: 11, color: "#1b5e3b" },

  stats: { flexDirection: "row", flexWrap: "wrap", gap: 10, padding: 14 },
  stat: {
    width: "48%",
    flexGrow: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#e3ece6",
  },
  statActive: { borderColor: colors.green, borderWidth: 2 },
  statLabel: { fontSize: 12, color: "#555", fontWeight: "600" },
  statNum: { fontSize: 22, fontWeight: "800", color: "#1a1a1a" },

  list: { padding: 14, paddingTop: 0, gap: 14 },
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
  iconRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  subText: { fontSize: 12, color: "#777", flexShrink: 1 },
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

  confirm: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 10,
  },
  confirmDot: { width: 12, height: 12, borderRadius: 6, marginHorizontal: 9 },
  confirmTitle: { fontSize: 14, fontWeight: "800" },
  confirmDate: { fontSize: 12, color: "#666", marginTop: 2 },

  facts: {
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: 10,
    padding: 12,
    borderRadius: 10,
    backgroundColor: colors.soft,
  },
  fact: { width: "50%", gap: 2 },
  factLabel: { fontSize: 11, color: "#888" },
  factValue: { fontSize: 13.5, fontWeight: "700", color: "#222" },

  contactBox: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#eee",
    padding: 12,
    gap: 10,
  },
  contactRow: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  contactTitle: { fontSize: 13, fontWeight: "700", color: "#222" },
  contactText: { fontSize: 12, color: "#777", marginTop: 2, lineHeight: 17 },
  contactSep: { height: 1, backgroundColor: "#f0f0f0" },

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
    minWidth: 120,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.green,
  },
  solidBtnText: { color: "#fff", fontWeight: "700", fontSize: 13 },

  details: {
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: 10,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
  },
  detailItem: { width: "50%", gap: 2 },
  ratedNote: { fontSize: 13, color: colors.green, fontWeight: "600" },
});
