import { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  Pressable,
  Alert,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import Screen from "@/components/Screen";
import Field from "@/components/forms/Field";
import RazorpayModal from "@/components/checkout/RazorpayModal";
import api from "@/lib/api";
import { colors } from "@/lib/theme";
import { getCart, clearCart } from "@/lib/cart";
import { getCurrentUser } from "@/lib/auth";
import { validateCoupon, getSavedCoupon, saveCoupon } from "@/lib/coupons";
import {
  createOrderFromCart,
  verifyRazorpayPayment,
  abortRazorpayPayment,
} from "@/lib/orders";

const TIME_SLOTS = [
  "9:00 AM - 11:00 AM",
  "11:00 AM - 1:00 PM",
  "1:00 PM - 3:00 PM",
  "3:00 PM - 5:00 PM",
  "5:00 PM - 7:00 PM",
];

const inr = (n) => `₹${Number(n).toLocaleString("en-IN")}`;
const pad = (n) => String(n).padStart(2, "0");
const toDateStr = (d) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const nextDays = (count) =>
  Array.from({ length: count }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    const label =
      i === 0
        ? "Today"
        : i === 1
          ? "Tomorrow"
          : `${d.getDate()}/${d.getMonth() + 1}`;
    return { value: toDateStr(d), label };
  });

const servicePricingLabel = (item) => {
  switch (item.priceType) {
    case "Starting From":
      return "Starting from";
    case "Per Unit":
      return `Per ${item.priceUnit || "unit"}`;
    case "Hourly":
      return "Per hour";
    default:
      return "Fixed price";
  }
};

