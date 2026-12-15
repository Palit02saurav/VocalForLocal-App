import { useEffect } from "react";
import { View } from "react-native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import Navbar from "@/components/navbar/Nav";
import BottomNav from "@/components/navbar/BottomNav";
import Drawer from "@/components/navbar/Drawer";
import Toast from "@/components/toast/Toast";
import { checkAuth } from "@/lib/auth";

export default function RootLayout() {
  useEffect(() => {
    checkAuth();
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <View style={{ flex: 1, backgroundColor: "#f4f7f5" }}>
        <Navbar />
        <Stack screenOptions={{ headerShown: false, animation: "none" }} />
        <BottomNav />
        <Drawer />
        <Toast />
      </View>
    </SafeAreaProvider>
  );
}
