import { useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  Pressable,
  Animated,
  ScrollView,
  StyleSheet,
  Modal,
  Dimensions,
  Easing,
} from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter, usePathname } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/lib/theme";
import { getCurrentUser, signOut } from "@/lib/auth";
import { onStorage } from "@/lib/events";
import { onDrawer } from "@/lib/drawer";
import BrandName from "@/components/BrandName";

const LOGO =
  "https://geomaticxweb.s3.ap-south-2.amazonaws.com/website-resources/506c5fc543eb23c40fff6a043d867c66.png";

const PANEL_W = Math.min(310, Dimensions.get("window").width * 0.84);

const SECTIONS = [
  {
    title: "Explore",
    items: [
      { label: "Home", href: "/", icon: "home-outline" },
      { label: "Region Famous", href: "/map", icon: "star-outline" },
      {
        label: "10-Min Fresh Delivery",
        href: "/business",
        icon: "flash-outline",
        tag: "FAST",
      },
      { label: "Products", href: "/shop", icon: "bag-handle-outline" },
      { label: "Services", href: "/services", icon: "grid-outline" },
    ],
  },
  {
    title: "My Activity",
    items: [
      { label: "Track Order", href: "/trackorder", icon: "cube-outline" },
      {
        label: "Track Services",
        href: "/trackservice",
        icon: "construct-outline",
      },
      { label: "Wishlist", href: "/wishlist", icon: "heart-outline" },
      { label: "Cart", href: "/cart", icon: "cart-outline" },
    ],
  },
  {
    title: "Company",
    items: [
      { label: "About Us", href: "/about", icon: "document-text-outline" },
      { label: "Contact Us", href: "/contact", icon: "call-outline" },
    ],
  },
];

function Row({ item, active, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.row, active && styles.rowActive]}
      android_ripple={{ color: "#e3efe8" }}
    >
      <View style={[styles.rowIcon, active && styles.rowIconActive]}>
        <Ionicons
          name={item.icon}
          size={19}
          color={active ? "#fff" : colors.green}
        />
      </View>
      <Text
        style={[styles.rowText, active && styles.rowTextActive]}
        numberOfLines={1}
      >
        {item.label}
      </Text>
      {item.tag ? (
        <View style={styles.tag}>
          <Text style={styles.tagText}>{item.tag}</Text>
        </View>
      ) : null}
      <Ionicons
        name="chevron-forward"
        size={16}
        color={active ? colors.green : "#b5c4bb"}
      />
    </Pressable>
  );
}

