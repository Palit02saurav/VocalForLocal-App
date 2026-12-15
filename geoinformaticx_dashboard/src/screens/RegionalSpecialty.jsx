import { useCallback, useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Image,
  RefreshControl,
  StyleSheet,
} from "react-native";
import { useRouter } from "expo-router";
import adminApi from "@/lib/api";
import { getAdminUser } from "@/lib/auth";
import { colors } from "@/lib/theme";
import {
  findDistrictSpecialty,
  productMatchesSpecialty,
} from "@/lib/districtSpecialties";

export default function RegionalSpecialty() {
  const router = useRouter();
  const user = getAdminUser();

  const [products, setProducts] = useState([]);
  const [location, setLocation] = useState(user?.location || null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      const [prod, me] = await Promise.all([
        adminApi.get("/products"),
        adminApi.get("/sellers/me").catch(() => null),
      ]);
      setProducts(prod.data?.data?.products || []);
      setLocation(me?.data?.data?.seller?.location || user?.location || null);
    } catch (err) {
      setError(
        err.status
          ? err.message
          : "Could not reach the server. Is the backend running?",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const specialty = useMemo(() => findDistrictSpecialty(location), [location]);

  const matching = useMemo(() => {
    if (!specialty) return [];
    return products.filter((p) =>
      productMatchesSpecialty(p, specialty.specialty),
    );
  }, [products, specialty]);

  return (
    <ScrollView
      contentContainerStyle={{ padding: 16, gap: 14 }}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <View>
        <Text style={styles.title}>Regional Specialty</Text>
        <Text style={styles.muted}>
          Highlight your district's famous craft or produce so local buyers
          browsing the map can find it.
        </Text>
      </View>

      {!loading && !location && (
        <View style={styles.card}>
          <Text style={styles.body}>
            Add a store location to your profile so we can match you to your
            district's specialty.
          </Text>
        </View>
      )}

      {!loading && location && !specialty && (
        <View style={styles.card}>
          <Text style={styles.body}>
            We couldn't match “{location}” to a known district yet.
          </Text>
        </View>
      )}

      {specialty && (
        <View style={[styles.card, { backgroundColor: colors.soft, gap: 10 }]}>
          <Text style={{ fontSize: 32 }}>🏺</Text>
          <Text style={styles.heroTitle}>
            {specialty.district} is famous for {specialty.specialty}
          </Text>
          <Text style={styles.muted}>
            Products you list that match this specialty are featured here and on
            the district map.
          </Text>
          <Pressable
            style={styles.addBtn}
            onPress={() => router.push("/products/new")}
          >
            <Text style={styles.addText}>+ Add This Product</Text>
          </Pressable>
        </View>
      )}

      {loading && (
        <Text style={[styles.muted, styles.center]}>
          Loading your products…
        </Text>
      )}
      {!!error && (
        <Text style={[styles.muted, { color: "#d64545" }]}>{error}</Text>
      )}

      {specialty &&
        !loading &&
        !error &&
        (matching.length > 0 ? (
          <View style={styles.grid}>
            {matching.map((p) => (
              <View key={p.id} style={styles.productCard}>
                <Text style={styles.badge}>Regional Specialty</Text>
                {p.image_url ? (
                  <Image
                    source={{ uri: p.image_url }}
                    style={styles.productImg}
                  />
                ) : (
                  <View style={[styles.productImg, styles.imgPlaceholder]}>
                    <Text style={{ fontSize: 30 }}>🏺</Text>
                  </View>
                )}
                <Text style={styles.productName} numberOfLines={2}>
                  {p.name}
                </Text>
                <Text style={styles.muted} numberOfLines={1}>
                  {p.category}
                </Text>
                <Text style={styles.price}>₹{p.price}</Text>
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.card}>
            <Text style={styles.body}>
              You haven't listed anything matching {specialty.specialty} yet.
              Add one to be featured here.
            </Text>
          </View>
        ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 22, fontWeight: "800", color: colors.text },
  muted: { fontSize: 12.5, color: colors.muted },
  body: { fontSize: 14, color: "#444" },
  center: { textAlign: "center", paddingVertical: 20 },
  card: {
    padding: 16,
    gap: 6,
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  heroTitle: { fontSize: 17, fontWeight: "800", color: colors.text },
  addBtn: {
    alignSelf: "flex-start",
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 8,
    backgroundColor: colors.green,
  },
  addText: { color: "#fff", fontSize: 13.5, fontWeight: "700" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  productCard: {
    width: "47.5%",
    padding: 10,
    gap: 4,
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  badge: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    overflow: "hidden",
    fontSize: 10.5,
    fontWeight: "700",
    color: colors.green,
    backgroundColor: colors.soft,
  },
  productImg: {
    width: "100%",
    height: 110,
    borderRadius: 8,
    backgroundColor: "#eee",
  },
  imgPlaceholder: { alignItems: "center", justifyContent: "center" },
  productName: { fontSize: 14, fontWeight: "700", color: colors.text },
  price: { fontSize: 14.5, fontWeight: "800", color: colors.green },
});
