import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { PenLine, Pencil, Plus, Store, Trash2 } from "lucide-react-native";
import { ItemGrid } from "@/components/item-grid";
import { NumberPad } from "@/components/number-pad";
import { Button, Card, Empty, Field, IconButton, Row, Section, T } from "@/components/ui";
import { ks, num } from "@/lib/format";
import { color, radius, space } from "@/lib/theme";
import type { SaleKind } from "@/lib/types";
import { getLastPrice, setLastPrice } from "./last-price";
import type { CartLine } from "./types";

// Guards against a slipped finger; the database also cannot hold more than ~2.1 billion.
const MAX_QTY = 999_999;
const MAX_PRICE = 99_999_999;
const MAX_LINE = 1_000_000_000;
const OTHER_SHOP_NAME = "တခြားဆိုင် ပစ္စည်း";

/** What the line editor is adding: a stock item, a typed name, or another shop's goods. */
type Draft = { from: "stock"; itemTypeId: number; label: string; stock: number } | { from: "manual" } | { from: "external" };

/** Quantity, then price, on the keypad; a name for typed lines; a reason when the price is 0. */
function LineEditor({
  shop,
  kind,
  draft,
  initial,
  onDone,
  onCancel,
}: {
  shop: string;
  kind: SaleKind;
  draft: Draft;
  initial?: CartLine;
  onDone: (l: CartLine) => void;
  onCancel: () => void;
}) {
  const typed = draft.from !== "stock";
  const [name, setName] = useState(initial?.label ?? (draft.from === "external" ? OTHER_SHOP_NAME : ""));
  const [field, setField] = useState<"qty" | "price">("qty");
  const [qty, setQty] = useState(initial?.qty ?? 0);
  const [price, setPrice] = useState(initial?.unitPrice ?? 0);
  const [note, setNote] = useState(initial?.note ?? "");
  const [askNote, setAskNote] = useState(!!initial?.note && initial.unitPrice === 0);
  const [suggested, setSuggested] = useState<number | null>(null);
  // True right after a field is selected: the next key replaces its number.
  const [fresh, setFresh] = useState(true);
  const pick = (f: "qty" | "price") => {
    setField(f);
    setFresh(true);
  };

  const itemTypeId = draft.from === "stock" ? draft.itemTypeId : null;
  useEffect(() => {
    if (initial || itemTypeId === null) return;
    getLastPrice(shop, itemTypeId, kind).then((p) => {
      if (p) {
        setSuggested(p);
        setPrice((cur) => cur || p);
      }
    });
  }, [shop, itemTypeId, kind, initial]);

  const tooBig = qty * price > MAX_LINE;
  const needsName = typed && !name.trim();
  const box = (f: "qty" | "price", label: string, value: number, unit: string) => {
    const on = field === f;
    return (
      <Pressable onPress={() => pick(f)} accessibilityRole="button" accessibilityState={{ selected: on }} style={[s.box, on && s.boxOn]}>
        <T size="label" tone={on ? "accent" : "muted"} bold={on}>
          {label}
        </T>
        <Row gap={4} style={{ alignItems: "baseline", flexWrap: "wrap" }}>
          <T size="title" num tone={value === 0 ? "muted" : "ink"}>
            {num(value)}
          </T>
          <T size="small" tone="muted">
            {unit}
          </T>
        </Row>
      </Pressable>
    );
  };

  const commit = () => {
    if (field === "qty") {
      if (qty > 0) pick("price");
      return;
    }
    if (qty <= 0 || tooBig || needsName) return;
    // A price of 0 is a free or replacement piece: it needs a reason.
    if (price === 0 && !note.trim()) {
      setAskNote(true);
      return;
    }
    if (itemTypeId !== null && price > 0) setLastPrice(shop, itemTypeId, kind, price);
    onDone({
      itemTypeId,
      label: draft.from === "stock" ? draft.label : name.trim(),
      stock: draft.from === "stock" ? draft.stock : null,
      qty,
      unitPrice: price,
      note: price === 0 ? note.trim() : null,
      external: draft.from === "external",
    });
  };

  // Keypad and buttons sit at the bottom of the screen (thumb reach); with
  // very big fonts the whole screen scrolls instead of hiding them.
  return (
    <View style={{ flexGrow: 1, gap: space.m }}>
      {typed ? (
        <View style={{ gap: space.s }}>
          <Field label="ပစ္စည်း အမည်" value={name} onChangeText={setName} maxLength={100} placeholder="ပစ္စည်း အမည် ရိုက်ပါ" />
          {draft.from === "external" && (
            <View style={s.hint}>
              <T size="small" style={{ color: "#075985" }}>
                တခြားဆိုင်က ယူလာတဲ့ ပစ္စည်းပါ။ ပြေစာမှာ ပါပြီး ဝယ်သူဆီက ငွေယူပါတယ်။ ဒီဆိုင်ရဲ့ အရောင်း နဲ့ လက်ကျန်ထဲ မထည့်ပါ။
              </T>
            </View>
          )}
        </View>
      ) : (
        <Row style={{ justifyContent: "space-between", paddingHorizontal: space.xs }}>
          <T size="title" style={{ flexShrink: 1 }}>
            {draft.label}
          </T>
          <T size="small" tone={draft.stock <= 0 ? "danger" : "muted"}>
            ဆိုင်မှာ {num(draft.stock)} ထည်
          </T>
        </Row>
      )}
      <Row gap={space.s} style={{ alignItems: "stretch" }}>
        {box("qty", "အရေအတွက်", qty, "ထည်")}
        {box("price", "တစ်ထည် ဈေး", price, "ကျပ်")}
      </Row>
      {field === "price" && suggested !== null && suggested !== price && (
        <Pressable
          onPress={() => {
            setPrice(suggested);
            setFresh(true);
          }}
          accessibilityRole="button"
          style={{ alignSelf: "flex-start" }}
        >
          <T size="label" bold tone="accent">
            နောက်ဆုံး ရောင်းဈေး {num(suggested)} သုံးမယ်
          </T>
        </Pressable>
      )}
      <View style={s.totalBar}>
        <T tone="muted">စုစုပေါင်း</T>
        <T size="title" num>
          {ks(qty * price)}
        </T>
      </View>
      {draft.from === "stock" && qty > draft.stock && (
        <T size="small" tone="warn" center>
          ဆိုင် လက်ကျန်ထက် များနေပါတယ်။ ရောင်းလို့ ရပါတယ်၊ နောက်မှ စာရင်း ညှိပါမယ်။
        </T>
      )}
      {tooBig && (
        <T size="small" tone="danger" center>
          ပမာဏ အရမ်းကြီးနေပါတယ်။ အရေအတွက် သို့မဟုတ် ဈေး ပြန်စစ်ပါ။
        </T>
      )}
      {askNote && price === 0 && (
        <Field label="ဈေး 0 — အကြောင်းရင်း ရေးပါ" value={note} onChangeText={setNote} maxLength={200} placeholder="ဥပမာ — လဲပေး၊ လက်ဆောင်" autoFocus />
      )}
      <View style={{ flexGrow: 1 }} />
      <NumberPad
        value={field === "qty" ? qty : price}
        onChange={(n) => {
          setFresh(false);
          (field === "qty" ? setQty : setPrice)(n);
        }}
        max={field === "qty" ? MAX_QTY : MAX_PRICE}
        replace={fresh}
      />
      <Row gap={space.s}>
        <Button label="မထည့်ပါ" variant="secondary" onPress={onCancel} style={{ flex: 1 }} />
        <Button
          label={field === "qty" ? "ဈေး ထည့်မယ်" : initial ? "ပြင်ပြီး" : "ထည့်မယ်"}
          disabled={field === "qty" ? qty <= 0 || needsName : qty <= 0 || tooBig || needsName || (askNote && price === 0 && !note.trim())}
          onPress={commit}
          style={{ flex: 1.4 }}
        />
      </Row>
    </View>
  );
}

