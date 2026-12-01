import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Pencil, Plus, Trash2 } from "lucide-react-native";
import { NumberPad } from "@/components/number-pad";
import { Button, Card, Empty, ErrorBox, IconButton, Loading, Row, Section, Segmented, T } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { ks, num } from "@/lib/format";
import { color, radius, space } from "@/lib/theme";
import type { SaleKind, StockRow } from "@/lib/types";
import { getLastPrice, setLastPrice } from "./last-price";
import type { CartLine } from "./types";

const stockCache = new Map<string, StockRow[]>();
// Guards against a slipped finger; the database also cannot hold more than ~2.1 billion.
const MAX_QTY = 999_999;
const MAX_PRICE = 99_999_999;
const MAX_LINE = 1_000_000_000;

/** Shop stock that can be sold, in the shop's own order. */
function useSellable(shop: string) {
  const [rows, setRows] = useState<StockRow[] | null>(stockCache.get(shop) ?? null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    api
      .get<StockRow[]>("/inventory/stock?location=SHOP")
      .then((r) => {
        const list = r
          .filter((x) => x.sellable !== false && x.isActive !== false)
          .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.itemTypeId - b.itemTypeId);
        stockCache.set(shop, list);
        if (alive) setRows(list);
      })
      .catch((e) => alive && !stockCache.get(shop) && setError(errorText(e)));
    return () => {
      alive = false;
    };
  }, [shop]);
  return { rows, error };
}

