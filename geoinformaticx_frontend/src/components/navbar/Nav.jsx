import { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  StyleSheet,
} from "react-native";
import { Image } from "expo-image";
import { useRouter, usePathname } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import api from "@/lib/api";
import { colors } from "@/lib/theme";
import { getCurrentUser } from "@/lib/auth";
import { getCartCount } from "@/lib/cart";
import { getWishlist } from "@/lib/wishlist";
import { onStorage } from "@/lib/events";
import { openDrawer } from "@/lib/drawer";
import BrandName from "@/components/BrandName";

const LOGO =
  "https://geomaticxweb.s3.ap-south-2.amazonaws.com/website-resources/506c5fc543eb23c40fff6a043d867c66.png";

const NAV_LINKS = [
  { label: "Products", href: "/shop", icon: "bag-handle-outline" },
  { label: "Services", href: "/services", icon: "grid-outline" },
  { label: "About Us", href: "/about", icon: "document-text-outline" },
  { label: "Contact Us", href: "/contact", icon: "call-outline" },
];

function IconButton({ icon, onPress, badge }) {
  return (
    <Pressable onPress={onPress} style={styles.iconBtn} hitSlop={6}>
      <Ionicons name={icon} size={23} color="#333" />
      {badge > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badge > 99 ? "99+" : badge}</Text>
        </View>
      )}
    </Pressable>
  );
}

