import { client } from "./api";

let savedCoupon = "";

export const getSavedCoupon = () => savedCoupon;

export const saveCoupon = (code) => {
  savedCoupon = code || "";
};

export const validateCoupon = async (code, items) => {
  try {
    const res = await client.post("/coupons/validate", {
      code,
      items: items.map((i) => ({
        id: i.id,
        type: i.type,
        quantity: i.quantity,
      })),
    });
    const c = res.data.data?.coupon;
    return {
      success: true,
      code: c.code,
      title: c.title,
      discount: Number(c.discount),
    };
  } catch (err) {
    return {
      success: false,
      message: err.response?.data?.message || "Could not reach the server.",
    };
  }
};
