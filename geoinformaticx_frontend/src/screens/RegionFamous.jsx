import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  Image,
  TextInput,
  Pressable,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
} from "react-native";
import MapView, { Marker, Polyline, Circle } from "react-native-maps";
import * as Location from "expo-location";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import api from "@/lib/api";
import { colors } from "@/lib/theme";
import { showToast } from "@/lib/toast";
import {
  districts,
  INITIAL_REGION,
  SELLER_LEVEL_DELTA,
  resolveDistrict,
  districtForSeller,
} from "@/lib/mapData";
import FilterSheet from "@/components/map/FilterSheet";
import SellerSheet from "@/components/map/SellerSheet";
import DistrictSellersSheet from "@/components/map/DistrictSellersSheet";

const GUIDE_KEY = "geoinformaticx_map_guide_seen";
const PLACEHOLDER = "https://placehold.co/300x300/png?text=No+Image";

function DistrictMarker({ d, onPress }) {
  const [track, setTrack] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setTrack(false), 1200);
    return () => clearTimeout(t);
  }, []);

  return (
    <Marker
      coordinate={{ latitude: d.center.lat, longitude: d.center.lng }}
      tracksViewChanges={track}
      anchor={{ x: 0.5, y: 0.5 }}
      onPress={() => onPress(d)}
    >
      <View style={[styles.pin, { backgroundColor: d.color }]}>
        {d.image ? (
          <Image
            source={{ uri: d.image }}
            style={styles.pinImg}
            onLoad={() => setTrack(false)}
          />
        ) : (
          <Text style={styles.pinEmoji}>{d.emoji}</Text>
        )}
      </View>
    </Marker>
  );
}