export default function Navbar() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const pathname = usePathname();

  const [searchQuery, setSearchQuery] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestions, setSuggestions] = useState([]);

  const [cartCount, setCartCount] = useState(0);
  const [wishlistCount, setWishlistCount] = useState(0);
  const [user, setUser] = useState(getCurrentUser());

  useEffect(() => {
    const refresh = async () => {
      const current = getCurrentUser();
      setUser(current);
      if (!current) {
        setCartCount(0);
        setWishlistCount(0);
        return;
      }
      setCartCount(await getCartCount());
      setWishlistCount((await getWishlist()).length);
    };
    refresh();
    return onStorage(refresh);
  }, []);

  // Search suggestions from the API, 250ms after typing stops (same as website)
  useEffect(() => {
    const q = searchQuery.trim();
    if (!q) {
      setSuggestions([]);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const res = await api.get(
          `/search/suggestions?q=${encodeURIComponent(q)}`,
        );
        if (!cancelled) setSuggestions(res.data?.data?.suggestions || []);
      } catch {
        if (!cancelled) setSuggestions([]);
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery]);

  const submitSearch = () => {
    const q = searchQuery.trim();
    if (!q) return;
    setShowSuggestions(false);
    router.push(`/shop?q=${encodeURIComponent(q)}`);
  };

  const handleSuggestionPress = (s) => {
    setSearchQuery(s.label);
    setShowSuggestions(false);
    if (s.type === "store" && s.id) router.push(`/store/${s.id}`);
    else if (s.type === "service" && s.sku) router.push(`/services/${s.sku}`);
    else if (s.type === "product" && s.sku) router.push(`/shop/${s.sku}`);
    else router.push(`/shop?q=${encodeURIComponent(s.label)}`);
  };

  const clearSearch = () => {
    setSearchQuery("");
    setSuggestions([]);
    setShowSuggestions(false);
  };

  const isActive = (href) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <View style={[styles.header, { paddingTop: insets.top }]}>
      {/* Row 1: menu + logo + icons */}
      <View style={styles.topRow}>
        <View style={styles.left}>
          <Pressable
            style={styles.menuBtn}
            onPress={openDrawer}
            hitSlop={6}
            accessibilityLabel="Open menu"
          >
            <Ionicons name="menu" size={27} color="#222" />
          </Pressable>
          <Pressable style={styles.logo} onPress={() => router.push("/")}>
            <Image
              source={{ uri: LOGO }}
              style={styles.logoImg}
              contentFit="contain"
            />
            <View>
              <BrandName size={17} />
              <Text style={styles.tagline} numberOfLines={1}>
                Discover. Support. Grow Local.
              </Text>
            </View>
          </Pressable>
        </View>

        <View style={styles.icons}>
          <IconButton
            icon="heart-outline"
            badge={wishlistCount}
            onPress={() => router.push("/wishlist")}
          />
          <IconButton
            icon="cart-outline"
            badge={cartCount}
            onPress={() => router.push("/cart")}
          />
          {user ? (
            <Pressable
              onPress={() => router.push("/profile")}
              style={styles.iconBtn}
            >
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {user.name?.charAt(0).toUpperCase() || "?"}
                </Text>
              </View>
            </Pressable>
          ) : (
            <IconButton
              icon="person-outline"
              onPress={() => router.push("/login")}
            />
          )}
        </View>
      </View>

      {/* Row 2: search */}
      <View style={styles.searchRow}>
        <View style={styles.searchWrap}>
          <Ionicons name="search" size={17} color={colors.green} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search local products, businesses..."
            placeholderTextColor="#999"
            value={searchQuery}
            onChangeText={(v) => {
              setSearchQuery(v);
              setShowSuggestions(true);
            }}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
            onSubmitEditing={submitSearch}
            returnKeyType="search"
            autoCorrect={false}
            autoCapitalize="none"
          />
          {searchQuery.length > 0 && (
            <Pressable onPress={clearSearch} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color="#aaa" />
            </Pressable>
          )}
        </View>
        <Pressable style={styles.searchBtn} onPress={submitSearch}>
          <Ionicons name="search" size={19} color="#fff" />
        </Pressable>
      </View>

      {showSuggestions && suggestions.length > 0 && (
        <View style={styles.suggestions}>
          {suggestions.map((s) => (
            <Pressable
              key={`${s.type}-${s.label}`}
              style={styles.suggestionItem}
              onPress={() => handleSuggestionPress(s)}
            >
              <Ionicons name="search" size={13} color="#888" />
              <Text style={styles.suggestionLabel} numberOfLines={1}>
                {s.label}
              </Text>
              <Text style={styles.suggestionType}>{s.type}</Text>
            </Pressable>
          ))}
        </View>
      )}

      {/* Row 3: nav links */}
      {/* <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.linksRow}
        keyboardShouldPersistTaps="handled"
      >
        {NAV_LINKS.map((link) => {
          const active = isActive(link.href);
          return (
            <Pressable
              key={link.label}
              onPress={() => router.push(link.href)}
              style={[styles.pill, active && styles.pillActive]}
            >
              <Ionicons
                name={link.icon}
                size={15}
                color={active ? colors.green : "#555"}
              />
              <Text style={[styles.pillText, active && styles.pillTextActive]}>
                {link.label}
              </Text>
            </Pressable>
          );
        })}

        <Pressable style={styles.sellBtn} onPress={() => router.push("/sell")}>
          <Ionicons name="storefront-outline" size={15} color="#fff" />
          <Text style={styles.sellText}>Sell With Us</Text>
          <Ionicons name="arrow-forward" size={14} color="#fff" />
        </Pressable>
      </ScrollView> */}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    zIndex: 50,
    elevation: 4,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingTop: 8,
  },
  left: { flexDirection: "row", alignItems: "center", flexShrink: 1 },
  menuBtn: {
    width: 38,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  logo: { flexDirection: "row", alignItems: "center", gap: 6, flexShrink: 1 },
  logoImg: { width: 40, height: 40 },
  logoName: { fontSize: 19, fontWeight: "800", color: "#111" },
  logoAccent: { color: colors.green },
  tagline: { fontSize: 9.5, color: colors.muted, marginTop: 1 },
  icons: { flexDirection: "row", alignItems: "center" },
  iconBtn: {
    width: 38,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    position: "absolute",
    top: 3,
    right: 1,
    minWidth: 17,
    height: 17,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: "#e63946",
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: { color: "#fff", fontSize: 10, fontWeight: "700" },
  avatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: "#fff", fontWeight: "700" },

  searchRow: {
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 14,
    paddingTop: 6,
    paddingBottom: 10,
  },
  searchWrap: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.soft,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
    paddingVertical: 0,
  },
  searchBtn: {
    width: 46,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },

  suggestions: {
    marginHorizontal: 14,
    marginTop: 6,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: "#fff",
    overflow: "hidden",
  },
  suggestionItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  suggestionLabel: { flex: 1, fontSize: 14, color: colors.text },
  suggestionType: { fontSize: 11, color: "#888", textTransform: "capitalize" },

  linksRow: { paddingHorizontal: 14, paddingVertical: 10, gap: 8 },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.border,
  },
  pillActive: { backgroundColor: colors.soft, borderColor: colors.green },
  pillText: { fontSize: 13, color: "#444", fontWeight: "500" },
  pillTextActive: { color: colors.green, fontWeight: "700" },
  sellBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.green,
  },
  sellText: { color: "#fff", fontSize: 13, fontWeight: "700" },
});
