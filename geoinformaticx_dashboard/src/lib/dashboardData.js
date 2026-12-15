import { MONTHS, timeAgo } from "./format";

export const ORDER_STATUS_COLORS = {
  Pending: "#f5a623",
  Confirmed: "#2f8d46",
  Processing: "#4a90d9",
  Shipped: "#8e44ad",
  "Out for Delivery": "#c97a2e",
  Delivered: "#2ec4c6",
  Cancelled: "#e63946",
};

const ORDER_STATUS_SEQUENCE = [
  "Pending",
  "Confirmed",
  "Processing",
  "Shipped",
  "Out for Delivery",
  "Delivered",
  "Cancelled",
];

export function buildOrderStatusBreakdown(rawOrders, isSellerRow) {
  const statusByOrderId = new Map();
  rawOrders.forEach((raw) => {
    const id = isSellerRow ? (raw.order_id ?? raw.order?.id ?? raw.id) : raw.id;
    const status = (isSellerRow ? raw.order?.status : raw.status) || "Pending";
    if (!statusByOrderId.has(id)) statusByOrderId.set(id, status);
  });
  const counts = {};
  statusByOrderId.forEach((s) => {
    counts[s] = (counts[s] || 0) + 1;
  });
  const total = statusByOrderId.size;
  return ORDER_STATUS_SEQUENCE.filter((s) => counts[s]).map((s) => ({
    label: s,
    value: counts[s],
    pct: total > 0 ? Number(((counts[s] / total) * 100).toFixed(1)) : 0,
    color: ORDER_STATUS_COLORS[s] || "#999",
  }));
}

export const SALES_FILTERS = [
  { value: "today", label: "Today" },
  { value: "last_week", label: "Last Week" },
  { value: "last_month", label: "Last Month" },
  { value: "last_year", label: "Last Year" },
  { value: "custom", label: "Custom" },
];

export function parseInputDate(s) {
  if (!s) return null;
  const [y, m, d] = s.split("-").map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

export function buildSalesSeriesByFilter(
  rawOrders,
  filter,
  customFrom,
  customTo,
  isSellerRow = false,
) {
  const startOfDay = (d) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const addDays = (d, n) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const mon = (d) => MONTHS[d.getMonth()].slice(0, 3);
  const buckets = [];

  const hourly = (day) => {
    for (let h = 0; h < 24; h++) {
      const start = new Date(
        day.getFullYear(),
        day.getMonth(),
        day.getDate(),
        h,
      );
      const end = new Date(
        day.getFullYear(),
        day.getMonth(),
        day.getDate(),
        h + 1,
      );
      const h12 = h % 12 === 0 ? 12 : h % 12;
      buckets.push({ start, end, label: `${h12} ${h < 12 ? "AM" : "PM"}` });
    }
  };
  const daily = (from, to) => {
    for (let d = from; d <= to; d = addDays(d, 1)) {
      buckets.push({
        start: d,
        end: addDays(d, 1),
        label: `${mon(d)} ${d.getDate()}`,
      });
    }
  };
  const monthly = (from, to) => {
    let d = new Date(from.getFullYear(), from.getMonth(), 1);
    while (d <= to) {
      const next = new Date(d.getFullYear(), d.getMonth() + 1, 1);
      buckets.push({
        start: d,
        end: next,
        label: `${mon(d)} '${String(d.getFullYear()).slice(2)}`,
      });
      d = next;
    }
  };

  const today = startOfDay(new Date());
  if (filter === "today") hourly(today);
  else if (filter === "last_week") daily(addDays(today, -6), today);
  else if (filter === "last_month") daily(addDays(today, -29), today);
  else if (filter === "last_year")
    monthly(new Date(today.getFullYear(), today.getMonth() - 11, 1), today);
  else {
    const valid = customFrom && customTo && customTo >= customFrom;
    const from = startOfDay(valid ? customFrom : today);
    const to = startOfDay(valid ? customTo : today);
    const days = Math.round((to - from) / 86400000) + 1;
    if (days <= 1) hourly(from);
    else if (days <= 62) daily(from, to);
    else monthly(from, to);
  }

  const totals = buckets.map(() => 0);
  rawOrders.forEach((raw) => {
    const dateStr = isSellerRow
      ? raw.order?.created_at || raw.created_at
      : raw.created_at;
    const t = new Date(dateStr).getTime();
    const amount = isSellerRow
      ? Number(raw.price) * Number(raw.quantity)
      : Number(raw.total);
    if (Number.isNaN(t) || Number.isNaN(amount)) return;
    const idx = buckets.findIndex(
      (b) => t >= b.start.getTime() && t < b.end.getTime(),
    );
    if (idx !== -1) totals[idx] += amount;
  });

  const every = Math.ceil(buckets.length / 6);
  return {
    labels: buckets.map((b, i) => (i % every === 0 ? b.label : "")),
    data: totals,
  };
}

function flattenOrderItems(rawOrders, isSellerRow) {
  if (isSellerRow) return rawOrders;
  const flat = [];
  rawOrders.forEach((o) => (o.items || []).forEach((it) => flat.push(it)));
  return flat;
}

export function buildBestSelling(
  rawOrders,
  isSellerRow,
  itemType,
  productsList = [],
) {
  const items = flattenOrderItems(rawOrders, isSellerRow).filter(
    (it) => it.item_type === itemType,
  );
  const stockById = new Map(productsList.map((p) => [p.id, p.stock]));
  const grouped = new Map();
  items.forEach((it) => {
    const key =
      itemType === "product"
        ? (it.product_id ?? it.name)
        : (it.service_id ?? it.name);
    const qty = Number(it.quantity) || 0;
    if (!grouped.has(key)) {
      grouped.set(key, {
        name: it.name,
        seller: it.seller_name || "—",
        img: it.image_url || "https://placehold.co/100x100?text=No+Image",
        sold: 0,
        revenueValue: 0,
        stock:
          itemType === "product"
            ? (stockById.get(it.product_id) ?? "—")
            : undefined,
      });
    }
    const row = grouped.get(key);
    row.sold += qty;
    row.revenueValue += Number(it.price) * qty;
  });
  return Array.from(grouped.values())
    .sort((a, b) => b.sold - a.sold)
    .slice(0, 5)
    .map((row) => ({
      ...row,
      revenue: `₹${row.revenueValue.toLocaleString("en-IN")}`,
    }));
}

export function normalizeRecentOrder(raw, isSellerRow) {
  const placeholder = "https://placehold.co/100x100?text=No+Image";
  if (isSellerRow) {
    const order = raw.order || {};
    return {
      id: `#ORD${order.id ?? raw.id}`,
      name: raw.name,
      buyer: order.customer?.full_name || order.full_name || "—",
      price: `₹${(Number(raw.price) * raw.quantity).toLocaleString("en-IN")}`,
      status: order.status || "Pending",
      time: timeAgo(order.created_at || raw.created_at),
      img: raw.image_url || placeholder,
    };
  }
  const items = raw.items || [];
  return {
    id: `#ORD${raw.id}`,
    name: items[0]?.name || "—",
    buyer: raw.customer?.full_name || raw.full_name || "—",
    price: `₹${Number(raw.total).toLocaleString("en-IN")}`,
    status: raw.status || "Pending",
    time: timeAgo(raw.created_at),
    img: items[0]?.image_url || placeholder,
  };
}
