import { useEffect, useState } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Keyboard,
  Platform,
} from "react-native";
import { useRouter, usePathname } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/lib/theme";

const TABS = [
  { label: "Home", href: "/", icon: "home" },
  { label: "Region Famous", href: "/map", icon: "star" },
  { label: "10-Min Fresh", href: "/business", icon: "flash", center: true },
  { label: "Track Order", href: "/trackorder", icon: "cube" },
  { label: "Track Service", href: "/trackservice", icon: "construct" },
];

// screens where the bottom bar should not show
const HIDDEN_ON = ["/login"];

export default function BottomNav() {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  // hide the bar while the keyboard is open so it doesn't float above it
  useEffect(() => {
    const showEvt =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvt =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const s = Keyboard.addListener(showEvt, () => setKeyboardOpen(true));
    const h = Keyboard.addListener(hideEvt, () => setKeyboardOpen(false));
    return () => {
      s.remove();
      h.remove();
    };
  }, []);

  if (keyboardOpen || HIDDEN_ON.some((p) => pathname.startsWith(p)))
    return null;

  const isActive = (href) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {TABS.map((tab) => {
        const active = isActive(tab.href);
        const iconName =
          active || tab.center ? tab.icon : `${tab.icon}-outline`;

        return (
          <Pressable
            key={tab.label}
            style={styles.tab}
            onPress={() => !active && router.push(tab.href)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            accessibilityLabel={tab.label}
          >
            {tab.center ? (
              <View
                style={[styles.centerBtn, active && styles.centerBtnActive]}
              >
                <Ionicons name={iconName} size={24} color="#fff" />
              </View>
            ) : (
              <View style={[styles.pill, active && styles.pillActive]}>
                <Ionicons
                  name={iconName}
                  size={22}
                  color={active ? colors.green : "#6b7a72"}
                />
              </View>
            )}
            <Text
              style={[styles.label, active && styles.labelActive]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
            >
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 6,
    paddingHorizontal: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 16,
    zIndex: 50,
  },
  tab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 3,
  },
  pill: {
    width: 52,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  pillActive: { backgroundColor: colors.soft },
  centerBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#fff",
    shadowColor: colors.green,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
    elevation: 6,
  },
  centerBtnActive: { backgroundColor: colors.greenDark },
  label: {
    fontSize: 10.5,
    fontWeight: "500",
    color: "#6b7a72",
    textAlign: "center",
  },
  labelActive: { color: colors.green, fontWeight: "700" },
});
