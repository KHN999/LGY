import { Linking, Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Banknote, ReceiptText, ShoppingBag, Store, Truck, type LucideIcon } from "lucide-react-native";
import { ActivityList } from "@/components/activity-list";
import { Button, Card, Empty, ErrorBox, Loading, Row, Section, T } from "@/components/ui";
import { WEB_BASE } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { dateOf, ks, num } from "@/lib/format";
import { color, maxWidth, radius, space } from "@/lib/theme";
import { useToday } from "@/lib/today";

function Tile({ icon: Icon, label, onPress }: { icon: LucideIcon; label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [s.tile, pressed && { backgroundColor: color.lineSoft }]}
    >
      <Icon size={26} color={color.accent} strokeWidth={1.8} />
      <T size="label" bold center lines={1}>
        {label}
      </T>
    </Pressable>
  );
}

export default function HomeScreen() {
  const { user, shopName, shops } = useAuth();
  const insets = useSafeAreaInsets();
  const { data, error, refreshing, refresh } = useToday();
  const openWeb = (path: string) => Linking.openURL(`${WEB_BASE}${path}`);

  return (
    <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: insets.top }}>
      <View style={s.header}>
        <View style={s.headerInner}>
          <View style={{ flex: 1 }}>
            <T size="title">LGY ဆိုင်</T>
            <T size="small" tone="muted" lines={1}>
              {dateOf()} · {user?.displayName ?? user?.username}
            </T>
          </View>
          {shops.length > 1 && (
            <Pressable onPress={() => router.push("/more")} accessibilityRole="button" style={s.shopPill}>
              <Store size={16} color={color.accent} strokeWidth={2} />
              <T size="label" bold tone="accent" lines={1}>
                {shopName}
              </T>
            </Pressable>
          )}
        </View>
      </View>

      <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[color.accent]} />}>
        <View style={s.content}>
          <ErrorBox message={error} />
          <Card>
            <T size="label" tone="muted">
              ဒီနေ့ ရောင်းရငွေ
            </T>
            <T size="amount" num>
              {data ? ks(data.salesTotal) : "—"}
            </T>
            <View style={s.stats}>
              <View style={{ flex: 1 }}>
                <T size="small" tone="muted">
                  အရောင်း
                </T>
                <T bold num>
                  {data ? `${data.salesCount} ကြိမ်` : "—"}
                </T>
              </View>
              <View style={{ flex: 1 }}>
                <T size="small" tone="muted">
                  ငွေလက်ခံ
                </T>
                <T bold num>
                  {data ? num(data.received) : "—"}
                </T>
              </View>
              <View style={{ flex: 1 }}>
                <T size="small" tone="muted">
                  ကုန်ကျစရိတ်
                </T>
                <T bold num>
                  {data ? num(data.expenses) : "—"}
                </T>
              </View>
            </View>
          </Card>

          <Button label="ရောင်းမယ်" icon={ShoppingBag} onPress={() => router.push("/sell")} style={{ height: 64, borderRadius: radius.l }} />

          <Row gap={space.m}>
            <Tile icon={Banknote} label="ငွေလက်ခံ" onPress={() => openWeb("/staff/receive")} />
            <Tile icon={ReceiptText} label="ကုန်ကျစရိတ်" onPress={() => openWeb("/staff/expense")} />
            <Tile icon={Truck} label="ဆိုင်ပို့" onPress={() => openWeb("/staff/transfer")} />
          </Row>

          <Section
            label="ဒီနေ့ လုပ်ဆောင်ချက်"
            right={
              data && data.items.length > 5 ? (
                <Pressable onPress={() => router.push("/history")} hitSlop={8} accessibilityRole="button">
                  <T size="label" bold tone="accent">
                    အားလုံးကြည့်
                  </T>
                </Pressable>
              ) : undefined
            }
          >
            {!data && !error ? (
              <Loading />
            ) : data && data.items.length === 0 ? (
              <Card>
                <Empty>ဒီနေ့ ဘာမှ မရှိသေးပါ</Empty>
              </Card>
            ) : data ? (
              <ActivityList items={data.items.slice(0, 5)} />
            ) : null}
          </Section>
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  header: { backgroundColor: color.surface, borderBottomWidth: 1, borderBottomColor: color.line },
  headerInner: { minHeight: 64, flexDirection: "row", alignItems: "center", gap: space.s, paddingHorizontal: space.l, paddingVertical: space.s, width: "100%", maxWidth, alignSelf: "center" },
  shopPill: { flexDirection: "row", alignItems: "center", gap: 6, height: 36, paddingHorizontal: space.m, borderRadius: 18, backgroundColor: color.accentSoft, maxWidth: 160 },
  content: { width: "100%", maxWidth, alignSelf: "center", padding: space.l, gap: space.l },
  stats: { flexDirection: "row", gap: space.s, borderTopWidth: 1, borderTopColor: color.line, marginTop: space.m, paddingTop: space.m },
  tile: { flex: 1, height: 92, borderRadius: radius.l, borderWidth: 1, borderColor: color.line, backgroundColor: color.surface, alignItems: "center", justifyContent: "center", gap: 6, paddingHorizontal: 4 },
});
