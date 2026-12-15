import { View, Text, Image, Pressable, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/lib/theme";

export default function BusinessCard({
  biz,
  width,
  cartEntry,
  onAdd,
  onInc,
  onDec,
  onRemove,
  onDetails,
}) {
  return (
    <View style={[styles.card, { width }]}>
      <View style={{ flexDirection: "row", gap: 12 }}>
        <Image source={{ uri: biz.img }} style={styles.img} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.name} numberOfLines={1}>
            {biz.name}
          </Text>
          <Text style={styles.cat} numberOfLines={1}>
            {biz.category}
            {biz.ownerName ? ` · By ${biz.ownerName}` : ""}
          </Text>
          <Text style={styles.cat}>
            ⭐ {biz.rating ?? "—"} ({biz.reviews ?? 0})
          </Text>
          <Text style={styles.addr} numberOfLines={1}>
            📍 {biz.address || biz.distance || ""}
          </Text>
          {biz.distance ? (
            <Text style={styles.dist}>{biz.distance} away</Text>
          ) : null}
        </View>
      </View>

      <View style={styles.actions}>
        {cartEntry ? (
          <>
            <View style={styles.stepper}>
              <Pressable
                style={styles.stepBtn}
                onPress={() => onDec(biz, cartEntry)}
              >
                <Text style={styles.stepText}>−</Text>
              </Pressable>
              <Text style={styles.stepVal}>{cartEntry.quantity}</Text>
              <Pressable
                style={styles.stepBtn}
                onPress={() => onInc(biz, cartEntry)}
              >
                <Text style={styles.stepText}>+</Text>
              </Pressable>
            </View>
            <Pressable
              style={styles.trash}
              onPress={() => onRemove(biz, cartEntry)}
            >
              <Ionicons name="trash-outline" size={18} color="#e63946" />
            </Pressable>
          </>
        ) : (
          <Pressable style={styles.addBtn} onPress={() => onAdd(biz)}>
            <Text style={styles.addText}>Add to Cart</Text>
          </Pressable>
        )}
        <Pressable style={styles.detailsBtn} onPress={() => onDetails(biz)}>
          <Text style={styles.detailsText}>View Details</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 12,
    gap: 10,
    elevation: 8,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 10,
  },
  img: { width: 78, height: 78, borderRadius: 10, backgroundColor: "#f3f3f3" },
  name: { fontSize: 15, fontWeight: "800", color: "#1a1a1a" },
  cat: { fontSize: 12, color: "#666" },
  addr: { fontSize: 12, color: "#888" },
  dist: { fontSize: 12, color: colors.green, fontWeight: "600" },
  actions: { flexDirection: "row", alignItems: "center", gap: 8 },
  addBtn: {
    flex: 1,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  addText: { color: "#fff", fontSize: 13, fontWeight: "700" },
  stepper: {
    flex: 1,
    height: 38,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: 19,
    borderWidth: 1.5,
    borderColor: colors.green,
    paddingHorizontal: 4,
  },
  stepBtn: {
    width: 32,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  stepText: { fontSize: 20, color: colors.green, fontWeight: "700" },
  stepVal: { fontSize: 14, fontWeight: "700", color: "#1a1a1a" },
  trash: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: "#f3c4c8",
    alignItems: "center",
    justifyContent: "center",
  },
  detailsBtn: {
    flex: 1,
    height: 38,
    borderRadius: 19,
    borderWidth: 1.5,
    borderColor: "#ddd",
    alignItems: "center",
    justifyContent: "center",
  },
  detailsText: { color: "#555", fontSize: 13, fontWeight: "600" },
});
