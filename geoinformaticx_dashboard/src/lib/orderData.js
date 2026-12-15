import { fmtDate, fmtTime } from "./format";

export const STATUS_MAP = {
  pending: "Pending",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const STATUS_STYLES = {
  Pending: { bg: "#fff4e5", color: "#b9770e" },
  Shipped: { bg: "#e8f1ff", color: "#2563eb" },
  Delivered: { bg: "#e6f7ee", color: "#1e9e5a" },
  Cancelled: { bg: "#fdeaea", color: "#d64545" },
  "Out for Delivery": { bg: "#fdf0e0", color: "#c97a2e" },
  Confirmed: { bg: "#e6f4ea", color: "#2f8d46" },
  Processing: { bg: "#e8f1ff", color: "#4a90d9" },
};

export const statusStyle = (s) =>
  STATUS_STYLES[s] || { bg: "#eef0f2", color: "#555555" };

export const STAT_CONFIG = [
  {
    key: "all",
    label: "All Orders",
    icon: "bag-outline",
    color: "#2563eb",
    bg: "#e8f1ff",
  },
  {
    key: "Pending",
    label: "Pending",
    icon: "time-outline",
    color: "#b9770e",
    bg: "#fff4e5",
  },
  {
    key: "Shipped",
    label: "Shipped",
    icon: "car-outline",
    color: "#2563eb",
    bg: "#e8f1ff",
  },
  {
    key: "Delivered",
    label: "Delivered",
    icon: "checkmark-circle-outline",
    color: "#1e9e5a",
    bg: "#e6f7ee",
  },
  {
    key: "Cancelled",
    label: "Cancelled",
    icon: "close-circle-outline",
    color: "#d64545",
    bg: "#fdeaea",
  },
];

export function normalizeOrder(o, isSellerRow) {
  if (isSellerRow) {
    // Seller / vendor view: o is a raw OrderItem row, not a full Order.
    const order = o.order || {};
    const customer = order.customer || {};
    const created = order.created_at || o.created_at;

    const lineTotal = Number(o.price) * o.quantity;
    const orderDiscount = Number(order.discount_amount || 0);
    const orderSubtotal = Number(order.total || 0) + orderDiscount;
    const discount =
      orderDiscount > 0 && orderSubtotal > 0
        ? Math.round(((orderDiscount * lineTotal) / orderSubtotal) * 100) / 100
        : 0;
    return {
      orderId: `ORD${order.id ?? o.id}`,
      sellerName: o.seller_name || o.product?.vendor?.full_name || "—",
      customerName: customer.full_name || order.full_name || "—",
      customerEmail: customer.email || order.email || "—",
      customerPhone: order.phone,
      customerAddress: order.address,
      date: fmtDate(created),
      time: fmtTime(created),
      itemName: o.name,
      itemImage: o.image_url,
      itemCount: 1,
      items: [{ name: o.name, image: o.image_url, price: o.price }],
      amount: lineTotal - discount,
      subtotal: lineTotal,
      discount,
      couponCode: order.coupon_code || null,
      deliveryCharge: 0,
      packagingCharge: 0,
      payment: order.payment_method,
      txnId: null,
      status: order.status,
      shippingAddress: order.address,
    };
  }

  // Admin view: o is a full Order row with .items[].
  const items = o.items || [];
  const first = items[0] || {};
  return {
    orderId: `ORD${o.id}`,
    sellerName:
      [...new Set(items.map((i) => i.seller_name).filter(Boolean))].join(
        ", ",
      ) || "—",
    customerName: o.customer?.full_name || o.full_name,
    customerEmail: o.customer?.email || o.email,
    customerPhone: o.phone,
    customerAddress: o.address,
    date: fmtDate(o.created_at),
    time: fmtTime(o.created_at),
    itemName: first.name,
    itemImage: first.image_url,
    itemCount: items.length,
    items: items.map((i) => ({
      name: i.name,
      image: i.image_url,
      price: i.price,
    })),
    amount: Number(o.total),
    subtotal: Number(o.total) + Number(o.discount_amount || 0),
    discount: Number(o.discount_amount || 0),
    couponCode: o.coupon_code || null,
    deliveryCharge: 0,
    packagingCharge: 0,
    payment: o.payment_method,
    txnId: null,
    status: o.status,
    shippingAddress: o.address,
  };
}

// The single quick button shown on each order card (same rules as the website).
export function quickAction(status, { isVendor, isServiceProvider }) {
  if (isVendor) {
    return !["Out for Delivery", "Delivered", "Cancelled"].includes(status)
      ? "Out for Delivery"
      : null;
  }
  if (isServiceProvider) {
    return !["Delivered", "Cancelled"].includes(status) ? "Delivered" : null;
  }
  return !["Shipped", "Delivered", "Cancelled"].includes(status)
    ? "Shipped"
    : null;
}

// The status buttons shown in the order details sheet (same rules as the website).
export function detailActions(status, { isVendor, isServiceProvider }) {
  const out = [];
  if (isVendor) {
    if (!["Out for Delivery", "Delivered", "Cancelled"].includes(status)) {
      out.push({ label: "Out for Delivery", status: "Out for Delivery" });
    }
    if (status === "Out for Delivery") {
      out.push({ label: "Delivered", status: "Delivered" });
    }
    return out;
  }
  if (isServiceProvider && !["Delivered", "Cancelled"].includes(status)) {
    out.push({ label: "Mark as Delivered", status: "Delivered" });
  }
  if (
    !isServiceProvider &&
    !["Shipped", "Out for Delivery", "Delivered", "Cancelled"].includes(status)
  ) {
    out.push({ label: "Mark as Shipped", status: "Shipped" });
  }
  if (status === "Shipped") {
    out.push({ label: "Mark as Out for Delivery", status: "Out for Delivery" });
  }
  if (status === "Out for Delivery") {
    out.push({ label: "Mark as Delivered", status: "Delivered" });
  }
  const unique = out.filter(
    (a, i) => out.findIndex((b) => b.status === a.status) === i,
  );
  if (!["Shipped", "Delivered", "Cancelled"].includes(status)) {
    unique.push({ label: "Cancel Order", status: "Cancelled", danger: true });
  }
  return unique;
}
