import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  StyleSheet,
  useWindowDimensions,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import Screen from "@/components/Screen";
import ShopFilterSheet from "@/components/shop/ShopFilterSheet";
import ShopProductCard from "@/components/shop/ShopProductCard";
import api from "@/lib/api";
import { colors } from "@/lib/theme";
import { showToast } from "@/lib/toast";
import { getWishlist, addToWishlist, removeFromWishlist } from "@/lib/wishlist";
import { onStorage } from "@/lib/events";

const CARDS_PER_PAGE = 9;
const DEFAULT_PRICE = 10000;
const FALLBACK_CATEGORIES = [
  "Handicrafts",
  "Local Food",
  "Organic",
  "Clothing",
  "Home Decor",
];
const SORTS = [
  "Popularity",
  "Newest",
  "Price Low to High",
  "Price High to Low",
];

const first = (v) => (Array.isArray(v) ? v[0] : v);

export default function Shop() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { width } = useWindowDimensions();
  const scrollRef = useRef(null);

  const searchQuery = first(params.q) || "";
  const categoryParam = first(params.category);

  const [allProducts, setAllProducts] = useState([]);
  const [categories, setCategories] = useState(FALLBACK_CATEGORIES);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [selectedCategory, setSelectedCategory] = useState("All Categories");
  const [priceRange, setPriceRange] = useState(DEFAULT_PRICE);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [selectedRating, setSelectedRating] = useState(null);
  const [sortBy, setSortBy] = useState("Popularity");
  const [page, setPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);
  const [wishlisted, setWishlisted] = useState({});

  const gap = 12;
  const cardWidth = (width - 28 - gap) / 2;

  /* ---------- data ---------- */

  const loadProducts = useCallback(async () => {
    try {
      const res = await api.get("/products/public");
      setAllProducts(
        (res.data.data?.products || []).map((p) => ({
          ...p,
          slug: p.sku,
          rating: p.avg_rating ?? 0,
          reviews: p.review_count ?? 0,
          distance: p.distance ?? "Nearby",
          verified: p.verified ?? false,
          img: p.image_url || "https://placehold.co/300x300/png?text=No+Image",
        })),
      );
    } catch (err) {
      console.log("Failed to load products:", err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadCategories = useCallback(async () => {
    try {
      const res = await api.get("/categories/public?type=product");
      const names = (res.data?.data?.categories || []).map((c) => c.name);
      if (names.length) setCategories(names);
    } catch {
      // keep the fallback list
    }
  }, []);

  useEffect(() => {
    loadProducts();
    loadCategories();
  }, [loadProducts, loadCategories]);

  const syncWishlist = useCallback(async () => {
    const list = await getWishlist();
    const map = {};
    list.forEach((item) => {
      if (item.type === "product") map[item.id] = item.wishlistItemId;
    });
    setWishlisted(map);
  }, []);

  useEffect(() => {
    syncWishlist();
    return onStorage(syncWishlist);
  }, [syncWishlist]);

  useEffect(() => {
    if (categoryParam) setSelectedCategory(categoryParam);
  }, [categoryParam]);

  // back to page 1 whenever the results change
  useEffect(() => {
    setPage(1);
  }, [
    searchQuery,
    selectedCategory,
    priceRange,
    verifiedOnly,
    selectedRating,
    sortBy,
  ]);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([loadProducts(), syncWishlist()]);
    setRefreshing(false);
  };

  const handleToggleWishlist = async (product) => {
    if (wishlisted[product.id]) {
      await removeFromWishlist(wishlisted[product.id]);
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

  /* ---------- filtering / sorting / paging ---------- */

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allProducts
      .filter((p) => {
        if (q && !p.name.toLowerCase().includes(q)) return false;
        if (
          selectedCategory !== "All Categories" &&
          p.category !== selectedCategory
        )
          return false;
        if (Number(p.price) > priceRange) return false;
        if (verifiedOnly && !p.verified) return false;
        if (selectedRating && Number(p.rating || 0) < selectedRating)
          return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "Price Low to High")
          return Number(a.price) - Number(b.price);
        if (sortBy === "Price High to Low")
          return Number(b.price) - Number(a.price);
        if (sortBy === "Newest")
          return (b.badge === "New" ? 1 : 0) - (a.badge === "New" ? 1 : 0);
        if (sortBy === "Popularity")
          return Number(b.reviews || 0) - Number(a.reviews || 0);
        return 0;
      });
  }, [
    allProducts,
    searchQuery,
    selectedCategory,
    priceRange,
    verifiedOnly,
    selectedRating,
    sortBy,
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredProducts.length / CARDS_PER_PAGE),
  );
  const paginated = filteredProducts.slice(
    (page - 1) * CARDS_PER_PAGE,
    page * CARDS_PER_PAGE,
  );

  const goToPage = (n) => {
    setPage(n);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  // show at most 5 page numbers around the current page
  const pageNumbers = useMemo(() => {
    const start = Math.max(1, Math.min(page - 2, totalPages - 4));
    const end = Math.min(totalPages, start + 4);
    const nums = [];
    for (let i = start; i <= end; i++) nums.push(i);
    return nums;
  }, [page, totalPages]);

  const handleClearAll = () => {
    setSelectedCategory("All Categories");
    setPriceRange(DEFAULT_PRICE);
    setVerifiedOnly(false);
    setSelectedRating(null);
    setPage(1);
  };

  const filterCount =
    (selectedCategory !== "All Categories" ? 1 : 0) +
    (priceRange !== DEFAULT_PRICE ? 1 : 0) +
    (verifiedOnly ? 1 : 0) +
    (selectedRating ? 1 : 0);

  const resultText =
    filteredProducts.length > 0
      ? `Showing ${(page - 1) * CARDS_PER_PAGE + 1} - ${Math.min(
          page * CARDS_PER_PAGE,
          filteredProducts.length,
        )} of ${filteredProducts.length} results`
      : "No results found";

  /* ---------- render ---------- */

  return (
    <Screen
      scrollRef={scrollRef}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={colors.green}
          colors={[colors.green]}
        />
      }
    >
      <View style={styles.header}>
        <Text style={styles.title}>Shop</Text>
        <Text style={styles.subtitle}>
          Discover unique local products from trusted businesses in your area.
        </Text>

        <View style={styles.controlRow}>
          <Pressable
            style={styles.filterBtn}
            onPress={() => setShowFilters(true)}
          >
            <Ionicons name="options-outline" size={17} color="#fff" />
            <Text style={styles.filterText}>Filters</Text>
            {filterCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{filterCount}</Text>
              </View>
            )}
          </Pressable>
          <Text style={styles.resultText} numberOfLines={1}>
            {resultText}
          </Text>
        </View>

        {(searchQuery || selectedCategory !== "All Categories") && (
          <View style={styles.activeRow}>
            {searchQuery ? (
              <Pressable
                style={styles.activeChip}
                onPress={() => router.setParams({ q: "" })}
              >
                <Text style={styles.activeChipText}>
                  Search: "{searchQuery}" ✕
                </Text>
              </Pressable>
            ) : null}
            {selectedCategory !== "All Categories" ? (
              <Pressable
                style={styles.activeChip}
                onPress={() => setSelectedCategory("All Categories")}
              >
                <Text style={styles.activeChipText}>{selectedCategory} ✕</Text>
              </Pressable>
            ) : null}
          </View>
        )}

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingTop: 12 }}
        >
          {SORTS.map((s) => (
            <Pressable
              key={s}
              onPress={() => setSortBy(s)}
              style={[styles.sortChip, sortBy === s && styles.sortActive]}
            >
              <Text
                style={[
                  styles.sortText,
                  sortBy === s && { color: "#fff", fontWeight: "600" },
                ]}
              >
                {s}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      <View style={styles.body}>
        {loading ? (
          <View style={styles.msg}>
            <ActivityIndicator color={colors.green} />
          </View>
        ) : paginated.length === 0 ? (
          <View style={styles.msg}>
            <Text style={styles.msgText}>No products match your filters.</Text>
            <Pressable style={styles.resetBtn} onPress={handleClearAll}>
              <Text style={styles.resetText}>Clear Filters</Text>
            </Pressable>
          </View>
        ) : (
          <View style={[styles.grid, { gap }]}>
            {paginated.map((product) => (
              <ShopProductCard
                key={product.id}
                product={product}
                width={cardWidth}
                wishlistItemId={wishlisted[product.id]}
                onToggleWishlist={handleToggleWishlist}
              />
            ))}
          </View>
        )}

        {totalPages > 1 && (
          <View style={styles.pagination}>
            <Pressable
              style={[styles.pageBtn, page === 1 && styles.pageDisabled]}
              disabled={page === 1}
              onPress={() => goToPage(page - 1)}
            >
              <Text style={styles.pageText}>‹ Prev</Text>
            </Pressable>
            {pageNumbers.map((n) => (
              <Pressable
                key={n}
                style={[styles.pageBtn, page === n && styles.pageActive]}
                onPress={() => goToPage(n)}
              >
                <Text
                  style={[styles.pageText, page === n && { color: "#fff" }]}
                >
                  {n}
                </Text>
              </Pressable>
            ))}
            <Pressable
              style={[
                styles.pageBtn,
                page === totalPages && styles.pageDisabled,
              ]}
              disabled={page === totalPages}
              onPress={() => goToPage(page + 1)}
            >
              <Text style={styles.pageText}>Next ›</Text>
            </Pressable>
          </View>
        )}
      </View>

      {/* side cards from the website, stacked below the grid */}
      <View style={styles.cards}>
        <View style={styles.mapCard}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>Explore on Map</Text>
            <Text style={styles.cardDesc}>
              See nearby fresh-delivery sellers around you.
            </Text>
          </View>
          <Pressable
            style={styles.mapBtn}
            onPress={() => router.push("/business")}
          >
            <Text style={styles.mapBtnText}>View Full Map →</Text>
          </Pressable>
        </View>

        <View style={styles.supportCard}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>Support Local</Text>
            <Text style={styles.cardDesc}>
              Every purchase you make helps local artisans and small businesses
              grow.
            </Text>
          </View>
          <Ionicons name="heart-outline" size={34} color="#2d6a4f" />
        </View>
      </View>

      <ShopFilterSheet
        visible={showFilters}
        onClose={() => setShowFilters(false)}
        categories={categories}
        selectedCategory={selectedCategory}
        setSelectedCategory={setSelectedCategory}
        priceRange={priceRange}
        setPriceRange={setPriceRange}
        verifiedOnly={verifiedOnly}
        setVerifiedOnly={setVerifiedOnly}
        selectedRating={selectedRating}
        setSelectedRating={setSelectedRating}
        onClearAll={handleClearAll}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: "#fff",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: { fontSize: 26, fontWeight: "800", color: "#1a1a1a" },
  subtitle: { fontSize: 13.5, color: "#666", marginTop: 4, lineHeight: 19 },
  controlRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 14,
  },
  filterBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 38,
    paddingHorizontal: 14,
    borderRadius: 19,
    backgroundColor: colors.green,
  },
  filterText: { color: "#fff", fontSize: 13.5, fontWeight: "600" },
  badge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: { color: colors.green, fontSize: 10.5, fontWeight: "800" },
  resultText: { flex: 1, fontSize: 12.5, color: "#777", textAlign: "right" },
  activeRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 },
  activeChip: {
    backgroundColor: colors.soft,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: colors.green,
  },
  activeChipText: { fontSize: 12.5, color: colors.green, fontWeight: "600" },
  sortChip: {
    paddingHorizontal: 14,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
  },
  sortActive: { backgroundColor: "#1a1a1a", borderColor: "#1a1a1a" },
  sortText: { fontSize: 13, color: "#444" },

  body: { padding: 14, backgroundColor: "#fff" },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  msg: { paddingVertical: 40, alignItems: "center", gap: 12 },
  msgText: { color: "#888", fontSize: 14 },
  resetBtn: {
    paddingHorizontal: 18,
    height: 38,
    borderRadius: 19,
    borderWidth: 1.5,
    borderColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  resetText: { color: colors.green, fontWeight: "600" },

  pagination: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 6,
    marginTop: 22,
    marginBottom: 6,
  },
  pageBtn: {
    minWidth: 38,
    height: 36,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
  },
  pageActive: { backgroundColor: colors.green, borderColor: colors.green },
  pageDisabled: { opacity: 0.4 },
  pageText: { fontSize: 13, color: "#333", fontWeight: "600" },

  cards: { padding: 14, gap: 12, backgroundColor: colors.page },
  mapCard: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: "#eee",
  },
  supportCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#f0f0ec",
    borderRadius: 14,
    padding: 16,
  },
  cardTitle: { fontSize: 16, fontWeight: "800", color: "#1a1a1a" },
  cardDesc: { fontSize: 12.5, color: "#666", marginTop: 4, lineHeight: 18 },
  mapBtn: {
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  mapBtnText: { color: "#fff", fontSize: 13.5, fontWeight: "700" },
});
