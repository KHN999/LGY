import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { CircleCheck } from "lucide-react-native";
import { AmountInput } from "@/components/amount-input";
import { DEFAULT_PAY, PayMethodPicker, payFields, payProblem, type PayChoice } from "@/components/pay-method";
import { Button, Chip, ErrorBox, Field, Loading, Row, Screen, Section, T } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { ks } from "@/lib/format";
import { color, radius, space } from "@/lib/theme";

interface Category {
  id: number;
  key: string;
  labelMy: string;
}

/** A day-to-day expense paid by staff. */
export default function ExpenseScreen() {
  const [cats, setCats] = useState<Category[] | null>(null);
  const [catId, setCatId] = useState<number | null>(null);
  const [amount, setAmount] = useState(0);
  const [pay, setPay] = useState<PayChoice>(DEFAULT_PAY);
  const [notes, setNotes] = useState("");
  const [paidTo, setPaidTo] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<number | null>(null);

  useEffect(() => {
    api
      .get<Category[]>("/expenses/categories")
      .then((c) => {
        setCats(c);
        // "Other" fits most small daily spending.
        setCatId((cur) => cur ?? (c.find((x) => x.key === "misc") ?? c[0])?.id ?? null);
      })
      .catch((e) => setError(errorText(e)));
  }, []);

  const close = () => (router.canGoBack() ? router.back() : router.replace("/"));

  async function save() {
    if (!catId || amount <= 0) return;
    const problem = payProblem(amount, pay);
    if (problem) return setError(problem);
    setSaving(true);
    setError(null);
    try {
      const f = payFields(amount, pay);
      await api.post("/expenses", {
        categoryId: catId,
        amount,
        method: f.method,
        bank: f.bank,
        notes: notes.trim() || undefined,
        paidTo: paidTo.trim() || undefined,
      });
      setDone(amount);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setSaving(false);
    }
  }

  if (done !== null) {
    return (
      <Screen
        title="ကုန်ကျစရိတ်"
        footer={
          <Row gap={space.m}>
            <Button label="ပင်မသို့" variant="secondary" onPress={close} style={{ flex: 1 }} />
            <Button
              label="ထပ်ထည့်မယ်"
              onPress={() => {
                setDone(null);
                setAmount(0);
                setNotes("");
                setPaidTo("");
                setPay(DEFAULT_PAY);
              }}
              style={{ flex: 1 }}
            />
          </Row>
        }
      >
        <View style={{ alignItems: "center", gap: space.s, paddingTop: space.l }}>
          <CircleCheck size={64} color={color.accent} strokeWidth={1.6} />
          <T size="title">{ks(done)} သိမ်းပြီးပါပြီ</T>
          <T tone="muted">{cats?.find((c) => c.id === catId)?.labelMy}</T>
        </View>
      </Screen>
    );
  }

  return (
    <Screen title="ကုန်ကျစရိတ်" onBack={close}>
      <Section label="အမျိုးအစား">
        {!cats ? (
          <Loading />
        ) : (
          <View style={s.grid}>
            {cats.map((c) => {
              const on = c.id === catId;
              return (
                <Pressable
                  key={c.id}
                  onPress={() => setCatId(c.id)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  style={[s.cat, on && s.catOn]}
                >
                  <T bold lines={2} tone={on ? "accent" : "ink"}>
                    {c.labelMy}
                  </T>
                </Pressable>
              );
            })}
          </View>
        )}
      </Section>
      <Section label="ပမာဏ">
        <AmountInput label="ပမာဏ" value={amount} onChange={setAmount} />
        <Row style={{ flexWrap: "wrap" }}>
          {[1000, 2000, 5000, 10000, 20000].map((v) => (
            <Chip key={v} label={v.toLocaleString("en-US")} on={amount === v} onPress={() => setAmount(v)} />
          ))}
        </Row>
      </Section>
      <Section label="ပေးချေပုံ">
        <PayMethodPicker amount={amount} value={pay} onChange={setPay} allowSplit={false} />
      </Section>
      <Field label="ဘာအတွက်လဲ (မထည့်လည်းရ)" value={notes} onChangeText={setNotes} maxLength={500} placeholder="ဥပမာ — ရေသန့် ၂ ဘူး" />
      <Field label="ဘယ်သူ့ကို ပေးလဲ (မထည့်လည်းရ)" value={paidTo} onChangeText={setPaidTo} maxLength={150} />
      <ErrorBox message={error} />
      <Button label="သိမ်းမယ်" disabled={amount <= 0 || !catId} loading={saving} onPress={save} />
    </Screen>
  );
}

const s = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: space.s },
  cat: { width: "48.5%", flexGrow: 1, minHeight: 56, justifyContent: "center", paddingHorizontal: space.m, paddingVertical: space.s, borderRadius: radius.m, borderWidth: 1, borderColor: color.line, backgroundColor: color.surface },
  catOn: { borderWidth: 2, borderColor: color.accent, backgroundColor: color.accentSoft },
});
