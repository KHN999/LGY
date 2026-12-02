import { useState } from "react";
import { Alert, Platform, View } from "react-native";
import { router } from "expo-router";
import { Button, Card, Row, Screen, T } from "@/components/ui";
import { payFields } from "@/components/pay-method";
import { BuyerStep } from "@/features/sell/buyer-step";
import { DoneView } from "@/features/sell/done-view";
import { ItemsStep } from "@/features/sell/items-step";
import { PayStep, type PayResult } from "@/features/sell/pay-step";
import {
  buyerName,
  lineBody,
  type Buyer,
  type CartLine,
} from "@/features/sell/types";
import { api, errorText } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { invalidate } from "@/lib/cache";
import { say } from "@/lib/speak";
import { useStaffDate } from "@/lib/staff-date";
import { color } from "@/lib/theme";
import { ks, num } from "@/lib/format";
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
  const { backdateIso, resetToToday } = useStaffDate();
  const [step, setStep] = useState<Step>("buyer");
  const [buyer, setBuyer] = useState<Buyer | null>(null);
  const [kind, setKind] = useState<SaleKind>("WHOLESALE");
  const [lines, setLines] = useState<CartLine[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  // The cart list is showing: pin the total + next button to the bottom of the
  // screen, away from the list's edit and delete buttons.
  const [view, setView] = useState<"cart" | "pick" | "edit">("pick");
  const inCart = view === "cart";

  function reset() {
    setStep("buyer");
    setBuyer(null);
    setLines([]);
    setKind("WHOLESALE");
    setError(null);
    setDone(null);
  }

  function leave() {
    const close = () =>
      router.canGoBack() ? router.back() : router.replace("/");
    if (lines.length === 0 || step === "done") return close();
    if (Platform.OS === "web") return close();
    Alert.alert(
      "ဒီအရောင်းကို မသိမ်းဘဲ ထွက်မလား?",
      "ထည့်ထားတဲ့ ပစ္စည်းတွေ ပျောက်သွားပါမယ်။",
      [
        { text: "ဆက်ရောင်းမယ်", style: "cancel" },
        { text: "ထွက်မယ်", style: "destructive", onPress: close },
      ],
    );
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
        customerName:
          buyer.type === "new"
            ? buyer.name
            : buyer.type === "walkin"
              ? buyer.name || undefined
              : undefined,
        saveCustomer: buyer.type === "new" ? true : undefined,
        kind,
        items: lines.map(lineBody),
        paidAmount: r.paid > 0 ? r.paid : undefined,
        paymentMethod: r.paid > 0 ? tender.method : undefined,
        bankAmount:
          r.paid > 0 && "bankAmount" in tender ? tender.bankAmount : undefined,
        bank: r.paid > 0 ? tender.bank : undefined,
        notes: r.note || undefined,
        saleDate: backdateIso(),
      });
      resetToToday();
      say(`${lines.reduce((a, l) => a + l.qty, 0)} ထည် ရောင်းပြီးပါပြီ`);
      invalidate(`${shop}.stock`);
      invalidate(`${shop}.customers`);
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
    return (
      <DoneView
        saleId={done.id}
        buyer={done.buyer}
        onHome={leave}
        onAgain={reset}
      />
    );
  }

  return (
    <Screen
      title={STEP_TITLE[step]}
      onBack={back}
      scroll={!(step === "items" && view === "edit")}
      footer={
        step === "items" && inCart ? (
          <>
            <Row style={{ justifyContent: "space-between" }}>
              <T tone="muted">
                ပစ္စည်း {num(lines.reduce((a, l) => a + l.qty, 0))} ထည်
              </T>
              <T size="title" num>
                {ks(lines.reduce((a, l) => a + l.qty * l.unitPrice, 0))}
              </T>
            </Row>
            <Button
              label="ရှေ့ဆက် — ငွေရှင်းမယ်"
              disabled={lines.length === 0}
              onPress={() => setStep("pay")}
            />
          </>
        ) : undefined
      }
    >
      {step === "buyer" && (
        <BuyerStep
          onPick={(b) => {
            setBuyer(b);
            setKind(
              b.type === "walkin"
                ? "RETAIL"
                : b.type === "customer"
                  ? b.customer.defaultKind
                  : "WHOLESALE",
            );
            setStep("items");
          }}
        />
      )}
      {step === "items" && buyer && (
        <>
          {view !== "edit" && (
            <Card>
              <Row style={{ justifyContent: "space-between" }}>
                <T bold lines={1} style={{ flexShrink: 1 }}>
                  {buyerName(buyer)}
                </T>
                <View
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 2,
                    borderRadius: 10,
                    backgroundColor: color.lineSoft,
                  }}
                >
                  <T size="small" bold tone="muted">
                    {kind === "WHOLESALE" ? "လက်ကား" : "လက်လီ"}
                  </T>
                </View>
              </Row>
            </Card>
          )}
          <ItemsStep
            shop={shop}
            kind={kind}
            lines={lines}
            onLines={setLines}
            onView={setView}
          />
        </>
      )}
      {step === "pay" && buyer && (
        <PayStep
          buyer={buyer}
          lines={lines}
          saving={saving}
          error={error}
          onSave={save}
        />
      )}
    </Screen>
  );
}