function Chips({ options, value, onChange }) {
  return (
    <View style={styles.chips}>
      {options.map((o) => {
        const active = value === o.value;
        return (
          <Pressable
            key={o.value}
            style={[styles.chip, active && styles.chipActive]}
            onPress={() => onChange(o.value)}
          >
            <Text style={[styles.chipText, active && styles.chipTextActive]}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function Checkout() {
  const router = useRouter();
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    address: "",
    paymentMethod: "cod",
    serviceDate: "",
    serviceTime: "",
    serviceHours: "1",
  });
  const [errors, setErrors] = useState({});
  const [paying, setPaying] = useState(false);
  const [coupon, setCoupon] = useState(null);
  const [razorpayOptions, setRazorpayOptions] = useState(null);
  const [pending, setPending] = useState(null);

  const dayOptions = useMemo(() => nextDays(7), []);
  const hourOptions = [1, 2, 3, 4, 5, 6, 7, 8].map((h) => ({
    value: String(h),
    label: `${h}h`,
  }));
  const slotOptions = TIME_SLOTS.map((s) => ({ value: s, label: s }));

  const cartHasServices = items.some((i) => i.type === "service");
  const cartHasProducts = items.some((i) => i.type !== "service");
  const cartHasHourly = items.some(
    (i) => i.type === "service" && i.priceType === "Hourly",
  );

  useEffect(() => {
    (async () => {
      const user = getCurrentUser();
      if (!user) {
        router.replace("/login");
        return;
      }
      const cartItems = await getCart();
      if (cartItems.length === 0) {
        router.replace("/cart");
        return;
      }
      setItems(cartItems);

      const saved = getSavedCoupon();
      if (saved) {
        const r = await validateCoupon(saved, cartItems);
        if (r.success) setCoupon({ code: r.code, discount: r.discount });
        else saveCoupon("");
      }

      setForm((f) => ({
        ...f,
        name: user.name || "",
        email: user.email || "",
      }));

      try {
        const res = await api.get("/customer/auth/me");
        const u = res.data?.data?.user;
        if (u) {
          const fullAddress = [u.address, u.city, u.state, u.pincode]
            .filter(Boolean)
            .join(", ");
          setForm((f) => ({
            ...f,
            phone: f.phone || u.phone || "",
            address: f.address || fullAddress,
          }));
        }
      } catch {}
    })();
  }, []);

  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const discount = coupon ? coupon.discount : 0;
  const total = Math.max(0, subtotal - discount);

  const change = (field, value) => {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: "" }));
  };

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = "Name is required.";
    if (!form.phone.trim()) e.phone = "Phone number is required.";
    else if (!/^\d{10}$/.test(form.phone.trim()))
      e.phone = "Enter a valid 10-digit phone number.";
    if (!form.email.trim()) e.email = "Email is required.";
    else if (!/^\S+@\S+\.\S+$/.test(form.email.trim()))
      e.email = "Enter a valid email.";
    if (!form.address.trim()) e.address = "Address is required.";
    if (cartHasServices) {
      if (!form.serviceDate) e.serviceDate = "Please select a service date.";
      if (!form.serviceTime) e.serviceTime = "Please select a time slot.";
      if (cartHasHourly && !form.serviceHours)
        e.serviceHours = "Please select the number of hours.";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const goToTracking = (hasProducts, hasServices) => {
    if (hasProducts && hasServices) router.replace("/trackorder?mixed=1");
    else if (hasServices) router.replace("/trackservice");
    else router.replace("/trackorder");
  };

  const placeOrder = async () => {
    if (!validate() || paying) return;
    setPaying(true);

    const result = await createOrderFromCart(items, {
      ...form,
      couponCode: coupon?.code || "",
    });

    if (!result.success) {
      setPaying(false);
      Alert.alert(
        "Order failed",
        result.message || "Could not place the order. Please try again.",
      );
      return;
    }

    if (form.paymentMethod !== "razorpay") {
      await clearCart();
      goToTracking(result.hasProducts, result.hasServices);
      return;
    }

    const rz = result.razorpay;
    setPending({
      razorpayOrderId: rz.orderId,
      hasProducts: result.hasProducts,
      hasServices: result.hasServices,
    });
    setRazorpayOptions({
      key: rz.keyId,
      amount: rz.amount,
      currency: rz.currency,
      order_id: rz.orderId,
      name: "Geomaticx",
      description: "Order payment",
      prefill: {
        name: form.name,
        email: form.email,
        contact: form.phone,
      },
      theme: { color: "#2f6f4e" },
    });
  };

  const onPaymentSuccess = async (response) => {
    setRazorpayOptions(null);
    const v = await verifyRazorpayPayment({
      razorpay_order_id: response.razorpay_order_id,
      razorpay_payment_id: response.razorpay_payment_id,
      razorpay_signature: response.razorpay_signature,
    });
    if (!v.success) {
      setPaying(false);
      Alert.alert(
        "Payment problem",
        v.message ||
          "Payment could not be verified. If money was deducted, please contact support.",
      );
      return;
    }
    await clearCart();
    goToTracking(pending?.hasProducts, pending?.hasServices);
  };

  const onPaymentDismiss = async () => {
    setRazorpayOptions(null);
    if (pending) await abortRazorpayPayment(pending.razorpayOrderId);
    setPaying(false);
  };

  if (items.length === 0) {
    return (
      <Screen footer={false}>
        <View style={styles.center}>
          <ActivityIndicator color={colors.green} />
        </View>
      </Screen>
    );
  }

  const onlyServices = cartHasServices && !cartHasProducts;
  const codLabel = onlyServices
    ? "Pay After Service"
    : cartHasServices
      ? "Cash on Delivery / Pay After Service"
      : "Cash on Delivery";

  const textField = (key, label, props = {}) => (
    <View>
      <Field
        label={label}
        required
        value={form[key]}
        onChangeText={(v) => change(key, v)}
        {...props}
      />
      {!!errors[key] && <Text style={styles.error}>{errors[key]}</Text>}
    </View>
  );

  return (
    <Screen footer={false}>
      <View style={styles.page}>
        <Text style={styles.title}>
          {onlyServices ? "Confirm Booking" : "Checkout"}
        </Text>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            {onlyServices
              ? "Contact & Service Details"
              : cartHasServices
                ? "Contact & Delivery / Service Details"
                : "Contact & Delivery Details"}
          </Text>
          {textField("name", "Full Name")}
          {textField("phone", "Phone Number", {
            keyboardType: "phone-pad",
            maxLength: 10,
          })}
          {textField("email", "Email", {
            keyboardType: "email-address",
            autoCapitalize: "none",
            autoCorrect: false,
          })}
          {textField(
            "address",
            onlyServices ? "Service Location" : "Delivery Address",
            { multiline: true, numberOfLines: 3 },
          )}
        </View>

        {cartHasServices && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Service Booking Details</Text>

            <Text style={styles.label}>Preferred Date</Text>
            <Chips
              options={dayOptions}
              value={form.serviceDate}
              onChange={(v) => change("serviceDate", v)}
            />
            {!!errors.serviceDate && (
              <Text style={styles.error}>{errors.serviceDate}</Text>
            )}

            <Text style={styles.label}>Time Slot</Text>
            <Chips
              options={slotOptions}
              value={form.serviceTime}
              onChange={(v) => change("serviceTime", v)}
            />
            {!!errors.serviceTime && (
              <Text style={styles.error}>{errors.serviceTime}</Text>
            )}

            {cartHasHourly && (
              <>
                <Text style={styles.label}>Service Duration (hours)</Text>
                <Chips
                  options={hourOptions}
                  value={form.serviceHours}
                  onChange={(v) => change("serviceHours", v)}
                />
              </>
            )}
          </View>
        )}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Payment Method</Text>
          {[
            { key: "cod", label: `💰 ${codLabel}` },
            {
              key: "razorpay",
              label: "💳 Pay Online (UPI / Card / Net Banking / Wallets)",
            },
          ].map((opt) => {
            const active = form.paymentMethod === opt.key;
            return (
              <Pressable
                key={opt.key}
                style={[styles.payOption, active && styles.payOptionActive]}
                onPress={() => change("paymentMethod", opt.key)}
              >
                <View style={[styles.radio, active && styles.radioActive]}>
                  {active && <View style={styles.radioDot} />}
                </View>
                <Text style={styles.payText}>{opt.label}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Order Summary</Text>
          {items.map((item) => (
            <View key={item.cartItemId} style={styles.sumItem}>
              <Image
                source={{ uri: item.image }}
                style={styles.sumImg}
                contentFit="cover"
              />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.sumName} numberOfLines={2}>
                  {item.name}
                </Text>
                {item.type === "service" ? (
                  <>
                    {!!item.seller && (
                      <Text style={styles.sumMeta}>By {item.seller}</Text>
                    )}
                    <Text style={styles.sumMeta}>
                      💰 {servicePricingLabel(item)}
                    </Text>
                    {!!item.location && (
                      <Text style={styles.sumMeta}>📍 {item.location}</Text>
                    )}
                  </>
                ) : (
                  <Text style={styles.sumMeta}>Qty: {item.quantity}</Text>
                )}
              </View>
              <Text style={styles.sumPrice}>
                {inr(item.price * item.quantity)}
              </Text>
            </View>
          ))}

          <View style={styles.divider} />
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Subtotal</Text>
            <Text style={styles.rowValue}>{inr(subtotal)}</Text>
          </View>
          {discount > 0 && (
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Discount ({coupon.code})</Text>
              <Text style={styles.rowValue}>- {inr(discount)}</Text>
            </View>
          )}
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>{inr(total)}</Text>
          </View>

          <Pressable
            style={[styles.placeBtn, paying && { opacity: 0.6 }]}
            onPress={placeOrder}
            disabled={paying}
          >
            {paying ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.placeText}>
                {form.paymentMethod === "razorpay"
                  ? `Pay ${inr(total)}`
                  : onlyServices
                    ? "Confirm Booking"
                    : "Place Order"}
              </Text>
            )}
          </Pressable>
        </View>
      </View>

      <RazorpayModal
        options={razorpayOptions}
        onSuccess={onPaymentSuccess}
        onDismiss={onPaymentDismiss}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 40,
  },
  page: { padding: 14, gap: 14 },
  title: { fontSize: 22, fontWeight: "800", color: colors.text },
  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    gap: 12,
  },
  sectionTitle: { fontSize: 16, fontWeight: "800", color: colors.text },
  label: { fontSize: 13, fontWeight: "700", color: "#333" },
  error: { color: "#d64545", fontSize: 12, marginTop: 4 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "#fff",
  },
  chipActive: { backgroundColor: colors.green, borderColor: colors.green },
  chipText: { fontSize: 13, color: "#333", fontWeight: "600" },
  chipTextActive: { color: "#fff" },
  payOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  payOptionActive: { borderColor: colors.green, backgroundColor: colors.soft },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#bbb",
    alignItems: "center",
    justifyContent: "center",
  },
  radioActive: { borderColor: colors.green },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.green,
  },
  payText: { flex: 1, fontSize: 14, color: colors.text, fontWeight: "600" },
  sumItem: { flexDirection: "row", gap: 10, alignItems: "center" },
  sumImg: {
    width: 52,
    height: 52,
    borderRadius: 8,
    backgroundColor: "#f3f3f3",
  },
  sumName: { fontSize: 13.5, fontWeight: "700", color: colors.text },
  sumMeta: { fontSize: 12, color: "#777" },
  sumPrice: { fontSize: 14, fontWeight: "800", color: colors.text },
  divider: { height: 1, backgroundColor: "#eee" },
  row: { flexDirection: "row", justifyContent: "space-between" },
  rowLabel: { fontSize: 14, color: "#555" },
  rowValue: { fontSize: 14, color: "#333" },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#eee",
  },
  totalLabel: { fontSize: 16, fontWeight: "800", color: colors.text },
  totalValue: { fontSize: 22, fontWeight: "800", color: colors.green },
  placeBtn: {
    height: 50,
    borderRadius: 10,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  placeText: { color: "#fff", fontSize: 15.5, fontWeight: "800" },
});
