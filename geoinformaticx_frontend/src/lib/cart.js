import { client } from "./api";
import { showToast } from "./toast";
import { emitStorage } from "./events";
import { saveCoupon } from "./coupons";

const normalizeItem = (raw) => {
  const source = raw.item_type === "service" ? raw.service : raw.product;
  return {
    cartItemId: raw.id,
    id: source?.id,
    name: source?.name,
    seller: source?.seller?.store_name,
    verified: source?.verified ?? false,
    price: Number(source?.price || 0),
    image:
      source?.image_url || "https://placehold.co/300x300/png?text=No+Image",
    quantity: raw.quantity,
    type: raw.item_type,
    isFreshDelivery:
      raw.item_type === "product" && source?.delivery_type === "Fresh",

    // service details (used on the checkout screen)
    category: source?.category,
    priceType: raw.item_type === "service" ? source?.price_type : undefined,
    priceUnit: raw.item_type === "service" ? source?.price_unit : undefined,
    duration: raw.item_type === "service" ? source?.duration : undefined,
    location:
      raw.item_type === "service" ? source?.seller?.location : undefined,
  };
};

export const getCart = async () => {
  try {
    const res = await client.get("/cart");
    return (res.data.data?.items || []).map(normalizeItem);
  } catch (err) {
    if (err.response?.status !== 401)
      console.log("getCart error:", err.message);
    return [];
  }
};

// item: { productId, type: "product" | "service" }
export const addToCart = async (item, quantity = 1) => {
  try {
    if (item.type === "service") quantity = 1;
    await client.post("/cart", {
      item_type: item.type || "product",
      product_id: item.type === "service" ? undefined : item.productId,
      service_id: item.type === "service" ? item.productId : undefined,
      quantity,
    });
    emitStorage();
    showToast("Added to cart!");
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

export const updateCartQuantity = async (cartItemId, quantity) => {
  try {
    await client.patch(`/cart/${cartItemId}`, { quantity });
    emitStorage();
    return { success: true };
  } catch (err) {
    return {
      success: false,
      message: err.response?.data?.message || "Could not reach the server.",
    };
  }
};

export const removeFromCart = async (cartItemId) => {
  try {
    const res = await client.delete(`/cart/${cartItemId}`);
    emitStorage();
    return { success: true, message: res.data.message };
  } catch (err) {
    return {
      success: false,
      message: err.response?.data?.message || "Could not reach the server.",
    };
  }
};

export const clearCart = async () => {
  try {
    const res = await client.delete("/cart");
    saveCoupon("");
    emitStorage();
    return { success: true, message: res.data.message };
  } catch (err) {
    return {
      success: false,
      message: err.response?.data?.message || "Could not reach the server.",
    };
  }
};

export const getCartCount = async () => {
  const items = await getCart();
  return items.reduce((sum, item) => sum + item.quantity, 0);
};
