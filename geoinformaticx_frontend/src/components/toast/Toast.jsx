import { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  Pressable,
  Animated,
  Easing,
  StyleSheet,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { subscribeToast } from "@/lib/toast";

const ICONS = {
  success: "checkmark-circle",
  info: "information-circle",
  warning: "warning",
  error: "close-circle",
};
const COLORS = {
  success: "#4cb36f",
  info: "#5aa9f0",
  warning: "#f2a33a",
  error: "#f06a6a",
};
const SHOW_MS = 2800;

function ToastItem({ toast, onDone }) {
  const slide = useRef(new Animated.Value(24)).current;
  const fade = useRef(new Animated.Value(0)).current;
  const progress = useRef(new Animated.Value(1)).current;
  const color = COLORS[toast.type] || COLORS.success;

  useEffect(() => {
    // slide up + fade in
    Animated.parallel([
      Animated.timing(fade, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }),
      Animated.timing(slide, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }),
    ]).start();

    // timer line, then fade out and remove
    Animated.timing(progress, {
      toValue: 0,
      duration: SHOW_MS,
      easing: Easing.linear,
      useNativeDriver: false,
    }).start(({ finished }) => {
      if (!finished) return;
      Animated.timing(fade, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }).start(() => onDone(toast.id));
    });
  }, []);

  return (
    <Animated.View
      style={[
        styles.item,
        { opacity: fade, transform: [{ translateY: slide }] },
      ]}
    >
      <View style={styles.row}>
        <Ionicons
          name={ICONS[toast.type] || ICONS.success}
          size={22}
          color={color}
        />
        <Text style={styles.message} numberOfLines={2}>
          {toast.message}
        </Text>
        <Pressable onPress={() => onDone(toast.id)} hitSlop={10}>
          <Ionicons name="close" size={18} color="rgba(255,255,255,0.55)" />
        </Pressable>
      </View>
      <Animated.View
        style={[
          styles.progress,
          {
            backgroundColor: color,
            width: progress.interpolate({
              inputRange: [0, 1],
              outputRange: ["0%", "100%"],
            }),
          },
        ]}
      />
    </Animated.View>
  );
}

export default function Toast() {
  const [toasts, setToasts] = useState([]);
  const insets = useSafeAreaInsets();

  useEffect(
    () =>
      subscribeToast(({ message, type }) => {
        setToasts((prev) => [
          // keep at most 2 on screen so rapid taps don't pile up
          ...prev.slice(-1),
          { id: Date.now() + Math.random(), message, type: type || "success" },
        ]);
      }),
    [],
  );

  const remove = (id) => setToasts((prev) => prev.filter((t) => t.id !== id));

  if (toasts.length === 0) return null;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.container, { bottom: insets.bottom + 88 }]}
    >
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} onDone={remove} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    left: 16,
    right: 16,
    alignItems: "center",
    gap: 8,
    zIndex: 9999,
    elevation: 50,
  },
  item: {
    minWidth: 240,
    maxWidth: "100%",
    backgroundColor: "#16241c",
    borderRadius: 14,
    overflow: "hidden",
    elevation: 10,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  message: {
    flexShrink: 1,
    fontSize: 13.5,
    fontWeight: "600",
    color: "#fff",
  },
  progress: { height: 2.5 },
});