/** Quantity, then price, on the keypad. */
function LineEditor({
  shop,
  kind,
  item,
  initial,
  onDone,
  onCancel,
}: {
  shop: string;
  kind: SaleKind;
  item: StockRow;
  initial?: CartLine;
  onDone: (l: CartLine) => void;
  onCancel: () => void;
}) {
  const [field, setField] = useState<"qty" | "price">("qty");
  const [qty, setQty] = useState(initial?.qty ?? 0);
  const [price, setPrice] = useState(initial?.unitPrice ?? 0);
  const [suggested, setSuggested] = useState<number | null>(null);
  // True right after a field is selected: the next key replaces its number.
  const [fresh, setFresh] = useState(true);
  const pick = (f: "qty" | "price") => {
    setField(f);
    setFresh(true);
  };

  useEffect(() => {
    if (initial) return;
    getLastPrice(shop, item.itemTypeId, kind).then((p) => {
      if (p) {
        setSuggested(p);
        setPrice((cur) => cur || p);
      }
    });
  }, [shop, item.itemTypeId, kind, initial]);

  const tooBig = qty * price > MAX_LINE;
  const box = (f: "qty" | "price", label: string, value: number, unit: string) => {
    const on = field === f;
    return (
      <Pressable
        onPress={() => pick(f)}
        accessibilityRole="button"
        accessibilityState={{ selected: on }}
        style={[s.box, on && s.boxOn]}
      >
        <T tone="muted">{label}</T>
        <Row gap={6}>
          <T size="amount" num tone={value === 0 ? "muted" : "ink"}>
            {num(value)}
          </T>
          <T tone="muted">{unit}</T>
        </Row>
      </Pressable>
    );
  };

  const next = () => {
    if (field === "qty") {
      if (qty > 0) pick("price");
      return;
    }
    if (qty > 0 && price > 0 && !tooBig) {
      setLastPrice(shop, item.itemTypeId, kind, price);
      onDone({ item, qty, unitPrice: price });
    }
  };

  return (
    <View style={{ gap: space.m }}>
      <Card>
        <T size="title">{item.labelMy}</T>
        <T size="small" tone={item.qty <= 0 ? "danger" : "muted"}>
          ဆိုင်မှာ {num(item.qty)} ထည်
        </T>
      </Card>
      {box("qty", "အရေအတွက်", qty, "ထည်")}
      {box("price", "တစ်ထည် ဈေး", price, "ကျပ်")}
      {field === "price" && suggested !== null && suggested !== price && (
        <Pressable
          onPress={() => {
            setPrice(suggested);
            setFresh(true);
          }} accessibilityRole="button" style={{ alignSelf: "flex-start" }}>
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
      {qty > item.qty && (
        <T size="small" tone="warn" center>
          ဆိုင် လက်ကျန်ထက် များနေပါတယ်။ ရောင်းလို့ ရပါတယ်၊ နောက်မှ စာရင်း ညှိပါမယ်။
        </T>
      )}
      {tooBig && (
        <T size="small" tone="danger" center>
          ပမာဏ အရမ်းကြီးနေပါတယ်။ အရေအတွက် သို့မဟုတ် ဈေး ပြန်စစ်ပါ။
        </T>
      )}
      <NumberPad
        value={field === "qty" ? qty : price}
        onChange={(n) => {
          setFresh(false);
          (field === "qty" ? setQty : setPrice)(n);
        }}
        max={field === "qty" ? MAX_QTY : MAX_PRICE}
        replace={fresh}
      />
      <Button
        label={field === "qty" ? "ရှေ့ဆက် — ဈေး ထည့်မယ်" : initial ? "ပြင်ပြီး" : "ထည့်မယ်"}
        disabled={field === "qty" ? qty <= 0 : qty <= 0 || price <= 0 || tooBig}
        onPress={next}
      />
      <Button label="မထည့်တော့ပါ" variant="secondary" onPress={onCancel} />
    </View>
  );
}

/** Step 2 — what is sold: pick an item, enter quantity and price, repeat. */
export function ItemsStep({
  shop,
  kind,
  onKind,
  lines,
  onLines,
  canChangeKind,
  onNext,
}: {
  shop: string;
  kind: SaleKind;
  onKind: (k: SaleKind) => void;
  lines: CartLine[];
  onLines: (l: CartLine[]) => void;
  canChangeKind: boolean;
  onNext: () => void;
}) {
  const { rows, error } = useSellable(shop);
  const [mode, setMode] = useState<{ type: "cart" } | { type: "pick" } | { type: "edit"; item: StockRow; index: number | null }>(
    lines.length === 0 ? { type: "pick" } : { type: "cart" },
  );

  if (mode.type === "edit") {
    return (
      <LineEditor
        shop={shop}
        kind={kind}
        item={mode.item}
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
        {canChangeKind && (
          <Segmented
            options={[
              { value: "WHOLESALE", label: "လက်ကား" },
              { value: "RETAIL", label: "လက်လီ" },
            ]}
            value={kind}
            onChange={onKind}
          />
        )}
        <Section label="ပစ္စည်း ရွေးပါ">
          <ErrorBox message={error} />
          {!rows && !error ? (
            <Loading />
          ) : rows && rows.length === 0 ? (
            <Card>
              <Empty>ရောင်းလို့ရတဲ့ ပစ္စည်း မရှိပါ</Empty>
            </Card>
          ) : (
            <View style={s.grid}>
              {(rows ?? []).map((r) => (
                <Pressable
                  key={r.itemTypeId}
                  onPress={() => setMode({ type: "edit", item: r, index: null })}
                  accessibilityRole="button"
                  style={({ pressed }) => [s.itemTile, pressed && { backgroundColor: color.lineSoft }]}
                >
                  <T bold lines={2}>
                    {r.labelMy}
                  </T>
                  <T size="small" num tone={r.qty <= 0 ? "danger" : r.qty < 10 ? "warn" : "muted"}>
                    {r.qty <= 0 ? "ဆိုင်မှာ မရှိ" : `ဆိုင်မှာ ${num(r.qty)}`}
                  </T>
                </Pressable>
              ))}
            </View>
          )}
        </Section>
        {lines.length > 0 && <Button label="ရွေးပြီးသား စာရင်းသို့" variant="secondary" onPress={() => setMode({ type: "cart" })} />}
      </View>
    );
  }

  return (
    <View style={{ gap: space.m }}>
      {canChangeKind && (
        <Segmented
          options={[
            { value: "WHOLESALE", label: "လက်ကား" },
            { value: "RETAIL", label: "လက်လီ" },
          ]}
          value={kind}
          onChange={onKind}
        />
      )}
      <Card padded={false}>
        {lines.map((l, i) => (
          <View key={i} style={[s.line, i < lines.length - 1 && { borderBottomWidth: 1, borderBottomColor: color.lineSoft }]}>
            <Pressable style={{ flex: 1 }} onPress={() => setMode({ type: "edit", item: l.item, index: i })} accessibilityRole="button">
              <T bold lines={1}>
                {l.item.labelMy}
              </T>
              <T size="small" tone="muted" num>
                {num(l.qty)} × {num(l.unitPrice)}
              </T>
            </Pressable>
            <T bold num>
              {num(l.qty * l.unitPrice)}
            </T>
            <IconButton icon={Pencil} label="ပြင်မယ်" onPress={() => setMode({ type: "edit", item: l.item, index: i })} />
            <IconButton icon={Trash2} label="ဖယ်မယ်" onPress={() => onLines(lines.filter((_, j) => j !== i))} />
          </View>
        ))}
        {lines.length === 0 && <Empty>ပစ္စည်း မထည့်ရသေးပါ</Empty>}
      </Card>
      <Button label="ပစ္စည်း ထပ်ထည့်မယ်" icon={Plus} variant="secondary" onPress={() => setMode({ type: "pick" })} />
      <View style={s.totalBar}>
        <T tone="muted">ပစ္စည်း {num(lines.reduce((a, l) => a + l.qty, 0))} ထည်</T>
        <T size="title" num>
          {ks(lines.reduce((a, l) => a + l.qty * l.unitPrice, 0))}
        </T>
      </View>
      <Button label="ရှေ့ဆက် — ငွေရှင်းမယ်" disabled={lines.length === 0} onPress={onNext} />
    </View>
  );
}

const s = StyleSheet.create({
  box: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: space.l, height: 72, borderRadius: radius.l, borderWidth: 2, borderColor: color.line, backgroundColor: color.surface },
  boxOn: { borderColor: color.accent, backgroundColor: "#F0F8F5" },
  totalBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: space.l, paddingVertical: space.s, borderRadius: radius.m, backgroundColor: color.lineSoft },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: space.s },
  itemTile: { width: "48.5%", flexGrow: 1, minHeight: 84, padding: space.m, borderRadius: radius.l, borderWidth: 1, borderColor: color.line, backgroundColor: color.surface, justifyContent: "space-between", gap: space.xs },
  line: { flexDirection: "row", alignItems: "center", gap: space.xs, paddingLeft: space.l, paddingRight: space.xs, minHeight: 64 },
});
