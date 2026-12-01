import { useState } from "react";
import { Alert, Linking, Platform, View } from "react-native";
import { router } from "expo-router";
import { CircleCheck } from "lucide-react-native";
import { Button, Card, Row, Screen, T } from "@/components/ui";
import { payFields } from "@/components/pay-method";
import { BuyerStep } from "@/features/sell/buyer-step";
import { ItemsStep } from "@/features/sell/items-step";
import { PayStep, type PayResult } from "@/features/sell/pay-step";
import { buyerName, type Buyer, type CartLine } from "@/features/sell/types";
import { api, errorText, WEB_BASE } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { ks, num } from "@/lib/format";
import { color, space } from "@/lib/theme";
import type { SaleKind } from "@/lib/types";

type Step = "buyer" | "items" | "pay" | "done";

interface Done {
  id: number;
  buyer: string;
  lines: CartLine[];
  total: number;
  paid: number;
}

const STEP_TITLE: Record<Step, string> = {
  buyer: "ရောင်းမယ် · ဝယ်သူ",
  items: "ရောင်းမယ် · ပစ္စည်း",
  pay: "ရောင်းမယ် · ငွေရှင်း",
  done: "သိမ်းပြီးပါပြီ",
};

/** The sell flow: buyer → items (quantity and price per item) → payment → done. */
export default function SellScreen() {
  const { shop } = useAuth();
  const [step, setStep] = useState<Step>("buyer");
  const [buyer, setBuyer] = useState<Buyer | null>(null);
  const [kind, setKind] = useState<SaleKind>("WHOLESALE");
  const [lines, setLines] = useState<CartLine[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  // The cart list is showing: pin the total + next button to the bottom of the
  // screen, away from the list's edit and delete buttons.
  const [inCart, setInCart] = useState(false);

  function reset() {
    setStep("buyer");
    setBuyer(null);
    setLines([]);
    setKind("WHOLESALE");
    setError(null);
    setDone(null);
  }

  function leave() {
    const close = () => (router.canGoBack() ? router.back() : router.replace("/"));
    if (lines.length === 0 || step === "done") return close();
    if (Platform.OS === "web") return close();
    Alert.alert("ဒီအရောင်းကို မသိမ်းဘဲ ထွက်မလား?", "ထည့်ထားတဲ့ ပစ္စည်းတွေ ပျောက်သွားပါမယ်။", [
      { text: "ဆက်ရောင်းမယ်", style: "cancel" },
      { text: "ထွက်မယ်", style: "destructive", onPress: close },
    ]);
  }

  function back() {
    if (step === "pay") setStep("items");
    else if (step === "items") setStep("buyer");
    else leave();
  }

  async function save(r: PayResult) {
    if (!buyer) return;
    setSaving(true);
    setError(null);
    const tender = payFields(r.paid, r.pay);
    try {
      const sale = await api.post<{ id: number }>("/sales", {
        customerId: buyer.type === "customer" ? buyer.customer.id : undefined,
        customerName: buyer.type === "new" ? buyer.name : undefined,
        saveCustomer: buyer.type === "new" ? true : undefined,
        kind,
        items: lines.map((l) => ({ itemTypeId: l.item.itemTypeId, qty: l.qty, unitPrice: l.unitPrice })),
        paidAmount: r.paid > 0 ? r.paid : undefined,
        paymentMethod: r.paid > 0 ? tender.method : undefined,
        bankAmount: r.paid > 0 && "bankAmount" in tender ? tender.bankAmount : undefined,
        bank: r.paid > 0 ? tender.bank : undefined,
        notes: r.note || undefined,
      });
      setDone({
        id: sale.id,
        buyer: buyerName(buyer),
        lines,
        total: lines.reduce((a, l) => a + l.qty * l.unitPrice, 0),
        paid: r.paid,
      });
      setStep("done");
    } catch (e) {
      setError(errorText(e));
    } finally {
      setSaving(false);
    }
  }

  if (step === "done" && done) {
    const owe = done.total - done.paid;
    return (
      <Screen
        title={STEP_TITLE.done}
        footer={
          <Row gap={space.m}>
            <Button label="ပင်မသို့" variant="secondary" onPress={leave} style={{ flex: 1 }} />
            <Button label="ထပ်ရောင်းမယ်" onPress={reset} style={{ flex: 1 }} />
          </Row>
        }
      >
        <View style={{ alignItems: "center", gap: space.s, paddingTop: space.l }}>
          <CircleCheck size={64} color={color.accent} strokeWidth={1.6} />
          <T size="title">အရောင်း #{done.id} သိမ်းပြီးပါပြီ</T>
          <T tone="muted">{done.buyer}</T>
        </View>
        <Card>
          {done.lines.map((l, i) => (
            <Row key={i} style={{ justifyContent: "space-between", marginBottom: space.s }}>
              <T lines={1} style={{ flexShrink: 1 }}>
                {l.item.labelMy} × {num(l.qty)}
              </T>
              <T num>{num(l.qty * l.unitPrice)}</T>
            </Row>
          ))}
          <Row style={{ justifyContent: "space-between", borderTopWidth: 1, borderTopColor: color.line, paddingTop: space.s }}>
            <T bold>စုစုပေါင်း</T>
            <T bold num>
              {ks(done.total)}
            </T>
          </Row>
          <Row style={{ justifyContent: "space-between", marginTop: space.s }}>
            <T tone="muted">ပေးငွေ</T>
            <T num>{ks(done.paid)}</T>
          </Row>
          {owe > 0 && (
            <Row style={{ justifyContent: "space-between", marginTop: space.s }}>
              <T bold tone="danger">
                ဒီအရောင်း ကြွေး
              </T>
              <T bold tone="danger" num>
                {ks(owe)}
              </T>
            </Row>
          )}
        </Card>
        <Button
          label="ဘောက်ချာ ကြည့်/ပရင့် (website)"
          variant="secondary"
          size="control"
          onPress={() => Linking.openURL(`${WEB_BASE}/staff/sales/${done.id}`)}
        />
      </Screen>
    );
  }

  return (
    <Screen
      title={STEP_TITLE[step]}
      onBack={back}
      footer={
        step === "items" && inCart ? (
          <>
            <Row style={{ justifyContent: "space-between" }}>
              <T tone="muted">ပစ္စည်း {num(lines.reduce((a, l) => a + l.qty, 0))} ထည်</T>
              <T size="title" num>
                {ks(lines.reduce((a, l) => a + l.qty * l.unitPrice, 0))}
              </T>
            </Row>
            <Button label="ရှေ့ဆက် — ငွေရှင်းမယ်" disabled={lines.length === 0} onPress={() => setStep("pay")} />
          </>
        ) : undefined
      }
    >
      {step === "buyer" && (
        <BuyerStep
          shop={shop}
          onPick={(b) => {
            setBuyer(b);
            setKind(b.type === "walkin" ? "RETAIL" : b.type === "customer" ? b.customer.defaultKind : "WHOLESALE");
            setStep("items");
          }}
        />
      )}
      {step === "items" && buyer && (
        <>
          <Card>
            <Row style={{ justifyContent: "space-between" }}>
              <T tone="muted">ဝယ်သူ</T>
              <T bold lines={1} style={{ flexShrink: 1 }}>
                {buyerName(buyer)}
              </T>
            </Row>
          </Card>
          <ItemsStep
            shop={shop}
            kind={kind}
            onKind={setKind}
            lines={lines}
            onLines={setLines}
            canChangeKind={buyer.type !== "walkin"}
            onCartView={setInCart}
          />
        </>
      )}
      {step === "pay" && buyer && <PayStep buyer={buyer} lines={lines} saving={saving} error={error} onSave={save} />}
    </Screen>
  );
}
