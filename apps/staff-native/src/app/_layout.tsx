import { useEffect } from "react";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider, useAuth } from "@/lib/auth";
import { StaffDateProvider } from "@/lib/staff-date";
import { color } from "@/lib/theme";

SplashScreen.preventAutoHideAsync();

function Navigator() {
  const { user, loading } = useAuth();
  useEffect(() => {
    if (!loading) SplashScreen.hideAsync();
  }, [loading]);
  if (loading) return null;
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.bg } }}>
      <Stack.Protected guard={!!user}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="sell" options={{ gestureEnabled: false }} />
        <Stack.Screen name="receive" />
        <Stack.Screen name="expense" />
        <Stack.Screen name="sales/[id]/index" />
      </Stack.Protected>
      <Stack.Protected guard={!user}>
        <Stack.Screen name="login" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StaffDateProvider>
          <StatusBar style="dark" />
          <Navigator />
        </StaffDateProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
