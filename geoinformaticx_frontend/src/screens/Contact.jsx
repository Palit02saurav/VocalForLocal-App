import { useState } from "react";
import {
  View,
  Text,
  Pressable,
  Linking,
  ActivityIndicator,
  StyleSheet,
} from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import Screen from "@/components/Screen";
import Field from "@/components/forms/Field";
import api from "@/lib/api";
import { colors } from "@/lib/theme";
import { showToast } from "@/lib/toast";

const HERO =
  "https://geomaticxweb.s3.ap-south-2.amazonaws.com/website-resources/628fe822fba2d82c5b2b8fa0d0d94df9.png";

const OFFICE_ADDRESS =
  "Sagnik Apartment, 3/81, Raja S.C. Mullick Road, Kolkata-700032";
const MAP_URL = `https://www.google.com/maps?q=${encodeURIComponent(OFFICE_ADDRESS)}`;
const DIRECTIONS_URL = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(OFFICE_ADDRESS)}`;

// Edit these to change what shows on the page
const CONTACT_ITEMS = [
  {
    icon: "location-outline",
    title: "Our Location",
    lines: [
      "123 Greenfield Road, Eco Park",
      "Bangalore, Karnataka 560001, India",
    ],
  },
  {
    icon: "call-outline",
    title: "Call Us",
    lines: ["+91 98765 43210", "Mon - Sat: 9:00 AM - 6:00 PM"],
    url: "tel:+919876543210",
  },
  {
    icon: "mail-outline",
    title: "Email Us",
    lines: ["info@geomaticx.com", "support@geomaticx.com"],
    url: "mailto:info@geomaticx.com",
  },
  {
    icon: "time-outline",
    title: "Business Hours",
    lines: ["Monday - Saturday: 9:00 AM - 6:00 PM", "Sunday: Closed"],
  },
];

const TRUST = [
  {
    icon: "flash-outline",
    title: "Quick Response",
    text: "We reply within 24 hours on business days.",
  },
  {
    icon: "shield-checkmark-outline",
    title: "Trusted Support",
    text: "Our team is dedicated to helping you.",
  },
  {
    icon: "people-outline",
    title: "Customer Focused",
    text: "Your satisfaction is our top priority.",
  },
  {
    icon: "headset-outline",
    title: "Multiple Channels",
    text: "Reach us via phone, email or visit us anytime.",
  },
];

const EMPTY = { name: "", email: "", phone: "", subject: "", message: "" };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const openUrl = (url) =>
  Linking.openURL(url).catch(() => showToast("Could not open link.", "error"));

export default function Contact() {
  const [form, setForm] = useState(EMPTY);
  const [sending, setSending] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const set = (field) => (value) => setForm((f) => ({ ...f, [field]: value }));

  const handleSubmit = async () => {
    if (sending) return;
    setSubmitted(false);

    if (
      !form.name.trim() ||
      !form.subject.trim() ||
      !form.message.trim() ||
      !form.email.trim()
    ) {
      setError("Please fill in your name, email, subject and message.");
      return;
    }
    if (!EMAIL_RE.test(form.email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }

    setSending(true);
    setError("");
    try {
      await api.post("/contact", {
        ...form,
        name: form.name.trim(),
        email: form.email.trim(),
      });
      setSubmitted(true);
      setForm(EMPTY);
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setSending(false);
    }
  };

  return (
    <Screen automaticallyAdjustKeyboardInsets>
      {/* hero */}
      <View style={styles.hero}>
        <Image
          source={{ uri: HERO }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
        />
        <LinearGradient
          colors={["rgba(8,40,26,0.92)", "rgba(8,40,26,0.78)"]}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.heroBody}>
          <Text style={styles.eyebrow}>Contact Us</Text>
          <Text style={styles.heroTitle}>
            We&apos;re Here to Help.{"\n"}
            <Text style={{ color: "#7fd9a3" }}>Let&apos;s Connect!</Text>
          </Text>
          <Text style={styles.heroText}>
            Have a question, suggestion, or need support? Our team is ready to
            assist you.
          </Text>
        </View>
      </View>

      {/* contact info */}
      <View style={styles.card}>
        <Text style={styles.h3}>Get in Touch</Text>
        {CONTACT_ITEMS.map((item) => {
          const Wrapper = item.url ? Pressable : View;
          return (
            <Wrapper
              key={item.title}
              style={styles.infoItem}
              {...(item.url ? { onPress: () => openUrl(item.url) } : {})}
            >
              <View style={styles.iconCircle}>
                <Ionicons name={item.icon} size={20} color={colors.green} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.infoTitle}>{item.title}</Text>
                {item.lines.map((l) => (
                  <Text key={l} style={styles.infoText}>
                    {l}
                  </Text>
                ))}
              </View>
            </Wrapper>
          );
        })}
      </View>

      {/* form */}
      <View style={styles.card}>
        <Text style={styles.h3}>Send Us a Message</Text>

        {submitted && (
          <View style={styles.success}>
            <Text style={styles.successText}>
              ✓ Thank you! Your message has been sent successfully. A
              confirmation email is on its way to you.
            </Text>
          </View>
        )}
        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <Field
          label="Your Name"
          required
          placeholder="Your full name"
          value={form.name}
          onChangeText={set("name")}
          autoCapitalize="words"
        />
        <Field
          label="Email Address"
          required
          placeholder="you@example.com"
          value={form.email}
          onChangeText={set("email")}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
        />
        <Field
          label="Phone Number"
          placeholder="+91 00000 00000"
          value={form.phone}
          onChangeText={set("phone")}
          keyboardType="phone-pad"
        />
        <Field
          label="Subject"
          required
          placeholder="What's this about?"
          value={form.subject}
          onChangeText={set("subject")}
        />
        <Field
          label="Your Message"
          required
          multiline
          placeholder="Tell us more..."
          value={form.message}
          onChangeText={set("message")}
        />

        <Pressable
          style={[styles.submit, sending && { opacity: 0.7 }]}
          onPress={handleSubmit}
          disabled={sending}
        >
          {sending ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Text style={styles.submitText}>Send Message</Text>
              <Ionicons name="paper-plane-outline" size={17} color="#fff" />
            </>
          )}
        </Pressable>

        <View style={styles.privacy}>
          <Ionicons name="lock-closed-outline" size={13} color="#888" />
          <Text style={styles.privacyText}>
            We respect your privacy. Your information is safe with us.
          </Text>
        </View>
      </View>

      {/* find us */}
      <View style={styles.card}>
        <View style={styles.infoItem}>
          <View style={styles.iconCircle}>
            <Ionicons name="map-outline" size={20} color={colors.green} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.infoTitle}>Find Us Here</Text>
            <Text style={styles.infoText}>
              We are conveniently located in Baghajatin, Kolkata.
            </Text>
          </View>
        </View>
        <Pressable style={styles.outlineBtn} onPress={() => openUrl(MAP_URL)}>
          <Text style={styles.outlineText}>View on Map</Text>
          <Ionicons name="arrow-forward" size={16} color={colors.green} />
        </Pressable>

        <View style={styles.office}>
          <Text style={styles.officeTitle}>Visit Our Office</Text>
          <Text style={styles.infoText}>{OFFICE_ADDRESS}</Text>
          <Text style={styles.landmark}>Landmark: Beside Ekta Heights</Text>
        </View>
        <Pressable
          style={styles.submit}
          onPress={() => openUrl(DIRECTIONS_URL)}
        >
          <Text style={styles.submitText}>Get Directions</Text>
          <Ionicons name="arrow-forward" size={16} color="#fff" />
        </Pressable>
      </View>

      {/* trust */}
      <View style={styles.trust}>
        {TRUST.map((t) => (
          <View key={t.title} style={styles.trustItem}>
            <View style={styles.iconCircle}>
              <Ionicons name={t.icon} size={20} color={colors.green} />
            </View>
            <Text style={styles.trustTitle}>{t.title}</Text>
            <Text style={styles.trustText}>{t.text}</Text>
          </View>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: "#0e3b29", overflow: "hidden" },
  heroBody: { padding: 22, paddingVertical: 34, gap: 12 },
  eyebrow: {
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: "rgba(127,217,163,0.18)",
    color: "#7fd9a3",
    fontSize: 12,
    fontWeight: "700",
    overflow: "hidden",
  },
  heroTitle: { fontSize: 30, fontWeight: "800", color: "#fff", lineHeight: 38 },
  heroText: { fontSize: 14, color: "rgba(255,255,255,0.88)", lineHeight: 22 },

  card: {
    margin: 14,
    marginBottom: 0,
    padding: 18,
    gap: 14,
    borderRadius: 14,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#eee",
  },
  h3: { fontSize: 18, fontWeight: "800", color: "#1a1a1a" },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.soft,
    alignItems: "center",
    justifyContent: "center",
  },
  infoItem: { flexDirection: "row", alignItems: "center", gap: 12 },
  infoTitle: { fontSize: 14.5, fontWeight: "800", color: "#1a1a1a" },
  infoText: { fontSize: 13, color: "#666", lineHeight: 19 },

  success: { padding: 12, borderRadius: 10, backgroundColor: "#e3f3e8" },
  successText: {
    fontSize: 13,
    color: "#1b5e3b",
    fontWeight: "600",
    lineHeight: 19,
  },
  errorBox: { padding: 12, borderRadius: 10, backgroundColor: "#fde8e8" },
  errorText: { fontSize: 13, color: "#d64545", fontWeight: "600" },

  submit: {
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.green,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  submitText: { color: "#fff", fontWeight: "700", fontSize: 15 },
  privacy: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  privacyText: { fontSize: 12, color: "#888" },

  outlineBtn: {
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: colors.green,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  outlineText: { color: colors.green, fontWeight: "700", fontSize: 14 },
  office: {
    gap: 4,
    padding: 14,
    borderRadius: 12,
    backgroundColor: colors.soft,
  },
  officeTitle: { fontSize: 15, fontWeight: "800", color: "#1a1a1a" },
  landmark: {
    fontSize: 12.5,
    color: colors.green,
    fontWeight: "600",
    marginTop: 2,
  },

  trust: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    padding: 14,
  },
  trustItem: {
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
  trustTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#1a1a1a",
    textAlign: "center",
  },
  trustText: {
    fontSize: 12,
    color: "#666",
    lineHeight: 17,
    textAlign: "center",
  },
});
