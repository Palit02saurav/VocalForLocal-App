import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  Image,
  TextInput,
  Pressable,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  useWindowDimensions,
} from "react-native";
import MapView, { Marker, Circle } from "react-native-maps";
import * as Location from "expo-location";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import api from "@/lib/api";
import { colors } from "@/lib/theme";
import { showToast } from "@/lib/toast";
import { haversineKm } from "@/lib/mapData";
import {
  addToCart,
  getCart,
  updateCartQuantity,
  removeFromCart,
} from "@/lib/cart";
import { onStorage } from "@/lib/events";
import Screen from "@/components/Screen";
import BusinessFilterSheet from "@/components/business/BusinessFilterSheet";
import BusinessCard from "@/components/business/BusinessCard";
import BusinessDetailsSheet from "@/components/business/BusinessDetailsSheet";

// Used when location permission is denied (same default as the website)
const DEFAULT_LOCATION = { lat: 22.480509, lng: 88.3730658 };

function mapProductToBusiness(p) {
  const owner = p.vendor || p.seller;
  let gallery = [];
  try {
    gallery = p.gallery_urls ? JSON.parse(p.gallery_urls) : [];
  } catch {
    gallery = [];
  }
  return {
    id: p.id,
    slug: `product-${p.id}`,
    name: p.name,
    listingType: "Products",
    category: p.category,
    type: p.delivery_type === "Fresh" ? "Fresh Delivery" : "Retail Shop",
    rating: null,
    reviews: 0,
    distance: null,
    address: owner?.location || owner?.address || "",
    img: p.image_url || "https://placehold.co/300x300/png?text=No+Image",
    images: [p.image_url, ...gallery].filter(Boolean),
    price: p.price,
    unit: p.unit || "",
    lat: owner?.latitude ? Number(owner.latitude) : null,
    lng: owner?.longitude ? Number(owner.longitude) : null,
    deliveryType: p.delivery_type,
    sku: p.sku,
    detailPath: `/shop/${p.sku}`,
    ownerName: owner?.store_name || owner?.full_name || "",
    ownerId: owner?.id ?? null,
  };
}

function BusinessDot({ count, active, onPress, coordinate }) {
  const [track, setTrack] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setTrack(false), 800);
    return () => clearTimeout(t);
  }, [count, active]);

  return (
    <Marker
      coordinate={coordinate}
      anchor={{ x: 0.5, y: 0.5 }}
      tracksViewChanges={track}
      onPress={onPress}
    >
      <View style={[styles.dot, active && styles.dotActive]}>
        {count > 1 ? <Text style={styles.dotText}>{count}</Text> : null}
      </View>
    </Marker>
  );
}

function SellerCard({ group, width, highlighted, onPress }) {
  const shown = group.items.slice(0, 4);
  const extra = group.items.length - shown.length;
  const n = group.items.length;

  return (
    <Pressable
      onPress={onPress}
      style={[styles.sellerCard, { width }, highlighted && styles.sellerCardOn]}
    >
      <View style={styles.sellerTop}>
        <View style={styles.sellerAvatar}>
          <Text style={styles.sellerAvatarText}>
            {group.name.charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.sellerName} numberOfLines={1}>
            {group.name}
          </Text>
          <Text style={styles.sellerMeta}>
            📍 {group.km.toFixed(1)} km away · {n} {n === 1 ? "item" : "items"}
          </Text>
        </View>
        <View style={styles.freshTag}>
          <Ionicons name="flash" size={11} color="#fff" />
          <Text style={styles.freshTagText}>Fresh</Text>
        </View>
      </View>

      <View style={styles.thumbRow}>
        {shown.map((b) => (
          <Image key={b.id} source={{ uri: b.img }} style={styles.thumb} />
        ))}
        {extra > 0 && (
          <View style={[styles.thumb, styles.thumbMore]}>
            <Text style={styles.thumbMoreText}>+{extra}</Text>
          </View>
        )}
        <View style={{ flex: 1 }} />
        <View style={styles.viewBtn}>
          <Text style={styles.viewBtnText}>View items</Text>
          <Ionicons name="chevron-forward" size={14} color={colors.green} />
        </View>
      </View>
    </Pressable>
  );
}

