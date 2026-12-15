import {
  Modal,
  View,
  Text,
  Pressable,
  ScrollView,
  Switch,
  StyleSheet,
} from "react-native";
import { colors } from "@/lib/theme";

const PRICE_STEPS = [500, 1000, 2500, 5000, 10000];
const RATINGS = [
  { min: 5, label: "★★★★★ 5 stars only" },
  { min: 4, label: "★★★★☆ 4 & above" },
  { min: 3, label: "★★★☆☆ 3 & above" },
  { min: 2, label: "★★☆☆☆ 2 & above" },
];

export default function ShopFilterSheet({
  visible,
  onClose,
  categories,
  selectedCategory,
  setSelectedCategory,
  priceRange,
  setPriceRange,
  verifiedOnly,
  setVerifiedOnly,
  selectedRating,
  setSelectedRating,
  onClearAll,
  showVerified = true,
}) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => {}}>
          <View style={styles.head}>
            <Text style={styles.title}>Filters</Text>
            <Pressable onPress={onClearAll} hitSlop={8}>
              <Text style={styles.clear}>Clear All</Text>
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <Text style={styles.heading}>Category</Text>
            <View style={styles.chips}>
              {["All Categories", ...categories].map((c) => (
                <Pressable
                  key={c}
                  onPress={() => setSelectedCategory(c)}
                  style={[
                    styles.chip,
                    selectedCategory === c && styles.chipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      selectedCategory === c && styles.chipTextActive,
                    ]}
                  >
                    {c}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.heading}>
              Price Range: up to ₹{priceRange.toLocaleString("en-IN")}
              {priceRange >= 10000 ? "+" : ""}
            </Text>
            <View style={styles.chips}>
              {PRICE_STEPS.map((p) => (
                <Pressable
                  key={p}
                  onPress={() => setPriceRange(p)}
                  style={[styles.chip, priceRange === p && styles.chipActive]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      priceRange === p && styles.chipTextActive,
                    ]}
                  >
                    ₹{p.toLocaleString("en-IN")}
                    {p === 10000 ? "+" : ""}
                  </Text>
                </Pressable>
              ))}
            </View>

            {showVerified && (
              <>
                <Text style={styles.heading}>Seller Type</Text>
                <View style={styles.switchRow}>
                  <Text style={styles.switchLabel}>Verified Sellers Only</Text>
                  <Switch
                    value={verifiedOnly}
                    onValueChange={setVerifiedOnly}
                    trackColor={{ true: colors.green, false: "#ccc" }}
                  />
                </View>
              </>
            )}

            <Text style={styles.heading}>Rating</Text>
            <View style={styles.chips}>
              {RATINGS.map((r) => (
                <Pressable
                  key={r.min}
                  onPress={() =>
                    setSelectedRating(selectedRating === r.min ? null : r.min)
                  }
                  style={[
                    styles.chip,
                    selectedRating === r.min && styles.chipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      selectedRating === r.min && styles.chipTextActive,
                    ]}
                  >
                    {r.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </ScrollView>

          <Pressable style={styles.applyBtn} onPress={onClose}>
            <Text style={styles.applyText}>Apply Filters</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 18,
    maxHeight: "85%",
  },
  head: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: { fontSize: 18, fontWeight: "800", color: "#1a1a1a" },
  clear: { color: colors.green, fontSize: 13.5, fontWeight: "600" },
  heading: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1a1a1a",
    marginTop: 18,
    marginBottom: 10,
  },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "#fff",
  },
  chipActive: { backgroundColor: colors.green, borderColor: colors.green },
  chipText: { fontSize: 13, color: "#444" },
  chipTextActive: { color: "#fff", fontWeight: "600" },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.soft,
  },
  switchLabel: { fontSize: 14, color: "#222", fontWeight: "500" },
  applyBtn: {
    marginTop: 16,
    height: 48,
    borderRadius: 12,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  applyText: { color: "#fff", fontSize: 15, fontWeight: "700" },
});
