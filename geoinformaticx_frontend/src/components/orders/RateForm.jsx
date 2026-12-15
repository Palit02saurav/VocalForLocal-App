import { useState } from "react";
import {
  View,
  Text,
  Pressable,
  TextInput,
  ActivityIndicator,
  StyleSheet,
} from "react-native";
import { colors } from "@/lib/theme";

export default function RateForm({
  placeholder,
  submitting,
  onSubmit,
  onCancel,
}) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");

  return (
    <View style={styles.form}>
      <View style={styles.stars}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Pressable key={n} onPress={() => setRating(n)} hitSlop={4}>
            <Text style={[styles.star, n <= rating && styles.starFilled]}>
              ★
            </Text>
          </Pressable>
        ))}
      </View>
      <TextInput
        style={styles.input}
        placeholder={placeholder}
        placeholderTextColor="#999"
        value={comment}
        onChangeText={setComment}
        multiline
        maxLength={1000}
      />
      <View style={styles.actions}>
        <Pressable
          style={[styles.submit, (rating < 1 || submitting) && styles.disabled]}
          disabled={rating < 1 || submitting}
          onPress={() => onSubmit(rating, comment)}
        >
          {submitting ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.submitText}>Submit Rating</Text>
          )}
        </Pressable>
        <Pressable style={styles.cancel} onPress={onCancel}>
          <Text style={styles.cancelText}>Cancel</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: 12,
    padding: 14,
    borderRadius: 12,
    backgroundColor: colors.soft,
  },
  stars: { flexDirection: "row", gap: 6 },
  star: { fontSize: 32, color: "#d4d9d6" },
  starFilled: { color: "#f5a623" },
  input: {
    minHeight: 80,
    textAlignVertical: "top",
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "#fff",
    fontSize: 14,
    color: "#222",
  },
  actions: { flexDirection: "row", gap: 10 },
  submit: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  submitText: { color: "#fff", fontWeight: "700", fontSize: 14 },
  cancel: {
    paddingHorizontal: 20,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: "#ccc",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
  },
  cancelText: { color: "#555", fontWeight: "600", fontSize: 14 },
  disabled: { opacity: 0.5 },
});
