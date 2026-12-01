import { Linking, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Banknote,
  Check,
  ChevronRight,
  ClipboardList,
  LogOut,
  Moon,
  Package,
  ReceiptText,
  Scissors,
  Sparkles,
  Store,
  Truck,
  type LucideIcon,
} from "lucide-react-native";
import { Card, ListRow, Section, T } from "@/components/ui";
import { WEB_BASE } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { color, maxWidth, space } from "@/lib/theme";
import { ScrollView } from "react-native";
import { router } from "expo-router";

/** Screens the app does not have yet open the same page on the website. */
const WEB_LINKS: { label: string; path: string; icon: LucideIcon }[] = [
  { label: "အကြွေးစာရင်း", path: "/staff/debts", icon: ClipboardList },
  { label: "ဆိုင်ပို့", path: "/staff/transfer", icon: Truck },
  { label: "အလိပ်ဖြတ်", path: "/staff/cut", icon: Scissors },
  { label: "အရည်အသွေး မြင့်", path: "/staff/wash", icon: Sparkles },
  { label: "ဆိုင် လက်ကျန်", path: "/staff/stock", icon: Package },
  { label: "ဆိုင်သိမ်း (နေ့စာရင်းပိတ်)", path: "/staff/close", icon: Moon },
];

export default function MoreScreen() {
  const insets = useSafeAreaInsets();
  const { user, shop, shops, switchShop, logout } = useAuth();
  const chevron = <ChevronRight size={18} color={color.faint} strokeWidth={2} />;

  return (
    <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: insets.top }}>
      <View style={{ backgroundColor: color.surface, borderBottomWidth: 1, borderBottomColor: color.line }}>
        <View style={{ height: 56, justifyContent: "center", paddingHorizontal: space.l, width: "100%", maxWidth, alignSelf: "center" }}>
          <T size="title">နောက်ထပ်</T>
        </View>
      </View>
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
                    selected={sh.key === shop}
                    last={i === shops.length - 1}
                    onPress={() => switchShop(sh.key)}
                    right={sh.key === shop ? <Check size={22} color={color.accent} strokeWidth={2.4} /> : undefined}
                  />
                ))}
              </Card>
            </Section>
          )}

          <Section label="ငွေ">
            <Card padded={false}>
              <ListRow icon={Banknote} title="ငွေလက်ခံ" onPress={() => router.push("/receive")} right={chevron} />
              <ListRow icon={ReceiptText} title="ကုန်ကျစရိတ်" last onPress={() => router.push("/expense")} right={chevron} />
            </Card>
          </Section>

          <Section label="website မှာ ဖွင့်မယ် (app ထဲ မကြာခင် ထည့်ပါမယ်)">
            <Card padded={false}>
              {WEB_LINKS.map((l, i) => (
                <ListRow
                  key={l.path}
                  icon={l.icon}
                  iconTone="neutral"
                  title={l.label}
                  last={i === WEB_LINKS.length - 1}
                  onPress={() => Linking.openURL(`${WEB_BASE}${l.path}`)}
                  right={chevron}
                />
              ))}
            </Card>
          </Section>

          <Section label="အကောင့်">
            <Card padded={false}>
              <ListRow icon={LogOut} iconTone="danger" title="ထွက်မယ်" sub={user?.displayName ?? user?.username} last onPress={logout} />
            </Card>
          </Section>
          <Pressable disabled>
            <T size="small" tone="muted" center>
              LGY app 0.2.0
            </T>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}
