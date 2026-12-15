import {
  Modal,
  View,
  Text,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
} from "react-native";
import { useRouter } from "expo-router";
import { addToCart } from "@/lib/cart";
import { showToast } from "@/lib/toast";
import { colors } from "@/lib/theme";

function initialsFor(name) {
  if (!name) return "?";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}

function ProductRow({ p, onNavigate }) {
  const router = useRouter();
  const isService = p.type === "Services";
  const detailPath = isService ? `/services/${p.sku}` : `/shop/${p.sku}`;

  const handleAddToCart = async () => {
    const result = await addToCart({
      productId: p.id,
      type: isService ? "service" : "product",
    });
    if (result.requiresLogin) {
      onNavigate("/login");
    } else if (!result.success) {
      showToast(result.message || "Could not add to cart.", "error");
    }
  };

  return (
    <View style={styles.prod}>
      <Image source={{ uri: p.img }} style={styles.prodImg} />
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={styles.prodName} numberOfLines={2}>
          {p.name}
        </Text>
        <Text style={styles.prodCat}>{p.category}</Text>
        <View style={styles.prodActions}>
          <Pressable
            style={styles.btnOutline}
            onPress={() => p.sku && onNavigate(detailPath)}
          >
            <Text style={styles.btnOutlineText}>View Details</Text>
          </Pressable>
          {!isService && (
            <Pressable style={styles.btnSolid} onPress={handleAddToCart}>
              <Text style={styles.btnSolidText}>Add to Cart</Text>
            </Pressable>
          )}
        </View>
      </View>
    </View>
  );
}

export default function SellerSheet({ seller, onClose, regionalOnly = false }) {
  const router = useRouter();
  if (!seller) return null;

  // close the sheet first, then move to the other screen
  const go = (path) => {
    onClose();
    router.push(path);
  };

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => {}}>
          <Pressable style={styles.close} onPress={onClose} hitSlop={10}>
            <Text style={styles.closeText}>✕</Text>
          </Pressable>

          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.header}>
              {seller.img ? (
                <Image source={{ uri: seller.img }} style={styles.avatar} />
              ) : (
                <View style={[styles.avatar, styles.avatarPlaceholder]}>
                  <Text style={styles.avatarText}>
                    {initialsFor(seller.name)}
                  </Text>
                </View>
              )}
              <Text style={styles.name}>{seller.name}</Text>
              <Text style={styles.meta}>
                📍 {seller.location || "Location not set"}
              </Text>
              {seller.phone ? (
                <Text style={styles.meta}>📞 {seller.phone}</Text>
              ) : null}
              <Text style={styles.metaMuted}>🕒 Hours not listed yet</Text>
              <Text style={styles.metaMuted}>⭐ No ratings yet</Text>
            </View>

            <Text style={styles.heading}>Regional Famous Products</Text>
            {seller.regionalProducts.length === 0 ? (
              <Text style={styles.empty}>
                No Regional Famous products from this seller yet.
              </Text>
            ) : (
              seller.regionalProducts.map((p, i) => (
                <ProductRow p={p} key={`r-${i}`} onNavigate={go} />
              ))
            )}

            {!regionalOnly && (
              <>
                <Text style={[styles.heading, { marginTop: 18 }]}>
                  More from this seller
                </Text>
                {seller.otherProducts.length === 0 ? (
                  <Text style={styles.empty}>
                    No other listings from this seller yet.
                  </Text>
                ) : (
                  seller.otherProducts.map((p, i) => (
                    <ProductRow p={p} key={`o-${i}`} onNavigate={go} />
                  ))
                )}
              </>
            )}
            <View style={{ height: 20 }} />
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 18,
    maxHeight: "88%",
  },
  close: { position: "absolute", top: 12, right: 14, zIndex: 5, padding: 4 },
  closeText: { fontSize: 18, color: "#888" },
  header: { alignItems: "center", marginBottom: 16, gap: 4 },
  avatar: { width: 76, height: 76, borderRadius: 38, marginBottom: 6 },
  avatarPlaceholder: {
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: "#fff", fontSize: 26, fontWeight: "700" },
  name: {
    fontSize: 18,
    fontWeight: "800",
    color: "#1a1a1a",
    textAlign: "center",
  },
  meta: { fontSize: 13, color: "#555" },
  metaMuted: { fontSize: 12.5, color: "#aaa" },
  heading: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1a1a1a",
    marginBottom: 10,
  },
  empty: { fontSize: 13, color: "#999", paddingVertical: 6 },
  prod: {
    flexDirection: "row",
    gap: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: "#eee",
    borderRadius: 12,
    marginBottom: 10,
  },
  prodImg: {
    width: 78,
    height: 78,
    borderRadius: 8,
    backgroundColor: "#f3f3f3",
  },
  prodName: { fontSize: 13.5, fontWeight: "600", color: "#1a1a1a" },
  prodCat: { fontSize: 11.5, color: "#888" },
  prodActions: { flexDirection: "row", gap: 8, marginTop: 4 },
  btnOutline: {
    paddingHorizontal: 10,
    height: 30,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  btnOutlineText: { color: colors.green, fontSize: 12, fontWeight: "600" },
  btnSolid: {
    paddingHorizontal: 10,
    height: 30,
    borderRadius: 6,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  btnSolidText: { color: "#fff", fontSize: 12, fontWeight: "600" },
});
