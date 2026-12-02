import { useMemo, useState, type ReactNode } from "react";
import { View } from "react-native";
import { Search, Users } from "lucide-react-native";
import { useCustomers } from "@/lib/data";
import { num } from "@/lib/format";
import { matches } from "@/lib/search";
import { color, space } from "@/lib/theme";
import type { Customer } from "@/lib/types";
import { Card, Empty, ErrorBox, Field, ListRow, Loading, T } from "./ui";

/**
 * Searchable customer list (works offline from the phone's copy). Debtors
 * first when not searching. `debtorsOnly` limits it to people who owe.
 */
export function CustomerList({
  onPick,
  debtorsOnly,
  limit = 60,
  idle,
}: {
  onPick: (c: Customer) => void;
  debtorsOnly?: boolean;
  limit?: number;
  /** Shown between the search box and the list only while nothing is typed. */
  idle?: ReactNode;
}) {
  const { customers, error } = useCustomers();
  const [query, setQuery] = useState("");

  const shown = useMemo(() => {
    const list = (customers ?? []).filter((c) => !debtorsOnly || c.balance > 0);
    const hits = query.trim()
      ? list.filter((c) => matches(query, c.name, c.contact))
      : [...list].sort((a, b) => (debtorsOnly ? b.balance - a.balance : (b.balance > 0 ? 1 : 0) - (a.balance > 0 ? 1 : 0) || a.name.localeCompare(b.name)));
    return hits.slice(0, limit);
  }, [customers, query, debtorsOnly, limit]);

  return (
    <View style={{ gap: space.s }}>
      <View>
        <Field value={query} onChangeText={setQuery} placeholder="အမည် သို့မဟုတ် ဖုန်း ရှာရန်" autoCorrect={false} style={{ paddingLeft: 42 }} />
        <View style={{ position: "absolute", left: 14, top: 14 }} pointerEvents="none">
          <Search size={20} color={color.faint} />
        </View>
      </View>
      {!query.trim() && idle}
      <ErrorBox message={error} />
      {!customers && !error ? (
        <Loading />
      ) : shown.length === 0 ? (
        <Card>
          <Empty>{debtorsOnly ? "ကြွေးရှိသူ မတွေ့ပါ" : "မတွေ့ပါ"}</Empty>
        </Card>
      ) : (
        <Card padded={false}>
          {shown.map((c, i) => (
            <ListRow
              key={c.id}
              icon={Users}
              iconTone={c.balance > 0 ? "danger" : "neutral"}
              title={c.name}
              sub={c.contact ?? undefined}
              last={i === shown.length - 1}
              onPress={() => onPick(c)}
              right={
                c.balance > 0 ? (
                  <T size="label" bold tone="danger" num>
                    {num(c.balance)}
                  </T>
                ) : undefined
              }
            />
          ))}
        </Card>
      )}
    </View>
  );
}
