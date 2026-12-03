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
  }, [isAdmin, user?.id]); // re-register when a different admin logs in on this phone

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
        {/* Every screen except login needs a login. A route left out of this list
          would be public and could open on a logged-out start. */}
      <Stack.Protected guard={!!user}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="sell" options={{ gestureEnabled: false }} />
        <Stack.Screen name="receive" />
        <Stack.Screen name="receive-history" />
        <Stack.Screen name="expense" />
        <Stack.Screen name="debts" />
        <Stack.Screen name="customers/[id]" />
        <Stack.Screen name="sales/[id]/index" />
        <Stack.Screen name="sales/[id]/pay" />
        <Stack.Screen name="sales/[id]/add" />
        <Stack.Screen name="sales/[id]/return" />
        <Stack.Screen name="transfer" />
        <Stack.Screen name="transfers/index" />
        <Stack.Screen name="transfers/[id]" />
        <Stack.Screen name="cut" />
        <Stack.Screen name="cuts" />
        <Stack.Screen name="wash" />
        <Stack.Screen name="washes/index" />
        <Stack.Screen name="washes/[id]" />
        <Stack.Screen name="stock" />
        <Stack.Screen name="movements" />
        <Stack.Screen name="close" />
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
