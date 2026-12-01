import { View } from "react-native";
import { router } from "expo-router";
import { Banknote, ReceiptText, ShoppingBag } from "lucide-react-native";
import type { Activity } from "@/lib/today";
import { Card, ListRow, T } from "./ui";

const ICON = {
  sale: { icon: ShoppingBag, tone: "accent" as const },
  receive: { icon: Banknote, tone: "info" as const },
  expense: { icon: ReceiptText, tone: "warn" as const },
};

export function ActivityList({ items }: { items: Activity[] }) {
  return (
    <Card padded={false}>
      {items.map((a, i) => (
        <ListRow
          key={a.key}
          icon={ICON[a.kind].icon}
          iconTone={ICON[a.kind].tone}
          title={a.title}
          sub={a.sub}
          last={i === items.length - 1}
          onPress={a.saleId ? () => router.push(`/receipt/${a.saleId}`) : undefined}
          right={
            <View style={{ alignItems: "flex-end" }}>
              <T bold num tone={a.kind === "expense" ? "warn" : "ink"}>
                {a.kind === "expense" ? "−" : "+"}
                {a.amount.toLocaleString("en-US")}
              </T>
              <T size="small" tone="muted" num>
                {a.time}
              </T>
            </View>
          }
        />
      ))}
    </Card>
  );
}
