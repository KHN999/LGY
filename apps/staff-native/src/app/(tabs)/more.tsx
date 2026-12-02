import { Alert, Platform, ScrollView, View } from "react-native";
import { router, type Href } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Banknote,
  Check,
  ChevronRight,
  ClipboardList,
  History,
  LogOut,
  Moon,
  Package,
  ReceiptText,
  Scissors,
  Sparkles,
  Store,
  Truck,
  UserRound,
  type LucideIcon,
} from "lucide-react-native";
import { PushSettings } from "@/components/push-settings";
import { StatusBars } from "@/components/status-bars";
import { Card, ListRow, Section, T } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { color, maxWidth, space } from "@/lib/theme";

const HISTORIES: { label: string; href: Href; icon: LucideIcon }[] = [
  { label: "ငွေလက်ခံ မှတ်တမ်း", href: "/receive-history", icon: Banknote },
  { label: "ပစ္စည်းပို့ မှတ်တမ်း", href: "/transfers", icon: Truck },
  { label: "အလိပ်ဖြတ် မှတ်တမ်း", href: "/cuts", icon: Scissors },
  { label: "အရည်အသွေး မြင့် မှတ်တမ်း", href: "/washes", icon: Sparkles },
  { label: "စတော့ လှုပ်ရှားမှု", href: "/movements", icon: History },
];

const ACTIONS: { label: string; href: Href; icon: LucideIcon }[] = [
  { label: "ငွေလက်ခံ", href: "/receive", icon: Banknote },
  { label: "ကုန်ကျစရိတ်", href: "/expense", icon: ReceiptText },
  { label: "အကြွေးစာရင်း", href: "/debts", icon: ClipboardList },
  { label: "ဆိုင်ပို့", href: "/transfer", icon: Truck },
  { label: "အလိပ်ဖြတ်", href: "/cut", icon: Scissors },
  { label: "အရည်အသွေး မြင့်", href: "/wash", icon: Sparkles },
  { label: "လက်ကျန်", href: "/stock", icon: Package },
  { label: "ဆိုင်သိမ်း", href: "/close", icon: Moon },
];

const ROLE: Record<string, string> = { admin: "Admin", staff: "ဆိုင်ဝန်ထမ်း", manager: "မန်နေဂျာ" };

export default function MoreScreen() {
  const insets = useSafeAreaInsets();
  const { user, shop, shops, switchShop, logout } = useAuth();
  const chevron = <ChevronRight size={18} color={color.faint} />;

  function confirmLogout() {
    if (Platform.OS === "web") return void logout();
    Alert.alert("အကောင့်က ထွက်မလား?", undefined, [
      { text: "မထွက်တော့ပါ", style: "cancel" },
      { text: "ထွက်မယ်", style: "destructive", onPress: logout },
    ]);
  }

  const list = (items: { label: string; href: Href; icon: LucideIcon }[]) => (
    <Card padded={false}>
      {items.map((l, i) => (
        <ListRow key={l.label} icon={l.icon} iconTone="neutral" title={l.label} last={i === items.length - 1} onPress={() => router.push(l.href)} right={chevron} />
      ))}
    </Card>
  );

  return (
    <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: insets.top }}>
      <View style={{ backgroundColor: color.surface, borderBottomWidth: 1, borderBottomColor: color.line }}>
        <View style={{ minHeight: 56, justifyContent: "center", paddingHorizontal: space.l, width: "100%", maxWidth, alignSelf: "center" }}>
          <T size="title">နောက်ထပ်</T>
        </View>
      </View>
      <StatusBars />
      <ScrollView>
        <View style={{ width: "100%", maxWidth, alignSelf: "center", padding: space.l, gap: space.l }}>
          {shops.length > 1 && (
            <Section label="ဆိုင်">
              <Card padded={false}>
                {shops.map((sh, i) => (
                  <ListRow
                    key={sh.key}
                    icon={Store}
                    iconTone={sh.key === shop ? "accent" : "neutral"}
                    title={sh.name}
                    sub={sh.sandbox ? "စမ်းသပ် ဆိုင်" : undefined}
                    selected={sh.key === shop}
                    last={i === shops.length - 1}
                    onPress={() => switchShop(sh.key)}
                    right={sh.key === shop ? <Check size={22} color={color.accent} strokeWidth={2.4} /> : undefined}
                  />
                ))}
              </Card>
            </Section>
          )}
          {user?.roles.includes("admin") && <PushSettings />}
          <Section label="မှတ်တမ်းများ">{list(HISTORIES)}</Section>
          <Section label="လုပ်ဆောင်ချက်များ">{list(ACTIONS)}</Section>
          <Section label="အကောင့်">
            <Card padded={false}>
              <ListRow icon={UserRound} iconTone="neutral" title={user?.displayName ?? user?.username ?? ""} sub={`@${user?.username} · ${(user?.roles ?? []).map((r) => ROLE[r] ?? r).join(", ")}`} />
              <ListRow icon={LogOut} iconTone="danger" title="ထွက်မယ်" last onPress={confirmLogout} />
            </Card>
          </Section>
          <T size="small" tone="muted" center>
            LGY app 0.5.0
          </T>
        </View>
      </ScrollView>
    </View>
  );
}
