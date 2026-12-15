import {
  Modal,
  View,
  Text,
  Pressable,
  ScrollView,
  Switch,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/lib/theme";

const RATINGS = [4.5, 4, 3, 0];

export default function FilterSheet({
  visible,
  onClose,
  type,
  categoryOptions,
  category,
  setCategory,
  rating,
  setRating,
  regionalOnly,
  setRegionalOnly,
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
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>Filter</Text>
              <Text style={styles.sub}>
                Find products and services near you
              </Text>
            </View>
            <Pressable onPress={onReset} style={styles.resetBtn}>
              <Ionicons name="refresh" size={14} color={colors.green} />
              <Text style={styles.resetText}>Reset All</Text>
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {type === "Products" && (
              <View style={styles.rowSwitch}>
                <Ionicons name="star" size={20} color="#f5a623" />
                <Text style={styles.rowLabel}>Regional Famous only</Text>
                <Switch
                  value={regionalOnly}
                  onValueChange={setRegionalOnly}
                  trackColor={{ true: colors.green, false: "#ccc" }}
                />
              </View>
            )}

            <Text style={styles.heading}>Category</Text>
            <View style={styles.chips}>
              {categoryOptions.map((cat) => (
                <Pressable
                  key={cat}
                  onPress={() => setCategory(cat)}
                  style={[styles.chip, category === cat && styles.chipActive]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      category === cat && styles.chipTextActive,
                    ]}
                  >
                    {cat}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.heading}>Rating</Text>
            {RATINGS.map((r) => (
              <Pressable
                key={r}
                style={styles.ratingRow}
                onPress={() => setRating(r)}
              >
                <Ionicons
                  name={rating === r ? "radio-button-on" : "radio-button-off"}
                  size={20}
                  color={rating === r ? colors.green : "#999"}
                />
                {r === 0 ? (
                  <Text style={styles.ratingText}>Any Rating</Text>
                ) : (
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <Text style={[styles.ratingText, { fontWeight: "700" }]}>
                      {r}
                    </Text>
                    <Ionicons name="star" size={15} color="#f5a623" />
                    <Text style={styles.ratingText}>& above</Text>
                  </View>
                )}
              </Pressable>
            ))}
          </ScrollView>

          <Pressable style={styles.applyBtn} onPress={onClose}>
            <Ionicons name="search" size={18} color="#fff" />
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
  head: { flexDirection: "row", alignItems: "center", marginBottom: 12 },
  title: { fontSize: 18, fontWeight: "800", color: "#1a1a1a" },
  sub: { fontSize: 12, color: "#777", marginTop: 2 },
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
  rowSwitch: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.soft,
    marginBottom: 6,
  },
  rowLabel: { flex: 1, fontSize: 14, fontWeight: "600", color: "#222" },
  heading: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1a1a1a",
    marginTop: 16,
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
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 8,
  },
  ratingText: { fontSize: 14, color: "#333" },
  applyBtn: {
    marginTop: 14,
    height: 48,
    borderRadius: 12,
    backgroundColor: colors.green,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  applyText: { color: "#fff", fontSize: 15, fontWeight: "700" },
});