export default function RegionFamous() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const mapRef = useRef(null);

  const [type, setType] = useState("Products");
  const [category, setCategory] = useState("All Categories");
  const [rating, setRating] = useState(0);
  const [regionalOnly, setRegionalOnly] = useState(false);
  const [searchText, setSearchText] = useState("");

  const [liveListings, setLiveListings] = useState([]);
  const [sellers, setSellers] = useState([]);
  const [serviceCategories, setServiceCategories] = useState([]);
  const [productCategories, setProductCategories] = useState([]);
  const [districtImages, setDistrictImages] = useState({});
  const [borderLines, setBorderLines] = useState([]);
  const [loading, setLoading] = useState(true);

  const [region, setRegion] = useState(INITIAL_REGION);
  const [showFilters, setShowFilters] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [activeDistrict, setActiveDistrict] = useState(null); // tapped marker
  const [previewSellerId, setPreviewSellerId] = useState(null);
  const [selectedSellerId, setSelectedSellerId] = useState(null);
  const [selectedDistrict, setSelectedDistrict] = useState(null);

  const [userLoc, setUserLoc] = useState(null);
  const [locating, setLocating] = useState(false);

  /* ---------- load data ---------- */

  useEffect(() => {
    const get = async (path, params) => {
      try {
        const res = await api.get(
          params ? `${path}?${new URLSearchParams(params).toString()}` : path,
        );
        return res.data?.data || {};
      } catch (err) {
        console.log("Failed to load", path, err.message);
        return {};
      }
    };

    const loadAll = async () => {
      const [svcCat, prodCat, sel, prods, svcs, imgs, states] =
        await Promise.all([
          get("/categories/public", { type: "service" }),
          get("/categories/public", { type: "product" }),
          get("/sellers/public"),
          get("/products/public"),
          get("/services/public"),
          get("/geo/district-images"),
          get("/geo/states", { geometry: 1 }),
        ]);

      setServiceCategories((svcCat.categories || []).map((c) => c.name));
      setProductCategories((prodCat.categories || []).map((c) => c.name));
      setSellers(sel.sellers || []);

      const toListing = (item, itemType) => {
        const lat = item.seller?.latitude;
        const lng = item.seller?.longitude;
        if (lat == null || lng == null) return null;
        const district = resolveDistrict(item.seller?.location);
        return {
          id: item.id,
          sku: item.sku,
          price: Number(item.price || 0),
          type: itemType,
          category: item.category,
          name: item.name,
          sellerId: item.seller?.id,
          seller: item.seller?.store_name || item.seller?.full_name || "Seller",
          sellerLocation: item.seller?.location || "",
          rating: item.avg_rating ?? 0,
          lat: Number(lat),
          lng: Number(lng),
          district: district?.name || null,
          img: item.image_url || PLACEHOLDER,
          regional: item.product_type === "Regional Famous",
        };
      };
      setLiveListings([
        ...(prods.products || [])
          .map((p) => toListing(p, "Products"))
          .filter(Boolean),
        ...(svcs.services || [])
          .map((s) => toListing(s, "Services"))
          .filter(Boolean),
      ]);

      // uploaded district icons (West Bengal only)
      const imgMap = {};
      (imgs.images || []).forEach((u) => {
        if (u.state_name === "West Bengal" && u.image_url)
          imgMap[u.district_name] = u.image_url;
      });
      setDistrictImages(imgMap);

      // West Bengal state border
      const wb = (states.states || []).find((s) => s.name === "West Bengal");
      const g = wb?.geometry;
      if (g?.coordinates?.length) {
        const polys = g.type === "Polygon" ? [g.coordinates] : g.coordinates;
        const lines = [];
        polys.forEach((poly) =>
          poly.forEach((ring) =>
            lines.push(
              ring.map(([lng, lat]) => ({ latitude: lat, longitude: lng })),
            ),
          ),
        );
        setBorderLines(lines);
      }
      setLoading(false);
    };

    loadAll();
  }, []);

  useEffect(() => {
    AsyncStorage.getItem(GUIDE_KEY)
      .then((v) => {
        if (!v) setShowGuide(true);
      })
      .catch(() => {});
  }, []);

  const dismissGuide = () => {
    setShowGuide(false);
    AsyncStorage.setItem(GUIDE_KEY, "1").catch(() => {});
  };

  /* ---------- derived data ---------- */

  const categoryOptions = [
    "All Categories",
    ...(type === "Services" ? serviceCategories : productCategories),
  ];

  const filteredListings = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return liveListings.filter((l) => {
      if (l.type !== type) return false;
      if (regionalOnly && !l.regional) return false;
      if (category !== "All Categories" && l.category !== category)
        return false;
      if (l.rating < rating) return false;
      if (
        q &&
        ![l.name, l.seller, l.category, l.sellerLocation, l.district].some(
          (v) => (v || "").toLowerCase().includes(q),
        )
      )
        return false;
      return true;
    });
  }, [liveListings, type, regionalOnly, category, rating, searchText]);

  const sellersByDistrict = useMemo(() => {
    const grouped = {};
    sellers.forEach((s) => {
      const name = districtForSeller(s);
      if (!name) return;
      (grouped[name] = grouped[name] || []).push(s);
    });
    return grouped;
  }, [sellers]);

  const regionalByDistrict = useMemo(() => {
    const grouped = {};
    liveListings.forEach((l) => {
      if (l.type !== type || !l.regional || !l.district) return;
      (grouped[l.district] = grouped[l.district] || []).push(l);
    });
    return grouped;
  }, [liveListings, type]);

  const sellersById = useMemo(() => {
    const grouped = {};
    sellers.forEach((s) => {
      grouped[s.id] = {
        id: s.id,
        name: s.store_name || s.full_name || "Seller",
        location: s.location || "",
        phone: s.phone || null,
        lat: Number(s.latitude),
        lng: Number(s.longitude),
        img: null,
        regionalProducts: [],
        otherProducts: [],
      };
    });
    liveListings.forEach((l) => {
      if (!l.sellerId) return;
      if (!grouped[l.sellerId]) {
        grouped[l.sellerId] = {
          id: l.sellerId,
          name: l.seller,
          location: l.sellerLocation,
          phone: null,
          lat: l.lat,
          lng: l.lng,
          img: null,
          regionalProducts: [],
          otherProducts: [],
        };
      }
      if (!grouped[l.sellerId].img) grouped[l.sellerId].img = l.img;
      if (l.regional) grouped[l.sellerId].regionalProducts.push(l);
      else grouped[l.sellerId].otherProducts.push(l);
    });
    return grouped;
  }, [liveListings, sellers]);

  // one pin per seller from the filtered listings
  const sellerPins = useMemo(() => {
    const seen = new Map();
    const services = new Map();
    filteredListings.forEach((item) => {
      if (!item.sellerId) return;
      if (item.type === "Services" && item.sku) {
        if (!services.has(item.sellerId)) services.set(item.sellerId, []);
        services.get(item.sellerId).push(item);
      }
      if (!seen.has(item.sellerId)) seen.set(item.sellerId, item);
    });
    return [...seen.values()].map((item) => ({
      item,
      services: (services.get(item.sellerId) || []).slice(0, 3),
    }));
  }, [filteredListings]);

  const level =
    region.longitudeDelta < SELLER_LEVEL_DELTA ? "seller" : "district";

  const visibleSellerPins = useMemo(() => {
    const latMin = region.latitude - region.latitudeDelta / 2;
    const latMax = region.latitude + region.latitudeDelta / 2;
    const lngMin = region.longitude - region.longitudeDelta / 2;
    const lngMax = region.longitude + region.longitudeDelta / 2;
    return sellerPins.filter(
      ({ item }) =>
        item.lat >= latMin &&
        item.lat <= latMax &&
        item.lng >= lngMin &&
        item.lng <= lngMax,
    );
  }, [sellerPins, region]);

  const districtList = useMemo(
    () =>
      districts.map((d) => ({ ...d, image: districtImages[d.name] || null })),
    [districtImages],
  );

  const previewPin = previewSellerId
    ? sellerPins.find((p) => p.item.sellerId === previewSellerId)
    : null;

  /* ---------- actions ---------- */

  const zoomBy = (factor) => {
    mapRef.current?.animateToRegion(
      {
        latitude: region.latitude,
        longitude: region.longitude,
        latitudeDelta: region.latitudeDelta * factor,
        longitudeDelta: region.longitudeDelta * factor,
      },
      250,
    );
  };

  const zoomToDistrict = (d) => {
    setActiveDistrict(null);
    mapRef.current?.animateToRegion(
      {
        latitude: d.center.lat,
        longitude: d.center.lng,
        latitudeDelta: 0.5,
        longitudeDelta: 0.5,
      },
      500,
    );
  };

  const locateMe = async () => {
    setLocating(true);
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== "granted") {
        showToast(
          "Location permission denied. Allow it in your phone settings.",
          "error",
        );
        return;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      const p = {
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
        accuracy: pos.coords.accuracy || 50,
      };
      setUserLoc(p);
      mapRef.current?.animateToRegion(
        {
          latitude: p.latitude,
          longitude: p.longitude,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        },
        600,
      );
    } catch {
      showToast("Could not get your location. Please try again.", "error");
    } finally {
      setLocating(false);
    }
  };

  const handleSearch = () => {
    if (!searchText.trim() || !filteredListings.length) return;
    mapRef.current?.fitToCoordinates(
      filteredListings.map((l) => ({ latitude: l.lat, longitude: l.lng })),
      {
        edgePadding: { top: 180, right: 60, bottom: 120, left: 60 },
        animated: true,
      },
    );
  };

  const resetAll = () => {
    setType("Products");
    setCategory("All Categories");
    setRating(0);
    setRegionalOnly(false);
    setSearchText("");
  };

  const changeType = (t) => {
    setType(t);
    setCategory("All Categories");
    if (t === "Services") setRegionalOnly(false);
    setActiveDistrict(null);
    setPreviewSellerId(null);
  };

  const activeFilterCount =
    (category !== "All Categories" ? 1 : 0) +
    (rating > 0 ? 1 : 0) +
    (regionalOnly ? 1 : 0);

  /* ---------- render ---------- */

  const activeDistrictItems = activeDistrict
    ? regionalByDistrict[activeDistrict.name] || []
    : [];
  const activeDistrictCount = activeDistrict
    ? (sellersByDistrict[activeDistrict.name] || []).length
    : 0;

  return (
    <View style={{ flex: 1, backgroundColor: "#e8efe9" }}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={INITIAL_REGION}
        onRegionChangeComplete={setRegion}
        minZoomLevel={6}
        toolbarEnabled={false}
        showsCompass={false}
        onPress={(e) => {
          // Android also sends the map press after a marker press, so ignore it
          if (e?.nativeEvent?.action === "marker-press") return;
          setPreviewSellerId(null);
          setActiveDistrict(null);
        }}
      >
        {borderLines.map((coords, i) => (
          <Polyline
            key={`b-${i}`}
            coordinates={coords}
            strokeColor="#000"
            strokeWidth={2.5}
          />
        ))}

        {level === "district"
          ? districtList.map((d) => (
              <DistrictMarker
                key={d.name}
                d={d}
                onPress={(x) => {
                  setPreviewSellerId(null);
                  setActiveDistrict(x);
                }}
              />
            ))
          : visibleSellerPins.map(({ item }) => (
              <Marker
                key={`s-${item.sellerId}`}
                coordinate={{ latitude: item.lat, longitude: item.lng }}
                onPress={(e) => {
                  e.stopPropagation?.();
                  setActiveDistrict(null);
                  setPreviewSellerId(item.sellerId);
                }}
              />
            ))}

        {userLoc && (
          <>
            <Circle
              center={userLoc}
              radius={userLoc.accuracy}
              strokeColor="rgba(66,133,244,0.4)"
              fillColor="rgba(66,133,244,0.12)"
            />
            <Marker
              coordinate={userLoc}
              anchor={{ x: 0.5, y: 0.5 }}
              tracksViewChanges={false}
            >
              <View style={styles.userDot} />
            </Marker>
          </>
        )}
      </MapView>

      {/* search + type toggle */}
      <View style={styles.topArea} pointerEvents="box-none">
        <View style={styles.searchBar}>
          <Ionicons name="search" size={19} color="#555" />
          <TextInput
            style={styles.searchInput}
            value={searchText}
            onChangeText={setSearchText}
            onSubmitEditing={handleSearch}
            placeholder="Search products, services or location..."
            placeholderTextColor="#999"
            returnKeyType="search"
          />
          {searchText.length > 0 && (
            <Pressable onPress={() => setSearchText("")} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color="#aaa" />
            </Pressable>
          )}
        </View>

        <View style={styles.toolRow}>
          <View style={styles.toggle}>
            {["Products", "Services"].map((t) => (
              <Pressable
                key={t}
                style={[styles.toggleBtn, type === t && styles.toggleActive]}
                onPress={() => changeType(t)}
              >
                <Ionicons
                  name={
                    t === "Products"
                      ? "bag-handle-outline"
                      : "construct-outline"
                  }
                  size={15}
                  color={type === t ? "#fff" : "#444"}
                />
                <Text
                  style={[styles.toggleText, type === t && { color: "#fff" }]}
                >
                  {t}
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
            {activeFilterCount > 0 && (
              <View style={styles.filterBadge}>
                <Text style={styles.filterBadgeText}>{activeFilterCount}</Text>
              </View>
            )}
          </Pressable>
        </View>
      </View>

      {/* zoom + locate buttons */}
      <View style={[styles.ctrls, { bottom: insets.bottom + 24 }]}>
        <View style={styles.ctrlCard}>
          <Pressable style={styles.ctrlBtn} onPress={() => zoomBy(0.5)}>
            <Ionicons name="add" size={22} color="#333" />
          </Pressable>
          <View style={styles.ctrlDivider} />
          <Pressable style={styles.ctrlBtn} onPress={() => zoomBy(2)}>
            <Ionicons name="remove" size={22} color="#333" />
          </Pressable>
        </View>
        <View style={styles.ctrlCard}>
          <Pressable
            style={styles.ctrlBtn}
            onPress={locateMe}
            disabled={locating}
          >
            {locating ? (
              <ActivityIndicator size="small" color={colors.green} />
            ) : (
              <Ionicons name="locate" size={22} color={colors.green} />
            )}
          </Pressable>
        </View>
      </View>

      {loading && (
        <View style={styles.loadingPill}>
          <ActivityIndicator size="small" color={colors.green} />
          <Text style={styles.loadingText}>Loading map data…</Text>
        </View>
      )}

      {/* district card */}
      {activeDistrict && (
        <View style={[styles.card, { bottom: insets.bottom + 16 }]}>
          <Pressable
            style={styles.cardClose}
            onPress={() => setActiveDistrict(null)}
            hitSlop={10}
          >
            <Text style={styles.cardCloseText}>✕</Text>
          </Pressable>
          <Text style={styles.cardTitle}>{activeDistrict.name}</Text>
          <Text style={styles.cardSub}>
            Famous for: {activeDistrict.specialty}
          </Text>

          {activeDistrictCount > 0 ? (
            <Pressable onPress={() => setSelectedDistrict(activeDistrict.name)}>
              <Text style={styles.cardLink}>
                {activeDistrictCount} seller
                {activeDistrictCount === 1 ? "" : "s"} in this district
              </Text>
            </Pressable>
          ) : (
            <Text style={styles.cardMuted}>No sellers here yet</Text>
          )}

          {activeDistrictItems.length > 0 && (
            <ScrollView style={{ maxHeight: 110, marginTop: 6 }}>
              {activeDistrictItems.map((it) => (
                <View key={`${it.type}-${it.id}`} style={styles.itemRow}>
                  <Text style={styles.itemName}>{it.name}</Text>
                  <Text style={styles.itemBy}>By {it.seller}</Text>
                </View>
              ))}
            </ScrollView>
          )}

          <Pressable
            style={styles.cardBtn}
            onPress={() => zoomToDistrict(activeDistrict)}
          >
            <Ionicons name="expand-outline" size={15} color="#fff" />
            <Text style={styles.cardBtnText}>Zoom in</Text>
          </Pressable>
        </View>
      )}

      {/* seller card */}
      {previewPin && (
        <View style={[styles.card, { bottom: insets.bottom + 16 }]}>
          <Pressable
            style={styles.cardClose}
            onPress={() => setPreviewSellerId(null)}
            hitSlop={10}
          >
            <Text style={styles.cardCloseText}>✕</Text>
          </Pressable>
          <View style={{ flexDirection: "row", gap: 12 }}>
            <Image
              source={{ uri: previewPin.item.img }}
              style={styles.sellerImg}
            />
            <View style={{ flex: 1, justifyContent: "center" }}>
              <Text style={styles.cardTitle} numberOfLines={1}>
                {previewPin.item.seller}
              </Text>
              <Text style={styles.cardSub} numberOfLines={2}>
                {previewPin.item.sellerLocation || "Location not set"}
              </Text>
            </View>
          </View>

          {previewPin.services.map((svc, i) => (
            <Pressable
              key={svc.id}
              style={styles.cardBtnOutline}
              onPress={() =>
                router.push(`/services/${encodeURIComponent(svc.sku)}`)
              }
            >
              <Text style={styles.cardBtnOutlineText} numberOfLines={1}>
                {previewPin.services.length > 1
                  ? `View Detail – ${svc.name}`
                  : "View Detail"}
              </Text>
            </Pressable>
          ))}

          <Pressable
            style={styles.cardBtn}
            onPress={() => setSelectedSellerId(previewPin.item.sellerId)}
          >
            <Text style={styles.cardBtnText}>View Store</Text>
          </Pressable>
        </View>
      )}

      {/* first-visit guide */}
      {showGuide && (
        <View style={styles.guideOverlay}>
          <View style={styles.guideCard}>
            <Text style={styles.guideTitle}>New here? Quick guide 👋</Text>
            <Text style={styles.guideItem}>
              🏷️ The colored icons mark a district with a Regional Famous
              product. Tap one for details, then Zoom in.
            </Text>
            <Text style={styles.guideItem}>
              📍 Once zoomed in, each pin is a real nearby seller. Tap it to
              preview.
            </Text>
            <Text style={styles.guideItem}>
              🎚️ Use Filters to switch category, rating and Regional Famous.
            </Text>
            <Pressable style={styles.cardBtn} onPress={dismissGuide}>
              <Text style={styles.cardBtnText}>Got it</Text>
            </Pressable>
          </View>
        </View>
      )}

      <FilterSheet
        visible={showFilters}
        onClose={() => setShowFilters(false)}
        type={type}
        categoryOptions={categoryOptions}
        category={category}
        setCategory={setCategory}
        rating={rating}
        setRating={setRating}
        regionalOnly={regionalOnly}
        setRegionalOnly={setRegionalOnly}
        onReset={resetAll}
      />

      {selectedSellerId && sellersById[selectedSellerId] && (
        <SellerSheet
          seller={sellersById[selectedSellerId]}
          regionalOnly={regionalOnly}
          onClose={() => setSelectedSellerId(null)}
        />
      )}

      {selectedDistrict && (
        <DistrictSellersSheet
          districtName={selectedDistrict}
          sellers={sellersByDistrict[selectedDistrict] || []}
          onViewStore={(id) => {
            setSelectedDistrict(null);
            setSelectedSellerId(id);
          }}
          onClose={() => setSelectedDistrict(null)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  pin: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2,
    borderColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  pinImg: { width: 34, height: 34, borderRadius: 17 },
  pinEmoji: { fontSize: 17 },
  userDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "#4285F4",
    borderWidth: 3,
    borderColor: "#fff",
  },

  topArea: { position: "absolute", top: 10, left: 12, right: 12, gap: 8 },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 46,
    paddingHorizontal: 14,
    borderRadius: 23,
    backgroundColor: "#fff",
    elevation: 5,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
    paddingVertical: 0,
  },
  toolRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  toggle: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 3,
    elevation: 4,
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
    height: 38,
    paddingHorizontal: 14,
    borderRadius: 19,
    backgroundColor: "#fff",
    elevation: 4,
  },
  filterText: { fontSize: 13, fontWeight: "600", color: colors.green },
  filterBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  filterBadgeText: { color: "#fff", fontSize: 10.5, fontWeight: "700" },

  ctrls: { position: "absolute", right: 12, gap: 10 },
  ctrlCard: { backgroundColor: "#fff", borderRadius: 10, elevation: 4 },
  ctrlBtn: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
  },
  ctrlDivider: { height: 1, backgroundColor: "#eee" },

  loadingPill: {
    position: "absolute",
    top: 118,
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

  card: {
    position: "absolute",
    left: 12,
    right: 70,
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 14,
    gap: 4,
    elevation: 8,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 10,
  },
  cardClose: { position: "absolute", top: 10, right: 12, zIndex: 3 },
  cardCloseText: { fontSize: 16, color: "#999" },
  cardTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#1a1a1a",
    paddingRight: 20,
  },
  cardSub: { fontSize: 12.5, color: "#666" },
  cardLink: {
    fontSize: 12.5,
    fontWeight: "600",
    color: colors.green,
    textDecorationLine: "underline",
    marginTop: 4,
  },
  cardMuted: { fontSize: 12.5, fontWeight: "600", color: "#aaa", marginTop: 4 },
  itemRow: { paddingVertical: 5, borderTopWidth: 1, borderTopColor: "#eee" },
  itemName: { fontSize: 12.5, fontWeight: "600", color: "#333" },
  itemBy: { fontSize: 11, color: "#999" },
  sellerImg: {
    width: 64,
    height: 64,
    borderRadius: 10,
    backgroundColor: "#f3f3f3",
  },
  cardBtn: {
    marginTop: 8,
    height: 38,
    borderRadius: 8,
    backgroundColor: colors.green,
    flexDirection: "row",
    gap: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  cardBtnText: { color: "#fff", fontSize: 13.5, fontWeight: "700" },
  cardBtnOutline: {
    marginTop: 8,
    height: 34,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  cardBtnOutlineText: {
    color: colors.green,
    fontSize: 12.5,
    fontWeight: "600",
  },

  guideOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.45)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  guideCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 18,
    gap: 8,
    width: "100%",
  },
  guideTitle: { fontSize: 16, fontWeight: "800", color: "#1a1a1a" },
  guideItem: { fontSize: 13.5, color: "#444", lineHeight: 20 },
});
