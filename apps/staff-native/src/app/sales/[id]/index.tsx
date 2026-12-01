import { useCallback, useState } from "react";
import { Alert, Platform, View } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { Banknote, Plus, Undo2 } from "lucide-react-native";
import { ReceiptPanel } from "@/components/receipt-panel";
import { Button, Card, ErrorBox, IconButton, ListRow, Notice, Row, Screen, Section, T } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { invalidate } from "@/lib/cache";
import { num } from "@/lib/format";
import { loadReceipt, type ReceiptData } from "@/lib/receipt";
import { space } from "@/lib/theme";

/** A saved sale: its receipt, returns, and what can still be done with it. */
export default function SaleDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const saleId = Number(id);
  const { shop } = useAuth();
  const [r, setR] = useState<ReceiptData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    loadReceipt(saleId)
      .then((d) => {
        setR(d);
        setError(null);
      })
      .catch((e) => setError(errorText(e)));
  }, [saleId]);
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  function cancelReturn(returnId: number) {
    const go = async () => {
      try {
        await api.post(`/returns/${returnId}/void`, {});
        invalidate(`${shop}.stock`);
        invalidate(`${shop}.customers`);
        load();
      } catch (e) {
        setError(errorText(e));
      }
    };
    if (Platform.OS === "web") return void go();
    Alert.alert("ဒီပြန်အမ်းမှုကို ပယ်ဖျက်မလား?", "ပြန်အမ်းထားတဲ့ ပစ္စည်းနဲ့ ငွေ စာရင်းက ပြန်ပယ်ပါမယ်။", [
      { text: "မလုပ်တော့ပါ", style: "cancel" },
      { text: "ပယ်ဖျက်မယ်", style: "destructive", onPress: go },
    ]);
  }

  const canAct = r && !r.voided;
  const canReturn = canAct && r.saleLines.some((l) => !l.external && l.qty - l.returned > 0);
  return (
    <Screen
      title={`အရောင်း #${id}`}
      onBack={() => (router.canGoBack() ? router.back() : router.replace("/history"))}
      footer={
        canAct ? (
          <Row gap={space.s}>
            {r.remaining > 0 && <Button label="ငွေယူမယ်" icon={Banknote} size="control" onPress={() => router.push(`/sales/${saleId}/pay`)} style={{ flex: 1 }} />}
            <Button label="ထပ်ထည့်" icon={Plus} variant="secondary" size="control" onPress={() => router.push(`/sales/${saleId}/add`)} style={{ flex: 1 }} />
            {canReturn && <Button label="ပြန်အမ်း" icon={Undo2} variant="secondary" size="control" onPress={() => router.push(`/sales/${saleId}/return`)} style={{ flex: 1 }} />}
          </Row>
        ) : undefined
      }
    >
      <ErrorBox message={error} />
      {r?.voided && <Notice tone="warn">ဒီအရောင်းကို ပယ်ဖျက်ထားပါတယ်</Notice>}
      <ReceiptPanel saleId={saleId} data={r} />
      {r && r.returns.length > 0 && (
        <Section label="ပြန်အမ်းမှုများ">
          <Card padded={false}>
            {r.returns.map((x, i) => (
              <ListRow
                key={x.id}
                icon={Undo2}
                iconTone="warn"
                title={`${x.date} · ${num(x.pieces)} ထည် · ${num(x.total)}`}
                sub={[x.refund > 0 ? `ငွေပြန်ပေး ${num(x.refund)}` : "ငွေ မပြန်ပေး", x.notes].filter(Boolean).join(" · ")}
                last={i === r.returns.length - 1}
                right={!r.voided ? <IconButton icon={Undo2} label="ပြန်အမ်းမှု ပယ်ဖျက်" onPress={() => cancelReturn(x.id)} /> : undefined}
              />
            ))}
          </Card>
          <T size="small" tone="muted">
            ညာဘက် ခလုတ်နဲ့ မှားထည့်ထားတဲ့ ပြန်အမ်းမှုကို ပယ်ဖျက်နိုင်ပါတယ်
          </T>
        </Section>
      )}
      <View style={{ height: space.s }} />
    </Screen>
  );
}