export default function Drawer() {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const [visible, setVisible] = useState(false);
  console.log("drawer visible:", visible);
  const [user, setUser] = useState(getCurrentUser());
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => onStorage(() => setUser(getCurrentUser())), []);

  const open = useCallback(() => setVisible(true), []);

  // Slide in only after the Modal has mounted
  useEffect(() => {
    if (!visible) return;
    progress.setValue(0);
    Animated.timing(progress, {
      toValue: 1,
      duration: 260,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [visible, progress]);

  const close = useCallback(() => {
    Animated.timing(progress, {
      toValue: 0,
      duration: 200,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: false,
    }).start(({ finished }) => {
      if (finished) setVisible(false);
    });
  }, [progress]);

  useEffect(() => onDrawer((o) => (o ? open() : close())), [open, close]);

  const isActive = (href) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  const go = (href) => {
    close();
    if (!isActive(href)) router.push(href);
  };

  const handleLogout = async () => {
    close();
    await signOut();
    router.replace("/");
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={close}
    >
      <View style={styles.overlay}>
        {/* dark background (visual only) */}
        <Animated.View
          pointerEvents="none"
          style={[styles.backdrop, { opacity: progress }]}
        />
        {/* tap anywhere outside the panel to close */}
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={close}
          accessibilityLabel="Close menu"
        />

        <Animated.View
          style={[
            styles.panel,
            {
              width: PANEL_W,
              transform: [
                {
                  translateX: progress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-PANEL_W, 0],
                  }),
                },
              ],
            },
          ]}
        >
          {/* Header */}
          <LinearGradient
            colors={["#0e3b29", "#1f7a4d"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.head, { paddingTop: insets.top + 14 }]}
          >
            <View style={styles.headTop}>
              <View style={styles.brand}>
                <View style={styles.logoBox}>
                  <Image
                    source={{ uri: LOGO }}
                    style={styles.logoImg}
                    contentFit="contain"
                  />
                </View>
                <View>
                  <BrandName size={19} dark />
                  <Text style={styles.brandTag}>
                    Discover. Support. Grow Local.
                  </Text>
                </View>
              </View>
              {/* <Pressable onPress={close} hitSlop={10} style={styles.closeBtn}>
                <Ionicons name="close" size={20} color="#fff" />
              </Pressable> */}
            </View>

            {user ? (
              <Pressable style={styles.userCard} onPress={() => go("/profile")}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {user.name?.charAt(0).toUpperCase() || "?"}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.userName} numberOfLines={1}>
                    {user.name}
                  </Text>
                  <Text style={styles.userEmail} numberOfLines={1}>
                    {user.email}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#cfe6d8" />
              </Pressable>
            ) : (
              <Pressable style={styles.signInBtn} onPress={() => go("/login")}>
                <Ionicons
                  name="person-outline"
                  size={18}
                  color={colors.green}
                />
                <Text style={styles.signInText}>Sign in / Create account</Text>
              </Pressable>
            )}
          </LinearGradient>

          {/* Links */}
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
          >
            {SECTIONS.map((section) => (
              <View key={section.title} style={styles.section}>
                <Text style={styles.sectionTitle}>{section.title}</Text>
                {section.items.map((item) => (
                  <Row
                    key={item.label}
                    item={item}
                    active={isActive(item.href)}
                    onPress={() => go(item.href)}
                  />
                ))}
              </View>
            ))}

            <Pressable style={styles.sellBtn} onPress={() => go("/sell")}>
              <Ionicons name="storefront-outline" size={18} color="#fff" />
              <Text style={styles.sellText}>Sell With Us</Text>
              <Ionicons name="arrow-forward" size={16} color="#fff" />
            </Pressable>
          </ScrollView>

          {/* Footer */}
          <View style={[styles.foot, { paddingBottom: insets.bottom + 12 }]}>
            {user ? (
              <Pressable style={styles.logoutBtn} onPress={handleLogout}>
                <Ionicons name="log-out-outline" size={18} color="#c0392b" />
                <Text style={styles.logoutText}>Log out</Text>
              </Pressable>
            ) : null}
            <Text style={styles.copy}>
              © {new Date().getFullYear()} VocalForLocal
            </Text>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1 },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  panel: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "#fff",
    borderTopRightRadius: 22,
    borderBottomRightRadius: 22,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
  },

  head: { paddingHorizontal: 16, paddingBottom: 18 },
  headTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brand: { flexDirection: "row", alignItems: "center", gap: 10, flexShrink: 1 },
  logoBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  logoImg: { width: 32, height: 32 },
  brandName: { color: "#fff", fontSize: 19, fontWeight: "800" },
  brandAccent: { color: "#8fe0ae" },
  brandTag: { color: "#cfe6d8", fontSize: 9.5, marginTop: 1 },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.16)",
    alignItems: "center",
    justifyContent: "center",
  },

  userCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 16,
    padding: 10,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.12)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.18)",
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: colors.green, fontWeight: "800", fontSize: 17 },
  userName: { color: "#fff", fontWeight: "700", fontSize: 14.5 },
  userEmail: { color: "#cfe6d8", fontSize: 12, marginTop: 1 },
  signInBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 16,
    height: 44,
    borderRadius: 12,
    backgroundColor: "#fff",
  },
  signInText: { color: colors.green, fontWeight: "700", fontSize: 14 },

  list: { padding: 12, paddingBottom: 8 },
  section: { marginBottom: 6 },
  sectionTitle: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.8,
    color: "#8a998f",
    textTransform: "uppercase",
    marginHorizontal: 10,
    marginTop: 10,
    marginBottom: 6,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 10,
    height: 48,
    borderRadius: 12,
  },
  rowActive: { backgroundColor: colors.soft },
  rowIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.soft,
    alignItems: "center",
    justifyContent: "center",
  },
  rowIconActive: { backgroundColor: colors.green },
  rowText: { flex: 1, fontSize: 14.5, color: "#2b2f2d", fontWeight: "500" },
  rowTextActive: { color: colors.green, fontWeight: "700" },
  tag: {
    backgroundColor: "#fff3d6",
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  tagText: { color: "#b7791f", fontSize: 9.5, fontWeight: "800" },

  sellBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 14,
    marginHorizontal: 4,
    height: 46,
    borderRadius: 12,
    backgroundColor: colors.green,
  },
  sellText: { color: "#fff", fontWeight: "700", fontSize: 14.5 },

  foot: {
    paddingTop: 10,
    paddingHorizontal: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 8,
  },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 40,
  },
  logoutText: { color: "#c0392b", fontWeight: "700", fontSize: 14 },
  copy: { color: "#9aa7a0", fontSize: 11.5 },
});
