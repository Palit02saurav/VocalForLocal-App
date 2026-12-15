import { View, Text, TextInput, StyleSheet } from "react-native";
import { colors } from "@/lib/theme";

export default function Field({
  label,
  required,
  multiline,
  style,
  ...inputProps
}) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>
        {label}
        {required ? <Text style={styles.required}> *</Text> : null}
      </Text>
      <TextInput
        style={[styles.input, multiline && styles.multiline, style]}
        placeholderTextColor="#999"
        multiline={multiline}
        {...inputProps}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  label: { fontSize: 13, fontWeight: "700", color: "#333" },
  required: { color: "#d64545" },
  input: {
    height: 46,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "#fff",
    fontSize: 14.5,
    color: "#222",
  },
  multiline: {
    height: undefined,
    minHeight: 120,
    paddingTop: 12,
    textAlignVertical: "top",
  },
});
