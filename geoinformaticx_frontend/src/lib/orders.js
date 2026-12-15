import { client } from "./api";

const errMsg = (err) =>
  err.response?.data?.message || "Could not reach the server.";

export const cancelOrder = async (orderId) => {
  try {
    const res = await client.patch(`/orders/${orderId}/cancel`);
    return { success: true, message: res.data?.message };
  } catch (err) {
    return { success: false, message: errMsg(err) };
  }
};

export const submitReview = async (orderItemId, rating, comment) => {
  try {
    const res = await client.post("/reviews", { orderItemId, rating, comment });
    return { success: true, message: res.data?.message };
  } catch (err) {
    return { success: false, message: errMsg(err) };
  }
};

export const createReturnRequest = async (orderItemId, type, reason) => {
  try {
    const res = await client.post("/returns", { orderItemId, type, reason });
    return { success: true, message: res.data?.message };
  } catch (err) {
    return { success: false, message: errMsg(err) };
  }
};

export const startProviderCall = async (orderItemId) => {
  try {
    const res = await client.post(`/orders/${orderItemId}/call`);
    return { success: true, message: res.data?.message };
  } catch (err) {
    return { success: false, message: errMsg(err) };
  }
};

const getItemAmounts = (raw) => {
  const lineTotal = Number(raw.price) * raw.quantity;
  const orderDiscount = Number(raw.order?.discount_amount || 0);
  const orderSubtotal = Number(raw.order?.total || 0) + orderDiscount;
  const discount =
    orderDiscount > 0 && orderSubtotal > 0
      ? Math.round(((orderDiscount * lineTotal) / orderSubtotal) * 100) / 100
      : 0;
  return { discount, payable: lineTotal - discount };
};

const normalizeOrder = (raw) => ({
  orderId: raw.id,
  groupId: raw.order?.id,
  name: raw.name,
  seller: raw.seller_name,
  image: raw.image_url || "https://placehold.co/100x100/png?text=No+Image",
  price: Number(raw.price),
  quantity: raw.quantity,
  ...getItemAmounts(raw),
  couponCode: raw.order?.coupon_code || null,
  status: raw.order?.status || "Pending",
  date: raw.order?.created_at || raw.created_at,
  updatedAt: raw.order?.updated_at,
  isFreshDelivery: raw.product?.delivery_type === "Fresh",
  returnAccepted: !!raw.product?.return_replace_accepted,
  returnDays: raw.product?.return_replace_days ?? 7,
  isRated: !!raw.review,
  returnRequest: raw.returnRequest
    ? {
        id: raw.returnRequest.id,
        type: raw.returnRequest.type,
        status: raw.returnRequest.status,
        createdAt: raw.returnRequest.created_at,
        updatedAt: raw.returnRequest.updated_at,
      }
    : null,
});

const CALL_WINDOW_HOURS = 24;

const normalizeServiceOrder = (raw) => ({
  ...normalizeOrder(raw),
  isRated: !!raw.review,
  hasProvider: !!raw.service?.seller?.id,
  callExpiresAt: new Date(
    new Date(raw.order?.created_at).getTime() + CALL_WINDOW_HOURS * 3600 * 1000,
  ),
  location: raw.service?.seller?.location || "",
  serviceAddress: raw.order?.address || "",
});

// both return { orders, requiresLogin }
const fetchOrders = async (path, normalize) => {
  try {
    const res = await client.get(path);
    return {
      orders: (res.data.data?.orders || []).map(normalize),
      requiresLogin: false,
    };
  } catch (err) {
    if (err.response?.status === 401)
      return { orders: [], requiresLogin: true };
    console.log(`${path} error:`, err.message);
    return { orders: [], requiresLogin: false };
  }
};

export const getProductOrders = () =>
  fetchOrders("/orders/products", normalizeOrder);

export const getServiceOrders = () =>
  fetchOrders("/orders/services", normalizeServiceOrder);
export const createOrderFromCart = async (items, form) => {
  try {
    const res = await client.post("/orders", { items, ...form });
    return {
      success: true,
      hasProducts: res.data.data?.hasProducts,
      hasServices: res.data.data?.hasServices,
      razorpay: res.data.data?.razorpay || null,
    };
  } catch (err) {
    return {
      success: false,
      message: errMsg(err),
      hasProducts: false,
      hasServices: false,
    };
  }
};

export const verifyRazorpayPayment = async (payload) => {
  try {
    const res = await client.post("/orders/payment/verify", payload);
    return { success: true, message: res.data?.message };
  } catch (err) {
    return { success: false, message: errMsg(err) };
  }
};

export const abortRazorpayPayment = async (razorpayOrderId) => {
  try {
    await client.post("/orders/payment/abort", {
      razorpay_order_id: razorpayOrderId,
    });
  } catch {}
};
