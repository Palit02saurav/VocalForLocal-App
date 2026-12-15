import { View, Text, Pressable, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
// import api from "@/lib/api";
// import { showToast } from "@/lib/toast";
import { colors } from "@/lib/theme";
import BrandName from "@/components/BrandName";

const LOGO =
  "https://geomaticxweb.s3.ap-south-2.amazonaws.com/website-resources/506c5fc543eb23c40fff6a043d867c66.png";

const QUICK_LINKS = [
  { label: "Home", href: "/" },
  { label: "Shop", href: "/shop" },
  { label: "Categories", href: "/shop" },
  { label: "Local Businesses", href: "/map" },
  { label: "Offers", href: "/shop" },
  { label: "10-Min Fresh Delivery", href: "/business" },
];

const COMPANY_LINKS = [
  { label: "About Us", href: "/about" },
  { label: "Contact Us", href: "/contact" },
  { label: "Terms & Conditions", href: "/terms-conditions" },
  { label: "Privacy Policy", href: "/privacy-policy" },
  { label: "Refund Policy", href: "/refund-policy" },
];

const HELP_LINKS = [
  { label: "Track Order", href: "/trackorder" },
  { label: "Shipping Policy", href: "/shipping-policy" },
  { label: "Return & Refund", href: "/return-refund" },
  { label: "FAQs", href: "/faqs" },
  { label: "Become a Seller", href: "/sell" },
  { label: "Customer Support", href: "/contact" },
];

const TRUST_ITEMS = [
  { lib: "ion", icon: "leaf-outline", lines: ["Local", "Products"] },
  {
    lib: "ion",
    icon: "shield-checkmark-outline",
    lines: ["Trusted", "Sellers"],
  },
  { lib: "mci", icon: "truck-fast-outline", lines: ["Fast", "Delivery"] },
  { lib: "ion", icon: "people-outline", lines: ["Support", "Local"] },
];

const SOCIALS = [
  "logo-facebook",
  "logo-instagram",
  "logo-youtube",
  "logo-whatsapp",
];

const PAYMENTS = [
  { src: require("../../../assets/images/visa.png"), alt: "Visa" },
  { src: require("../../../assets/images/matercard.png"), alt: "Mastercard" },
  { src: require("../../../assets/images/upi.png"), alt: "UPI" },
  { src: require("../../../assets/images/paytm.png"), alt: "Paytm" },
  { src: require("../../../assets/images/rupay.png"), alt: "RuPay" },
];

const BOTTOM_LINKS = [
  "Sitemap",
  "Accessibility",
  "Cookies",
  "Manage Preferences",
];

function LinkColumn({ title, links }) {
  const router = useRouter();
  return (
    <View style={styles.col}>
      <Text style={styles.colTitle}>{title}</Text>
      {links.map((l) => (
        <Pressable
          key={l.label}
          style={styles.linkRow}
          onPress={() => router.push(l.href)}
        >
          <Ionicons
            name="chevron-forward"
            size={10}
            color={colors.footerGreen}
            style={{ marginTop: 3 }}
          />
          <Text style={styles.linkText}>{l.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

// export default function Footer() {
//   const [email, setEmail] = useState("");
//   const [subscribing, setSubscribing] = useState(false);

//   const handleSubscribe = async () => {
//     if (!email.trim() || subscribing) return;
//     setSubscribing(true);
//     try {
//       await api.post("/contact/subscribe", { email: email.trim() });
//       showToast("Thanks for subscribing! Check your inbox.", "success");
//       setEmail("");
//     } catch (err) {
//       showToast(
//         err.message || "Could not subscribe. Please try again.",
//         "error",
//       );
//     } finally {
//       setSubscribing(false);
//     }
//   };

//   return (
export default function Footer() {
  return (
    <LinearGradient
      colors={["#0e3b29", "#0a2e20", "#0b3323"]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.footer}
    >
      {/* Brand */}
      <View style={styles.logoRow}>
        <Image
          source={{ uri: LOGO }}
          style={styles.logoImg}
          contentFit="contain"
        />
        <View>
          <BrandName size={22} dark />
          <Text style={styles.tagline}>Discover. Support. Grow Local.</Text>
        </View>
      </View>

      <Text style={styles.desc}>
        Empowering local artisans and businesses by connecting them with
        customers who value local and authentic products.
      </Text>

      <View style={styles.socials}>
        {SOCIALS.map((name) => (
          <Pressable key={name} style={styles.socialBtn}>
            <Ionicons name={name} size={18} color="#fff" />
          </Pressable>
        ))}
      </View>

      <View style={styles.trustRow}>
        {TRUST_ITEMS.map((t) => (
          <View key={t.lines.join(" ")} style={styles.trustItem}>
            {t.lib === "mci" ? (
              <MaterialCommunityIcons
                name={t.icon}
                size={22}
                color={colors.footerGreen}
              />
            ) : (
              <Ionicons name={t.icon} size={22} color={colors.footerGreen} />
            )}
            <Text style={styles.trustText}>
              {t.lines[0]}
              {"\n"}
              {t.lines[1]}
            </Text>
          </View>
        ))}
      </View>

      {/* Link columns */}
      <View style={styles.columns}>
        <LinkColumn title="Quick Links" links={QUICK_LINKS} />
        <LinkColumn title="Company" links={COMPANY_LINKS} />
        <LinkColumn title="Help & Support" links={HELP_LINKS} />
      </View>

      {/* Bottom */}
      <View style={styles.bottom}>
        <Text style={styles.copy}>
          © {new Date().getFullYear()} VocalForLocal. All Rights Reserved.
        </Text>
        <View style={styles.bottomLinks}>
          {BOTTOM_LINKS.map((label) => (
            <Text key={label} style={styles.bottomLink}>
              {label}
            </Text>
          ))}
        </View>
        <Text style={styles.credit}>
          Made with <Ionicons name="heart" size={12} color="#ff5e62" /> for
          local communities
        </Text>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  footer: { paddingTop: 28, paddingHorizontal: 20, paddingBottom: 28 },

  logoRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  logoImg: { width: 48, height: 48 },
  logoName: { fontSize: 22, fontWeight: "800", color: "#fff" },
  logoAccent: { color: colors.footerGreen },
  tagline: { fontSize: 11, color: "#b7cfc0", marginTop: 1 },
  desc: { color: "#cfe0d5", fontSize: 13.5, lineHeight: 20, marginTop: 14 },

  socials: { flexDirection: "row", gap: 10, marginTop: 16 },
  socialBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
  },

  trustRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 20,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
  },
  trustItem: { alignItems: "center", gap: 6, flex: 1 },
  trustText: {
    color: "#e8f0ea",
    fontSize: 11,
    textAlign: "center",
    lineHeight: 15,
  },

  columns: { flexDirection: "row", alignItems: "flex-start", marginTop: 22 },
  col: { flex: 1, paddingRight: 6, marginBottom: 20 },
  colTitle: {
    color: "#fff",
    fontSize: 13.5,
    fontWeight: "700",
    marginBottom: 10,
  },
  linkRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 3,
    paddingVertical: 6,
  },
  linkText: { flex: 1, color: "#d4e3d9", fontSize: 12, lineHeight: 16 },

  newsletter: {
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    borderRadius: 16,
    padding: 16,
  },
  newsHead: { flexDirection: "row", alignItems: "center", gap: 10 },
  newsIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(76,179,111,0.18)",
    alignItems: "center",
    justifyContent: "center",
  },
  newsTitle: { color: "#fff", fontSize: 15, fontWeight: "700", flex: 1 },
  newsText: { color: "#cfe0d5", fontSize: 13, lineHeight: 19, marginTop: 10 },
  newsForm: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 14,
    height: 46,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.15)",
  },
  newsInput: { flex: 1, color: "#fff", fontSize: 14, paddingVertical: 0 },
  newsBtn: {
    marginTop: 10,
    height: 46,
    borderRadius: 12,
    backgroundColor: colors.footerGreen,
    alignItems: "center",
    justifyContent: "center",
  },
  newsBtnText: { color: "#fff", fontWeight: "700", fontSize: 15 },

  payTitle: { color: "#fff", fontSize: 13, fontWeight: "700", marginTop: 18 },
  payRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 },
  payBadge: {
    backgroundColor: "#fff",
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  payImg: { width: 44, height: 24 },

  bottom: {
    marginTop: 22,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.12)",
    alignItems: "center",
    gap: 10,
  },
  copy: { color: "#b7cfc0", fontSize: 12, textAlign: "center" },
  bottomLinks: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 14,
  },
  bottomLink: { color: "#d4e3d9", fontSize: 12 },
  credit: { color: "#b7cfc0", fontSize: 12, textAlign: "center" },
});
