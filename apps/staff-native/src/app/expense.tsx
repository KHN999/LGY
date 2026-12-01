import { useCallback, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { ReceiptText } from "lucide-react-native";
import { AmountInput } from "@/components/amount-input";
import { DEFAULT_PAY, PayMethodPicker, payFields, payProblem, type PayChoice } from "@/components/pay-method";
import { Button, Card, Chip, Empty, ErrorBox, Field, ListRow, Loading, Notice, Row, Screen, Section, T } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useCachedGet } from "@/lib/cache";
import { BANK_LABEL, ks, num, timeOf, todayRange } from "@/lib/format";
import { useStaffDate, ymdLabel } from "@/lib/staff-date";
import { color, radius, space } from "@/lib/theme";
import type { ExpenseRow } from "@/lib/types";

interface Category {
  id: number;
  key: string;
  labelMy: string;
}

interface Expense extends ExpenseRow {
  bank?: string | null;
  paidTo: string | null;
  paidToEmployee: { name: string } | null;
  paidToDriver: { name: string } | null;
}

/** Day-to-day spending. Stays open after saving so several can be entered in a row. */
export default function ExpenseScreen() {
  const { shop } = useAuth();
  const { ymd, isToday, backdateIso } = useStaffDate();
  const { data: cats } = useCachedGet<Category[]>("/expenses/categories", `${shop}.expenseCats`);
  const [catId, setCatId] = useState<number | null>(null);
  const [amount, setAmount] = useState(0);
  const [pay, setPay] = useState<PayChoice>(DEFAULT_PAY);
  const [notes, setNotes] = useState("");
  const [paidTo, setPaidTo] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [list, setList] = useState<Expense[] | null>(null);

  // "Other" fits most small daily spending.
  const chosen = catId ?? (cats?.find((c) => c.key === "misc") ?? cats?.[0])?.id ?? null;

  const loadList = useCallback(async () => {
    const r = todayRange(ymd);
    try {
      setList(await api.get<Expense[]>(`/expenses?from=${encodeURIComponent(r.from)}&to=${encodeURIComponent(r.to)}`));
    } catch {
      /* the form still works */
    }
  }, [ymd]);
  useFocusEffect(
    useCallback(() => {
      loadList();
    }, [loadList]),
  );

  async function save() {
    if (!chosen || amount <= 0) return;
    const problem = payProblem(amount, pay);
    if (problem) return setError(problem);
    setSaving(true);
    setError(null);
    try {
      const f = payFields(amount, pay);
      await api.post("/expenses", {
        categoryId: chosen,
        amount,
        method: f.method,
        bank: f.bank,
        expenseDate: backdateIso(),
        notes: notes.trim() || undefined,
        paidTo: paidTo.trim() || undefined,
      });
      setSaved(`${cats?.find((c) => c.id === chosen)?.labelMy ?? ""} ${ks(amount)} သိမ်းပြီးပါပြီ`);
      setAmount(0);
      setNotes("");
      setPaidTo("");
      setPay(DEFAULT_PAY);
      loadList();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setSaving(false);
    }
  }

  const total = (list ?? []).reduce((a, e) => a + e.amount, 0);
  return (
    <Screen
      title="ကုန်ကျစရိတ်"
      onBack={() => (router.canGoBack() ? router.back() : router.replace("/"))}
      footer={<Button label="သိမ်းမယ်" disabled={amount <= 0 || !chosen} loading={saving} onPress={save} />}
    >
      {saved && <Notice>{saved}</Notice>}
      <Section label="အမျိုးအစား">
        {!cats ? (
          <Loading />
        ) : (
          <View style={s.grid}>
            {cats.map((c) => {
              const on = c.id === chosen;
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
        <AmountInput label="ပမာဏ" value={amount} onChange={(v) => { setAmount(v); setSaved(null); }} />
        <Row style={{ flexWrap: "wrap" }}>
          {[1000, 2000, 5000, 10000, 20000, 50000].map((v) => (
            <Chip key={v} label={num(v)} on={amount === v} onPress={() => { setAmount(v); setSaved(null); }} />
          ))}
        </Row>
      </Section>
      <Section label="ပေးချေပုံ">
        <PayMethodPicker amount={amount} value={pay} onChange={setPay} allowSplit={false} />
      </Section>
      <Field label="ဘာအတွက်လဲ (မထည့်လည်းရ)" value={notes} onChangeText={setNotes} maxLength={500} placeholder="ဥပမာ — ရေသန့် ၂ ဘူး" />
      <Field label="ဘယ်သူ့ကို ပေးလဲ (မထည့်လည်းရ)" value={paidTo} onChangeText={setPaidTo} maxLength={150} />
      <ErrorBox message={error} />

      <Section
        label={isToday ? "ဒီနေ့ ထည့်ထားတာ" : `${ymdLabel(ymd)} ထည့်ထားတာ`}
        right={
          <T size="label" bold tone="warn" num>
            {ks(total)}
          </T>
        }
      >
        {!list ? (
          <Loading />
        ) : list.length === 0 ? (
          <Card>
            <Empty>မရှိသေးပါ</Empty>
          </Card>
        ) : (
          <Card padded={false}>
            {list.map((e, i) => {
              const who = e.paidToEmployee?.name ?? e.paidToDriver?.name ?? e.paidTo;
              const method = e.method === "BANK_TRANSFER" ? `ဘဏ်လွှဲ${e.bank ? ` · ${BANK_LABEL[e.bank] ?? e.bank}` : ""}` : "ငွေသား";
              return (
                <ListRow
                  key={e.id}
                  icon={ReceiptText}
                  iconTone="warn"
                  title={`${e.category.labelMy}${who ? ` · ${who}` : ""}`}
                  sub={[timeOf(e.expenseDate), method, e.notes].filter(Boolean).join(" · ")}
                  last={i === list.length - 1}
                  right={
                    <T bold num tone="warn">
                      {num(e.amount)}
                    </T>
                  }
                />
              );
            })}
          </Card>
        )}
      </Section>
    </Screen>
  );
}

const s = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: space.s },
  cat: { width: "48.5%", flexGrow: 1, minHeight: 56, justifyContent: "center", paddingHorizontal: space.m, paddingVertical: space.s, borderRadius: radius.m, borderWidth: 1, borderColor: color.line, backgroundColor: color.surface },
  catOn: { borderWidth: 2, borderColor: color.accent, backgroundColor: color.accentSoft },
});
