import { useEffect, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { AmountInput } from "@/components/amount-input";
import { DEFAULT_PAY, PayMethodPicker, payFields, payProblem, type PayChoice } from "@/components/pay-method";
import { Button, Card, Chip, ErrorBox, Loading, Row, Screen, Section, T } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { invalidate } from "@/lib/cache";
import { ks, num } from "@/lib/format";
import { loadReceipt, type ReceiptData } from "@/lib/receipt";

/** Take more money against what is still owed on one sale. */
export default function SalePay() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { shop } = useAuth();
  const [r, setR] = useState<ReceiptData | null>(null);
  const [amount, setAmount] = useState(0);
  const [pay, setPay] = useState<PayChoice>(DEFAULT_PAY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadReceipt(Number(id))
      .then((d) => {
        setR(d);
        setAmount(d.remaining);
      })
      .catch((e) => setError(errorText(e)));
  }, [id]);

  async function save() {
    if (!r || amount <= 0) return;
    if (amount > r.remaining) return setError(`ကျန်ငွေ ${ks(r.remaining)} ထက် မများရပါ`);
    const problem = payProblem(amount, pay);
    if (problem) return setError(problem);
    setSaving(true);
    setError(null);
    try {
      await api.post(`/sales/${id}/payments`, { amount, ...payFields(amount, pay) });
      invalidate(`${shop}.customers`);
      router.back();
    } catch (e) {
      setError(errorText(e));
      setSaving(false);
    }
  }

  return (
    <Screen
      title={`အရောင်း #${id} · ငွေယူမယ်`}
      onBack={() => router.back()}
      footer={<Button label="သိမ်းမယ်" disabled={!r || amount <= 0} loading={saving} onPress={save} />}
    >
      {!r && !error ? (
        <Loading />
      ) : r ? (
        <>
          <Card>
            <Row style={{ justifyContent: "space-between" }}>
              <T bold lines={1} style={{ flexShrink: 1 }}>
                {r.customerName ?? "လမ်းသွား ဝယ်သူ"}
              </T>
              <T bold tone="danger" num>
                ကျန် {num(r.remaining)}
              </T>
            </Row>
          </Card>
          <Section label="ယူမယ့်ငွေ">
            <AmountInput label="ယူမယ့်ငွေ" value={amount} onChange={setAmount} />
            <Row style={{ flexWrap: "wrap" }}>
              <Chip label={`ကျန်သမျှ ${num(r.remaining)}`} on={amount === r.remaining} onPress={() => setAmount(r.remaining)} />
              {[10_000, 50_000, 100_000]
                .filter((v) => v < r.remaining)
                .map((v) => (
                  <Chip key={v} label={num(v)} on={amount === v} onPress={() => setAmount(v)} />
                ))}
            </Row>
          </Section>
          <Section label="ပေးချေပုံ">
            <PayMethodPicker amount={amount} value={pay} onChange={setPay} />
          </Section>
        </>
      ) : null}
      <ErrorBox message={error} />
    </Screen>
  );
}
