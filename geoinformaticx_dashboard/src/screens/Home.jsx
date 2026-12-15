import { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  Pressable,
  TextInput,
  StyleSheet,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import adminApi from "@/lib/api";
import { getAdminUser } from "@/lib/auth";
import { colors } from "@/lib/theme";
import { findDistrictSpecialty } from "@/lib/districtSpecialties";
import { rupees, computeGrowth, countRecent } from "@/lib/format";
import {
  SALES_FILTERS,
  parseInputDate,
  buildOrderStatusBreakdown,
  buildSalesSeriesByFilter,
  buildBestSelling,
  normalizeRecentOrder,
} from "@/lib/dashboardData";
import SalesChart from "@/components/dashboard/SalesChart";
import StatusDonut from "@/components/dashboard/StatusDonut";
import { Card, CardTitleRow, StatusPill, Thumb } from "@/components/ui";

const safeGet = async (path) => {
  try {
    const res = await adminApi.get(path);
    return res.data?.data || {};
  } catch {
    return {};
  }
};

export default function Home() {
  const router = useRouter();
  const user = getAdminUser();
  const role = user?.role;
  const [data, setData] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [salesFilter, setSalesFilter] = useState("today");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [hidden, setHidden] = useState({});

  const load = useCallback(async () => {
    const isAdmin = role === "SUPER_ADMIN";
    const isVendor = role === "VENDOR";
    const isSeller = role === "SELLER";

    const [orders, products, services, sellers, customers, me] =
      await Promise.all([
        safeGet("/orders"),
        safeGet(
          isVendor ? "/products?deliveryType=All&productType=All" : "/products",
        ),
        safeGet("/services"),
        isAdmin ? safeGet("/sellers") : {},
        isAdmin ? safeGet("/customers") : {},
        isSeller ? safeGet("/sellers/me") : {},
      ]);

    setData({
      isSellerRow: !isAdmin,
      sellerType: me.seller?.seller_type || user?.seller_type || null,
      sellerLocation: me.seller?.location || null,
      orders: orders.orders || [],
      products: products.products || [],
      services: services.services || [],
      sellers: (sellers.sellers || []).filter(
        (s) => s.approval_status !== "Rejected",
      ),
      customers: customers.customers || [],
    });
  }, [role]);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  if (!data) {
    return (
      <View style={styles.center}>
        <Text style={styles.muted}>Loading dashboard...</Text>
      </View>
    );
  }

  const {
    isSellerRow,
    sellerType,
    sellerLocation,
    orders,
    products,
    services,
    sellers,
    customers,
  } = data;
  const isAdmin = role === "SUPER_ADMIN";
  const isVendor = role === "VENDOR";
  const isSeller = role === "SELLER";

  // ---------- numbers (same logic as the website dashboard) ----------
  const orderCount = isSellerRow
    ? new Set(orders.map((i) => i.order_id)).size
    : orders.length;
  const revenueRows = isVendor
    ? orders.filter((i) => i.order?.status !== "Cancelled")
    : orders;
  const revenue = isSellerRow
    ? revenueRows.reduce((s, i) => s + Number(i.price) * i.quantity, 0)
    : orders.reduce((s, o) => s + Number(o.total), 0);
  const openOrderCount = new Set(
    orders
      .filter((i) => !["Delivered", "Cancelled"].includes(i.order?.status))
      .map((i) => i.order_id),
  ).size;

  const showProductsCard = !isSeller || sellerType !== "service";
  const showServicesCard = !isVendor && (!isSeller || sellerType !== "product");

  const cards = [
    {
      label: "Total Orders",
      value: orderCount.toLocaleString("en-IN"),
      change: "",
      sub: "All-time",
      color: "#2f8d46",
      bg: "#e6f4ea",
      icon: "cart-outline",
    },
    {
      label: "Total Revenue",
      value: rupees(revenue),
      change: "",
      sub: "All-time",
      color: "#2f8d46",
      bg: "#e6f4ea",
      icon: "wallet-outline",
    },
  ];
  if (showProductsCard) {
    cards.push({
      label: "Total Products",
      value: products.length.toLocaleString("en-IN"),
      change: computeGrowth(products),
      sub: "in your marketplace",
      color: "#7b5fc4",
      bg: "#f0ecfa",
      icon: "cube-outline",
    });
  }
  if (isVendor) {
    cards.push({
      label: "Open Orders",
      value: openOrderCount.toLocaleString("en-IN"),
      change: "",
      sub: "awaiting delivery",
      color: "#2ec4c6",
      bg: "#e3f8f8",
      icon: "time-outline",
    });
  } else if (showServicesCard) {
    cards.push({
      label: "Total Services",
      value: services.length.toLocaleString("en-IN"),
      change: computeGrowth(services),
      sub: "in your marketplace",
      color: "#2ec4c6",
      bg: "#e3f8f8",
      icon: "construct-outline",
    });
  }
  if (isAdmin) {
    cards.push({
      label: "Total Sellers",
      value: sellers.length.toLocaleString("en-IN"),
      change: computeGrowth(sellers),
      sub: "in your marketplace",
      color: "#e07b2a",
      bg: "#fdeee0",
      icon: "storefront-outline",
    });
  }

  const sales = buildSalesSeriesByFilter(
    orders,
    salesFilter,
    parseInputDate(customFrom),
    parseInputDate(customTo),
    isSellerRow,
  );
  const recent = orders
    .slice(0, 5)
    .map((o) => normalizeRecentOrder(o, isSellerRow));
  const bestProducts = buildBestSelling(
    orders,
    isSellerRow,
    "product",
    products,
  );
  const bestServices = buildBestSelling(
    orders,
    isSellerRow,
    "service",
    products,
  );
  const breakdown = buildOrderStatusBreakdown(orders, isSellerRow);
  const specialty = isSeller ? findDistrictSpecialty(sellerLocation) : null;

  const strip = [
    {
      label: "Total Users",
      value: customers.length.toLocaleString("en-IN"),
      change: computeGrowth(customers),
      icon: "people-outline",
      color: "#2f8d46",
      bg: "#e6f4ea",
    },
    {
      label: "New Users",
      value: countRecent(customers).toLocaleString("en-IN"),
      change: computeGrowth(customers),
      icon: "person-add-outline",
      color: "#7b5fc4",
      bg: "#f0ecfa",
    },
    {
      label: "Total Reviews",
      value: "1,245",
      change: "+9.7%",
      icon: "star-outline",
      color: "#4a90d9",
      bg: "#e8f1fb",
    },
    {
      label: "Active Sellers",
      value: sellers.length.toLocaleString("en-IN"),
      change: computeGrowth(sellers),
      icon: "storefront-outline",
      color: "#e07b2a",
      bg: "#fdeee0",
    },
    {
      label: "Conversion Rate",
      value: "3.42%",
      change: "+6.1%",
      icon: "trending-up-outline",
      color: "#2ec4c6",
      bg: "#e3f8f8",
    },
  ];

  const greetName =
    user?.full_name ||
    user?.name ||
    (isSeller
      ? user?.seller_type === "service"
        ? "Service Provider"
        : "Seller"
      : isVendor
        ? "Vendor"
        : "Admin");

  const renderBest = (title, rows, href, showStock) => (
    <Card>
      <CardTitleRow title={title} href={href} />
      {rows.length === 0 && <Text style={styles.muted}>Nothing sold yet.</Text>}
      {rows.map((p) => {
        const key = `${title}-${p.name}`;
        return (
          <View key={key} style={styles.bestRow}>
            <Thumb uri={p.img} />
            <View style={{ flex: 1 }}>
              <Text style={styles.rowName} numberOfLines={1}>
                {p.name}
              </Text>
              <Text style={styles.rowSub} numberOfLines={1}>
                {p.seller}
              </Text>
              <Text style={styles.rowSub}>
                Sold {p.sold}
                {showStock ? `  •  Stock ${p.stock}` : ""}
              </Text>
            </View>
            <Text style={styles.rowPrice}>
              {hidden[key] ? "••••••" : p.revenue}
            </Text>
            <Pressable
              onPress={() => setHidden((h) => ({ ...h, [key]: !h[key] }))}
              hitSlop={8}
            >
              <Ionicons
                name={hidden[key] ? "eye-off-outline" : "eye-outline"}
                size={18}
                color="#666"
              />
            </Pressable>
          </View>
        );
      })}
    </Card>
  );

  return (
    <ScrollView
      contentContainerStyle={{ padding: 16, gap: 16 }}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <View>
        <Text style={styles.welcome}>Welcome back, {greetName}! 👋</Text>
        <Text style={styles.muted}>
          {isSeller || isVendor
            ? "Here's what's happening with your store today."
            : "Here's what's happening with your marketplace today."}
        </Text>
      </View>

      {specialty && (
        <Card style={{ backgroundColor: colors.soft }}>
          <Text style={styles.panelTitle}>
            🏺 {specialty.district} is famous for {specialty.specialty}
          </Text>
          <Text style={styles.muted}>
            List your take on this regional specialty to reach more local
            buyers.
          </Text>
          <Pressable
            style={styles.addBtn}
            onPress={() => router.push("/products/new")}
          >
            <Text style={styles.addBtnText}>+ Add This Product</Text>
          </Pressable>
        </Card>
      )}

      <View style={styles.grid}>
        {cards.map((c) => (
          <View key={c.label} style={styles.card}>
            <View style={[styles.cardIcon, { backgroundColor: c.bg }]}>
              <Ionicons name={c.icon} size={20} color={c.color} />
            </View>
            <Text style={styles.cardLabel}>{c.label}</Text>
            <Text style={styles.cardValue}>{c.value}</Text>
            <Text style={[styles.cardSub, { color: c.color }]}>
              {c.change ? `↑ ${c.change}  ` : ""}
              <Text style={{ color: colors.muted }}>{c.sub}</Text>
            </Text>
          </View>
        ))}
      </View>

      <Card>
        <CardTitleRow title="Sales Overview" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={{ flexDirection: "row", gap: 8 }}>
            {SALES_FILTERS.map((f) => (
              <Pressable
                key={f.value}
                onPress={() => setSalesFilter(f.value)}
                style={[styles.chip, salesFilter === f.value && styles.chipOn]}
              >
                <Text
                  style={[
                    styles.chipText,
                    salesFilter === f.value && styles.chipTextOn,
                  ]}
                >
                  {f.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>
        {salesFilter === "custom" && (
          <View style={{ flexDirection: "row", gap: 8 }}>
            <TextInput
              style={styles.dateInput}
              placeholder="From YYYY-MM-DD"
              value={customFrom}
              onChangeText={setCustomFrom}
              autoCapitalize="none"
            />
            <TextInput
              style={styles.dateInput}
              placeholder="To YYYY-MM-DD"
              value={customTo}
              onChangeText={setCustomTo}
              autoCapitalize="none"
            />
          </View>
        )}
        <SalesChart labels={sales.labels} data={sales.data} />
      </Card>

      <Card>
        <CardTitleRow title="Recent Orders" href="/orders" />
        {recent.length === 0 && (
          <Text style={styles.muted}>No orders yet.</Text>
        )}
        {recent.map((o, i) => (
          <View key={`${o.id}-${i}`} style={styles.bestRow}>
            <Thumb uri={o.img} />
            <View style={{ flex: 1 }}>
              <Text style={styles.rowSub}>{o.id}</Text>
              <Text style={styles.rowName} numberOfLines={1}>
                {o.name}
              </Text>
              <Text style={styles.rowSub} numberOfLines={1}>
                {o.buyer}
              </Text>
            </View>
            <View style={{ alignItems: "flex-end", gap: 4 }}>
              <StatusPill status={o.status} />
              <Text style={styles.rowPrice}>{o.price}</Text>
              <Text style={styles.rowSub}>{o.time}</Text>
            </View>
          </View>
        ))}
      </Card>

      {showProductsCard &&
        renderBest("Best Selling Products", bestProducts, "/products", true)}
      {showServicesCard &&
        renderBest("Best Selling Services", bestServices, "/services", false)}

      <Card>
        <Text style={styles.panelTitle}>Orders by Status</Text>
        <Text style={styles.muted}>
          Overview of all orders based on their current status
        </Text>
        <StatusDonut slices={breakdown} total={orderCount} />
        {breakdown.length === 0 && (
          <Text style={styles.muted}>No orders yet.</Text>
        )}
        {breakdown.map((s) => (
          <View key={s.label} style={{ gap: 4 }}>
            <View style={styles.statusRow}>
              <View style={[styles.dot, { backgroundColor: s.color }]} />
              <Text style={styles.statusLabel}>{s.label}</Text>
              <Text style={styles.statusCount}>
                {s.value} ({s.pct}%)
              </Text>
            </View>
            <View style={styles.track}>
              <View
                style={{
                  width: `${s.pct}%`,
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: s.color,
                }}
              />
            </View>
          </View>
        ))}
        <Pressable style={styles.addBtn} onPress={() => router.push("/orders")}>
          <Text style={styles.addBtnText}>View All Orders →</Text>
        </Pressable>
      </Card>

      {isAdmin && (
        <View style={styles.grid}>
          {strip.map((s) => (
            <View key={s.label} style={styles.card}>
              <View style={[styles.cardIcon, { backgroundColor: s.bg }]}>
                <Ionicons name={s.icon} size={20} color={s.color} />
              </View>
              <Text style={styles.cardLabel}>{s.label}</Text>
              <Text style={styles.cardValue}>{s.value}</Text>
              <Text style={[styles.cardSub, { color: s.color }]}>
                ↑ {s.change}{" "}
                <Text style={{ color: colors.muted }}>vs last week</Text>
              </Text>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  muted: { color: colors.muted, fontSize: 13.5 },
  welcome: {
    fontSize: 20,
    fontWeight: "800",
    color: colors.text,
    marginBottom: 2,
  },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  card: {
    width: "47.5%",
    padding: 14,
    gap: 4,
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  cardValue: { fontSize: 21, fontWeight: "800", color: colors.text },
  cardLabel: { fontSize: 12.5, color: colors.muted },
  cardSub: { fontSize: 12, fontWeight: "600" },
  panelTitle: { fontSize: 16, fontWeight: "800", color: colors.text },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipOn: { backgroundColor: colors.green, borderColor: colors.green },
  chipText: { fontSize: 12.5, color: "#444", fontWeight: "600" },
  chipTextOn: { color: "#fff" },
  dateInput: {
    flex: 1,
    height: 40,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    fontSize: 13,
  },
  bestRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  rowName: { fontSize: 14, fontWeight: "700", color: colors.text },
  rowSub: { fontSize: 12, color: colors.muted },
  rowPrice: { fontSize: 13.5, fontWeight: "700", color: colors.text },
  addBtn: {
    alignSelf: "flex-start",
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 8,
    backgroundColor: colors.green,
  },
  addBtnText: { color: "#fff", fontSize: 13, fontWeight: "700" },
  statusRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  statusLabel: { flex: 1, fontSize: 14, color: "#333" },
  statusCount: { fontSize: 13.5, fontWeight: "700", color: colors.text },
  track: { height: 6, borderRadius: 3, backgroundColor: "#eee" },
});
