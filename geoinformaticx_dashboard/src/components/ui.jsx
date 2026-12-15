import { View, Text, Image, Pressable, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { colors } from "@/lib/theme";
import { ORDER_STATUS_COLORS } from "@/lib/dashboardData";

export function Card({ children, style }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function CardTitleRow({ title, link, href }) {
  const router = useRouter();
  return (
    <View style={styles.titleRow}>
      <Text style={styles.title}>{title}</Text>
      {href ? (
        <Pressable onPress={() => router.push(href)}>
          <Text style={styles.link}>{link || "View All →"}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function StatusPill({ status }) {
  const c = ORDER_STATUS_COLORS[status] || "#777777";
  return (
    <View style={[styles.pill, { backgroundColor: `${c}22` }]}>
      <Text style={[styles.pillText, { color: c }]}>{status}</Text>
    </View>
  );
}

export function Pill({ text, bg, color }) {
  return (
    <View style={[styles.pill, { backgroundColor: bg }]}>
      <Text style={[styles.pillText, { color }]}>{text}</Text>
    </View>
  );
}

export function Pill({ text, bg, color }) {
  return (
    <View style={[styles.pill, { backgroundColor: bg }]}>
      <Text style={[styles.pillText, { color }]}>{text}</Text>
    </View>
  );
}

export function Thumb({ uri, size = 42 }) {
  return (
    <Image
      source={{ uri }}
      style={{
        width: size,
        height: size,
        borderRadius: 8,
        backgroundColor: "#eee",
      }}
    />
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 14,
    gap: 10,
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: { fontSize: 16, fontWeight: "800", color: colors.text },
  link: { fontSize: 13, fontWeight: "700", color: colors.green },
  pill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  pillText: { fontSize: 11.5, fontWeight: "700" },
});
