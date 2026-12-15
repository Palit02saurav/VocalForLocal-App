import {
  Modal,
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/lib/theme";

const RATING_OPTIONS = [
  { label: "All Ratings", value: 0 },
  { label: "4.5 & up", value: 4.5 },
  { label: "4.0 & up", value: 4 },
  { label: "3.0 & up", value: 3 },
];

export default function BusinessFilterSheet({
  visible,
  onClose,
  categories,
  selectedCategory,
  setSelectedCategory,
  minRating,
  setMinRating,
  distanceKm,
  setDistanceKm,
  onReset,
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
            <Pressable onPress={onReset} style={styles.resetBtn}>
              <Ionicons name="refresh" size={14} color={colors.green} />
              <Text style={styles.resetText}>Reset Filters</Text>
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <Text style={styles.heading}>Category</Text>
            <View style={styles.chips}>
              {["All", ...categories].map((c) => (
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
                    {c === "All" ? "All Categories" : c}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.heading}>Rating</Text>
            <View style={styles.chips}>
              {RATING_OPTIONS.map((r) => (
                <Pressable
                  key={r.label}
                  onPress={() => setMinRating(r.value)}
                  style={[
                    styles.chip,
                    minRating === r.value && styles.chipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      minRating === r.value && styles.chipTextActive,
                    ]}
                  >
                    {r.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.heading}>Distance: {distanceKm} km</Text>
            <View style={styles.chips}>
              {[1, 2, 3, 4, 5].map((km) => (
                <Pressable
                  key={km}
                  onPress={() => setDistanceKm(km)}
                  style={[styles.chip, distanceKm === km && styles.chipActive]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      distanceKm === km && styles.chipTextActive,
                    ]}
                  >
                    {km === 5 ? "5 km+" : `${km} km`}
                  </Text>
                </Pressable>
              ))}
            </View>
          </ScrollView>

          <Pressable style={styles.applyBtn} onPress={onClose}>
            <Text style={styles.applyText}>Show Results</Text>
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
    maxHeight: "80%",
  },
  head: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: { fontSize: 18, fontWeight: "800", color: "#1a1a1a" },
  resetBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  resetText: { color: colors.green, fontSize: 12.5, fontWeight: "600" },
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
