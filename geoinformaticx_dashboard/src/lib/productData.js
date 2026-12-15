export const getSellerName = (p) =>
  p.Seller?.store_name ||
  p.Seller?.full_name ||
  p.seller?.store_name ||
  p.seller?.full_name ||
  p.vendor?.full_name ||
  p.seller_name ||
  "—";

export const buildQuery = (params) => {
  const q = Object.entries(params)
    .filter(([, v]) => v)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join("&");
  return q ? `?${q}` : "";
};

const GREEN = { bg: "#e6f4ea", color: "#2f8d46" };
const AMBER = { bg: "#fff4e5", color: "#b9770e" };
const RED = { bg: "#fdeaea", color: "#d64545" };

const PRODUCT_PILL = {
  Active: GREEN,
  "Low Stock": AMBER,
  "Out of Stock": RED,
  Pending: AMBER,
};

export const productPill = (status) =>
  PRODUCT_PILL[status] || { bg: "#eef0f2", color: "#555555" };

export function stockLevel(stock, threshold) {
  const s = Number(stock) || 0;
  const t = Number(threshold) || 0;
  if (s === 0) return { label: "Out of Stock", ...RED };
  if (s <= t) return { label: "Low Stock", ...AMBER };
  return { label: "In Stock", ...GREEN };
}

export const FIELD_LABELS = {
  category: "Category",
  price: "Price",
  stock: "Stock",
  image_url: "Image",
  description: "Description",
};

export function formatValue(field, value) {
  if (value === null || value === undefined || value === "") return "—";
  if (field === "price") return `₹${Number(value).toLocaleString("en-IN")}`;
  if (field === "image_url") return "New image";
  return String(value);
}
