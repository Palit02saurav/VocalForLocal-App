import { useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
  useWindowDimensions,
} from "react-native";
import { Image } from "expo-image";
import * as Clipboard from "expo-clipboard";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import Screen from "@/components/Screen";
import api from "@/lib/api";
import { colors } from "@/lib/theme";
import { showToast } from "@/lib/toast";
import { addToCart } from "@/lib/cart";
import { getWishlist, addToWishlist, removeFromWishlist } from "@/lib/wishlist";
import { onStorage } from "@/lib/events";

const NO_IMAGE = "https://placehold.co/600x600/png?text=No+Image";

const Stars = ({ value = 0, size = 14 }) => {
  const v = Math.min(5, Number(value) || 0);
  return (
    <View style={{ flexDirection: "row" }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Ionicons
          key={i}
          name={v >= i ? "star" : v >= i - 0.5 ? "star-half" : "star-outline"}
          size={size}
          color="#f5a623"
        />
      ))}
    </View>
  );
};

const formatDate = (d) =>
  new Date(d).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

const couponOffer = (c) =>
  c.discount_type === "PERCENT"
    ? `${Number(c.discount_value)}% OFF`
    : `₹${Number(c.discount_value)} OFF`;

const couponValidity = (c) =>
  c.end_date
    ? `Valid till ${formatDate(`${c.end_date}T00:00:00`)}`
    : "No expiry";

const TRUST = [
  { icon: "storefront-outline", title: "Local Seller", sub: "Support Local" },
  {
    icon: "shield-checkmark-outline",
    title: "Secure Payments",
    sub: "100% Safe",
  },
  { icon: "cube-outline", title: "Easy Returns", sub: null },
  { icon: "bicycle-outline", title: "Fast Delivery", sub: "On Time" },
];

