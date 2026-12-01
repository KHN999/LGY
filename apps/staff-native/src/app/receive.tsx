import { useEffect, useState } from "react";
import { View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { CircleCheck, History } from "lucide-react-native";
import { AmountInput } from "@/components/amount-input";
import { CustomerList } from "@/components/customer-picker";
import { DEFAULT_PAY, PayMethodPicker, payFields, payProblem, type PayChoice } from "@/components/pay-method";
import { PaymentReceiptPanel } from "@/components/payment-receipt-card";
import { Button, Card, Chip, ErrorBox, IconButton, Row, Screen, Section, T } from "@/components/ui";
import { ApiError, api, errorText } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { invalidate } from "@/lib/cache";
import { say } from "@/lib/speak";
import { useCustomers } from "@/lib/data";
import { BANK_LABEL, dateOf, ks, num, timeOf } from "@/lib/format";
import { loadShop, type PaymentReceiptData } from "@/lib/receipt";
import { useStaffDate, ymdLabel } from "@/lib/staff-date";
import { color, space } from "@/lib/theme";
import type { Customer } from "@/lib/types";

interface PaymentResult {
  id: number;
  paymentDate: string;
  customerName: string;
  amount: number;
  bankAmount: number;
  bank: string | null;
  method: string;
  balanceAfter: number;
}

/** Money received against a customer's debt, ending on the payment receipt. */
export default function ReceiveScreen() {
  const { shop } = useAuth();
  const params = useLocalSearchParams<{ customerId?: string }>();
  const { customers } = useCustomers();
  const { backdateIso, resetToToday } = useStaffDate();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [amount, setAmount] = useState(0);
  const [pay, setPay] = useState<PayChoice>(DEFAULT_PAY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [closedDay, setClosedDay] = useState<string | null>(null);
  const [done, setDone] = useState<PaymentReceiptData | null>(null);

  // Opened from a customer's ledger: start with that customer.
  useEffect(() => {
    if (!customer && params.customerId && customers) {
      const c = customers.find((x) => x.id === Number(params.customerId));
      if (c) setCustomer(c);
    }
  }, [params.customerId, customers, customer]);

  async function save(allowClosedDay = false) {
    if (!customer || amount <= 0) return;
    const problem = payProblem(amount, pay);
    if (problem) return setError(problem);
    setSaving(true);
    setError(null);
    setClosedDay(null);
    try {
      const [r, shopInfo] = await Promise.all([
        api.post<PaymentResult>("/customer-payments", {
          customerId: customer.id,
          amount,
          ...payFields(amount, pay),
          paymentDate: backdateIso(),
          ...(allowClosedDay ? { allowClosedDay: true } : {}),
        }),
        loadShop("ပြေစာ"),
      ]);
      invalidate(`${shop}.customers`);
      resetToToday();
      say(`${r.amount} ကျပ် လက်ခံပြီးပါပြီ`);
      setDone({
        paymentId: r.id,
        date: dateOf(r.paymentDate),
        time: timeOf(r.paymentDate),
        customerName: r.customerName,
        amount: r.amount,
        bankAmount: r.method === "BANK_TRANSFER" ? r.amount : r.bankAmount ?? 0,
        bankName: r.bank ? BANK_LABEL[r.bank] ?? r.bank : null,
        balanceAfter: r.balanceAfter,
        shop: shopInfo,
      });
    } catch (e) {
      const body = e instanceof ApiError ? e.body : undefined;
      if (body?.code === "DAY_CLOSED" && !allowClosedDay) setClosedDay(body.day ?? "");
      else setError(errorText(e));
    } finally {
      setSaving(false);
    }
  }

  const close = () => (router.canGoBack() ? router.back() : router.replace("/"));
  const historyButton = <IconButton icon={History} label="ငွေလက်ခံ မှတ်တမ်း" onPress={() => router.push("/receive-history")} />;

  if (done) {
    return (
      <Screen
        title="ငွေလက်ခံ"
        footer={
          <Row gap={space.m}>
            <Button label="ပြီးပြီ" variant="secondary" onPress={close} style={{ flex: 1 }} />
            <Button
              label="ထပ်လက်ခံမယ်"
              onPress={() => {
                setDone(null);
                setCustomer(null);
                setAmount(0);
                setPay(DEFAULT_PAY);
              }}
              style={{ flex: 1 }}
            />
          </Row>
        }
      >
        <View style={{ alignItems: "center", gap: space.xs }}>
          <CircleCheck size={48} color={color.accent} strokeWidth={1.6} />
          <T size="title">{ks(done.amount)} လက်ခံပြီးပါပြီ</T>
        </View>
        <PaymentReceiptPanel p={done} />
      </Screen>
    );
  }

  if (!customer) {
    return (
      <Screen title="ငွေလက်ခံ · ဝယ်သူ ရွေးပါ" onBack={close} right={historyButton}>
        <CustomerList debtorsOnly onPick={setCustomer} />
      </Screen>
    );
  }

  const after = customer.balance - amount;
  return (
    <Screen
      title="ငွေလက်ခံ"
      onBack={() => setCustomer(null)}
      right={historyButton}
      footer={<Button label="သိမ်းမယ်" disabled={amount <= 0} loading={saving} onPress={() => save()} />}
    >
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
          {[10_000, 50_000, 100_000, 500_000]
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
          <T tone="muted">{after >= 0 ? "ကျန်မည့်ကြွေး" : "ကြိုတင်ငွေ ဖြစ်မယ်"}</T>
          <T bold num>
            {ks(Math.abs(after))}
          </T>
        </Row>
      </Card>
      {closedDay !== null && (
        <View style={{ gap: space.s, padding: space.m, borderRadius: 12, backgroundColor: color.warnSoft }}>
          <T tone="warn">
            {ymdLabel(closedDay)} ရဲ့ နေ့စာရင်း ပိတ်ပြီးသားပါ။ သိမ်းထားတဲ့ နေ့ပိတ်စာရင်းက မပြောင်းတဲ့အတွက် ဒီငွေက အဲဒီနေ့ ရေတွက်ထားတဲ့ ငွေသားထဲ မပါပါ။
          </T>
          <Button label="ဒီနေ့မှာပဲ သိမ်းမယ်" size="control" loading={saving} onPress={() => save(true)} style={{ backgroundColor: color.warn }} />
        </View>
      )}
      <ErrorBox message={error} />
    </Screen>
  );
}
