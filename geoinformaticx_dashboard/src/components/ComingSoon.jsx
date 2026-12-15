import { View, Text, StyleSheet } from "react-native";
import { usePathname } from "expo-router";
import { colors } from "@/lib/theme";

export default function ComingSoon() {
  const pathname = usePathname();
  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>Coming soon</Text>
      <Text style={styles.path}>{pathname}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: "center", justifyContent: "center", gap: 6 },
  title: { fontSize: 18, fontWeight: "800", color: colors.text },
  path: { fontSize: 13, color: colors.muted },
});
