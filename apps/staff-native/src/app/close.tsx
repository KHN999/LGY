import { useCallback, useState } from "react";
import { Alert, Platform, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Lock } from "lucide-react-native";
import { AmountInput } from "@/components/amount-input";
import { Button, Card, ErrorBox, Field, Loading, Notice, Row, Screen, Section, T } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { ks, num } from "@/lib/format";
import { useStaffDate, ymdLabel } from "@/lib/staff-date";
import { color, space } from "@/lib/theme";

interface Preview {
  date: string;
  openingCash: number;
  receivedTotal: number;
  paidOutTotal: number;
  expectedCash: number;
  receivedBreakdown: { customerPayments: number; salePaidNow: number };
  paidOutBreakdown: { supplierPayments: number; tailorPayments: number; expenses: number; refunds: number };
  alreadyClosed: boolean;
}

/** End of day: count the drawer, compare with what the system expects, keep some for tomorrow. */
export default function CloseScreen() {
  const { ymd, isToday } = useStaffDate();
  const [p, setP] = useState<Preview | null>(null);
  const [counted, setCounted] = useState<number | null>(null);
  const [keep, setKeep] = useState(0);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const load = useCallback(() => {
    setP(null);
    api
      .get<Preview>(`/daily-close/preview${isToday ? "" : `?date=${ymd}`}`)
      .then((d) => {
        setP(d);
        setCounted(null);
      })
      .catch((e) => setError(errorText(e)));
  }, [ymd, isToday]);
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const countedCash = counted ?? p?.expectedCash ?? 0;
  const diff = p ? countedCash - p.expectedCash : 0;
  const takeHome = Math.max(0, countedCash - keep);

  async function submit() {
    if (!p) return;
    const go = async () => {
      setSaving(true);
      setError(null);
      try {
        await api.post("/daily-close", { date: p.date, countedCash, carryForward: Math.min(keep, countedCash), notes: notes.trim() || undefined });
        setDone(true);
      } catch (e) {
        setError(errorText(e));
      } finally {
        setSaving(false);
      }
    };
    if (Platform.OS === "web") return void go();
    Alert.alert(`${ymdLabel(p.date)} ဆိုင်သိမ်းမလား?`, `ရေတွက်ငွေ ${ks(countedCash)} · မနက်ဖြန်အတွက် ${ks(keep)}`, [
      { text: "မလုပ်တော့ပါ", style: "cancel" },
      { text: "သိမ်းမယ်", onPress: go },
    ]);
  }

  const close = () => (router.canGoBack() ? router.back() : router.replace("/"));
  if (done && p) {
    return (
      <Screen title="ဆိုင်သိမ်း" footer={<Button label="ပြီးပြီ" onPress={close} />}>
        <Notice>{ymdLabel(p.date)} ဆိုင်သိမ်းပြီးပါပြီ</Notice>
        <Card>
          <Row style={{ justifyContent: "space-between" }}>
            <T tone="muted">အိမ်ယူ</T>
            <T size="title" num>
              {ks(takeHome)}
            </T>
          </Row>
          <Row style={{ justifyContent: "space-between" }}>
            <T tone="muted">မနက်ဖြန်အတွက်</T>
            <T bold num>
              {ks(keep)}
            </T>
          </Row>
        </Card>
      </Screen>
    );
  }

  const line = (label: string, value: number, sign?: "+" | "−", sub = false) => (
    <Row style={{ justifyContent: "space-between", paddingLeft: sub ? space.l : 0 }}>
      <T size={sub ? "small" : "body"} tone={sub ? "muted" : "ink"} style={{ flexShrink: 1 }}>
        {label}
      </T>
      <T size={sub ? "small" : "body"} num bold={!sub} tone={sign === "+" ? "accent" : sign === "−" ? "danger" : sub ? "muted" : "ink"}>
        {sign ?? ""}
        {num(value)}
      </T>
    </Row>
  );

  return (
    <Screen
      title={`ဆိုင်သိမ်း · ${p ? ymdLabel(p.date) : ""}`}
      onBack={close}
      footer={p && !p.alreadyClosed ? <Button label="ဆိုင်သိမ်းမယ်" icon={Lock} loading={saving} onPress={submit} /> : undefined}
    >
      <ErrorBox message={error} />
      {!p && !error ? (
        <Loading />
      ) : p ? (
        <>
          {p.alreadyClosed && <Notice tone="warn">ဒီနေ့ ဆိုင်သိမ်းပြီးသားပါ</Notice>}
          <Card style={{ gap: 6 }}>
            {line("မနေ့က ချန်ထားငွေ", p.openingCash)}
            {line("ရငွေ", p.receivedTotal, "+")}
            {line("အရောင်းနဲ့ ပေးငွေ", p.receivedBreakdown.salePaidNow, undefined, true)}
            {line("ကြွေးဆပ်ငွေ", p.receivedBreakdown.customerPayments, undefined, true)}
            {line("ပေးငွေ", p.paidOutTotal, "−")}
            {p.paidOutBreakdown.expenses > 0 && line("ကုန်ကျစရိတ်", p.paidOutBreakdown.expenses, undefined, true)}
            {p.paidOutBreakdown.supplierPayments > 0 && line("အလိပ်ဆိုင် ပေးငွေ", p.paidOutBreakdown.supplierPayments, undefined, true)}
            {p.paidOutBreakdown.tailorPayments > 0 && line("ချုပ်ခ", p.paidOutBreakdown.tailorPayments, undefined, true)}
            {p.paidOutBreakdown.refunds > 0 && line("ငွေပြန်အမ်း", p.paidOutBreakdown.refunds, undefined, true)}
            <Row style={{ justifyContent: "space-between", flexWrap: "wrap", borderTopWidth: 1, borderTopColor: color.line, paddingTop: space.s, marginTop: space.xs }}>
              <T bold>ရှိရမယ့် ငွေသား</T>
              <T size="title" num>
                {ks(p.expectedCash)}
              </T>
            </Row>
          </Card>
          {!p.alreadyClosed && (
            <>
              <Section label="လက်ထဲ ရေတွက်ငွေ">
                <AmountInput label="ရေတွက်ငွေ" value={countedCash} onChange={setCounted} />
                <View style={{ padding: space.m, borderRadius: 12, backgroundColor: diff === 0 ? color.accentSoft : diff < 0 ? color.dangerSoft : color.infoSoft }}>
                  <Row style={{ justifyContent: "space-between" }}>
                    <T bold tone={diff === 0 ? "accent" : diff < 0 ? "danger" : "ink"}>
                      {diff === 0 ? "ကိုက်ပါတယ်" : diff < 0 ? "လိုနေပါတယ်" : "ပိုနေပါတယ်"}
                    </T>
                    <T bold num tone={diff < 0 ? "danger" : "ink"}>
                      {diff === 0 ? "" : ks(Math.abs(diff))}
                    </T>
                  </Row>
                </View>
              </Section>
              <Section label="မနက်ဖြန်အတွက် ချန်ထားမယ်">
                <AmountInput label="ချန်ထားငွေ" value={keep} onChange={(v) => setKeep(Math.min(v, countedCash))} />
                <Row style={{ justifyContent: "space-between" }}>
                  <T tone="muted">အိမ်ယူ</T>
                  <T bold num>
                    {ks(takeHome)}
                  </T>
                </Row>
              </Section>
              <Field label="မှတ်ချက် (မထည့်လည်းရ)" value={notes} onChangeText={setNotes} maxLength={500} multiline style={{ height: 80, textAlignVertical: "top", paddingTop: 12 }} />
            </>
          )}
        </>
      ) : null}
    </Screen>
  );
}
