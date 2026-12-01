import { useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { History, Plus, Trash2 } from "lucide-react-native";
import { AmountInput } from "@/components/amount-input";
import { ItemGrid } from "@/components/item-grid";
import { QtyStepper } from "@/components/qty-stepper";
import { Button, Card, Chip, ErrorBox, Field, IconButton, Row, Screen, Section, Segmented, T } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { invalidate, useCachedGet } from "@/lib/cache";
import { PLACE_LABEL, type Place } from "@/lib/data";
import { num } from "@/lib/format";
import { useStaffDate } from "@/lib/staff-date";
import { color, space } from "@/lib/theme";
import type { Page, StockRow } from "@/lib/types";

const PLACES: { value: Place; label: string }[] = [
  { value: "WAREHOUSE", label: PLACE_LABEL.WAREHOUSE },
  { value: "SHOP", label: PLACE_LABEL.SHOP },
  { value: "IN_TRANSIT", label: PLACE_LABEL.IN_TRANSIT },
];
const USUAL_ITEM = "ချည်ပေါင်းသား၄တောင်";

interface Line {
  itemTypeId: number;
  label: string;
  qty: number;
}

/** Move goods between places (usually warehouse → shop), with an optional delivery fee. */
export default function TransferScreen() {
  const { shop } = useAuth();
  const { backdateIso, resetToToday } = useStaffDate();
  const { data: drivers } = useCachedGet<Page<{ id: number; name: string }>>("/drivers?limit=200", `${shop}.drivers`);
  const [from, setFrom] = useState<Place>("WAREHOUSE");
  const [to, setTo] = useState<Place>("SHOP");
  const [lines, setLines] = useState<Line[]>([]);
  const [picking, setPicking] = useState<StockRow | null>(null);
  const [qty, setQty] = useState(0);
  const [adding, setAdding] = useState(true);
  const [notes, setNotes] = useState("");
  const [driverId, setDriverId] = useState<number | "other" | null>(null);
  const [driverName, setDriverName] = useState("");
  const [fee, setFee] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const close = () => (router.canGoBack() ? router.back() : router.replace("/"));
  const pieces = lines.reduce((a, l) => a + l.qty, 0);

  async function save() {
    if (lines.length === 0 || from === to) return;
    setSaving(true);
    setError(null);
    try {
      const t = await api.post<{ id: number }>("/transfers", {
        fromLocation: from,
        toLocation: to,
        items: lines.map((l) => ({ itemTypeId: l.itemTypeId, qty: l.qty })),
        occurredAt: backdateIso(),
        notes: notes.trim() || undefined,
        ...(fee > 0
          ? { driverFee: fee, ...(driverId === "other" ? { driverName: driverName.trim() || undefined } : driverId ? { driverId } : {}) }
          : {}),
      });
      resetToToday();
      invalidate(`${shop}.stock`);
      router.replace(`/transfers/${t.id}`);
    } catch (e) {
      setError(errorText(e));
      setSaving(false);
    }
  }

  // Quantity for one picked item.
  if (picking) {
    const already = lines.filter((l) => l.itemTypeId === picking.itemTypeId).reduce((a, l) => a + l.qty, 0);
    const max = Math.max(0, picking.qty - already);
    return (
      <Screen
        title="ပို့မယ့် အရေအတွက်"
        onBack={() => setPicking(null)}
        footer={
          <Button
            label="ထည့်မယ်"
            disabled={qty <= 0 || qty > max}
            onPress={() => {
              setLines([...lines, { itemTypeId: picking.itemTypeId, label: picking.labelMy, qty }]);
              setPicking(null);
              setAdding(false);
            }}
          />
        }
      >
        <Card>
          <T size="title">{picking.labelMy}</T>
          <T tone="muted">
            {PLACE_LABEL[from]} လက်ကျန် {num(max)}
          </T>
        </Card>
        <QtyStepper value={qty} max={max} onChange={setQty} />
        <Row style={{ flexWrap: "wrap" }}>
          {[50, 100, 200, max].filter((v, i, a) => v > 0 && v <= max && a.indexOf(v) === i).map((v) => (
            <Chip key={v} label={v === max ? `အကုန် ${num(v)}` : num(v)} on={qty === v} onPress={() => setQty(v)} />
          ))}
        </Row>
      </Screen>
    );
  }

  return (
    <Screen
      title="ဆိုင်ပို့"
      onBack={close}
      right={<IconButton icon={History} label="ပို့ခဲ့တဲ့ မှတ်တမ်း" onPress={() => router.push("/transfers")} />}
      footer={!adding || lines.length > 0 ? <Button label={`သိမ်းမယ် · ${num(pieces)} ထည်`} disabled={lines.length === 0 || from === to} loading={saving} onPress={save} /> : undefined}
    >
      <Section label="ဘယ်ကနေ">
        <Segmented options={PLACES} value={from} onChange={(v) => { setFrom(v); setLines([]); if (v === to) setTo(v === "SHOP" ? "WAREHOUSE" : "SHOP"); }} />
      </Section>
      <Section label="ဘယ်ကို">
        <Segmented options={PLACES} value={to} onChange={(v) => v !== from && setTo(v)} />
      </Section>

      {lines.length > 0 && (
        <Section label="ပို့မယ့် ပစ္စည်း">
          <Card padded={false}>
            {lines.map((l, i) => (
              <View key={i} style={{ flexDirection: "row", alignItems: "center", paddingLeft: space.l, minHeight: 56, borderBottomWidth: i < lines.length - 1 ? 1 : 0, borderBottomColor: color.lineSoft }}>
                <T bold style={{ flex: 1 }} lines={1}>
                  {l.label}
                </T>
                <T bold num>
                  {num(l.qty)}
                </T>
                <IconButton icon={Trash2} label="ဖယ်မယ်" onPress={() => setLines(lines.filter((_, j) => j !== i))} />
              </View>
            ))}
          </Card>
        </Section>
      )}

      {adding || lines.length === 0 ? (
        <Section label="ပစ္စည်း ရွေးပါ">
          <ItemGrid
            place={from}
            hideEmpty
            preferLabel={USUAL_ITEM}
            onPick={(r) => {
              setPicking(r);
              setQty(0);
            }}
          />
        </Section>
      ) : (
        <Button label="ပစ္စည်း ထပ်ထည့်မယ်" icon={Plus} variant="secondary" onPress={() => setAdding(true)} />
      )}

      {lines.length > 0 && (
        <>
          <Section label="ကားခ (ရှိရင်)">
            <Row style={{ flexWrap: "wrap" }}>
              <Chip label="မရှိ" on={driverId === null} onPress={() => { setDriverId(null); setFee(0); }} />
              {(drivers?.data ?? []).map((d) => (
                <Chip key={d.id} label={d.name} on={driverId === d.id} onPress={() => setDriverId(d.id)} />
              ))}
              <Chip label="အခြား / တက္ကစီ" on={driverId === "other"} onPress={() => setDriverId("other")} />
            </Row>
            {driverId === "other" && <Field value={driverName} onChangeText={setDriverName} placeholder="ကားသမား အမည်" maxLength={100} />}
            {driverId !== null && <AmountInput label="ကားခ" value={fee} onChange={setFee} />}
          </Section>
          <Field label="မှတ်ချက် (မထည့်လည်းရ)" value={notes} onChangeText={setNotes} maxLength={500} />
        </>
      )}
      <ErrorBox message={error} />
    </Screen>
  );
}