export default function ProductDetail() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const slug = Array.isArray(params.slug) ? params.slug[0] : params.slug;
  const { width } = useWindowDimensions();
  const galleryRef = useRef(null);

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [reviewData, setReviewData] = useState(null);
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [imgIndex, setImgIndex] = useState(0);
  const [wishlistItemId, setWishlistItemId] = useState(null);
  const [activeTab, setActiveTab] = useState("description");
  const [copiedCode, setCopiedCode] = useState("");
  const [busy, setBusy] = useState(null); // "cart" | "buy" | null

  /* ---------- data ---------- */

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setImgIndex(0);
    setQuantity(1);
    setActiveTab("description");
    setReviewData(null);
    setCoupons([]);

    (async () => {
      try {
        const res = await api.get("/products/public");
        const products = res.data.data?.products || [];
        const found = products.find((p) => p.sku === slug) || null;
        if (!alive) return;
        setProduct(found);
        setRelated(products.filter((p) => p.sku !== slug).slice(0, 4));

        if (found) {
          api
            .get(`/reviews/product/${found.id}`)
            .then((r) => alive && setReviewData(r.data.data))
            .catch(() => {});
          const sellerId = found.seller_id ?? found.seller?.id;
          if (sellerId) {
            api
              .get(`/coupons/public?seller_id=${sellerId}`)
              .then((r) => alive && setCoupons(r.data.data?.coupons || []))
              .catch(() => {});
          }
        }
      } catch (err) {
        console.log("Failed to load product:", err.message);
      } finally {
        if (alive) setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [slug]);

  const syncWishlist = useCallback(async () => {
    if (!product) return;
    const list = await getWishlist();
    const match = list.find(
      (w) => w.type === "product" && String(w.id) === String(product.id),
    );
    setWishlistItemId(match ? match.wishlistItemId : null);
  }, [product]);

  useEffect(() => {
    syncWishlist();
    return onStorage(syncWishlist);
  }, [syncWishlist]);

  /* ---------- loading / not found ---------- */

  if (loading) {
    return (
      <Screen>
        <View style={styles.center}>
          <ActivityIndicator color={colors.green} />
        </View>
      </Screen>
    );
  }

  if (!product) {
    return (
      <Screen>
        <View style={styles.center}>
          <Text style={styles.muted}>Product not found.</Text>
          <Pressable
            style={styles.outlineBtn}
            onPress={() => router.replace("/shop")}
          >
            <Text style={styles.outlineBtnText}>Back to Shop</Text>
          </Pressable>
        </View>
      </Screen>
    );
  }

  /* ---------- derived values ---------- */

  const sellerName =
    product.seller?.store_name ||
    product.seller?.full_name ||
    product.vendor?.full_name ||
    "Geoinformaticx";
  const sellerLocation =
    product.seller?.location || product.vendor?.address || "";
  const sellerImage =
    product.seller?.profile_image_url ||
    product.vendor?.profile_image_url ||
    "";

  const galleryImages = [
    product.image_url,
    ...(product.gallery_urls ? product.gallery_urls.split(",") : []),
  ]
    .map((url) => (url || "").trim())
    .filter((url, idx, arr) => url && arr.indexOf(url) === idx);
  if (galleryImages.length === 0) galleryImages.push(NO_IMAGE);
  const total = galleryImages.length;

  const price = Number(product.price);
  const stock = Number(product.stock);
  const summary = reviewData?.summary;
  const avg = summary?.average ?? product.avg_rating ?? 0;
  const count = summary?.count ?? product.review_count ?? 0;
  const reviewList = reviewData?.reviews || [];

  const isNew =
    product.created_at &&
    Date.now() - new Date(product.created_at).getTime() < 30 * 24 * 3600 * 1000;
  const typeLabel =
    product.delivery_type === "Fresh"
      ? "Fresh Delivery"
      : product.product_type === "Regional Famous"
        ? "Regional Specialty"
        : "Regular Product";

  const tagList = (product.tags || "")
    .split(",")
    .map((t) => t.trim().replace(/^#/, ""))
    .filter(Boolean);

  const specs = [
    { label: "Category", value: product.category },
    { label: "Brand", value: product.brand },
    {
      label: "Weight",
      value: product.weight ? `${Number(product.weight)} kg` : "",
    },
    {
      label: "Dimensions (L x W x H)",
      value: product.dimensions ? `${product.dimensions} cm` : "",
    },
    { label: "Tags", value: tagList.length ? tagList : "" },
    { label: "SKU", value: product.sku },
  ].filter((r) => r.value);

  const returnSub = product.return_replace_accepted
    ? `${product.return_replace_days}-day return`
    : "Hassle Free";

  const TABS = [
    { key: "description", label: "Description" },
    { key: "reviews", label: `Reviews (${count})` },
    { key: "coupons", label: `Coupons (${coupons.length})` },
  ];

  /* ---------- actions ---------- */

  const goBack = () =>
    router.canGoBack() ? router.back() : router.replace("/shop");

  const selectImage = (i) => {
    setImgIndex(i);
    galleryRef.current?.scrollTo({ x: i * width, animated: true });
  };

  const onGalleryScroll = (e) =>
    setImgIndex(Math.round(e.nativeEvent.contentOffset.x / width));

  const toggleWishlist = async () => {
    if (wishlistItemId) {
      await removeFromWishlist(wishlistItemId);
    } else {
      const result = await addToWishlist({
        productId: product.id,
        type: "product",
      });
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

  const handleAddToCart = async () => {
    if (busy) return;
    setBusy("cart");
    const result = await addToCart(
      { productId: product.id, type: "product" },
      quantity,
    );
    setBusy(null);
    if (result.requiresLogin) router.push("/login");
    else if (!result.success)
      showToast(result.message || "Could not add to cart.", "error");
  };

  const handleBuyNow = async () => {
    if (busy) return;
    setBusy("buy");
    const result = await addToCart(
      { productId: product.id, type: "product" },
      quantity,
    );
    setBusy(null);
    if (result.requiresLogin) {
      router.push("/login");
      return;
    }
    if (!result.success) {
      showToast(
        result.message || "Could not continue to checkout. Please try again.",
        "error",
      );
      return;
    }
    router.push("/checkout");
  };

  const handleRelatedCart = async (p) => {
    const result = await addToCart({ productId: p.id, type: "product" }, 1);
    if (result.requiresLogin) router.push("/login");
    else if (!result.success)
      showToast(result.message || "Could not add to cart.", "error");
  };

  const copyCode = async (code) => {
    try {
      await Clipboard.setStringAsync(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(""), 1500);
    } catch {
      showToast("Could not copy code.", "error");
    }
  };

  /* ---------- render ---------- */

  return (
    <Screen>
      {/* back row */}
      <View style={styles.crumb}>
        <Pressable onPress={goBack} hitSlop={8} style={styles.crumbBack}>
          <Ionicons name="chevron-back" size={18} color={colors.green} />
          <Text style={styles.crumbText}>Back</Text>
        </Pressable>
        <Pressable
          onPress={() =>
            router.push(
              `/shop?category=${encodeURIComponent(product.category)}`,
            )
          }
          hitSlop={8}
        >
          <Text style={styles.crumbText} numberOfLines={1}>
            More in {product.category} ›
          </Text>
        </Pressable>
      </View>

      {/* gallery */}
      <View style={styles.galleryWrap}>
        <ScrollView
          ref={galleryRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={onGalleryScroll}
        >
          {galleryImages.map((url) => (
            <Image
              key={url}
              source={{ uri: url }}
              style={{ width, height: width }}
              contentFit="contain"
            />
          ))}
        </ScrollView>

        {isNew ? (
          <View style={styles.newBadge}>
            <Text style={styles.newBadgeText}>New</Text>
          </View>
        ) : null}

        <Pressable style={styles.heart} onPress={toggleWishlist} hitSlop={6}>
          <Ionicons
            name={wishlistItemId ? "heart" : "heart-outline"}
            size={22}
            color={wishlistItemId ? "#e74c3c" : "#444"}
          />
        </Pressable>

        {total > 1 && (
          <View style={styles.dots}>
            {galleryImages.map((url, i) => (
              <View
                key={url}
                style={[styles.dot, i === imgIndex && styles.dotActive]}
              />
            ))}
          </View>
        )}
      </View>

      {total > 1 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.thumbs}
        >
          {galleryImages.map((url, i) => (
            <Pressable
              key={url}
              onPress={() => selectImage(i)}
              style={[styles.thumb, i === imgIndex && styles.thumbActive]}
            >
              <Image
                source={{ uri: url }}
                style={styles.thumbImg}
                contentFit="cover"
              />
            </Pressable>
          ))}
        </ScrollView>
      )}

      {/* info */}
      <View style={styles.info}>
        <View style={styles.typePill}>
          <Ionicons name="cube-outline" size={14} color={colors.green} />
          <Text style={styles.typeText}>{typeLabel}</Text>
        </View>
        <Text style={styles.name}>{product.name}</Text>

        <View style={styles.ratingRow}>
          <Stars value={avg} />
          <Text style={styles.muted}>
            {count > 0
              ? `${avg} (${count} review${count > 1 ? "s" : ""})`
              : "No reviews yet"}
          </Text>
        </View>

        <Text style={styles.price}>₹{price.toLocaleString("en-IN")}</Text>
        <View style={styles.stockRow}>
          <View
            style={[
              styles.stockDot,
              { backgroundColor: stock > 0 ? "#1f9d55" : "#d64545" },
            ]}
          />
          <Text
            style={[
              styles.stockText,
              { color: stock > 0 ? "#1f9d55" : "#d64545" },
            ]}
          >
            {stock > 0 ? `In Stock (${stock} available)` : "Out of Stock"}
          </Text>
        </View>

        {/* seller */}
        <View style={styles.sellerRow}>
          {sellerImage ? (
            <Image source={{ uri: sellerImage }} style={styles.sellerAvatar} />
          ) : (
            <View style={[styles.sellerAvatar, styles.sellerFallback]}>
              <Text style={styles.sellerFallbackText}>
                {sellerName.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Text style={styles.sellerName} numberOfLines={1}>
              Sold by <Text style={{ fontWeight: "700" }}>{sellerName}</Text>
            </Text>
            {sellerLocation ? (
              <Text style={styles.sellerLoc} numberOfLines={1}>
                📍 {sellerLocation}
              </Text>
            ) : null}
          </View>
          {product.seller?.id ? (
            <Pressable
              style={styles.storeBtn}
              onPress={() => router.push(`/store/${product.seller.id}`)}
            >
              <Text style={styles.storeBtnText}>View Store ›</Text>
            </Pressable>
          ) : null}
        </View>

        {/* quantity */}
        <View style={styles.qtyRow}>
          <Text style={styles.qtyLabel}>Quantity</Text>
          <View style={styles.qty}>
            <Pressable
              style={styles.qtyBtn}
              onPress={() => setQuantity((q) => Math.max(1, q - 1))}
            >
              <Ionicons name="remove" size={18} color="#333" />
            </Pressable>
            <Text style={styles.qtyValue}>{quantity}</Text>
            <Pressable
              style={styles.qtyBtn}
              onPress={() =>
                setQuantity((q) => Math.min(Math.max(stock, 1), q + 1))
              }
            >
              <Ionicons name="add" size={18} color="#333" />
            </Pressable>
          </View>
        </View>

        <Pressable
          style={[styles.addBtn, stock === 0 && styles.disabled]}
          onPress={handleAddToCart}
          disabled={stock === 0 || !!busy}
        >
          {busy === "cart" ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Ionicons name="cart-outline" size={19} color="#fff" />
              <Text style={styles.addText}>Add to Cart</Text>
            </>
          )}
        </Pressable>
        <Pressable
          style={[styles.buyBtn, stock === 0 && styles.disabled]}
          onPress={handleBuyNow}
          disabled={stock === 0 || !!busy}
        >
          {busy === "buy" ? (
            <ActivityIndicator color="#1a1a1a" />
          ) : (
            <>
              <Ionicons name="flash-outline" size={19} color="#1a1a1a" />
              <Text style={styles.buyText}>Buy Now</Text>
            </>
          )}
        </Pressable>

        {/* trust */}
        <View style={styles.trust}>
          {TRUST.map((t) => (
            <View key={t.title} style={styles.trustItem}>
              <Ionicons name={t.icon} size={24} color={colors.green} />
              <Text style={styles.trustTitle}>{t.title}</Text>
              <Text style={styles.trustSub}>{t.sub || returnSub}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* tabs */}
      <View style={styles.tabs}>
        {TABS.map((t) => (
          <Pressable
            key={t.key}
            style={[styles.tab, activeTab === t.key && styles.tabActive]}
            onPress={() => setActiveTab(t.key)}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === t.key && styles.tabTextActive,
              ]}
              numberOfLines={1}
            >
              {t.label}
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.tabBody}>
        {/* description + specs */}
        {activeTab === "description" && (
          <>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Product Description</Text>
              <Text style={styles.body}>
                {product.description || "No description provided."}
              </Text>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Specifications</Text>
              {specs.map((r, i) => (
                <View
                  key={r.label}
                  style={[styles.specRow, i === 0 && { borderTopWidth: 0 }]}
                >
                  <Text style={styles.specLabel}>{r.label}</Text>
                  {Array.isArray(r.value) ? (
                    <View style={styles.tagWrap}>
                      {r.value.map((t) => (
                        <View key={t} style={styles.tag}>
                          <Text style={styles.tagText}>{t}</Text>
                        </View>
                      ))}
                    </View>
                  ) : (
                    <Text style={styles.specValue}>{r.value}</Text>
                  )}
                </View>
              ))}
            </View>
          </>
        )}

        {/* reviews */}
        {activeTab === "reviews" && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Customer Reviews ({count})</Text>
            {count === 0 ? (
              <Text style={styles.muted}>
                No reviews yet. Buy this product and be the first to review it.
              </Text>
            ) : (
              <>
                <View style={styles.summary}>
                  <Text style={styles.avg}>{avg}</Text>
                  <Stars value={avg} size={18} />
                  <Text style={styles.muted}>
                    Based on {count} review{count > 1 ? "s" : ""}
                  </Text>
                  <View style={{ alignSelf: "stretch", marginTop: 10, gap: 6 }}>
                    {[5, 4, 3, 2, 1].map((n) => {
                      const c = summary?.breakdown?.[n] || 0;
                      return (
                        <View style={styles.barRow} key={n}>
                          <Text style={styles.barLabel}>{n} ★</Text>
                          <View style={styles.bar}>
                            <View
                              style={[
                                styles.barFill,
                                { width: `${count ? (c / count) * 100 : 0}%` },
                              ]}
                            />
                          </View>
                          <Text style={styles.barCount}>{c}</Text>
                        </View>
                      );
                    })}
                  </View>
                </View>

                {reviewList.slice(0, 3).map((r) => (
                  <View style={styles.review} key={r.id}>
                    <View style={styles.reviewTop}>
                      <View style={styles.avatar}>
                        <Text style={styles.avatarText}>
                          {(r.customer_name || "?").charAt(0).toUpperCase()}
                        </Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.reviewName}>{r.customer_name}</Text>
                        <Stars value={r.rating} size={12} />
                      </View>
                      <Text style={styles.reviewDate}>
                        {formatDate(r.created_at)}
                      </Text>
                    </View>
                    {r.comment ? (
                      <Text style={styles.reviewText}>{r.comment}</Text>
                    ) : null}
                  </View>
                ))}
              </>
            )}
          </View>
        )}

        {/* coupons */}
        {activeTab === "coupons" && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Offers from {sellerName}</Text>
            {coupons.length === 0 && (
              <Text style={styles.muted}>
                No offers available from this seller right now.
              </Text>
            )}
            {coupons.map((c) => (
              <View style={styles.coupon} key={c.id}>
                <Text style={styles.couponOffer}>{couponOffer(c)}</Text>
                <Text style={styles.couponTitle}>{c.title}</Text>
                {c.description ? (
                  <Text style={styles.muted}>{c.description}</Text>
                ) : null}
                <Text style={styles.couponMeta}>
                  {Number(c.min_order_amount) > 0
                    ? `Min order ₹${Number(c.min_order_amount)}`
                    : "No minimum order"}
                  {c.max_discount_amount
                    ? ` · Up to ₹${Number(c.max_discount_amount)} off`
                    : ""}
                  {` · ${couponValidity(c)}`}
                </Text>
                <View style={styles.couponBottom}>
                  <View style={styles.codeBox}>
                    <Text style={styles.codeText}>{c.code}</Text>
                  </View>
                  <Pressable
                    style={styles.copyBtn}
                    onPress={() => copyCode(c.code)}
                  >
                    <Text style={styles.copyText}>
                      {copiedCode === c.code ? "Copied ✓" : "Copy code"}
                    </Text>
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        )}
      </View>

      {/* related */}
      {related.length > 0 && (
        <View style={styles.related}>
          <View style={styles.relHead}>
            <Text style={styles.relTitle}>You May Also Like</Text>
            <Pressable onPress={() => router.push("/shop")} hitSlop={8}>
              <Text style={styles.viewAll}>View All →</Text>
            </Pressable>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 12 }}
          >
            {related.map((p) => (
              <View style={styles.relCard} key={p.sku}>
                <Pressable onPress={() => router.push(`/shop/${p.sku}`)}>
                  <Image
                    source={{
                      uri:
                        p.image_url ||
                        "https://placehold.co/300x300/png?text=No+Image",
                    }}
                    style={styles.relImg}
                    contentFit="cover"
                  />
                  <View style={styles.relBody}>
                    <Text style={styles.relName} numberOfLines={2}>
                      {p.name}
                    </Text>
                    <Text style={styles.relCat} numberOfLines={1}>
                      {p.category}
                    </Text>
                    <Text style={styles.relPrice}>
                      ₹{Number(p.price).toLocaleString("en-IN")}
                    </Text>
                    {p.review_count > 0 && (
                      <Text style={styles.relRating}>
                        ★ {p.avg_rating} ({p.review_count})
                      </Text>
                    )}
                  </View>
                </Pressable>
                <Pressable
                  style={styles.relCart}
                  onPress={() => handleRelatedCart(p)}
                  hitSlop={6}
                >
                  <Ionicons name="cart-outline" size={17} color="#fff" />
                </Pressable>
              </View>
            ))}
          </ScrollView>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { paddingVertical: 80, alignItems: "center", gap: 14 },
  muted: { fontSize: 13, color: "#777", lineHeight: 19 },
  outlineBtn: {
    paddingHorizontal: 18,
    height: 38,
    borderRadius: 19,
    borderWidth: 1.5,
    borderColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  outlineBtnText: { color: colors.green, fontWeight: "600" },

  crumb: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: colors.page,
  },
  crumbBack: { flexDirection: "row", alignItems: "center" },
  crumbText: { fontSize: 13, color: colors.green, fontWeight: "600" },

  galleryWrap: { backgroundColor: "#fff" },
  newBadge: {
    position: "absolute",
    top: 12,
    left: 12,
    backgroundColor: "#2d6a4f",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 4,
  },
  newBadgeText: { color: "#fff", fontSize: 11, fontWeight: "700" },
  heart: {
    position: "absolute",
    top: 12,
    right: 12,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    elevation: 3,
  },
  dots: {
    position: "absolute",
    bottom: 10,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
  },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "#cfd8d2" },
  dotActive: { backgroundColor: colors.green, width: 18 },
  thumbs: { padding: 12, gap: 10, backgroundColor: "#fff" },
  thumb: {
    width: 58,
    height: 58,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: "#eee",
    overflow: "hidden",
  },
  thumbActive: { borderColor: colors.green },
  thumbImg: { width: "100%", height: "100%" },

  info: {
    backgroundColor: "#fff",
    padding: 16,
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
  },
  typePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    alignSelf: "flex-start",
    backgroundColor: colors.soft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  typeText: { fontSize: 11.5, color: colors.green, fontWeight: "700" },
  name: { fontSize: 22, fontWeight: "800", color: "#1a1a1a", lineHeight: 28 },
  ratingRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  price: { fontSize: 26, fontWeight: "800", color: "#1a1a1a" },
  stockRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  stockDot: { width: 8, height: 8, borderRadius: 4 },
  stockText: { fontSize: 13, fontWeight: "600" },

  sellerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.soft,
  },
  sellerAvatar: { width: 40, height: 40, borderRadius: 20 },
  sellerFallback: {
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  sellerFallbackText: { color: "#fff", fontWeight: "800", fontSize: 16 },
  sellerName: { fontSize: 13.5, color: "#222" },
  sellerLoc: { fontSize: 11.5, color: "#777", marginTop: 2 },
  storeBtn: {
    paddingHorizontal: 12,
    height: 32,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  storeBtnText: { color: colors.green, fontSize: 12, fontWeight: "700" },

  qtyRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 4,
  },
  qtyLabel: { fontSize: 14, fontWeight: "600", color: "#333" },
  qty: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
  },
  qtyBtn: {
    width: 40,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
  },
  qtyValue: {
    minWidth: 34,
    textAlign: "center",
    fontSize: 15,
    fontWeight: "700",
  },

  addBtn: {
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.green,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  addText: { color: "#fff", fontSize: 15, fontWeight: "700" },
  buyBtn: {
    height: 48,
    borderRadius: 24,
    backgroundColor: "#ffd54a",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  buyText: { color: "#1a1a1a", fontSize: 15, fontWeight: "700" },
  disabled: { opacity: 0.45 },

  trust: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 6 },
  trustItem: {
    width: "48%",
    flexGrow: 1,
    alignItems: "center",
    gap: 2,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#eee",
  },
  trustTitle: {
    fontSize: 12.5,
    fontWeight: "700",
    color: "#222",
    marginTop: 4,
  },
  trustSub: { fontSize: 11, color: "#888" },

  tabs: {
    flexDirection: "row",
    backgroundColor: "#fff",
    marginTop: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tab: {
    flex: 1,
    paddingVertical: 14,
    alignItems: "center",
    borderBottomWidth: 3,
    borderBottomColor: "transparent",
  },
  tabActive: { borderBottomColor: colors.green },
  tabText: { fontSize: 13, color: "#666", fontWeight: "600" },
  tabTextActive: { color: colors.green },
  tabBody: { padding: 14, gap: 12 },

  card: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: "#eee",
    gap: 10,
  },
  cardTitle: { fontSize: 16, fontWeight: "800", color: "#1a1a1a" },
  body: { fontSize: 14, color: "#444", lineHeight: 21 },

  specRow: {
    flexDirection: "row",
    gap: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
  },
  specLabel: { width: "38%", fontSize: 13, color: "#777", fontWeight: "600" },
  specValue: { flex: 1, fontSize: 13, color: "#222" },
  tagWrap: { flex: 1, flexDirection: "row", flexWrap: "wrap", gap: 6 },
  tag: {
    backgroundColor: colors.soft,
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  tagText: { fontSize: 12, color: colors.green, fontWeight: "600" },

  summary: {
    alignItems: "center",
    gap: 4,
    padding: 14,
    borderRadius: 12,
    backgroundColor: colors.soft,
  },
  avg: { fontSize: 36, fontWeight: "800", color: "#1a1a1a" },
  barRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  barLabel: { width: 30, fontSize: 12, color: "#555" },
  bar: {
    flex: 1,
    height: 7,
    borderRadius: 4,
    backgroundColor: "#dfe8e2",
    overflow: "hidden",
  },
  barFill: { height: "100%", backgroundColor: "#f5a623" },
  barCount: { width: 24, textAlign: "right", fontSize: 12, color: "#555" },
  review: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
    gap: 8,
  },
  reviewTop: { flexDirection: "row", alignItems: "center", gap: 10 },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: "#fff", fontWeight: "800" },
  reviewName: {
    fontSize: 13.5,
    fontWeight: "700",
    color: "#222",
    marginBottom: 2,
  },
  reviewDate: { fontSize: 11, color: "#999" },
  reviewText: { fontSize: 13.5, color: "#444", lineHeight: 20 },

  coupon: {
    padding: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: colors.green,
    backgroundColor: colors.soft,
    gap: 4,
  },
  couponOffer: { fontSize: 20, fontWeight: "800", color: colors.green },
  couponTitle: { fontSize: 14, fontWeight: "700", color: "#222" },
  couponMeta: { fontSize: 11.5, color: "#777", lineHeight: 17 },
  couponBottom: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8,
  },
  codeBox: {
    backgroundColor: "#fff",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: colors.border,
  },
  codeText: {
    fontSize: 13.5,
    fontWeight: "800",
    letterSpacing: 1,
    color: "#222",
  },
  copyBtn: {
    paddingHorizontal: 14,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  copyText: { color: "#fff", fontSize: 12.5, fontWeight: "700" },

  related: { padding: 14, paddingTop: 4, gap: 12 },
  relHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  relTitle: { fontSize: 17, fontWeight: "800", color: "#1a1a1a" },
  viewAll: { fontSize: 13, color: colors.green, fontWeight: "700" },
  relCard: {
    width: 150,
    backgroundColor: "#fff",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#eee",
    overflow: "hidden",
  },
  relImg: { width: "100%", height: 130, backgroundColor: "#f3f3f3" },
  relBody: { padding: 10, gap: 2, paddingBottom: 14 },
  relName: { fontSize: 13, fontWeight: "600", color: "#1a1a1a", minHeight: 34 },
  relCat: { fontSize: 11, color: "#888" },
  relPrice: { fontSize: 14, fontWeight: "700", color: "#1a1a1a", marginTop: 2 },
  relRating: { fontSize: 11, color: "#666" },
  relCart: {
    position: "absolute",
    right: 8,
    bottom: 8,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
});
