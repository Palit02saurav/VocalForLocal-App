import { useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  FlatList,
  RefreshControl,
  ActivityIndicator,
  Linking,
  StyleSheet,
  useWindowDimensions,
} from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import Screen from "@/components/Screen";
import ProductCard from "@/components/ProductCard";
import api from "@/lib/api";
import { colors } from "@/lib/theme";
import { showToast } from "@/lib/toast";
import { getCart } from "@/lib/cart";
import { getWishlist, addToWishlist, removeFromWishlist } from "@/lib/wishlist";
import { onStorage } from "@/lib/events";
import { findDistrictSpecialty } from "@/lib/districtSpecialties";

const PLACEHOLDER = "https://placehold.co/300x300/png?text=No+Image";
const priceText = (v) => `₹${Number(v).toLocaleString("en-IN")}`;
const wlKey = (type, id) => `${type}-${id}`;

const FALLBACK_PANELS = [
  {
    id: "fallback-1",
    image_url:
      "https://geomaticxweb.s3.ap-south-2.amazonaws.com/website-resources/0002e0158d58e0a0ae0f389bae072984.png",
  },
  {
    id: "fallback-2",
    image_url:
      "https://geomaticxweb.s3.ap-south-2.amazonaws.com/website-resources/452384b5efee555f144495d5a830803d.png",
  },
  {
    id: "fallback-3",
    image_url:
      "https://geomaticxweb.s3.ap-south-2.amazonaws.com/website-resources/25fa2f7b6908cadf1c448a9b7b48aaa8.png",
  },
];

const HERO_SUGGESTIONS = [
  "Handicrafts",
  "Handmade Tribal Bag",
  "Handwoven Wall Hanging",
  "Handmade Herbal Soap",
  "Organic Wild Honey",
  "Organic Spices",
  "Organic Cotton",
  "Local Food",
  "Local Artisans",
  "Local Businesses",
  "Terracotta Cooking Pot",
  "Masala Tea Blend",
  "Bamboo Craft Set",
  "Wooden Jewellery Box",
  "Clothing",
  "Home Decor",
];

const TRUST = [
  {
    icon: "people-outline",
    title: "Support Local Businesses",
    desc: "Empower local artisans and entrepreneurs",
  },
  {
    icon: "checkmark-circle-outline",
    title: "Quality Products",
    desc: "Handpicked, high-quality local products",
  },
  {
    icon: "card-outline",
    title: "Secure Payments",
    desc: "Safe and secure payment options",
  },
  {
    icon: "car-outline",
    title: "Fast Delivery",
    desc: "Quick delivery to your doorstep",
  },
];

const mapProduct = (p, extra = {}) => ({
  id: p.id,
  name: p.name,
  slug: p.sku,
  seller: p.seller?.store_name || p.seller?.full_name || "Geomaticx",
  price: priceText(p.price),
  rating: p.avg_rating ?? 0,
  reviews: p.review_count ?? 0,
  badge: null,
  img: p.image_url || PLACEHOLDER,
  ...extra,
});

/* ---------- small building blocks ---------- */

