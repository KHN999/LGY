import { useState } from "react";
import { Linking, RefreshControl, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ActivityList } from "@/components/activity-list";
import { Button, Card, Chip, Empty, ErrorBox, Loading, Row, T } from "@/components/ui";
import { WEB_BASE } from "@/lib/api";
import { color, maxWidth, space } from "@/lib/theme";
import { useToday, type ActivityKind } from "@/lib/today";

const FILTERS: { value: ActivityKind | "all"; label: string }[] = [
  { value: "all", label: "အားလုံး" },
  { value: "sale", label: "အရောင်း" },
  { value: "receive", label: "ငွေလက်ခံ" },
  { value: "expense", label: "ကုန်ကျစရိတ်" },
];

export default function HistoryScreen() {
  const insets = useSafeAreaInsets();
  const { data, error, refreshing, refresh } = useToday();
  const [filter, setFilter] = useState<ActivityKind | "all">("all");
  const rows = (data?.items ?? []).filter((a) => filter === "all" || a.kind === filter);

  return (
    <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: insets.top }}>
      <View style={{ backgroundColor: color.surface, borderBottomWidth: 1, borderBottomColor: color.line }}>
        <View style={{ height: 56, justifyContent: "center", paddingHorizontal: space.l, width: "100%", maxWidth, alignSelf: "center" }}>
          <T size="title">ဒီနေ့ မှတ်တမ်း</T>
        </View>
      </View>
      <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[color.accent]} />}>
        <View style={{ width: "100%", maxWidth, alignSelf: "center", padding: space.l, gap: space.m }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <Row>
              {FILTERS.map((f) => (
                <Chip key={f.value} label={f.label} on={filter === f.value} onPress={() => setFilter(f.value)} />
              ))}
            </Row>
          </ScrollView>
          <ErrorBox message={error} />
          {!data && !error ? (
            <Loading />
          ) : rows.length === 0 ? (
            <Card>
              <Empty>မှတ်တမ်း မရှိသေးပါ</Empty>
            </Card>
          ) : (
            <ActivityList items={rows} />
          )}
          <T size="small" tone="muted" center>
            ပြင်ဆင်ခြင်း၊ ပယ်ဖျက်ခြင်းနဲ့ ရက်အဟောင်းတွေကို website မှာ ကြည့်ပါ
          </T>
          <Button label="အရောင်း မှတ်တမ်း (website)" variant="secondary" size="control" onPress={() => Linking.openURL(`${WEB_BASE}/staff/sales`)} />
        </View>
      </ScrollView>
    </View>
  );
}
