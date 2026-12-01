import { useCallback, useEffect, useState } from "react";
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from "react-native";
import { router, useFocusEffect, type Href } from "expo-router";
import { ChevronRight, Plus, Search, type LucideIcon } from "lucide-react-native";
import { api, errorText } from "@/lib/api";
import { color, maxWidth, radius, space } from "@/lib/theme";
import { Card, Empty, ErrorBox, Field, IconButton, Loading, Screen, T } from "./ui";

export interface HistoryRow {
  key: number;
  icon: LucideIcon;
  title: string;
  /** Lines separated by "\n". */
  sub: string;
  right?: string;
  voided?: boolean;
  onPress?: () => void;
}

/** Searchable history list for stock records (transfers, cuts, washes). */
export function HistoryList<T>({
  title,
  path,
  searchPlaceholder,
  empty,
  newLabel,
  newHref,
  row,
}: {
  title: string;
  path: string;
  searchPlaceholder: string;
  empty: string;
  newLabel: string;
  newHref: Href;
  row: (item: T) => HistoryRow;
}) {
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [items, setItems] = useState<T[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setSearch(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  const load = useCallback(async () => {
    try {
      setItems(await api.get<T[]>(`${path}${search ? `?search=${encodeURIComponent(search)}` : ""}`));
      setError(null);
    } catch (e) {
      setError(errorText(e));
    }
  }, [path, search]);
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return (
    <Screen title={title} onBack={() => (router.canGoBack() ? router.back() : router.replace("/"))} right={<IconButton icon={Plus} label={newLabel} onPress={() => router.push(newHref)} />} scroll={false}>
      <FlatList
        data={items ?? []}
        keyExtractor={(x) => String(row(x).key)}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} colors={[color.accent]} />}
        contentContainerStyle={{ gap: space.s, paddingBottom: space.xl, width: "100%", maxWidth, alignSelf: "center" }}
        ListHeaderComponent={
          <View style={{ gap: space.s, paddingBottom: space.s }}>
            <View>
              <Field value={query} onChangeText={setQuery} placeholder={searchPlaceholder} autoCorrect={false} style={{ paddingLeft: 42 }} />
              <View style={{ position: "absolute", left: 14, top: 14 }} pointerEvents="none">
                <Search size={20} color={color.faint} />
              </View>
            </View>
            <ErrorBox message={error} />
          </View>
        }
        ListEmptyComponent={items ? <Card><Empty>{empty}</Empty></Card> : error ? undefined : <Loading />}
        renderItem={({ item }) => {
          const r = row(item);
          const Icon = r.icon;
          return (
            <Pressable onPress={r.onPress} disabled={!r.onPress} accessibilityRole={r.onPress ? "button" : undefined} style={({ pressed }) => [s.row, pressed && { backgroundColor: color.lineSoft }]}>
              <View style={s.icon}>
                <Icon size={20} color={r.voided ? color.faint : color.accent} />
              </View>
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <T bold style={r.voided ? { textDecorationLine: "line-through", color: color.muted } : undefined}>
                  {r.title}
                  {r.voided ? "  · ပယ်ဖျက်" : ""}
                </T>
                <T size="small" tone="muted">
                  {r.sub}
                </T>
              </View>
              {!!r.right && (
                <T bold num>
                  {r.right}
                </T>
              )}
              {r.onPress && <ChevronRight size={18} color={color.faint} />}
            </Pressable>
          );
        }}
      />
    </Screen>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: space.m, padding: space.l, borderRadius: radius.l, borderWidth: 1, borderColor: color.line, backgroundColor: color.surface },
  icon: { width: 40, height: 40, borderRadius: radius.m, backgroundColor: color.accentSoft, alignItems: "center", justifyContent: "center" },
});
