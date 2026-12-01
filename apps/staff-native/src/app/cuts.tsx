import { Scissors } from "lucide-react-native";
import { HistoryList } from "@/components/history-list";
import { dateOf, num, timeOf } from "@/lib/format";

interface CutEvent {
  id: number;
  occurredAt: string;
  notes: string | null;
  voidedAt: string | null;
  lines: { direction: "IN" | "OUT"; qty: number; itemTypeId: number; itemType?: { labelMy: string } }[];
}

/** Past cuts: which roll, how many, what pieces came out. */
export default function CutsScreen() {
  return (
    <HistoryList<CutEvent>
      title="အလိပ်ဖြတ် မှတ်တမ်း"
      path="/cuts"
      searchPlaceholder="အလိပ် / ပစ္စည်း ရှာရန်"
      empty="အလိပ်ဖြတ် မရှိသေးပါ"
      newLabel="အလိပ်ဖြတ်"
      newHref="/cut"
      row={(e) => {
        const outs = e.lines.filter((l) => l.direction === "OUT");
        const ins = e.lines.filter((l) => l.direction === "IN");
        const name = (l: CutEvent["lines"][number]) => l.itemType?.labelMy ?? `#${l.itemTypeId}`;
        const rolls = outs.reduce((a, l) => a + l.qty, 0);
        const pieces = ins.reduce((a, l) => a + l.qty, 0);
        return {
          key: e.id,
          icon: Scissors,
          title: `${outs.map(name).join(", ") || "—"}${rolls ? ` · ${num(rolls)} လိပ်` : ""}`,
          sub: [`${dateOf(e.occurredAt)} ${timeOf(e.occurredAt)}`, ins.map((l) => `${name(l)} ×${num(l.qty)}`).join(" · "), e.notes].filter(Boolean).join("\n"),
          right: `${num(pieces)} ကွင်း`,
          voided: !!e.voidedAt,
        };
      }}
    />
  );
}