function SectionHeader({ title, subtitle, actionLabel, onAction }) {
  return (
    <View style={styles.sectionHeader}>
      <View style={{ flex: 1 }}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {subtitle ? <Text style={styles.sectionSub}>{subtitle}</Text> : null}
      </View>
      {actionLabel ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <Text style={styles.viewAll}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function RowMessage({ loading, text }) {
  return (
    <View style={styles.rowMsg}>
      {loading ? <ActivityIndicator color={colors.green} /> : null}
      <Text style={styles.rowMsgText}>{text}</Text>
    </View>
  );
}

const BANNER_H = 170;

function BannerSlide({ banner, width, onPress }) {
  const [failed, setFailed] = useState(false);
  const uri = banner.image_url || banner.img;

  return (
    <Pressable onPress={onPress}>
      {failed || !uri ? (
        <LinearGradient
          colors={["#1f7a4d", "#0e3b29"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.bannerFallback, { width }]}
        >
          <Ionicons name="storefront-outline" size={32} color="#fff" />
          <Text style={styles.bannerFallbackTitle}>
            Shop Local, Support Local
          </Text>
          <Text style={styles.bannerFallbackSub}>
            Fresh finds from sellers near you
          </Text>
        </LinearGradient>
      ) : (
        <Image
          source={{ uri }}
          style={{ width, height: BANNER_H }}
          contentFit="cover"
          transition={250}
          onError={() => setFailed(true)}
        />
      )}
    </Pressable>
  );
}

function BannerCarousel({ banners }) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const slideW = width - 32;
  const ref = useRef(null);
  const indexRef = useRef(0);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = setInterval(() => {
      const next = (indexRef.current + 1) % banners.length;
      indexRef.current = next;
      ref.current?.scrollTo({ x: next * slideW, animated: true });
      setIndex(next);
    }, 3000);
    return () => clearInterval(timer);
  }, [banners.length, slideW]);

  const openBanner = (b) => {
    const href = b.seller_id ? `/store/${b.seller_id}` : b.link_url;
    if (!href) return;
    if (/^https?:/i.test(href)) Linking.openURL(href);
    else router.push(href);
  };

  return (
    <View style={styles.bannerShadow}>
      <View style={styles.bannerClip}>
        <ScrollView
          ref={ref}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(e) => {
            const i = Math.round(e.nativeEvent.contentOffset.x / slideW);
            indexRef.current = i;
            setIndex(i);
          }}
        >
          {banners.map((b, i) => (
            <BannerSlide
              key={b.id || i}
              banner={b}
              width={slideW}
              onPress={() => openBanner(b)}
            />
          ))}
        </ScrollView>
        {banners.length > 1 && (
          <View style={styles.dots} pointerEvents="none">
            {banners.map((_, i) => (
              <View
                key={i}
                style={[styles.dot, i === index && styles.dotActive]}
              />
            ))}
          </View>
        )}
      </View>
    </View>
  );
}

/* ---------- main screen ---------- */

