import { View, Text, Pressable, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import Screen from "@/components/Screen";
import { colors } from "@/lib/theme";

const HERO =
  "https://geomaticxweb.s3.ap-south-2.amazonaws.com/website-resources/628fe822fba2d82c5b2b8fa0d0d94df9.png";

const HERO_CARDS = [
  {
    icon: "people-outline",
    title: "Support Local",
    text: "Empowering local artisans and businesses",
  },
  {
    icon: "leaf-outline",
    title: "Sustainable Choices",
    text: "Promoting eco-friendly and ethical products",
  },
  {
    icon: "hand-left-outline",
    title: "Stronger Communities",
    text: "Building a better future together",
  },
];

const VALUES = [
  "Support local and small businesses",
  "Promote authenticity and quality",
  "Encourage sustainable living",
  "Build trust and transparency",
];

const WHY = [
  {
    icon: "ribbon-outline",
    title: "Curated Quality",
    text: "We handpick the best products and businesses from your region.",
  },
  {
    icon: "shield-checkmark-outline",
    title: "Trusted & Verified",
    text: "All businesses are verified for your safety and trust.",
  },
  {
    icon: "location-outline",
    title: "Local & Authentic",
    text: "Discover products that reflect our local culture and heritage.",
  },
  {
    icon: "card-outline",
    title: "Secure Payments",
    text: "Safe, secure and hassle-free payment options.",
  },
  {
    icon: "car-outline",
    title: "Fast & Reliable",
    text: "Quick delivery and real-time order tracking.",
  },
];

const STATS = [
  { icon: "people-outline", num: "1,200+", label: "Local Businesses" },
  { icon: "bag-handle-outline", num: "15,000+", label: "Unique Products" },
  { icon: "happy-outline", num: "50,000+", label: "Happy Customers" },
  { icon: "location-outline", num: "25+", label: "Cities Covered" },
  { icon: "thumbs-up-outline", num: "99%", label: "Positive Feedback" },
];

const STRIP = [
  {
    icon: "leaf-outline",
    title: "Supporting Sustainability",
    text: "We promote eco-friendly products and responsible business practices.",
  },
  {
    icon: "people-circle-outline",
    title: "Join Our Community",
    text: "Be a part of a growing community that values local and lives better.",
  },
  {
    icon: "storefront-outline",
    title: "Partner With Us",
    text: "Are you a local business? Join us and grow with Geoinformaticx.",
  },
  {
    icon: "headset-outline",
    title: "We're Here to Help",
    text: "Our support team is always ready to assist you.",
  },
];

export default function About() {
  const router = useRouter();

  return (
    <Screen>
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
          <Text style={styles.eyebrow}>About Geomaticx</Text>
          <Text style={styles.heroTitle}>
            Empowering Local.{"\n"}
            <Text style={{ color: "#7fd9a3" }}>Enriching Communities.</Text>
          </Text>
          <Text style={styles.heroText}>
            Geomaticx is a local marketplace that connects you with unique
            products and trusted businesses from your community. We believe in
            supporting local artisans, farmers, entrepreneurs, and traditions
            that make our region special.
          </Text>
        </View>
      </View>

      <View style={styles.heroCards}>
        {HERO_CARDS.map((c) => (
          <View key={c.title} style={styles.heroCard}>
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

      {/* mission / vision / values */}
      <View style={styles.section}>
        <View style={styles.pillar}>
          <View style={styles.iconCircle}>
            <Ionicons name="flag-outline" size={20} color={colors.green} />
          </View>
          <Text style={styles.pillarTitle}>Our Mission</Text>
          <Text style={styles.cardText}>
            To create a sustainable ecosystem that empowers local businesses and
            makes unique, quality products accessible to everyone.
          </Text>
        </View>

        <View style={styles.pillar}>
          <View style={styles.iconCircle}>
            <Ionicons name="eye-outline" size={20} color={colors.green} />
          </View>
          <Text style={styles.pillarTitle}>Our Vision</Text>
          <Text style={styles.cardText}>
            A thriving local economy where communities grow together, traditions
            are preserved, and opportunities are limitless.
          </Text>
        </View>

        <View style={styles.pillar}>
          <View style={styles.iconCircle}>
            <Ionicons name="diamond-outline" size={20} color={colors.green} />
          </View>
          <Text style={styles.pillarTitle}>Our Values</Text>
          {VALUES.map((v) => (
            <View key={v} style={styles.valueRow}>
              <Ionicons
                name="checkmark-circle"
                size={17}
                color={colors.green}
              />
              <Text style={styles.valueText}>{v}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* why choose us */}
      <View style={styles.whyWrap}>
        <Text style={styles.h2}>Why Choose Geomaticx?</Text>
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

      {/* stats */}
      <View style={styles.stats}>
        {STATS.map((s) => (
          <View key={s.label} style={styles.stat}>
            <Ionicons name={s.icon} size={22} color="#7fd9a3" />
            <Text style={styles.statNum}>{s.num}</Text>
            <Text style={styles.statLabel}>{s.label}</Text>
          </View>
        ))}
      </View>

      {/* bottom strip */}
      <View style={styles.section}>
        {STRIP.map((s) => (
          <View key={s.title} style={styles.heroCard}>
            <View style={styles.iconCircle}>
              <Ionicons name={s.icon} size={20} color={colors.green} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>{s.title}</Text>
              <Text style={styles.cardText}>{s.text}</Text>
            </View>
          </View>
        ))}
        <View style={styles.ctaRow}>
          <Pressable style={styles.ctaBtn} onPress={() => router.push("/sell")}>
            <Text style={styles.ctaText}>Sell With Us</Text>
          </Pressable>
          <Pressable
            style={styles.ctaOutline}
            onPress={() => router.push("/contact")}
          >
            <Text style={styles.ctaOutlineText}>Contact Us</Text>
          </Pressable>
        </View>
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

  heroCards: { padding: 14, gap: 10 },
  heroCard: {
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

  section: { padding: 14, paddingTop: 4, gap: 12 },
  pillar: {
    gap: 8,
    padding: 18,
    borderRadius: 14,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#eee",
  },
  pillarTitle: { fontSize: 17, fontWeight: "800", color: "#1a1a1a" },
  valueRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  valueText: { flex: 1, fontSize: 13.5, color: "#444" },

  whyWrap: { padding: 14, gap: 12 },
  h2: {
    fontSize: 22,
    fontWeight: "800",
    color: "#1a1a1a",
    textAlign: "center",
  },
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

  stats: {
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: 18,
    margin: 14,
    paddingVertical: 20,
    borderRadius: 16,
    backgroundColor: "#0e3b29",
  },
  stat: { width: "33.33%", alignItems: "center", gap: 3 },
  statNum: { fontSize: 19, fontWeight: "800", color: "#fff" },
  statLabel: {
    fontSize: 11,
    color: "rgba(255,255,255,0.8)",
    textAlign: "center",
  },

  ctaRow: { flexDirection: "row", gap: 10, marginTop: 4, marginBottom: 10 },
  ctaBtn: {
    flex: 1,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  ctaText: { color: "#fff", fontWeight: "700", fontSize: 14 },
  ctaOutline: {
    flex: 1,
    height: 46,
    borderRadius: 23,
    borderWidth: 1.5,
    borderColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  ctaOutlineText: { color: colors.green, fontWeight: "700", fontSize: 14 },
});
