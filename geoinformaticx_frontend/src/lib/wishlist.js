import { client } from "./api";
import { showToast } from "./toast";
import { emitStorage } from "./events";

const normalizeItem = (raw) => {
  const source = raw.item_type === "service" ? raw.service : raw.product;
  return {
    wishlistItemId: raw.id,
    id: source?.id,
    name: source?.name,
    seller: source?.seller?.store_name,
    verified: source?.verified ?? false,
    price: Number(source?.price || 0),
    stock: Number(source?.stock ?? 0),
    slug: source?.sku,
    img: source?.image_url || "https://placehold.co/300x300/png?text=No+Image",
    type: raw.item_type,
    rating: Number(source?.avg_rating || 0),
    reviewCount: Number(source?.review_count || 0),
  };
};

export const getWishlist = async () => {
  try {
    const res = await client.get("/wishlist");
    return (res.data.data?.items || []).map(normalizeItem);
  } catch (err) {
    if (err.response?.status !== 401)
      console.log("getWishlist error:", err.message);
    return [];
  }
};

// item: { productId, type: "product" | "service" }
export const addToWishlist = async (item) => {
  try {
    await client.post("/wishlist", {
      item_type: item.type || "product",
      product_id: item.type === "service" ? undefined : item.productId,
      service_id: item.type === "service" ? item.productId : undefined,
    });
    emitStorage();
    showToast("Added to wishlist!");
    return { success: true };
  } catch (err) {
    if (err.response?.status === 401)
      return { success: false, requiresLogin: true };
    return {
      success: false,
      message: err.response?.data?.message || "Could not reach the server.",
    };
  }
};

export const removeFromWishlist = async (wishlistItemId) => {
  try {
    const res = await client.delete(`/wishlist/${wishlistItemId}`);
    emitStorage();
    return { success: true, message: res.data.message };
  } catch (err) {
    return {
      success: false,
      message: err.response?.data?.message || "Could not reach the server.",
    };
  }
};

export const isWishlisted = (id, list) =>
  Array.isArray(list) && list.some((i) => i.id === id);
