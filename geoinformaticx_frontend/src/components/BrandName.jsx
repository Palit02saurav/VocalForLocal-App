import { View, Text, StyleSheet } from "react-native";
import { colors } from "@/lib/theme";

// Vocal (black) + For (white on a badge) + Local (green) — no spaces.
// dark = true is for dark backgrounds (drawer header, footer).
export default function BrandName({ size = 19, dark = false }) {
  const base = { fontSize: size, fontWeight: "800", includeFontPadding: false };

  return (
    <View style={styles.row} accessibilityLabel="VocalForLocal">
      <Text style={[base, { color: dark ? "#fff" : "#111" }]}>Vocal</Text>
      <View
        style={[
          styles.badge,
          { backgroundColor: dark ? "#fff" : "#111", borderRadius: size * 0.3 },
        ]}
      >
        <Text style={[base, { color: dark ? "#111" : "#fff" }]}>For</Text>
      </View>
      <Text style={[base, { color: dark ? "#8fe0ae" : colors.green }]}>
        Local
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center" },
  badge: { paddingHorizontal: 4, paddingVertical: 1 },
});
