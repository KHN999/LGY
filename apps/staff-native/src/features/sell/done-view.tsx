import { View } from "react-native";
import { CircleCheck } from "lucide-react-native";
import { ReceiptPanel } from "@/components/receipt-panel";
import { Button, Row, Screen, T } from "@/components/ui";
import { color, space } from "@/lib/theme";

/** After saving: the receipt itself, with print and share — no website needed. */
export function DoneView({ saleId, buyer, onHome, onAgain }: { saleId: number; buyer: string; onHome: () => void; onAgain: () => void }) {
  return (
    <Screen
      title="သိမ်းပြီးပါပြီ"
      footer={
        <Row gap={space.m}>
          <Button label="ပင်မသို့" variant="secondary" onPress={onHome} style={{ flex: 1 }} />
          <Button label="ထပ်ရောင်းမယ်" onPress={onAgain} style={{ flex: 1 }} />
        </Row>
      }
    >
      <View style={{ alignItems: "center", gap: space.xs, paddingTop: space.s }}>
        <CircleCheck size={48} color={color.accent} strokeWidth={1.6} />
        <T size="title">အရောင်း #{saleId} သိမ်းပြီးပါပြီ</T>
        <T tone="muted">{buyer}</T>
      </View>
      <ReceiptPanel saleId={saleId} />
    </Screen>
  );
}
