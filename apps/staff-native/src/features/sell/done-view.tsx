import { useEffect, useState } from "react";
import { View } from "react-native";
import { CircleCheck, Printer, Share2 } from "lucide-react-native";
import { ReceiptCard } from "@/components/receipt-card";
import { Button, ErrorBox, Loading, Row, Screen, T } from "@/components/ui";
import { errorText } from "@/lib/api";
import { loadReceipt, printReceipt, shareReceipt, type ReceiptData } from "@/lib/receipt";
import { color, space } from "@/lib/theme";

/** After saving: the receipt itself, with print and share — no website needed. */
export function DoneView({ saleId, buyer, onHome, onAgain }: { saleId: number; buyer: string; onHome: () => void; onAgain: () => void }) {
  const [r, setR] = useState<ReceiptData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"print" | "share" | null>(null);

  useEffect(() => {
    loadReceipt(saleId)
      .then(setR)
      .catch((e) => setError(errorText(e)));
  }, [saleId]);

  async function run(kind: "print" | "share") {
    if (!r) return;
    setBusy(kind);
    setError(null);
    try {
      await (kind === "print" ? printReceipt(r) : shareReceipt(r));
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(null);
    }
  }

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
      <Row gap={space.m}>
        <Button label="ပရင့်ထုတ်" icon={Printer} variant="secondary" size="control" disabled={!r} loading={busy === "print"} onPress={() => run("print")} style={{ flex: 1 }} />
        <Button label="ပြေစာ ပို့မယ်" icon={Share2} variant="secondary" size="control" disabled={!r} loading={busy === "share"} onPress={() => run("share")} style={{ flex: 1 }} />
      </Row>
      <ErrorBox message={error} />
      {r ? <ReceiptCard r={r} /> : !error && <Loading />}
    </Screen>
  );
}
