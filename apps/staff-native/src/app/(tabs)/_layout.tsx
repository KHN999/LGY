import { router } from "expo-router";
import { Tabs } from "expo-router/js-tabs";
import { Clock, House, LayoutGrid, ShoppingBag } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { color } from "@/lib/theme";

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: color.accent,
        tabBarInactiveTintColor: "#6B7280",
        // Burmese glyphs are tall: give labels room so they are never clipped.
        tabBarAllowFontScaling: false,
        tabBarHideOnKeyboard: true,
        tabBarLabelStyle: { fontSize: 13, lineHeight: 22, fontWeight: "600" },
        tabBarStyle: { borderTopColor: color.line, backgroundColor: color.surface, height: 68 + insets.bottom, paddingTop: 6 },
        sceneStyle: { backgroundColor: color.bg },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: "ပင်မ", tabBarIcon: ({ color: c }) => <House size={24} color={c} strokeWidth={1.8} /> }}
      />
      <Tabs.Screen
        name="new-sale"
        options={{ title: "ရောင်း", tabBarIcon: ({ color: c }) => <ShoppingBag size={24} color={c} strokeWidth={1.8} /> }}
        listeners={{
          tabPress: (e) => {
            // The sell flow is a full screen above the tabs, not a tab of its own.
            e.preventDefault();
            router.push("/sell");
          },
        }}
      />
      <Tabs.Screen
        name="history"
        options={{ title: "မှတ်တမ်း", tabBarIcon: ({ color: c }) => <Clock size={24} color={c} strokeWidth={1.8} /> }}
      />
      <Tabs.Screen
        name="more"
        options={{ title: "နောက်ထပ်", tabBarIcon: ({ color: c }) => <LayoutGrid size={24} color={c} strokeWidth={1.8} /> }}
      />
    </Tabs>
  );
}
