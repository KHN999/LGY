import { useCallback, useEffect, useState } from "react";
import { FlatList, Pressable, RefreshControl, StyleSheet, View, KeyboardAvoidingView } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Search } from "lucide-react-native";
import { DateFilter } from "@/components/date-filter";
import { StatusBars } from "@/components/status-bars";
import { Button, Card, Empty, ErrorBox, Field, Loading, Row, T } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { dateOf, num, timeOf, todayRange } from "@/lib/format";
import { color, maxWidth, radius, space } from "@/lib/theme";
import type { Page, Sale } from "@/lib/types";

const STATUS: Record<string, { label: string; bg: string; fg: string }> = {
  PAID: { label: "ပေးပြီး", bg: color.accentSoft, fg: color.accentDark },
  PARTIAL: { label: "တစ်စိတ်", bg: color.warnSoft, fg: color.warn },
  UNPAID: { label: "မပေးရသေး", bg: color.dangerSoft, fg: color.danger },
  VOID: { label: "ပယ်ဖျက်", bg: color.lineSoft, fg: color.muted },
};

/** All sales: search by buyer or number, filter by day, load more at the bottom. */
export default function SalesHistory() {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [day, setDay] = useState<string | null>(null);
  const [rows, setRows] = useState<Sale[] | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setSearch(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  const load = useCallback(
    async (p: number) => {
      const q = new URLSearchParams({ limit: "50", page: String(p), includeVoided: "true" });
      if (day) {
        const r = todayRange(day);
        q.set("fromDate", r.from);
        q.set("toDate", r.to);
      }
      if (search) q.set("search", search);
      try {
        const res = await api.get<Page<Sale>>(`/sales?${q}`);
        setRows((prev) => (p === 1 ? res.data : [...(prev ?? []), ...res.data]));
        setTotal(res.total);
        setPage(p);
        setError(null);
      } catch (e) {
        setError(errorText(e));
      }
    },
    [day, search],
  );

  useFocusEffect(
    useCallback(() => {
      load(1);
    }, [load]),
  );

  const header = (
    <View style={{ gap: space.m, paddingBottom: space.m }}>
      <View>
        <Field value={query} onChangeText={setQuery} placeholder="ဝယ်သူ အမည် သို့မဟုတ် နံပါတ်" autoCorrect={false} style={{ paddingLeft: 42 }} />
        <View style={{ position: "absolute", left: 14, top: 14 }} pointerEvents="none">
          <Search size={20} color={color.faint} />
        </View>
      </View>
      <DateFilter value={day} onChange={setDay} />
      <ErrorBox message={error} />
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: insets.top }}>
      <View style={{ backgroundColor: color.surface, borderBottomWidth: 1, borderBottomColor: color.line }}>
        <View style={{ minHeight: 56, justifyContent: "center", paddingHorizontal: space.l, width: "100%", maxWidth, alignSelf: "center" }}>
          <T size="title">အရောင်း မှတ်တမ်း</T>
        </View>
      </View>
      <StatusBars />
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <FlatList
        keyboardShouldPersistTaps="handled"
        data={rows ?? []}
        keyExtractor={(s) => String(s.id)}
        contentContainerStyle={{ padding: space.l, width: "100%", maxWidth, alignSelf: "center" }}
        ListHeaderComponent={header}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(1); setRefreshing(false); }} colors={[color.accent]} />}
        ListEmptyComponent={rows ? <Card><Empty>အရောင်း မရှိပါ</Empty></Card> : error ? undefined : <Loading />}
        ItemSeparatorComponent={() => <View style={{ height: space.s }} />}
        renderItem={({ item: s }) => {
          const st = STATUS[s.voidedAt ? "VOID" : s.status];
          const owe = s.grandTotal - s.paidAmount;
          return (
            <Pressable onPress={() => router.push(`/sales/${s.id}`)} accessibilityRole="button" style={({ pressed }) => [st && styles.row, pressed && { backgroundColor: color.lineSoft }]}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Row>
                  <T bold num>
                    #{s.id}
                  </T>
                  <T bold lines={1} style={{ flexShrink: 1 }}>
                    {s.customer?.name ?? s.customerName ?? "လမ်းသွား ဝယ်သူ"}
                  </T>
                </Row>
                <T size="small" tone="muted" num>
                  {dateOf(s.saleDate)} {timeOf(s.saleDate)}
                  {!s.voidedAt && owe > 0 ? ` · ကျန် ${num(owe)}` : ""}
                </T>
              </View>
              <View style={{ alignItems: "flex-end", gap: 4 }}>
                <T bold num style={s.voidedAt ? { textDecorationLine: "line-through", color: color.muted } : undefined}>
                  {num(s.grandTotal)}
                </T>
                <View style={[styles.pill, { backgroundColor: st.bg }]}>
                  <T size="small" bold style={{ color: st.fg }}>
                    {st.label}
                  </T>
                </View>
              </View>
            </Pressable>
          );
        }}
        ListFooterComponent={
          rows && rows.length < total ? (
            <Button label={`နောက်ထပ် ကြည့်မယ် (${rows.length}/${total})`} variant="secondary" size="control" onPress={() => load(page + 1)} style={{ marginTop: space.m }} />
          ) : undefined
        }
      />
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: space.m, padding: space.l, borderRadius: radius.l, borderWidth: 1, borderColor: color.line, backgroundColor: color.surface },
  pill: { paddingHorizontal: 10, paddingVertical: 2, borderRadius: 10 },
});
