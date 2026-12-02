import { useEffect } from "react";
import { router, Stack, type Href } from "expo-router";
import * as Notifications from "expo-notifications";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider, useAuth } from "@/lib/auth";
import { registerPush } from "@/lib/push";
import { StaffDateProvider } from "@/lib/staff-date";
import { color } from "@/lib/theme";

SplashScreen.preventAutoHideAsync();

/** Admins' phones get notifications; a tap opens the screen it is about. */
function PushBridge() {
  const { user, shop, switchShop } = useAuth();
  const isAdmin = !!user?.roles.includes("admin");

  useEffect(() => {
    if (isAdmin) registerPush().catch((e) => console.warn("push register failed", String(e))); // offline: tried again next start
  }, [isAdmin]);

  const last = Notifications.useLastNotificationResponse();
  useEffect(() => {
    if (!user || !last) return;
    const data = last.notification.request.content.data as
      | { shop?: string; url?: string }
      | undefined;
    Notifications.clearLastNotificationResponse();
    (async () => {
      if (data?.shop && data.shop !== shop) await switchShop(data.shop);
      if (data?.url) router.push(data.url as Href);
    })();
  }, [last, user, shop, switchShop]);
  return null;
}

function Navigator() {
  const { user, loading } = useAuth();
  useEffect(() => {
    if (!loading) SplashScreen.hideAsync();
  }, [loading]);
  if (loading) return null;
  return (
    <>
      <PushBridge />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: color.bg },
        }}
      >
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
    </>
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
