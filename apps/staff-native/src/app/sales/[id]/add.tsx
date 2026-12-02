import { useEffect, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { AmountInput } from "@/components/amount-input";
import { Button, Card, Chip, ErrorBox, Loading, Row, Screen, Section, T } from "@/components/ui";
import { ItemsStep } from "@/features/sell/items-step";
import { lineBody, type CartLine } from "@/features/sell/types";
import { api, errorText } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { invalidate } from "@/lib/cache";
import { ks, num } from "@/lib/format";
import { loadReceipt, type ReceiptData } from "@/lib/receipt";

/** The buyer came back for more: add items to the same sale (one receipt). */
export default function SaleAddItems() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { shop } = useAuth();
  const [r, setR] = useState<ReceiptData | null>(null);
  const [lines, setLines] = useState<CartLine[]>([]);
  const [view, setView] = useState<"cart" | "pick" | "edit">("pick");
  const inCart = view === "cart";
  const [step, setStep] = useState<"items" | "pay">("items");
  const [paid, setPaid] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadReceipt(Number(id))
      .then(setR)
      .catch((e) => setError(errorText(e)));
  }, [id]);

  const total = lines.reduce((a, l) => a + l.qty * l.unitPrice, 0);
  const walkin = r?.customerId === null;

  async function save() {
    if (lines.length === 0) return;
    const p = walkin ? total : Math.min(paid, total);
    setSaving(true);
    setError(null);
    try {
      await api.post(`/sales/${id}/add-items`, { items: lines.map(lineBody), paidAmount: p > 0 ? p : undefined });
      invalidate(`${shop}.stock`);
      invalidate(`${shop}.customers`);
      router.back();
    } catch (e) {
      setError(errorText(e));
      setSaving(false);
    }
  }

  if (!r)
    return (
      <Screen title={`အရောင်း #${id} · ထပ်ထည့်`} onBack={() => router.back()}>
        {error ? <ErrorBox message={error} /> : <Loading />}
      </Screen>
    );

  if (step === "pay") {
    return (
      <Screen
        title={`အရောင်း #${id} · ငွေ`}
        onBack={() => setStep("items")}
        footer={<Button label="ဒီအရောင်းထဲ ထည့်မယ်" loading={saving} onPress={save} />}
      >
        <Card>
          <Row style={{ justifyContent: "space-between" }}>
            <T tone="muted">ထပ်ထည့်တဲ့ ပစ္စည်း</T>
            <T size="title" num>
              {ks(total)}
            </T>
          </Row>
        </Card>
        {walkin ? (
          <T tone="muted">တစ်ခါတည်း ဝယ်သူမို့ ငွေအပြည့် ({ks(total)}) ငွေသားနဲ့ ယူပါမယ်</T>
        ) : (
          <Section label="အခု ပေးငွေ (ငွေသား)">
            <AmountInput label="အခု ပေးငွေ" value={paid} onChange={(v) => setPaid(Math.min(v, total))} />
            <Row style={{ flexWrap: "wrap" }}>
              <Chip label={`အပြည့် ${num(total)}`} on={paid === total} onPress={() => setPaid(total)} />
              <Chip label="အကြွေး (မပေးသေး)" on={paid === 0} onPress={() => setPaid(0)} />
            </Row>
          </Section>
        )}
        <ErrorBox message={error} />
      </Screen>
    );
  }

  return (
    <Screen
      title={`အရောင်း #${id} · ထပ်ထည့်`}
      onBack={() => router.back()}
      scroll={view !== "edit"}
      footer={
        inCart ? (
          <>
            <Row style={{ justifyContent: "space-between" }}>
              <T tone="muted">ထပ်ထည့် {num(lines.reduce((a, l) => a + l.qty, 0))} ထည်</T>
              <T size="title" num>
                {ks(total)}
              </T>
            </Row>
            <Button
              label="ရှေ့ဆက်"
              disabled={lines.length === 0}
              onPress={() => {
                setPaid(r.remaining === 0 ? total : 0);
                setStep("pay");
              }}
            />
          </>
        ) : undefined
      }
    >
      {view !== "edit" && (
        <Card>
          <T bold>{r.customerName ?? "လမ်းသွား ဝယ်သူ"}</T>
        </Card>
      )}
      <ItemsStep shop={shop} kind={r.kind} lines={lines} onLines={setLines} onView={setView} />
    </Screen>
  );
}
