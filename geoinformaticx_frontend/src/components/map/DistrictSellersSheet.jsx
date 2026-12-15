import {
  Modal,
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
} from "react-native";
import { colors } from "@/lib/theme";

export default function DistrictSellersSheet({
  districtName,
  sellers,
  onViewStore,
  onClose,
}) {
  if (!districtName) return null;

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => {}}>
          <Pressable style={styles.close} onPress={onClose} hitSlop={10}>
            <Text style={styles.closeText}>✕</Text>
          </Pressable>

          <Text style={styles.title}>{districtName}</Text>
          <Text style={styles.sub}>
            {sellers.length} seller{sellers.length === 1 ? "" : "s"} in this
            district
          </Text>

          <ScrollView
            showsVerticalScrollIndicator={false}
            style={{ marginTop: 12 }}
          >
            {sellers.length === 0 ? (
              <Text style={styles.empty}>
                No sellers found in this district yet.
              </Text>
            ) : (
              sellers.map((s) => (
                <View key={s.id} style={styles.card}>
                  <Text style={styles.name}>{s.store_name || s.full_name}</Text>
                  <Text style={styles.loc}>
                    📍 {s.location || "Location not set"}
                  </Text>
                  <Text style={styles.rating}>⭐ No ratings yet</Text>
                  <Pressable
                    style={styles.btn}
                    onPress={() => onViewStore(s.id)}
                  >
                    <Text style={styles.btnText}>View Store</Text>
                  </Pressable>
                </View>
              ))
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
    padding: 18,
    maxHeight: "75%",
  },
  close: { position: "absolute", top: 12, right: 14, zIndex: 5, padding: 4 },
  closeText: { fontSize: 18, color: "#888" },
  title: { fontSize: 19, fontWeight: "800", color: "#1a1a1a" },
  sub: { fontSize: 13, color: "#666", marginTop: 3 },
  empty: { fontSize: 13.5, color: "#999", paddingVertical: 10 },
  card: {
    borderWidth: 1,
    borderColor: "#eee",
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    gap: 3,
  },
  name: { fontSize: 14.5, fontWeight: "700", color: "#1a1a1a" },
  loc: { fontSize: 12.5, color: "#666" },
  rating: { fontSize: 12.5, color: "#999" },
  btn: {
    marginTop: 8,
    height: 36,
    borderRadius: 8,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  btnText: { color: "#fff", fontSize: 13, fontWeight: "600" },
});
