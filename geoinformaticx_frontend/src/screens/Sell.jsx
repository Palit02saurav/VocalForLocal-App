import { useState } from "react";
import {
  View,
  Text,
  Pressable,
  Linking,
  ActivityIndicator,
  StyleSheet,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import Screen from "@/components/Screen";
import Field from "@/components/forms/Field";
import api from "@/lib/api";
import { colors } from "@/lib/theme";
import { showToast } from "@/lib/toast";

const BUSINESS_CATEGORIES = [
  "Handicrafts & Pottery",
  "Food & Groceries",
  "Fashion & Apparel",
  "Home & Decor",
  "Electronics",
  "Services",
  "Other",
];

const PERKS = [
  { icon: "cash-outline", title: "Zero Join Fee", text: "No hidden charges" },
  {
    icon: "trending-up-outline",
    title: "Grow Your Business",
    text: "Reach more local buyers",
  },
  {
    icon: "headset-outline",
    title: "Dedicated Support",
    text: "We're here to help you",
  },
];

const HERO_CARDS = [
  {
    icon: "cube-outline",
    title: "List Your Products",
    text: "Add unlimited products and manage easily",
  },
  {
    icon: "bicycle-outline",
    title: "Get More Orders",
    text: "Connect with thousands of local customers",
  },
  {
    icon: "rocket-outline",
    title: "Grow With Us",
    text: "Increase sales and take your brand forward",
  },
];

const STEPS = [
  {
    icon: "person-add-outline",
    title: "Register",
    text: "Create your seller account in minutes.",
  },
  {
    icon: "storefront-outline",
    title: "Set Up Your Shop",
    text: "Add your business details, logo, and shop info.",
  },
  {
    icon: "cube-outline",
    title: "Add Products",
    text: "List your products with photos, prices & details.",
  },
  {
    icon: "megaphone-outline",
    title: "Start Selling",
    text: "Your shop goes live and customers start ordering.",
  },
  {
    icon: "trending-up-outline",
    title: "Grow & Earn",
    text: "Manage orders, grow your sales and earnings.",
  },
];

const WHY = [
  {
    icon: "globe-outline",
    title: "Wide Reach",
    text: "Get access to a large base of local buyers.",
  },
  {
    icon: "shield-checkmark-outline",
    title: "Secure Payments",
    text: "Receive payments safely and on time.",
  },
  {
    icon: "laptop-outline",
    title: "Easy to Use",
    text: "Simple tools to manage products and orders.",
  },
  {
    icon: "megaphone-outline",
    title: "Marketing Support",
    text: "We promote your products through offers and campaigns.",
  },
  {
    icon: "location-outline",
    title: "Local Impact",
    text: "Be a part of a platform that supports local growth.",
  },
];

const EMPTY = {
  fullName: "",
  email: "",
  phone: "",
  businessName: "",
  category: "",
  city: "",
  agreed: false,
};
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const openUrl = (url) =>
  Linking.openURL(url).catch(() => showToast("Could not open link.", "error"));

export default function Sell() {
  const router = useRouter();
  const [form, setForm] = useState(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const set = (field) => (value) => setForm((f) => ({ ...f, [field]: value }));

  const handleSubmit = async () => {
    if (submitting) return;

    if (
      !form.fullName.trim() ||
      !form.email.trim() ||
      !form.phone.trim() ||
      !form.businessName.trim() ||
      !form.category ||
      !form.city.trim()
    ) {
      setError("Please fill in all the fields.");
      return;
    }
    if (!EMAIL_RE.test(form.email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!form.agreed) {
      setError("Please agree to the Terms & Conditions and Seller Policy.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      await api.post("/contact/seller-application", {
        ...form,
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        businessName: form.businessName.trim(),
        city: form.city.trim(),
      });
      setSubmitted(true);
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen automaticallyAdjustKeyboardInsets>
      {/* hero */}
      <LinearGradient
        colors={["#0e3b29", "#17633d"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <Text style={styles.heroTitle}>
          Sell With <Text style={{ color: "#7fd9a3" }}>Geomaticx</Text>
        </Text>
        <Text style={styles.heroSub}>
          Grow your business. Reach more customers. Sell more.
        </Text>
        <Text style={styles.heroText}>
          Join our local marketplace and be a part of a trusted platform that
          supports local businesses and brings your products to thousands of
          happy customers.
        </Text>

        <View style={styles.perks}>
          {PERKS.map((p) => (
            <View key={p.title} style={styles.perk}>
              <View style={styles.perkIcon}>
                <Ionicons name={p.icon} size={20} color="#7fd9a3" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.perkTitle}>{p.title}</Text>
                <Text style={styles.perkText}>{p.text}</Text>
              </View>
            </View>
          ))}
        </View>
      </LinearGradient>

      <View style={styles.block}>
        {HERO_CARDS.map((c) => (
          <View key={c.title} style={styles.rowCard}>
            <View style={styles.iconCircle}>
              <Ionicons name={c.icon} size={20} color={colors.green} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>{c.title}</Text>
              <Text style={styles.cardText}>{c.text}</Text>
            </View>
          </View>
        ))}
      </View>

      {/* form */}
      <View style={styles.formCard}>
        <Text style={styles.h2}>Become a Seller</Text>
        <Text style={styles.cardText}>Fill the form below to get started</Text>

        {submitted ? (
          <View style={styles.success}>
            <Text style={styles.successTitle}>Application received!</Text>
            <Text style={styles.successText}>
              Thanks for applying, {form.fullName.trim() || "there"}. A
              confirmation email is on its way to you, and our team will reach
              out shortly to complete your seller setup.
            </Text>
          </View>
        ) : (
          <>
            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <Field
              label="Full Name"
              required
              placeholder="Enter your full name"
              value={form.fullName}
              onChangeText={set("fullName")}
              autoCapitalize="words"
            />
            <Field
              label="Email"
              required
              placeholder="Enter your email"
              value={form.email}
              onChangeText={set("email")}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
            <Field
              label="Phone Number"
              required
              placeholder="Enter your phone number"
              value={form.phone}
              onChangeText={set("phone")}
              keyboardType="phone-pad"
            />
            <Field
              label="Business Name"
              required
              placeholder="Enter your business name"
              value={form.businessName}
              onChangeText={set("businessName")}
            />

            <View style={{ gap: 8 }}>
              <Text style={styles.label}>
                Business Category <Text style={{ color: "#d64545" }}>*</Text>
              </Text>
              <View style={styles.chips}>
                {BUSINESS_CATEGORIES.map((cat) => (
                  <Pressable
                    key={cat}
                    style={[
                      styles.chip,
                      form.category === cat && styles.chipActive,
                    ]}
                    onPress={() => set("category")(cat)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        form.category === cat && { color: "#fff" },
                      ]}
                    >
                      {cat}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <Field
              label="City / Location"
              required
              placeholder="Enter your city"
              value={form.city}
              onChangeText={set("city")}
            />

            <Pressable
              style={styles.agree}
              onPress={() => set("agreed")(!form.agreed)}
            >
              <Ionicons
                name={form.agreed ? "checkbox" : "square-outline"}
                size={24}
                color={form.agreed ? colors.green : "#999"}
              />
              <Text style={styles.agreeText}>
                I agree to the{" "}
                <Text style={styles.agreeStrong}>Terms &amp; Conditions</Text>{" "}
                and <Text style={styles.agreeStrong}>Seller Policy</Text>
              </Text>
            </Pressable>

            <Pressable
              style={[styles.submit, submitting && { opacity: 0.7 }]}
              onPress={handleSubmit}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.submitText}>Submit Application</Text>
              )}
            </Pressable>

            <Text style={styles.loginRow}>
              Already have an account?{" "}
              <Text
                style={styles.loginLink}
                onPress={() => router.push("/login")}
              >
                Login
              </Text>
            </Text>
          </>
        )}
      </View>

      {/* how it works */}
      <View style={styles.block}>
        <Text style={styles.h2Center}>How It Works</Text>
        <Text style={[styles.cardText, { textAlign: "center" }]}>
          Start selling in just a few simple steps
        </Text>
        {STEPS.map((s, i) => (
          <View key={s.title} style={styles.rowCard}>
            <View style={styles.stepNum}>
              <Text style={styles.stepNumText}>{i + 1}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>{s.title}</Text>
              <Text style={styles.cardText}>{s.text}</Text>
            </View>
            <Ionicons name={s.icon} size={24} color={colors.green} />
          </View>
        ))}
      </View>

      {/* why sell */}
      <View style={styles.block}>
        <Text style={styles.h2Center}>Why Sell With Geomaticx?</Text>
        <View style={styles.whyGrid}>
          {WHY.map((w) => (
            <View key={w.title} style={styles.whyItem}>
              <View style={styles.iconCircle}>
                <Ionicons name={w.icon} size={20} color={colors.green} />
              </View>
              <Text style={styles.whyTitle}>{w.title}</Text>
              <Text style={styles.whyText}>{w.text}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* need help */}
      <View style={styles.help}>
        <View style={styles.helpTop}>
          <Ionicons name="headset-outline" size={28} color="#7fd9a3" />
          <View style={{ flex: 1 }}>
            <Text style={styles.helpTitle}>Need Help?</Text>
            <Text style={styles.helpText}>
              Our seller support team is always ready to assist you.
            </Text>
          </View>
        </View>
        <Pressable
          style={styles.helpLink}
          onPress={() => openUrl("mailto:sellersupport@geomaticx.com")}
        >
          <Ionicons name="mail-outline" size={17} color="#fff" />
          <Text style={styles.helpLinkText}>sellersupport@geomaticx.com</Text>
        </Pressable>
        <Pressable
          style={styles.helpLink}
          onPress={() => openUrl("tel:+919876543210")}
        >
          <Ionicons name="call-outline" size={17} color="#fff" />
          <Text style={styles.helpLinkText}>+91 98765 43210</Text>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { padding: 22, paddingVertical: 30, gap: 10 },
  heroTitle: { fontSize: 30, fontWeight: "800", color: "#fff" },
  heroSub: { fontSize: 15, fontWeight: "700", color: "#7fd9a3" },
  heroText: { fontSize: 13.5, color: "rgba(255,255,255,0.88)", lineHeight: 21 },
  perks: { gap: 10, marginTop: 8 },
  perk: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  perkIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(127,217,163,0.18)",
    alignItems: "center",
    justifyContent: "center",
  },
  perkTitle: { fontSize: 14, fontWeight: "800", color: "#fff" },
  perkText: { fontSize: 12, color: "rgba(255,255,255,0.8)" },

  block: { padding: 14, gap: 10 },
  rowCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 14,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#eee",
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.soft,
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitle: { fontSize: 14.5, fontWeight: "800", color: "#1a1a1a" },
  cardText: { fontSize: 13, color: "#666", lineHeight: 19, marginTop: 2 },

  formCard: {
    margin: 14,
    marginTop: 4,
    padding: 18,
    gap: 14,
    borderRadius: 14,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#eee",
  },
  h2: { fontSize: 22, fontWeight: "800", color: "#1a1a1a" },
  h2Center: {
    fontSize: 22,
    fontWeight: "800",
    color: "#1a1a1a",
    textAlign: "center",
  },
  label: { fontSize: 13, fontWeight: "700", color: "#333" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 14,
    height: 38,
    borderRadius: 19,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
  },
  chipActive: { backgroundColor: colors.green, borderColor: colors.green },
  chipText: { fontSize: 13, fontWeight: "600", color: "#444" },

  agree: { flexDirection: "row", alignItems: "center", gap: 10 },
  agreeText: { flex: 1, fontSize: 13, color: "#555", lineHeight: 19 },
  agreeStrong: { color: colors.green, fontWeight: "700" },

  submit: {
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  submitText: { color: "#fff", fontWeight: "700", fontSize: 15 },
  loginRow: { fontSize: 13, color: "#666", textAlign: "center" },
  loginLink: { color: colors.green, fontWeight: "700" },

  errorBox: { padding: 12, borderRadius: 10, backgroundColor: "#fde8e8" },
  errorText: { fontSize: 13, color: "#d64545", fontWeight: "600" },
  success: {
    gap: 6,
    padding: 16,
    borderRadius: 12,
    backgroundColor: "#e3f3e8",
  },
  successTitle: { fontSize: 16, fontWeight: "800", color: "#1b5e3b" },
  successText: { fontSize: 13.5, color: "#1b5e3b", lineHeight: 20 },

  stepNum: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  stepNumText: { color: "#fff", fontWeight: "800", fontSize: 14 },

  whyGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  whyItem: {
    width: "48%",
    flexGrow: 1,
    alignItems: "center",
    gap: 6,
    padding: 14,
    borderRadius: 14,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#eee",
  },
  whyTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#1a1a1a",
    textAlign: "center",
  },
  whyText: { fontSize: 12, color: "#666", lineHeight: 17, textAlign: "center" },

  help: {
    margin: 14,
    padding: 18,
    gap: 12,
    borderRadius: 16,
    backgroundColor: "#0e3b29",
  },
  helpTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  helpTitle: { fontSize: 17, fontWeight: "800", color: "#fff" },
  helpText: { fontSize: 12.5, color: "rgba(255,255,255,0.8)", lineHeight: 18 },
  helpLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 44,
    paddingHorizontal: 14,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.12)",
  },
  helpLinkText: { color: "#fff", fontSize: 13.5, fontWeight: "600" },
});
