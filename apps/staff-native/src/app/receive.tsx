import { useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { CircleCheck, Search, Users } from "lucide-react-native";
import { AmountInput } from "@/components/amount-input";
import { DEFAULT_PAY, PayMethodPicker, payFields, payProblem, type PayChoice } from "@/components/pay-method";
import { Button, Card, Chip, Empty, ErrorBox, Field, ListRow, Loading, Row, Screen, Section, T } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { ks, num } from "@/lib/format";
import { color, space } from "@/lib/theme";
import type { Customer, Page } from "@/lib/types";

interface PaymentResult {
  id: number;
  amount: number;
  customerName: string;
  balanceAfter: number;
}

/** Money received against a customer's debt. */
export default function ReceiveScreen() {
  const { shop } = useAuth();
  const [debtors, setDebtors] = useState<Customer[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [amount, setAmount] = useState(0);
  const [pay, setPay] = useState<PayChoice>(DEFAULT_PAY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<PaymentResult | null>(null);

  useEffect(() => {
    api
      .get<Page<Customer>>("/customers?limit=1000")
      .then((p) => setDebtors(p.data.filter((c) => c.balance > 0).sort((a, b) => b.balance - a.balance)))
      .catch((e) => setLoadError(errorText(e)));
  }, [shop]);

  const shown = useMemo(() => {
    const q = query.trim().normalize("NFC").toLowerCase();
    return (debtors ?? []).filter((c) => !q || c.name.normalize("NFC").toLowerCase().includes(q) || (c.contact ?? "").includes(q));
  }, [debtors, query]);

  async function save() {
    if (!customer || amount <= 0) return;
    const problem = payProblem(amount, pay);
    if (problem) return setError(problem);
    setSaving(true);
    setError(null);
    try {
      const r = await api.post<PaymentResult>("/customer-payments", { customerId: customer.id, amount, ...payFields(amount, pay) });
      setDone(r);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setSaving(false);
    }
  }

  const close = () => (router.canGoBack() ? router.back() : router.replace("/"));

  if (done) {
    return (
      <Screen
        title="ငွေလက်ခံ"
        footer={
          <Row gap={space.m}>
            <Button label="ပင်မသို့" variant="secondary" onPress={close} style={{ flex: 1 }} />
            <Button
              label="ထပ်လက်ခံမယ်"
              onPress={() => {
                setDone(null);
                setCustomer(null);
                setAmount(0);
                setPay(DEFAULT_PAY);
                setDebtors(null);
                api.get<Page<Customer>>("/customers?limit=1000").then((p) => setDebtors(p.data.filter((c) => c.balance > 0)));
              }}
              style={{ flex: 1 }}
            />
          </Row>
        }
      >
        <View style={{ alignItems: "center", gap: space.s, paddingTop: space.l }}>
          <CircleCheck size={64} color={color.accent} strokeWidth={1.6} />
          <T size="title">{ks(done.amount)} လက်ခံပြီးပါပြီ</T>
          <T tone="muted">{done.customerName}</T>
        </View>
        <Card>
          <Row style={{ justifyContent: "space-between" }}>
            <T tone="muted">ကျန်ကြွေး</T>
            <T size="title" num tone={done.balanceAfter > 0 ? "danger" : "accent"}>
              {ks(done.balanceAfter)}
            </T>
          </Row>
        </Card>
      </Screen>
    );
  }

  if (!customer) {
    return (
      <Screen title="ငွေလက်ခံ · ဝယ်သူ" onBack={close}>
        <View>
          <Field value={query} onChangeText={setQuery} placeholder="အမည် သို့မဟုတ် ဖုန်း" autoCorrect={false} style={{ paddingLeft: 42 }} />
          <View style={{ position: "absolute", left: 14, top: 14 }} pointerEvents="none">
            <Search size={20} color={color.faint} />
          </View>
        </View>
        <ErrorBox message={loadError} />
        <Section label="ကြွေးရှိသူများ">
          {!debtors && !loadError ? (
            <Loading />
          ) : shown.length === 0 ? (
            <Card>
              <Empty>ကြွေးရှိသူ မတွေ့ပါ</Empty>
            </Card>
          ) : (
            <Card padded={false}>
              {shown.slice(0, 60).map((c, i, arr) => (
                <ListRow
                  key={c.id}
                  icon={Users}
                  iconTone="danger"
                  title={c.name}
                  sub={c.contact ?? undefined}
                  last={i === arr.length - 1}
                  onPress={() => setCustomer(c)}
                  right={
                    <T bold tone="danger" num>
                      {num(c.balance)}
                    </T>
                  }
                />
              ))}
            </Card>
          )}
        </Section>
      </Screen>
    );
  }

  const after = Math.max(0, customer.balance - amount);
  return (
    <Screen title="ငွေလက်ခံ" onBack={() => setCustomer(null)}>
      <Card>
        <Row style={{ justifyContent: "space-between" }}>
          <T bold lines={1} style={{ flexShrink: 1 }}>
            {customer.name}
          </T>
          <T bold tone="danger" num>
            ကြွေး {num(customer.balance)}
          </T>
        </Row>
      </Card>
      <Section label="လက်ခံငွေ">
        <AmountInput label="လက်ခံငွေ" value={amount} onChange={setAmount} />
        <Row style={{ flexWrap: "wrap" }}>
          <Chip label={`အကုန်ဆပ် ${num(customer.balance)}`} on={amount === customer.balance} onPress={() => setAmount(customer.balance)} />
          {[50_000, 100_000, 500_000]
            .filter((v) => v < customer.balance)
            .map((v) => (
              <Chip key={v} label={num(v)} on={amount === v} onPress={() => setAmount(v)} />
            ))}
        </Row>
      </Section>
      <Section label="ပေးချေပုံ">
        <PayMethodPicker amount={amount} value={pay} onChange={setPay} />
      </Section>
      <Card>
        <Row style={{ justifyContent: "space-between" }}>
          <T tone="muted">ကျန်မည့်ကြွေး</T>
          <T bold num>
            {ks(after)}
          </T>
        </Row>
        {amount > customer.balance && (
          <T size="small" tone="warn" style={{ marginTop: space.s }}>
            ကြွေးထက် ပိုလက်ခံရင် ကြိုတင်ငွေအဖြစ် မှတ်ပါမယ်
          </T>
        )}
      </Card>
      <ErrorBox message={error} />
      <Button label="သိမ်းမယ်" disabled={amount <= 0} loading={saving} onPress={save} />
    </Screen>
  );
}
