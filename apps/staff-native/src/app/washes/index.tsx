import { router } from "expo-router";
import { Sparkles } from "lucide-react-native";
import { HistoryList } from "@/components/history-list";
import { dateOf, num, timeOf } from "@/lib/format";

interface WashEvent {
  id: number;
  occurredAt: string;
  notes: string | null;
  voidedAt: string | null;
  lines: { direction: "IN" | "OUT"; qty: number; itemTypeId: number; itemType?: { labelMy: string } }[];
}

/** Past washes; tap one to correct it. */
export default function WashesScreen() {
  return (
    <HistoryList<WashEvent>
      title="အရည်အသွေး မြင့် မှတ်တမ်း"
      path="/wash"
      searchPlaceholder="ပစ္စည်း ရှာရန်"
      empty="မှတ်တမ်း မရှိသေးပါ"
      newLabel="အရည်အသွေး မြင့်"
      newHref="/wash"
      row={(e) => {
        const ins = e.lines.filter((l) => l.direction === "IN");
        const pieces = ins.reduce((a, l) => a + l.qty, 0);
        return {
          key: e.id,
          icon: Sparkles,
          title: ins.map((l) => `${l.itemType?.labelMy ?? `#${l.itemTypeId}`} ×${num(l.qty)}`).join(" · ") || "—",
          sub: [`${dateOf(e.occurredAt)} ${timeOf(e.occurredAt)}`, e.notes].filter(Boolean).join("\n"),
          right: `${num(pieces)} ထည်`,
          voided: !!e.voidedAt,
          onPress: e.voidedAt ? undefined : () => router.push(`/washes/${e.id}`),
        };
      }}
    />
  );
}
