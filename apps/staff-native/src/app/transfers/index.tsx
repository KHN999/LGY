import { router } from "expo-router";
import { Truck } from "lucide-react-native";
import { HistoryList } from "@/components/history-list";
import { describe, type TransferEvent } from "@/lib/transfers";
import { dateOf, num, timeOf } from "@/lib/format";

/** Past transfers; tap one for its slip. */
export default function TransfersScreen() {
  return (
    <HistoryList<TransferEvent>
      title="ပစ္စည်းပို့ မှတ်တမ်း"
      path="/transfers"
      searchPlaceholder="ပစ္စည်း ရှာရန်"
      empty="ပို့ထားတာ မရှိသေးပါ"
      newLabel="ဆိုင်ပို့"
      newHref="/transfer"
      row={(t) => {
        const d = describe(t);
        return {
          key: t.id,
          icon: Truck,
          title: `${d.from} → ${d.to}`,
          sub: [`${dateOf(t.occurredAt)} ${timeOf(t.occurredAt)}`, d.lines.map((l) => `${l.label} ×${num(l.qty)}`).join(" · "), d.driver ? `${d.driver} ${num(d.fee)}` : null, t.notes]
            .filter(Boolean)
            .join("\n"),
          right: `${num(d.pieces)} ထည်`,
          voided: !!t.voidedAt,
          onPress: () => router.push(`/transfers/${t.id}`),
        };
      }}
    />
  );
}
