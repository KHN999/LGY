import { useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import { ChevronRight, Search, UserPlus, UserRound, Users } from "lucide-react-native";
import { Button, Card, Empty, ErrorBox, Field, ListRow, Loading, Section, T } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { num } from "@/lib/format";
import { color, space } from "@/lib/theme";
import type { Customer, Page } from "@/lib/types";
import type { Buyer } from "./types";

// One list per shop for the session; reopening the sell screen does not refetch.
const cache = new Map<string, Customer[]>();

/** Step 1 — who is buying. */
export function BuyerStep({ shop, onPick }: { shop: string; onPick: (b: Buyer) => void }) {
  const [all, setAll] = useState<Customer[] | null>(cache.get(shop) ?? null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [newMode, setNewMode] = useState(false);
  const [newName, setNewName] = useState("");

  useEffect(() => {
    let alive = true;
    api
      .get<Page<Customer>>("/customers?limit=1000")
      .then((p) => {
        if (!alive) return;
        cache.set(shop, p.data);
        setAll(p.data);
      })
      .catch((e) => alive && !cache.get(shop) && setError(errorText(e)));
    return () => {
      alive = false;
    };
  }, [shop]);

  const shown = useMemo(() => {
    const list = all ?? [];
    const q = query.trim().normalize("NFC").toLowerCase();
    const hits = q
      ? list.filter((c) => c.name.normalize("NFC").toLowerCase().includes(q) || (c.contact ?? "").includes(q))
      : // No search: people who owe first (most repeat buyers), then the rest by name.
        [...list].sort((a, b) => (b.balance > 0 ? 1 : 0) - (a.balance > 0 ? 1 : 0) || a.name.localeCompare(b.name));
    return hits.slice(0, 40);
  }, [all, query]);

  if (newMode) {
    return (
      <View style={{ gap: space.l }}>
        <Field label="ဝယ်သူ အမည်" value={newName} onChangeText={setNewName} autoFocus placeholder="ဥပမာ — ဦးအောင်မြင့် (မန္တလေး)" />
        <T size="small" tone="muted">
          အရောင်း သိမ်းတဲ့အခါ ဒီအမည်နဲ့ ဝယ်သူ အသစ် သိမ်းပေးပါမယ်။ အကြွေး တင်လို့ ရပါတယ်။
        </T>
        <Button label="ရှေ့ဆက်" disabled={!newName.trim()} onPress={() => onPick({ type: "new", name: newName.trim() })} />
        <Button label="နောက်ပြန်" variant="secondary" onPress={() => setNewMode(false)} />
      </View>
    );
  }

  return (
    <View style={{ gap: space.l }}>
      <Card padded={false}>
        <ListRow
          icon={UserRound}
          iconTone="neutral"
          title="လမ်းသွား ဝယ်သူ"
          sub="တစ်ခါတည်း ဝယ်သူ · ငွေအပြည့် ချေ"
          onPress={() => onPick({ type: "walkin" })}
          right={<ChevronRight size={18} color={color.faint} />}
        />
        <ListRow
          icon={UserPlus}
          iconTone="accent"
          title="ဝယ်သူ အသစ်"
          sub="အမည် ရိုက်ပြီး သိမ်းမယ်"
          last
          onPress={() => setNewMode(true)}
          right={<ChevronRight size={18} color={color.faint} />}
        />
      </Card>

      <Section label="ဝယ်သူ ရှာမယ်">
        <View>
          <Field value={query} onChangeText={setQuery} placeholder="အမည် သို့မဟုတ် ဖုန်း" autoCorrect={false} style={{ paddingLeft: 42 }} />
          <View style={{ position: "absolute", left: 14, top: 14 }} pointerEvents="none">
            <Search size={20} color={color.faint} />
          </View>
        </View>
        <ErrorBox message={error} />
        {!all && !error ? (
          <Loading />
        ) : shown.length === 0 ? (
          <Card>
            <Empty>မတွေ့ပါ။ «ဝယ်သူ အသစ်» နဲ့ ထည့်နိုင်ပါတယ်။</Empty>
          </Card>
        ) : (
          <Card padded={false}>
            {shown.map((c, i) => (
              <ListRow
                key={c.id}
                icon={Users}
                iconTone={c.balance > 0 ? "danger" : "neutral"}
                title={c.name}
                sub={c.contact ?? (c.defaultKind === "RETAIL" ? "လက်လီ" : "လက်ကား")}
                last={i === shown.length - 1}
                onPress={() => onPick({ type: "customer", customer: c })}
                right={
                  c.balance > 0 ? (
                    <T size="label" bold tone="danger" num>
                      ကြွေး {num(c.balance)}
                    </T>
                  ) : undefined
                }
              />
            ))}
          </Card>
        )}
      </Section>
    </View>
  );
}
