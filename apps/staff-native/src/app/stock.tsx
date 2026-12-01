import { useMemo, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { ChevronRight, Search } from "lucide-react-native";
import { Card, Empty, ErrorBox, Field, Loading, Row, Screen, Segmented, T } from "@/components/ui";
import { PLACE_LABEL, useStock, type Place } from "@/lib/data";
import { num } from "@/lib/format";
import { matches } from "@/lib/search";
import { color, radius, space } from "@/lib/theme";

/** What is on hand at the shop (or warehouse); tap an item for its movements. */
export default function StockScreen() {
  const [place, setPlace] = useState<Place>("SHOP");
  const [query, setQuery] = useState("");
  const { rows, error, refresh, loading } = useStock(place);
  const shown = useMemo(() => (rows ?? []).filter((r) => r.qty !== 0 && matches(query, r.labelMy)), [rows, query]);
  const total = shown.reduce((a, r) => a + r.qty, 0);

  return (
    <Screen title="လက်ကျန်" onBack={() => (router.canGoBack() ? router.back() : router.replace("/"))} scroll={false}>
      <ScrollView refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh} colors={[color.accent]} />} contentContainerStyle={{ gap: space.m, paddingBottom: space.xl }}>
        <Segmented
          options={[
            { value: "SHOP" as const, label: PLACE_LABEL.SHOP },
            { value: "WAREHOUSE" as const, label: PLACE_LABEL.WAREHOUSE },
            { value: "IN_TRANSIT" as const, label: PLACE_LABEL.IN_TRANSIT },
          ]}
          value={place}
          onChange={setPlace}
        />
        <View>
          <Field value={query} onChangeText={setQuery} placeholder="ပစ္စည်း ရှာရန်" style={{ paddingLeft: 42 }} />
          <View style={{ position: "absolute", left: 14, top: 14 }} pointerEvents="none">
            <Search size={20} color={color.faint} />
          </View>
        </View>
        <ErrorBox message={error} />
        {!rows && !error ? (
          <Loading />
        ) : shown.length === 0 ? (
          <Card>
            <Empty>လက်ကျန် မရှိပါ</Empty>
          </Card>
        ) : (
          <>
            <Row style={{ justifyContent: "space-between" }}>
              <T tone="muted">{shown.length} မျိုး</T>
              <T bold num>
                စုစုပေါင်း {num(total)} ထည်
              </T>
            </Row>
            {shown.map((r) => (
              <Pressable
                key={r.itemTypeId}
                onPress={() => router.push(`/movements?itemTypeId=${r.itemTypeId}&location=${place}`)}
                accessibilityRole="button"
                style={({ pressed }) => [s.row, pressed && { backgroundColor: color.lineSoft }]}
              >
                <T bold style={{ flex: 1 }}>
                  {r.labelMy}
                </T>
                <T size="title" num tone={r.qty < 0 ? "danger" : "ink"}>
                  {num(r.qty)}
                </T>
                <ChevronRight size={18} color={color.faint} />
              </Pressable>
            ))}
            {shown.some((r) => r.qty < 0) && (
              <T size="small" tone="muted">
                အနီရောင် အနုတ်ဂဏန်း — လက်ကျန်ထက် ပိုရောင်းထားလို့ပါ။ စာရင်း ညှိဖို့ လိုပါတယ်။
              </T>
            )}
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: space.m, minHeight: 60, paddingHorizontal: space.l, borderRadius: radius.l, borderWidth: 1, borderColor: color.line, backgroundColor: color.surface },
});