export default function Homepage() {
  const router = useRouter();

  const [banners, setBanners] = useState([]);
  const [products, setProducts] = useState([]);
  const [regional, setRegional] = useState([]);
  const [fresh, setFresh] = useState([]);
  const [services, setServices] = useState([]);
  const [sellers, setSellers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [wishlistMap, setWishlistMap] = useState({});
  const [bookedServices, setBookedServices] = useState({});

  const [heroSearch, setHeroSearch] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);

  const filteredSuggestions =
    heroSearch.trim().length > 0
      ? HERO_SUGGESTIONS.filter((s) =>
          s.toLowerCase().includes(heroSearch.toLowerCase()),
        ).slice(0, 6)
      : [];

  const goSearch = (q) => {
    const text = (q ?? heroSearch).trim();
    if (!text) return;
    setShowSuggestions(false);
    router.push(`/shop?q=${encodeURIComponent(text)}`);
  };

  const syncWishlist = useCallback(async () => {
    const list = await getWishlist();
    const map = {};
    list.forEach((w) => {
      map[wlKey(w.type, w.id)] = w.wishlistItemId;
    });
    setWishlistMap(map);
  }, []);

  const syncCart = useCallback(async () => {
    const cart = await getCart();
    const map = {};
    cart.forEach((c) => {
      if (c.type === "service") map[c.id] = true;
    });
    setBookedServices(map);
  }, []);

  useEffect(() => {
    syncWishlist();
    syncCart();
    return onStorage(() => {
      syncWishlist();
      syncCart();
    });
  }, [syncWishlist, syncCart]);

  const loadAll = useCallback(async () => {
    const get = async (path) => {
      try {
        const res = await api.get(path);
        return res.data?.data || {};
      } catch (err) {
        console.log("Failed to load", path, err.message);
        return {};
      }
    };

    const [b, p, s, sel] = await Promise.all([
      get("/banners/public"),
      get("/products/public"),
      get("/services/public"),
      get("/sellers/public"),
    ]);

    setBanners(b.banners || []);

    const allProducts = p.products || [];
    const allServices = s.services || [];
    const normal = allProducts.filter((x) => x.delivery_type !== "Fresh");
    const freshRaw = allProducts.filter((x) => x.delivery_type === "Fresh");

    setProducts(normal.map((x) => mapProduct(x)));
    setFresh(freshRaw.map((x) => mapProduct(x, { badge: "⚡ 10 min" })));
    setRegional(
      normal
        .filter((x) => x.product_type === "Regional Famous")
        .map((x) => {
          const specialty = findDistrictSpecialty(x.seller?.location);
          return mapProduct(x, {
            badge: "Regional Specialty",
            district: specialty?.district || x.seller?.location || null,
          });
        }),
    );
    setServices(allServices.map((x) => mapProduct(x)));

    setSellers(
      (sel.sellers || []).map((x) => {
        const isService = x.seller_type === "service";
        const mine = (isService ? allServices : allProducts).filter(
          (item) => String(item.seller?.id) === String(x.id),
        );
        return {
          id: x.id,
          isService,
          name: x.store_name || x.full_name || "Local Store",
          location: x.location || "",
          img: x.profile_image_url,
          productCount: mine.length,
          products: mine.slice(0, 3).map((item) => ({
            id: item.id,
            name: item.name,
            img: item.image_url,
          })),
        };
      }),
    );

    setLoading(false);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([loadAll(), syncWishlist(), syncCart()]);
    setRefreshing(false);
  };

  const handleToggleWishlist = async (item, type = "product") => {
    const existingId = wishlistMap[wlKey(type, item.id)];
    if (existingId) {
      await removeFromWishlist(existingId);
    } else {
      const result = await addToWishlist({ productId: item.id, type });
      if (result.requiresLogin) {
        router.push("/login");
        return;
      }
      if (!result.success) {
        showToast(result.message || "Could not update wishlist.", "error");
        return;
      }
    }
    syncWishlist();
  };

  const activeBanners = banners.length > 0 ? banners : FALLBACK_PANELS;

  const renderRow = (items, type, emptyText) => {
    if (loading) return <RowMessage loading text="Loading…" />;
    if (items.length === 0) return <RowMessage text={emptyText} />;
    return (
      <FlatList
        horizontal
        data={items}
        keyExtractor={(i) => String(i.id ?? i.slug)}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
        renderItem={({ item }) => (
          <ProductCard
            item={item}
            type={type}
            wishlistItemId={wishlistMap[wlKey(type, item.id)]}
            onToggleWishlist={handleToggleWishlist}
            inCart={type === "service" ? !!bookedServices[item.id] : false}
          />
        )}
      />
    );
  };

  return (
    <Screen
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={colors.green}
          colors={[colors.green]}
        />
      }
      keyboardShouldPersistTaps="handled"
    >
      {/* HERO */}
      <LinearGradient
        colors={["#eef6f0", "#f7f2e8"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <View style={styles.heroChip}>
          <Ionicons name="leaf" size={13} color={colors.green} />
          <Text style={styles.heroChipText}>Local marketplace</Text>
        </View>

        <Text style={styles.heroHeading}>
          Discover Local.{"\n"}
          <Text style={styles.heroGreen}>Support Local.</Text>
        </Text>
        <Text style={styles.heroSub}>
          Find special products and unique businesses from your local community.
        </Text>

        <View style={styles.ctas}>
          <Pressable
            style={styles.btnPrimary}
            onPress={() => router.push("/shop")}
          >
            <Ionicons name="bag-handle-outline" size={17} color="#fff" />
            <Text style={styles.btnPrimaryText}>Shop Now</Text>
          </Pressable>
          <Pressable
            style={styles.btnOutline}
            onPress={() => router.push("/shop")}
          >
            <Ionicons name="location-outline" size={17} color="#2d6a4f" />
            <Text style={styles.btnOutlineText}>Explore Businesses</Text>
          </Pressable>
        </View>

        <View style={{ marginTop: 22 }}>
          <BannerCarousel banners={activeBanners} />
        </View>
      </LinearGradient>

      {/* REGIONAL SPECIALTIES */}
      {!loading && regional.length > 0 && (
        <View style={styles.section}>
          <SectionHeader title="Regional Specialties" />
          {renderRow(regional, "product", "")}
        </View>
      )}

      {/* 10 MIN FRESH DELIVERY */}
      <View style={[styles.section, styles.freshSection]}>
        <SectionHeader
          title="⚡ 10 Min Fresh Delivery"
          subtitle="Fresh products from nearby sellers, delivered in minutes"
        />
        {renderRow(fresh, "product", "No fresh products available yet.")}
      </View>

      {/* PRODUCTS */}
      <View style={styles.section}>
        <SectionHeader
          title="Products"
          actionLabel="View All →"
          onAction={() => router.push("/shop")}
        />
        {renderRow(products, "product", "No products listed yet.")}
      </View>

      {/* SERVICES */}
      <View style={styles.section}>
        <SectionHeader
          title="Services"
          actionLabel="View All →"
          onAction={() => router.push("/services")}
        />
        {renderRow(services, "service", "No services listed yet.")}
      </View>

      {/* LOCAL BUSINESSES */}
      <View style={styles.section}>
        <SectionHeader
          title="Local Businesses Near You"
          actionLabel="View All →"
          onAction={() => router.push("/business")}
        />
        {loading ? (
          <RowMessage loading text="Loading businesses…" />
        ) : sellers.length === 0 ? (
          <RowMessage text="No local businesses yet." />
        ) : (
          <FlatList
            horizontal
            data={sellers}
            keyExtractor={(b) => String(b.id)}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
            renderItem={({ item: biz }) => (
              <View style={styles.bizCard}>
                <Image
                  source={{ uri: biz.img || PLACEHOLDER }}
                  style={styles.bizImg}
                  contentFit="cover"
                />
                <View style={styles.bizInfo}>
                  <Text style={styles.bizName} numberOfLines={1}>
                    {biz.name}
                  </Text>
                  <View style={styles.bizLocRow}>
                    <Ionicons
                      name="location-outline"
                      size={12}
                      color="#2d6a4f"
                    />
                    <Text style={styles.bizLoc} numberOfLines={1}>
                      {biz.location}
                    </Text>
                  </View>
                  <Text style={styles.bizCount}>
                    {biz.productCount} {biz.isService ? "service" : "product"}
                    {biz.productCount !== 1 ? "s" : ""}
                  </Text>
                  {biz.products.length > 0 && (
                    <View style={styles.bizThumbs}>
                      {biz.products.map((p) => (
                        <Image
                          key={p.id}
                          source={{ uri: p.img || PLACEHOLDER }}
                          style={styles.bizThumb}
                          contentFit="cover"
                        />
                      ))}
                    </View>
                  )}
                  <Pressable
                    style={styles.storeBtn}
                    onPress={() => router.push(`/store/${biz.id}`)}
                  >
                    <Text style={styles.storeBtnText}>View Store</Text>
                  </Pressable>
                </View>
              </View>
            )}
          />
        )}
      </View>

      {/* TRUST */}
      <View style={styles.trust}>
        {TRUST.map((t) => (
          <View key={t.title} style={styles.trustCard}>
            <View style={styles.trustIcon}>
              <Ionicons name={t.icon} size={24} color="#2d6a4f" />
            </View>
            <Text style={styles.trustTitle}>{t.title}</Text>
          </View>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    paddingTop: 20,
    paddingBottom: 24,
  },
  heroChip: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    marginLeft: 16,
    marginBottom: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#d6e2da",
  },
  heroChipText: { fontSize: 12, fontWeight: "700", color: colors.green },
  heroHeading: {
    fontSize: 31,
    fontWeight: "800",
    lineHeight: 37,
    color: "#1a1a1a",
    letterSpacing: -0.6,
    paddingHorizontal: 16,
  },
  heroGreen: { color: "#2d6a4f" },
  heroSub: {
    fontSize: 14.5,
    color: "#5b6b62",
    marginTop: 10,
    lineHeight: 22,
    paddingHorizontal: 16,
  },
  heroSearch: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 16,
    marginTop: 16,
    backgroundColor: "#fff",
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#e5e0d6",
    paddingLeft: 16,
    paddingRight: 4,
    height: 48,
  },
  heroInput: { flex: 1, fontSize: 14, color: colors.text, paddingVertical: 0 },
  heroSearchBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  suggestBox: {
    marginHorizontal: 16,
    marginTop: 6,
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  suggestItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  suggestText: { fontSize: 14, color: colors.text },
  ctas: {
    flexDirection: "row",
    gap: 10,
    marginTop: 18,
    paddingHorizontal: 16,
  },
  btnPrimary: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.green,
    elevation: 3,
    shadowColor: colors.green,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
  btnPrimaryText: { color: "#fff", fontSize: 14.5, fontWeight: "700" },
  btnOutline: {
    flex: 1.4,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 48,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: "#2d6a4f",
    backgroundColor: "#fff",
  },
  btnOutlineText: { color: "#2d6a4f", fontSize: 14, fontWeight: "700" },

  bannerShadow: {
    marginHorizontal: 16,
    borderRadius: 18,
    backgroundColor: "#e3eee7",
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
  },
  bannerClip: { borderRadius: 18, overflow: "hidden" },
  bannerFallback: {
    height: BANNER_H,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 20,
  },
  bannerFallbackTitle: { color: "#fff", fontSize: 18, fontWeight: "800" },
  bannerFallbackSub: { color: "#cfe6d8", fontSize: 12.5 },
  dots: {
    position: "absolute",
    bottom: 10,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(255,255,255,0.55)",
  },
  dotActive: { width: 18, backgroundColor: "#fff" },

  section: { backgroundColor: "#fff", paddingTop: 26, paddingBottom: 24 },
  freshSection: { backgroundColor: "#f3faf5" },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    marginBottom: 14,
    gap: 10,
  },
  sectionTitle: { fontSize: 20, fontWeight: "700", color: "#1a1a1a" },
  sectionSub: { fontSize: 13, color: "#666", marginTop: 3 },
  viewAll: {
    fontSize: 13.5,
    fontWeight: "600",
    color: "#2d6a4f",
    marginTop: 4,
  },
  rowMsg: {
    paddingHorizontal: 16,
    paddingVertical: 20,
    alignItems: "center",
    gap: 8,
  },
  rowMsgText: { color: "#888", fontSize: 14 },

  bizCard: {
    width: 200,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#eee",
    borderRadius: 10,
    overflow: "hidden",
  },
  bizImg: { width: "100%", height: 120, backgroundColor: "#f3f3f3" },
  bizInfo: { padding: 12, gap: 4 },
  bizName: { fontSize: 14, fontWeight: "700", color: "#1a1a1a" },
  bizLocRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  bizLoc: { fontSize: 12, color: "#666", flex: 1 },
  bizCount: { fontSize: 12.5, color: "#2d6a4f", fontWeight: "600" },
  bizThumbs: { flexDirection: "row", gap: 6, marginTop: 4 },
  bizThumb: {
    width: 36,
    height: 36,
    borderRadius: 6,
    backgroundColor: "#f3f3f3",
  },
  storeBtn: {
    marginTop: 8,
    height: 36,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: "#ddd",
    alignItems: "center",
    justifyContent: "center",
  },
  storeBtnText: { fontSize: 13, fontWeight: "600", color: "#1a1a1a" },

  trust: {
    backgroundColor: "#f0f0ec",
    paddingVertical: 18,
    paddingHorizontal: 8,
    flexDirection: "row",
  },
  trustCard: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: 4,
    gap: 8,
  },
  trustIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  trustTitle: {
    fontSize: 11,
    fontWeight: "700",
    color: "#1a1a1a",
    textAlign: "center",
    lineHeight: 15,
  },
});
