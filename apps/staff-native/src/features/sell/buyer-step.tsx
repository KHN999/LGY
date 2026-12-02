import { useEffect, useState } from "react";
import { View } from "react-native";
import { BookUser, ChevronRight, UserPlus, UserRound, Users } from "lucide-react-native";
import { CustomerList } from "@/components/customer-picker";
import { Button, Card, ErrorBox, Field, ListRow, T } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { invalidate } from "@/lib/cache";
import { dateOf, num } from "@/lib/format";
import { color, radius, space } from "@/lib/theme";
import type { Customer } from "@/lib/types";
import type { Buyer } from "./types";

interface Similar extends Customer {
  lastSaleAt: string | null;
  salesCount: number;
}

/** A new name: warn when it looks like someone already in the list. */
function NewBuyer({ onPick, onBack }: { onPick: (b: Buyer) => void; onBack: () => void }) {
  const [name, setName] = useState("");
  const [similar, setSimilar] = useState<Similar[]>([]);

  useEffect(() => {
    const q = name.trim();
    if (q.length < 2) {
      setSimilar([]);
      return;
    }
    const t = setTimeout(() => {
      api
        .get<Similar[]>(`/customers/similar?name=${encodeURIComponent(q)}`)
        .then(setSimilar)
        .catch(() => setSimilar([])); // offline: creating still works
    }, 300);
    return () => clearTimeout(t);
  }, [name]);

  return (
    <View style={{ gap: space.l }}>
      <Field label="ဝယ်သူ အမည်" value={name} onChangeText={setName} autoFocus maxLength={100} placeholder="ဥပမာ — ဦးအောင်မြင့် (မန္တလေး)" />
      {similar.length > 0 && (
        <View style={{ gap: space.s, padding: space.m, borderRadius: radius.m, backgroundColor: color.warnSoft }}>
          <T bold tone="warn">
            စာရင်းထဲ ရှိပြီးသားလား? မှန်တာကို နှိပ်ပါ
          </T>
          <Card padded={false}>
            {similar.map((c, i) => (
              <ListRow
                key={c.id}
                icon={Users}
                iconTone={c.balance > 0 ? "danger" : "neutral"}
                title={c.name}
                sub={[c.contact, c.lastSaleAt ? `နောက်ဆုံးဝယ် ${dateOf(c.lastSaleAt)}` : "မဝယ်ရသေး"].filter(Boolean).join(" · ")}
                last={i === similar.length - 1}
                onPress={() => onPick({ type: "customer", customer: c })}
                right={
                  c.balance > 0 ? (
                    <T size="label" bold tone="danger" num>
                      ကြွေး {num(c.balance)}
                    </T>
                  ) : undefined
                }
              />
            ))}
          </Card>
        </View>
      )}
      <Button
        label={similar.length > 0 ? "ဒီထဲမှာ မပါ — ဝယ်သူ အသစ် သိမ်းမယ်" : "ဝယ်သူ အသစ် သိမ်းမယ်"}
        variant={similar.length > 0 ? "secondary" : "primary"}
        disabled={!name.trim()}
        onPress={() => onPick({ type: "new", name: name.trim() })}
      />
      <Button label="တစ်ခါတည်း ဝယ်သူ (ငွေအပြည့်ချေ)" variant="secondary" disabled={!name.trim()} onPress={() => onPick({ type: "walkin", name: name.trim() })} />
      <T size="small" tone="muted">
        «သိမ်းမယ်» ဆိုရင် နောက်တစ်ခါ ပြန်ရွေးလို့ရပြီး အကြွေး တင်လို့ ရပါတယ်။ «တစ်ခါတည်း» ဆိုရင် မသိမ်းဘဲ ငွေအပြည့် ချေရပါတယ်။
      </T>
      <Button label="နောက်ပြန်" variant="secondary" size="control" onPress={onBack} />
    </View>
  );
}

/** Step 1 — who is buying. */
export function BuyerStep({ onPick }: { onPick: (b: Buyer) => void }) {
  const { shop } = useAuth();
  const [newMode, setNewMode] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Pick from the phone's contacts: finds the customer by phone, or creates one.
  async function fromContacts() {
    setError(null);
    setImporting(true);
    try {
      // Loaded on demand so screens never fail on a build without the contacts module.
      const { Contact } = await import("expo-contacts");
      const contact = await Contact.presentPicker();
      if (!contact) return;
      const [name, phones] = await Promise.all([contact.getFullName(), contact.getPhones()]);
      const phone = phones.map((p) => (p as { number?: string }).number ?? "").find(Boolean) ?? "";
      if (!name.trim() && !phone) return;
      const c = await api.post<Customer>("/customers/from-contact", { name: name.trim() || phone, contact: phone || undefined });
      invalidate(`${shop}.customers`);
      onPick({ type: "customer", customer: c });
    } catch (e) {
      setError(errorText(e));
    } finally {
      setImporting(false);
    }
  }

  if (newMode) return <NewBuyer onPick={onPick} onBack={() => setNewMode(false)} />;

  const chevron = <ChevronRight size={18} color={color.faint} />;
  // Search first: most sales are to people already in the list. The other
  // ways to pick a buyer step aside while typing, so results sit right under
  // the box and above the keyboard.
  return (
    <View style={{ gap: space.l }}>
      <CustomerList
        onPick={(c) => onPick({ type: "customer", customer: c })}
        idle={
          <View style={{ gap: space.s }}>
            <Card padded={false}>
              <ListRow icon={UserRound} iconTone="neutral" title="လမ်းသွား ဝယ်သူ" sub="တစ်ခါတည်း ဝယ်သူ · ငွေအပြည့် ချေ" onPress={() => onPick({ type: "walkin" })} right={chevron} />
              <ListRow icon={UserPlus} title="ဝယ်သူ အသစ်" sub="အမည် ရိုက်ပြီး ထည့်မယ်" onPress={() => setNewMode(true)} right={chevron} />
              <ListRow icon={BookUser} iconTone="info" title={importing ? "ဖုန်းစာအုပ် ဖွင့်နေပါတယ်..." : "ဖုန်းစာအုပ်ထဲက ရွေးမယ်"} sub="ဖုန်းနံပါတ်နဲ့ ရှာပြီး မရှိရင် အသစ်ထည့်မယ်" last onPress={importing ? undefined : fromContacts} right={chevron} />
            </Card>
            <ErrorBox message={error} />
            <T size="label" tone="muted" bold style={{ marginTop: space.s, paddingHorizontal: space.xs }}>
              ဝယ်သူ စာရင်း
            </T>
          </View>
        }
      />
    </View>
  );
}
