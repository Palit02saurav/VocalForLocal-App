import { useState } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import Screen from "@/components/Screen";
import Field from "@/components/forms/Field";
import { colors } from "@/lib/theme";
import { signIn, signUp, verifyOtp, resendOtp, skipOtp } from "@/lib/auth";
import { showToast } from "@/lib/toast";

export default function Login() {
  const router = useRouter();
  const [mode, setMode] = useState("signin"); // signin | signup | otp
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
  });
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));
  const email = form.email.trim();

  const goBack = () =>
    router.canGoBack() ? router.back() : router.replace("/");

  const run = async (action, onDone) => {
    setBusy(true);
    const result = await action();
    setBusy(false);
    if (!result.success) {
      showToast(result.message || "Something went wrong.", "error");
      return;
    }
    onDone?.(result);
  };

  const submit = () => {
    if (mode === "signin") {
      run(() => signIn({ email, password: form.password }), goBack);
    } else if (mode === "signup") {
      run(
        () => signUp({ ...form, email }),
        () => {
          setMode("otp");
          showToast("OTP sent to your email.");
        },
      );
    } else {
      run(() => verifyOtp(email, otp.trim()), goBack);
    }
  };

  const title =
    mode === "signin"
      ? "Sign in"
      : mode === "signup"
        ? "Create account"
        : "Verify your email";

  return (
    <Screen footer={false}>
      <View style={styles.card}>
        <Text style={styles.title}>{title}</Text>

        {mode === "signup" && (
          <>
            <Field
              label="Full name"
              required
              value={form.name}
              onChangeText={set("name")}
            />
            <Field
              label="Phone"
              required
              keyboardType="phone-pad"
              maxLength={10}
              value={form.phone}
              onChangeText={set("phone")}
            />
          </>
        )}

        {mode !== "otp" && (
          <>
            <Field
              label="Email"
              required
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              value={form.email}
              onChangeText={set("email")}
            />
            <Field
              label="Password"
              required
              secureTextEntry
              autoCapitalize="none"
              value={form.password}
              onChangeText={set("password")}
            />
          </>
        )}

        {mode === "otp" && (
          <>
            <Text style={styles.hint}>We sent a code to {email}.</Text>
            <Field
              label="OTP"
              required
              keyboardType="number-pad"
              maxLength={6}
              value={otp}
              onChangeText={setOtp}
            />
          </>
        )}

        <Pressable style={styles.button} onPress={submit} disabled={busy}>
          {busy ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>
              {mode === "otp" ? "Verify" : title}
            </Text>
          )}
        </Pressable>

        {mode === "signin" && (
          <Pressable onPress={() => setMode("signup")}>
            <Text style={styles.link}>New here? Create an account</Text>
          </Pressable>
        )}
        {mode === "signup" && (
          <Pressable onPress={() => setMode("signin")}>
            <Text style={styles.link}>Already have an account? Sign in</Text>
          </Pressable>
        )}
        {mode === "otp" && (
          <>
            <Pressable
              onPress={() =>
                run(
                  () => resendOtp(email),
                  () => showToast("OTP sent again."),
                )
              }
            >
              <Text style={styles.link}>Resend OTP</Text>
            </Pressable>
            {/* Testing only: works while ALLOW_SKIP_OTP=true on the backend */}
            <Pressable onPress={() => run(() => skipOtp(email), goBack)}>
              <Text style={styles.link}>Skip verification (testing only)</Text>
            </Pressable>
          </>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    margin: 16,
    padding: 18,
    gap: 14,
    backgroundColor: "#fff",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  title: { fontSize: 22, fontWeight: "800", color: colors.text },
  hint: { fontSize: 13.5, color: colors.muted },
  button: {
    height: 48,
    borderRadius: 10,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: { color: "#fff", fontSize: 15, fontWeight: "700" },
  link: {
    textAlign: "center",
    color: colors.green,
    fontWeight: "700",
    fontSize: 13.5,
  },
});
