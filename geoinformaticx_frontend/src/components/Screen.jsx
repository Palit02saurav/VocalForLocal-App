import { ScrollView, View } from "react-native";
import Footer from "@/components/footer/Footer";
import { colors } from "@/lib/theme";

export default function Screen({
  children,
  footer = true,
  scrollRef,
  ...props
}) {
  return (
    <ScrollView
      ref={scrollRef}
      style={{ flex: 1, backgroundColor: colors.page }}
      contentContainerStyle={{ flexGrow: 1 }}
      keyboardShouldPersistTaps="handled"
      {...props}
    >
      <View style={{ flex: 1 }}>{children}</View>
      {footer && <Footer />}
    </ScrollView>
  );
}
