import { useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { router, type Href } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Banknote,
  CalendarDays,
  ClipboardList,
  History,
  Moon,
  Package,
  ReceiptText,
  Scissors,
  ShoppingBag,
  Sparkles,
  Truck,
  type LucideIcon,
} from "lucide-react-native";
import { ActivityList } from "@/components/activity-list";
import { DateSheet } from "@/components/date-sheet";
import { StatusBars } from "@/components/status-bars";
import { Button, Card, Empty, ErrorBox, Loading, Section, T } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { useStaffDate, ymdLabel } from "@/lib/staff-date";
import { color, maxWidth, radius, space } from "@/lib/theme";
import { useToday } from "@/lib/today";

const ACTIONS: { icon: LucideIcon; label: string; href: Href }[] = [
  { icon: Banknote, label: "ငွေလက်ခံ", href: "/receive" },
  { icon: ReceiptText, label: "ကုန်ကျစရိတ်", href: "/expense" },
  { icon: ClipboardList, label: "အကြွေးစာရင်း", href: "/debts" },
  { icon: Truck, label: "ဆိုင်ပို့", href: "/transfer" },
  { icon: Scissors, label: "အလိပ်ဖြတ်", href: "/cut" },
  { icon: Sparkles, label: "အရည်အသွေး မြင့်", href: "/wash" },
  { icon: Package, label: "ဆိုင် လက်ကျန်", href: "/stock" },
  { icon: History, label: "စတော့ လှုပ်ရှားမှု", href: "/movements" },
  { icon: Moon, label: "ဆိုင်သိမ်း", href: "/close" },
];

function Tile({ icon: Icon, label, href }: { icon: LucideIcon; label: string; href: Href }) {
  return (
    <Pressable onPress={() => router.push(href)} accessibilityRole="button" style={({ pressed }) => [s.tile, pressed && { backgroundColor: color.lineSoft }]}>
      <Icon size={26} color={color.accent} strokeWidth={1.8} />
      <T size="small" bold center lines={2}>
        {label}
      </T>
    </Pressable>
  );
}

export default function HomeScreen() {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const { ymd, isToday, setYmd } = useStaffDate();
  const { data, error, refreshing, refresh } = useToday(ymd);
  const [pickDate, setPickDate] = useState(false);

  return (
    <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: insets.top }}>
      <View style={s.header}>
        <View style={s.headerInner}>
          <View style={{ flex: 1 }}>
            <T size="title">LGY ဆိုင်</T>
            <T size="small" tone="muted" lines={1}>
              {user?.displayName ?? user?.username}
            </T>
          </View>
          <Pressable
            onPress={() => setPickDate(true)}
            accessibilityRole="button"
            accessibilityLabel="ရက်စွဲ ပြောင်းမယ်"
            style={[s.datePill, !isToday && { backgroundColor: "#FEF3C7", borderColor: "#F59E0B" }]}
          >
            <CalendarDays size={18} color={isToday ? color.accent : "#92400E"} />
            <T size="label" bold num style={{ color: isToday ? color.accent : "#92400E" }}>
              {isToday ? "ဒီနေ့" : ymdLabel(ymd)}
            </T>
          </Pressable>
        </View>
      </View>
      <StatusBars />

      <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[color.accent]} />}>
        <View style={s.content}>
          <ErrorBox message={error} />
          <Button label="ရောင်းမယ်" icon={ShoppingBag} onPress={() => router.push("/sell")} style={{ height: 64, borderRadius: radius.l }} />

          <View style={s.grid}>
            {ACTIONS.map((a) => (
              <Tile key={a.label} {...a} />
            ))}
          </View>

          <Section
            label={isToday ? "ဒီနေ့ နောက်ဆုံး မှတ်ထားတာ" : `${ymdLabel(ymd)} မှတ်ထားတာ`}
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
                <Empty>ဘာမှ မရှိသေးပါ</Empty>
              </Card>
            ) : data ? (
              <ActivityList items={data.items.slice(0, 5)} />
            ) : null}
          </Section>
        </View>
      </ScrollView>
      <DateSheet open={pickDate} value={ymd} onPick={(d) => d && setYmd(d)} onClose={() => setPickDate(false)} />
    </View>
  );
}

const s = StyleSheet.create({
  header: { backgroundColor: color.surface, borderBottomWidth: 1, borderBottomColor: color.line },
  headerInner: { minHeight: 64, flexDirection: "row", alignItems: "center", gap: space.s, paddingHorizontal: space.l, paddingVertical: space.s, width: "100%", maxWidth, alignSelf: "center" },
  datePill: { flexDirection: "row", alignItems: "center", gap: 6, height: 40, paddingHorizontal: space.m, borderRadius: 20, borderWidth: 1, borderColor: color.line, backgroundColor: color.accentSoft },
  content: { width: "100%", maxWidth, alignSelf: "center", padding: space.l, gap: space.l },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: space.s },
  tile: { width: "31.8%", flexGrow: 1, height: 88, borderRadius: radius.l, borderWidth: 1, borderColor: color.line, backgroundColor: color.surface, alignItems: "center", justifyContent: "center", gap: 6, paddingHorizontal: 4 },
});
