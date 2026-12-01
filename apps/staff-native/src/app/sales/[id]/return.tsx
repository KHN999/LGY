import { useEffect, useState } from "react";
import { View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { AmountInput } from "@/components/amount-input";
import { QtyStepper } from "@/components/qty-stepper";
import { Button, Card, ErrorBox, Field, Loading, Row, Screen, Section, T } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { invalidate } from "@/lib/cache";
import { ks, num } from "@/lib/format";
import { loadReceipt, type ReceiptData } from "@/lib/receipt";
import { useStaffDate } from "@/lib/staff-date";
import { color, space } from "@/lib/theme";

/** Goods brought back: how many of each line, and how much cash goes back. */
export default function SaleReturn() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { shop } = useAuth();
  const { backdateIso, resetToToday } = useStaffDate();
  const [r, setR] = useState<ReceiptData | null>(null);
  const [qty, setQty] = useState<Record<number, number>>({});
  const [refund, setRefund] = useState<number | null>(null);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadReceipt(Number(id))
      .then(setR)
      .catch((e) => setError(errorText(e)));
  }, [id]);

  const lines = (r?.saleLines ?? []).filter((l) => !l.external && l.qty - l.returned > 0);
  const value = lines.reduce((a, l) => a + (qty[l.id] ?? 0) * l.unitPrice, 0);
  const refundAmount = refund ?? value;

  async function save() {
    const items = lines
      .filter((l) => (qty[l.id] ?? 0) > 0)
      .map((l) => ({ saleLineId: l.id, ...(l.itemTypeId !== null ? { itemTypeId: l.itemTypeId } : { itemName: l.label }), qty: qty[l.id], unitPrice: l.unitPrice }));
    if (items.length === 0) return setError("ပြန်အမ်းမယ့် ပစ္စည်း ရွေးပါ");
    setSaving(true);
    setError(null);
    try {
      await api.post("/returns", { saleId: Number(id), items, refundAmount: Math.min(refundAmount, value), notes: notes.trim() || undefined, returnDate: backdateIso() });
      resetToToday();
      invalidate(`${shop}.stock`);
      invalidate(`${shop}.customers`);
      router.back();
    } catch (e) {
      setError(errorText(e));
      setSaving(false);
    }
  }

  return (
    <Screen
      title={`အရောင်း #${id} · ပြန်အမ်း`}
      onBack={() => router.back()}
      footer={<Button label="ပြန်အမ်းမှု သိမ်းမယ်" disabled={value <= 0} loading={saving} onPress={save} />}
    >
      {!r && !error ? (
        <Loading />
      ) : r ? (
        <>
          <Section label="ပြန်လာတဲ့ ပစ္စည်း">
            <Card padded={false}>
              {lines.map((l, i) => {
                const left = l.qty - l.returned;
                return (
                  <View key={l.id} style={{ padding: space.l, gap: space.s, borderBottomWidth: i < lines.length - 1 ? 1 : 0, borderBottomColor: color.lineSoft }}>
                    <Row style={{ justifyContent: "space-between" }}>
                      <T bold lines={1} style={{ flexShrink: 1 }}>
                        {l.label}
                      </T>
                      <T size="small" tone="muted" num>
                        {num(l.unitPrice)} · ပြန်အမ်းလို့ရ {num(left)}
                      </T>
                    </Row>
                    <QtyStepper value={qty[l.id] ?? 0} max={left} onChange={(v) => { setQty({ ...qty, [l.id]: v }); setRefund(null); }} />
                  </View>
                );
              })}
            </Card>
          </Section>
          <Card>
            <Row style={{ justifyContent: "space-between" }}>
              <T tone="muted">ပြန်အမ်းတန်ဖိုး</T>
              <T size="title" num>
                {ks(value)}
              </T>
            </Row>
          </Card>
          <Section label="ငွေပြန်ပေး (ငွေသား)">
            <AmountInput label="ငွေပြန်ပေး" value={refundAmount} onChange={(v) => setRefund(Math.min(v, value))} />
            <T size="small" tone="muted">
              ငွေ မပြန်ပေးဘဲ ကြွေးထဲက နုတ်ရင် 0 ထားပါ
            </T>
          </Section>
          <Field label="အကြောင်းရင်း (မထည့်လည်းရ)" value={notes} onChangeText={setNotes} maxLength={500} />
        </>
      ) : null}
      <ErrorBox message={error} />
    </Screen>
  );
}