const draftOf = (l: CartLine): Draft =>
  l.itemTypeId !== null ? { from: "stock", itemTypeId: l.itemTypeId, label: l.label, stock: l.stock ?? 0 } : l.external ? { from: "external" } : { from: "manual" };

/** What is sold: pick an item, enter quantity and price, repeat. Used by Sell and by "add items" on a saved sale. */
export function ItemsStep({
  shop,
  kind,
  lines,
  onLines,
  onView,
}: {
  shop: string;
  kind: SaleKind;
  lines: CartLine[];
  onLines: (l: CartLine[]) => void;
  /** Tells the screen what is showing: the cart pins its next button at the bottom;
   *  the line editor needs a non-scrolling screen (its keypad is pinned at the bottom). */
  onView: (view: "cart" | "pick" | "edit") => void;
}) {
  const [mode, setMode] = useState<{ type: "cart" } | { type: "pick" } | { type: "edit"; draft: Draft; index: number | null }>(
    lines.length === 0 ? { type: "pick" } : { type: "cart" },
  );
  useEffect(() => {
    onView(mode.type);
  }, [mode.type, onView]);

  if (mode.type === "edit") {
    return (
      <LineEditor
        shop={shop}
        kind={kind}
        draft={mode.draft}
        initial={mode.index !== null ? lines[mode.index] : undefined}
        onCancel={() => setMode(lines.length ? { type: "cart" } : { type: "pick" })}
        onDone={(l) => {
          onLines(mode.index !== null ? lines.map((x, i) => (i === mode.index ? l : x)) : [...lines, l]);
          setMode({ type: "cart" });
        }}
      />
    );
  }

  if (mode.type === "pick") {
    return (
      <View style={{ gap: space.m }}>
        <Section label="ပစ္စည်း ရွေးပါ">
          <ItemGrid
            place="SHOP"
            sellableOnly
            onPick={(r) => setMode({ type: "edit", draft: { from: "stock", itemTypeId: r.itemTypeId, label: r.labelMy, stock: r.qty }, index: null })}
          />
        </Section>
        <Row gap={space.s}>
          <Button label="အမည် ရိုက်ထည့်" icon={PenLine} variant="secondary" size="control" onPress={() => setMode({ type: "edit", draft: { from: "manual" }, index: null })} style={{ flex: 1 }} />
          <Button label="တခြားဆိုင်က" icon={Store} variant="secondary" size="control" onPress={() => setMode({ type: "edit", draft: { from: "external" }, index: null })} style={{ flex: 1 }} />
        </Row>
        {lines.length > 0 && <Button label={`ရွေးပြီးသား ${lines.length} မျိုး ကြည့်မယ်`} variant="secondary" size="control" onPress={() => setMode({ type: "cart" })} />}
      </View>
    );
  }

  return (
    <View style={{ gap: space.m }}>
      <Card padded={false}>
        {lines.map((l, i) => (
          <View key={i} style={[s.line, i < lines.length - 1 && { borderBottomWidth: 1, borderBottomColor: color.lineSoft }]}>
            <Pressable style={{ flex: 1 }} onPress={() => setMode({ type: "edit", draft: draftOf(l), index: i })} accessibilityRole="button">
              <T bold lines={1}>
                {l.label}
              </T>
              <T size="small" tone="muted" num lines={1}>
                {num(l.qty)} × {num(l.unitPrice)}
                {l.external ? " · တခြားဆိုင်" : ""}
                {l.note ? ` · ${l.note}` : ""}
              </T>
            </Pressable>
            <T bold num>
              {num(l.qty * l.unitPrice)}
            </T>
            <IconButton icon={Pencil} label="ပြင်မယ်" onPress={() => setMode({ type: "edit", draft: draftOf(l), index: i })} />
            <IconButton icon={Trash2} label="ဖယ်မယ်" onPress={() => onLines(lines.filter((_, j) => j !== i))} />
          </View>
        ))}
        {lines.length === 0 && <Empty>ပစ္စည်း မထည့်ရသေးပါ</Empty>}
      </Card>
      <Button label="ပစ္စည်း ထပ်ထည့်မယ်" icon={Plus} variant="secondary" onPress={() => setMode({ type: "pick" })} />
    </View>
  );
}

const s = StyleSheet.create({
  box: { flex: 1, minHeight: 72, justifyContent: "center", paddingHorizontal: space.m, paddingVertical: space.s, borderRadius: radius.l, borderWidth: 2, borderColor: color.line, backgroundColor: color.surface },
  boxOn: { borderColor: color.accent, backgroundColor: "#F0F8F5" },
  totalBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: space.l, paddingVertical: space.s, borderRadius: radius.m, backgroundColor: color.lineSoft },
  hint: { padding: space.m, borderRadius: radius.m, backgroundColor: "#E0F2FE" },
  line: { flexDirection: "row", alignItems: "center", gap: space.xs, paddingLeft: space.l, paddingRight: space.xs, minHeight: 64 },
});
