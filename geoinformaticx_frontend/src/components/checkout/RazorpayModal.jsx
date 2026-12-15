import { Modal, View, Text, Pressable, StyleSheet } from "react-native";
import { WebView } from "react-native-webview";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "@/lib/theme";

const buildHtml = (options) => `<!DOCTYPE html>
<html>
<head><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;background:#fff">
<script src="https://checkout.razorpay.com/v1/checkout.js"></script>
<script>
  var options = ${JSON.stringify(options)};
  options.handler = function (response) {
    window.ReactNativeWebView.postMessage(
      JSON.stringify({ type: "success", response: response })
    );
  };
  options.modal = {
    ondismiss: function () {
      window.ReactNativeWebView.postMessage(JSON.stringify({ type: "dismiss" }));
    }
  };
  var rzp = new Razorpay(options);
  rzp.open();
</script>
</body>
</html>`;

export default function RazorpayModal({ options, onSuccess, onDismiss }) {
  const insets = useSafeAreaInsets();
  if (!options) return null;

  const handleMessage = (event) => {
    try {
      const msg = JSON.parse(event.nativeEvent.data);
      if (msg.type === "success") onSuccess(msg.response);
      else if (msg.type === "dismiss") onDismiss();
    } catch {}
  };

  return (
    <Modal visible animationType="slide" onRequestClose={onDismiss}>
      <View
        style={{ flex: 1, backgroundColor: "#fff", paddingTop: insets.top }}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Secure payment</Text>
          <Pressable onPress={onDismiss} hitSlop={8}>
            <Text style={styles.cancel}>Cancel</Text>
          </Pressable>
        </View>
        <WebView
          originWhitelist={["*"]}
          source={{
            html: buildHtml(options),
            baseUrl: "https://checkout.razorpay.com",
          }}
          javaScriptEnabled
          domStorageEnabled
          onMessage={handleMessage}
          style={{ flex: 1 }}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  title: { fontSize: 16, fontWeight: "800", color: colors.text },
  cancel: { fontSize: 14, fontWeight: "700", color: "#d64545" },
});