export default function LocalBusinesses() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const mapRef = useRef(null);

  const [viewMode, setViewMode] = useState("map");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [minRating, setMinRating] = useState(0);
  const [distanceKm, setDistanceKm] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  const [allBusinesses, setAllBusinesses] = useState([]);
  const [freshCategories, setFreshCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [userLocation, setUserLocation] = useState(null);
  const [locating, setLocating] = useState(false);

  const [cartMap, setCartMap] = useState({});
  const [activeKey, setActiveKey] = useState(null); // tapped location group
  const [detailsBiz, setDetailsBiz] = useState(null);
  const [focusKey, setFocusKey] = useState(null); // seller currently in view in the row
  const stripRef = useRef(null);
  const sellerW = Math.round(width * 0.8);

  const origin = userLocation || DEFAULT_LOCATION;

  /* ---------- data ---------- */

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get("/categories/public?type=fresh");
        const cats = res.data?.data?.categories || res.data?.categories || [];
        setFreshCategories(cats.map((c) => c.name));
      } catch (err) {
        console.log("Failed to load categories:", err.message);
      }
      try {
        const res = await api.get("/products/public");
        const products = res.data?.data?.products || res.data?.products || [];
        setAllBusinesses(
          products
            .filter((p) => p.delivery_type === "Fresh" && p.vendor)
            .map(mapProductToBusiness)
            .filter((b) => b.lat && b.lng),
        );
      } catch (err) {
        console.log("Failed to load public products:", err.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const refreshCart = useCallback(async () => {
    const items = await getCart();
    const map = {};
    items
      .filter((i) => (i.type || "product") === "product")
      .forEach((i) => {
        map[i.id] = { cartItemId: i.cartItemId, quantity: i.quantity };
      });
    setCartMap(map);
  }, []);

  useEffect(() => {
    refreshCart();
    return onStorage(refreshCart);
  }, [refreshCart]);

  /* ---------- location ---------- */

  const locate = useCallback(async () => {
    setLocating(true);
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== "granted") {
        showToast(
          "Location permission denied. Showing results near the default location.",
          "info",
        );
        return;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
    } catch {
      showToast("Could not get your location.", "error");
    } finally {
      setLocating(false);
    }
  }, []);

  useEffect(() => {
    locate();
  }, [locate]);

  /* ---------- filtering ---------- */

  const businessesWithDistance = useMemo(
    () =>
      allBusinesses.map((b) => {
        const km = haversineKm(origin, { lat: b.lat, lng: b.lng });
        return {
          ...b,
          distanceKmFromUser: km,
          distance: `${km.toFixed(1)} km`,
        };
      }),
    [allBusinesses, origin.lat, origin.lng],
  );

  const filteredBusinesses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return businessesWithDistance.filter((b) => {
      if (selectedCategory !== "All" && b.category !== selectedCategory)
        return false;
      if (minRating && b.rating && b.rating < minRating) return false;
      if (b.distanceKmFromUser > distanceKm) return false;
      if (
        q &&
        !`${b.name} ${b.category} ${b.ownerName || ""} ${b.address || ""}`
          .toLowerCase()
          .includes(q)
      )
        return false;
      return true;
    });
  }, [
    businessesWithDistance,
    selectedCategory,
    minRating,
    distanceKm,
    searchQuery,
  ]);

  // One entry per seller inside the circle. With a filter/search on, only
  // sellers that have a matching product are included.
  const groups = useMemo(() => {
    const map = new Map();
    filteredBusinesses.forEach((b) => {
      const key = `${b.ownerId ?? b.ownerName}|${b.lat.toFixed(5)},${b.lng.toFixed(5)}`;
      if (!map.has(key))
        map.set(key, {
          key,
          name: b.ownerName || "Local Seller",
          lat: b.lat,
          lng: b.lng,
          km: b.distanceKmFromUser,
          items: [],
        });
      map.get(key).items.push(b);
    });
    return [...map.values()].sort((a, b) => a.km - b.km);
  }, [filteredBusinesses]);

  const activeGroup = groups.find((g) => g.key === activeKey) || null;
  const filterLabel =
    selectedCategory !== "All" ? selectedCategory : searchQuery.trim();

  // when the list of sellers changes, go back to the first (nearest) one
  useEffect(() => {
    setFocusKey(groups[0]?.key ?? null);
    stripRef.current?.scrollTo({ x: 0, animated: false });
  }, [groups]);

  /* ---------- map movement ---------- */

  useEffect(() => {
    if (viewMode !== "map") return;
    const d = (distanceKm * 2.6) / 111;
    mapRef.current?.animateToRegion(
      {
        latitude: origin.lat,
        longitude: origin.lng,
        latitudeDelta: d,
        longitudeDelta: d,
      },
      500,
    );
  }, [viewMode, origin.lat, origin.lng, distanceKm]);

  const handleSearchSubmit = () => {
    if (!searchQuery.trim() || !groups.length) return;
    const g = groups[0];
    setActiveKey(g.key);
    mapRef.current?.animateToRegion(
      {
        latitude: g.lat,
        longitude: g.lng,
        latitudeDelta: 0.02,
        longitudeDelta: 0.02,
      },
      500,
    );
  };

  /* ---------- cart actions ---------- */

  const handleAdd = async (biz) => {
    const r = await addToCart({ productId: biz.id, type: "product" }, 1);
    if (r.requiresLogin) router.push("/login");
    else if (!r.success)
      showToast(r.message || "Could not add to cart.", "error");
  };
  const handleInc = (biz, entry) =>
    updateCartQuantity(entry.cartItemId, entry.quantity + 1);
  const handleDec = (biz, entry) =>
    entry.quantity <= 1
      ? removeFromCart(entry.cartItemId)
      : updateCartQuantity(entry.cartItemId, entry.quantity - 1);
  const handleRemove = (biz, entry) => removeFromCart(entry.cartItemId);

  const clearFilters = () => {
    setSelectedCategory("All");
    setMinRating(0);
    setDistanceKm(1);
  };

  const filterCount =
    (selectedCategory !== "All" ? 1 : 0) +
    (minRating ? 1 : 0) +
    (distanceKm !== 1 ? 1 : 0);

  /* ---------- render ---------- */

  const header = (
    <View style={styles.header}>
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={17} color={colors.green} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search local sellers..."
            placeholderTextColor="#999"
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={handleSearchSubmit}
            returnKeyType="search"
          />
          {searchQuery.length > 0 && (
            <Pressable onPress={() => setSearchQuery("")} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color="#aaa" />
            </Pressable>
          )}
        </View>
        <Pressable
          style={styles.locateBtn}
          onPress={locate}
          disabled={locating}
        >
          {locating ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Ionicons name="locate" size={19} color="#fff" />
          )}
        </Pressable>
      </View>

      <View style={styles.toolRow}>
        <View style={styles.toggle}>
          {[
            { id: "map", label: "Map View", icon: "map-outline" },
            { id: "list", label: "List View", icon: "list-outline" },
          ].map((v) => (
            <Pressable
              key={v.id}
              style={[
                styles.toggleBtn,
                viewMode === v.id && styles.toggleActive,
              ]}
              onPress={() => {
                setViewMode(v.id);
                setActiveKey(null);
              }}
            >
              <Ionicons
                name={v.icon}
                size={15}
                color={viewMode === v.id ? "#fff" : "#444"}
              />
              <Text
                style={[
                  styles.toggleText,
                  viewMode === v.id && { color: "#fff" },
                ]}
              >
                {v.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <Pressable
          style={styles.filterBtn}
          onPress={() => setShowFilters(true)}
        >
          <Ionicons name="options-outline" size={17} color={colors.green} />
          <Text style={styles.filterText}>Filters</Text>
          {filterCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{filterCount}</Text>
            </View>
          )}
        </Pressable>
      </View>
    </View>
  );

  const sheets = (
    <>
      <BusinessFilterSheet
        visible={showFilters}
        onClose={() => setShowFilters(false)}
        categories={freshCategories}
        selectedCategory={selectedCategory}
        setSelectedCategory={setSelectedCategory}
        minRating={minRating}
        setMinRating={setMinRating}
        distanceKm={distanceKm}
        setDistanceKm={setDistanceKm}
        onReset={clearFilters}
      />
      {detailsBiz && (
        <BusinessDetailsSheet
          key={detailsBiz.id}
          biz={detailsBiz}
          cartEntry={cartMap[detailsBiz.id]}
          onClose={() => setDetailsBiz(null)}
        />
      )}
    </>
  );

  if (viewMode === "map") {
    const d = (distanceKm * 2.6) / 111;
    return (
      <View style={{ flex: 1, backgroundColor: "#fff" }}>
        {header}
        <View style={{ flex: 1 }}>
          <MapView
            ref={mapRef}
            style={StyleSheet.absoluteFill}
            initialRegion={{
              latitude: origin.lat,
              longitude: origin.lng,
              latitudeDelta: d,
              longitudeDelta: d,
            }}
            toolbarEnabled={false}
            showsCompass={false}
            onPress={() => setActiveKey(null)}
          >
            <Circle
              center={{ latitude: origin.lat, longitude: origin.lng }}
              radius={distanceKm * 1000}
              fillColor="rgba(234,67,53,0.06)"
              strokeColor="rgba(234,67,53,0.8)"
              strokeWidth={2}
            />
            {userLocation && (
              <Marker
                coordinate={{
                  latitude: userLocation.lat,
                  longitude: userLocation.lng,
                }}
                anchor={{ x: 0.5, y: 0.5 }}
                tracksViewChanges={false}
                zIndex={10}
              >
                <View style={styles.userDot} />
              </Marker>
            )}
            {groups.map((g) => (
              <BusinessDot
                key={g.key}
                coordinate={{ latitude: g.lat, longitude: g.lng }}
                count={g.items.length}
                active={g.key === (activeKey ?? focusKey)}
                onPress={() => setActiveKey(g.key)}
              />
            ))}
          </MapView>

          {loading && (
            <View style={styles.loadingPill}>
              <ActivityIndicator size="small" color={colors.green} />
              <Text style={styles.loadingText}>Loading…</Text>
            </View>
          )}

          {!loading && groups.length === 0 && (
            <View style={styles.loadingPill}>
              <Text style={styles.loadingText}>
                {filterLabel
                  ? `No sellers of ${filterLabel} within ${distanceKm} km`
                  : `No fresh-delivery sellers within ${distanceKm} km`}
              </Text>
            </View>
          )}

          {!loading && groups.length > 0 && !activeGroup && (
            <View style={styles.loadingPill}>
              <Ionicons name="flash" size={13} color={colors.green} />
              <Text style={styles.loadingText}>
                {groups.length} {groups.length === 1 ? "seller" : "sellers"}
                {filterLabel ? ` selling ${filterLabel}` : ""} within{" "}
                {distanceKm} km
              </Text>
            </View>
          )}

          {activeGroup && (
            <View style={[styles.cardWrap, { bottom: 12 }]}>
              <Pressable
                style={styles.backChip}
                onPress={() => setActiveKey(null)}
              >
                <Ionicons name="chevron-back" size={14} color="#fff" />
                <Text style={styles.backChipText}>All sellers</Text>
              </Pressable>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                snapToInterval={width - 24 + 10}
                decelerationRate="fast"
                contentContainerStyle={{ paddingHorizontal: 12, gap: 10 }}
              >
                {activeGroup.items.map((biz) => (
                  <BusinessCard
                    key={biz.id}
                    biz={biz}
                    width={width - 24}
                    cartEntry={cartMap[biz.id]}
                    onAdd={handleAdd}
                    onInc={handleInc}
                    onDec={handleDec}
                    onRemove={handleRemove}
                    onDetails={setDetailsBiz}
                  />
                ))}
              </ScrollView>
              {activeGroup.items.length > 1 && (
                <Text style={styles.swipeHint}>
                  {activeGroup.items.length} items here — swipe to see more
                </Text>
              )}
            </View>
          )}

          {!activeGroup && groups.length > 0 && (
            <View style={[styles.cardWrap, { bottom: 12 }]}>
              <ScrollView
                ref={stripRef}
                horizontal
                showsHorizontalScrollIndicator={false}
                snapToInterval={sellerW + 10}
                decelerationRate="fast"
                contentContainerStyle={{ paddingHorizontal: 12, gap: 10 }}
                onMomentumScrollEnd={(e) => {
                  const i = Math.round(
                    e.nativeEvent.contentOffset.x / (sellerW + 10),
                  );
                  if (groups[i]) setFocusKey(groups[i].key);
                }}
              >
                {groups.map((g) => (
                  <SellerCard
                    key={g.key}
                    group={g}
                    width={sellerW}
                    highlighted={g.key === focusKey}
                    onPress={() => setActiveKey(g.key)}
                  />
                ))}
              </ScrollView>
            </View>
          )}
        </View>
        {sheets}
      </View>
    );
  }

  // list view
  return (
    <View style={{ flex: 1 }}>
      {header}
      <Screen>
        <View style={styles.list}>
          {loading ? (
            <View style={styles.listMsg}>
              <ActivityIndicator color={colors.green} />
            </View>
          ) : filteredBusinesses.length === 0 ? (
            <View style={styles.listMsg}>
              <Text style={styles.listMsgText}>
                No fresh-delivery sellers within {distanceKm} km
              </Text>
            </View>
          ) : (
            filteredBusinesses.map((biz) => (
              <Pressable
                key={biz.slug}
                style={styles.row}
                onPress={() => router.push(biz.detailPath)}
              >
                <Image source={{ uri: biz.img }} style={styles.rowImg} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.rowName} numberOfLines={1}>
                    {biz.name}
                  </Text>
                  <Text style={styles.rowCat}>{biz.category}</Text>
                  <Text style={styles.rowMeta}>
                    ⭐ {biz.rating ?? "—"} ({biz.reviews}) · 📍 {biz.distance}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#bbb" />
              </Pressable>
            ))
          )}

          <View style={styles.support}>
            <View style={{ flex: 1 }}>
              <Text style={styles.supportTitle}>
                Support Local, Grow Together
              </Text>
              <Text style={styles.supportDesc}>
                Every visit and purchase helps small local businesses thrive in
                your community.
              </Text>
            </View>
            <Ionicons name="heart-outline" size={34} color="#2d6a4f" />
          </View>
        </View>
      </Screen>
      {sheets}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: "#fff",
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 10,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  searchRow: { flexDirection: "row", gap: 8 },
  searchBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 44,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: colors.soft,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
    paddingVertical: 0,
  },
  locateBtn: {
    width: 46,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  toolRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  toggle: {
    flexDirection: "row",
    backgroundColor: colors.soft,
    borderRadius: 20,
    padding: 3,
  },
  toggleBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    height: 32,
    borderRadius: 16,
  },
  toggleActive: { backgroundColor: colors.green },
  toggleText: { fontSize: 13, fontWeight: "600", color: "#444" },
  filterBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "#fff",
  },
  filterText: { fontSize: 13, fontWeight: "600", color: colors.green },
  badge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: { color: "#fff", fontSize: 10.5, fontWeight: "700" },

  dot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#4a90d9",
    borderWidth: 2,
    borderColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  dotActive: { backgroundColor: colors.green, transform: [{ scale: 1.2 }] },
  dotText: { color: "#fff", fontSize: 10, fontWeight: "800" },
  userDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "#ea4335",
    borderWidth: 3,
    borderColor: "#fff",
  },

  loadingPill: {
    position: "absolute",
    top: 12,
    alignSelf: "center",
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    backgroundColor: "#fff",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    elevation: 4,
  },
  loadingText: { fontSize: 12.5, color: "#555" },

  cardWrap: { position: "absolute", left: 0, right: 0 },
  backChip: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 2,
    marginLeft: 12,
    marginBottom: 8,
    paddingLeft: 6,
    paddingRight: 12,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.green,
    elevation: 4,
  },
  backChipText: { color: "#fff", fontSize: 12.5, fontWeight: "700" },

  sellerCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 12,
    gap: 10,
    borderWidth: 1.5,
    borderColor: "transparent",
    elevation: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
  },
  sellerCardOn: { borderColor: colors.green },
  sellerTop: { flexDirection: "row", alignItems: "center", gap: 10 },
  sellerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.soft,
    alignItems: "center",
    justifyContent: "center",
  },
  sellerAvatarText: { color: colors.green, fontWeight: "800", fontSize: 17 },
  sellerName: { fontSize: 14.5, fontWeight: "700", color: colors.text },
  sellerMeta: { fontSize: 12, color: "#777", marginTop: 1 },
  freshTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: colors.green,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  freshTagText: { color: "#fff", fontSize: 10.5, fontWeight: "700" },
  thumbRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  thumb: { width: 40, height: 40, borderRadius: 8, backgroundColor: "#f1f1f1" },
  thumbMore: { alignItems: "center", justifyContent: "center" },
  thumbMoreText: { fontSize: 12, fontWeight: "700", color: "#555" },
  viewBtn: { flexDirection: "row", alignItems: "center" },
  viewBtnText: { fontSize: 12.5, fontWeight: "700", color: colors.green },
  swipeHint: {
    textAlign: "center",
    marginTop: 6,
    fontSize: 11.5,
    color: "#fff",
    backgroundColor: "rgba(0,0,0,0.5)",
    alignSelf: "center",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
    overflow: "hidden",
  },

  list: { padding: 14, gap: 10, backgroundColor: "#fff" },
  listMsg: { paddingVertical: 30, alignItems: "center" },
  listMsgText: { color: "#888", fontSize: 14 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: "#eee",
    borderRadius: 12,
    backgroundColor: "#fff",
  },
  rowImg: {
    width: 64,
    height: 64,
    borderRadius: 10,
    backgroundColor: "#f3f3f3",
  },
  rowName: { fontSize: 14.5, fontWeight: "700", color: "#1a1a1a" },
  rowCat: { fontSize: 12.5, color: "#666" },
  rowMeta: { fontSize: 12, color: "#888" },
  support: {
    marginTop: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
    borderRadius: 14,
    backgroundColor: "#f0f0ec",
  },
  supportTitle: { fontSize: 15, fontWeight: "800", color: "#1a1a1a" },
  supportDesc: { fontSize: 12.5, color: "#666", marginTop: 4, lineHeight: 18 },
});
