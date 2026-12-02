import { useCallback, useRef, useState } from "react";
import { Alert, Platform, StyleSheet, View, type HostInstance } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { Printer, Share2, Trash2 } from "lucide-react-native";
import { Button, ErrorBox, Loading, Notice, Row, Screen, T } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { invalidate } from "@/lib/cache";
import { num } from "@/lib/format";
import { printHtml, transferSlipHtml, type TransferSlipData } from "@/lib/receipt";
import { shareViewAsJpeg } from "@/lib/share-image";
import { color, radius, space } from "@/lib/theme";
import { loadSlip } from "@/lib/transfers";

/** A transfer's slip (no prices): print, share, or delete it if it was a mistake. */
export default function TransferSlip() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { shop } = useAuth();
  const [slip, setSlip] = useState<TransferSlipData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const paper = useRef<HostInstance>(null);

  const load = useCallback(() => {
    loadSlip(Number(id))
      .then((r) => setSlip(r.slip))
      .catch((e) => setError(errorText(e)));
  }, [id]);
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  async function run(kind: "print" | "share") {
    if (!slip) return;
    setBusy(kind);
    try {
      const html = transferSlipHtml(slip);
      await (kind === "print" ? printHtml(html) : shareViewAsJpeg(paper, `ပစ္စည်းပို့ #${slip.id}`));
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(null);
    }
  }

  function remove() {
    const go = async () => {
      setBusy("delete");
      try {
        await api.post(`/transfers/${id}/void`, {});
        invalidate(`${shop}.stock`);
        load();
      } catch (e) {
        setError(errorText(e));
      } finally {
        setBusy(null);
      }
    };
    if (Platform.OS === "web") return void go();
    Alert.alert("ဒီပို့မှုကို ဖျက်မလား?", "ပစ္စည်းတွေ မူလနေရာ ပြန်ရောက်ပါမယ်။", [
      { text: "မလုပ်တော့ပါ", style: "cancel" },
      { text: "ဖျက်မယ်", style: "destructive", onPress: go },
    ]);
  }

  const total = slip?.lines.reduce((a, l) => a + l.qty, 0) ?? 0;
  return (
    <Screen
      title={`ပစ္စည်းပို့ #${id}`}
      onBack={() => (router.canGoBack() ? router.back() : router.replace("/transfers"))}
      footer={slip && !slip.voided ? <Button label="ဖျက်မယ်" icon={Trash2} variant="secondary" size="control" loading={busy === "delete"} onPress={remove} /> : undefined}
    >
      <ErrorBox message={error} />
      {!slip && !error ? (
        <Loading />
      ) : slip ? (
        <>
          {slip.voided && <Notice tone="warn">ဒီပို့မှုကို ဖျက်ထားပါတယ်</Notice>}
          <Row gap={space.m}>
            <Button label="ပရင့်ထုတ်" icon={Printer} variant="secondary" size="control" loading={busy === "print"} onPress={() => run("print")} style={{ flex: 1 }} />
            <Button label="ပို့မယ်" icon={Share2} variant="secondary" size="control" loading={busy === "share"} onPress={() => run("share")} style={{ flex: 1 }} />
          </Row>
          <View ref={paper} collapsable={false} style={s.paper}>
            <T size="title" center>
              ပစ္စည်းပို့ စာရွက်
            </T>
            <Row style={{ justifyContent: "space-between" }}>
              <T size="small">နံပါတ်: {slip.id}</T>
              <T size="small" num>
                {slip.date} {slip.time}
              </T>
            </Row>
            <T bold>
              {slip.from} → {slip.to}
            </T>
            <View style={s.head}>
              <T size="small" bold style={{ flex: 1 }}>
                ပစ္စည်း
              </T>
              <T size="small" bold>
                အထည်
              </T>
            </View>
            {slip.lines.map((l, i) => (
              <Row key={i} style={{ justifyContent: "space-between" }}>
                <T size="small" style={{ flex: 1 }}>
                  {l.label}
                </T>
                <T size="small" num>
                  {num(l.qty)}
                </T>
              </Row>
            ))}
            <Row style={s.total}>
              <T bold>စုစုပေါင်း</T>
              <T bold num>
                {num(total)} ထည်
              </T>
            </Row>
            {!!slip.driver && (
              <T size="small">
                ကားသမား: {slip.driver}
                {slip.fee > 0 ? ` · ${num(slip.fee)} ကျပ်` : ""}
              </T>
            )}
            {!!slip.notes && <T size="small" tone="muted">မှတ်ချက်: {slip.notes}</T>}
            {!!slip.by && (
              <T size="small" tone="muted" style={{ textAlign: "right" }}>
                — {slip.by}
              </T>
            )}
          </View>
        </>
      ) : null}
    </Screen>
  );
}

const s = StyleSheet.create({
  paper: { backgroundColor: "#FFFFFF", borderRadius: radius.l, borderWidth: 1, borderColor: color.line, padding: space.l, gap: 4 },
  head: { flexDirection: "row", marginTop: space.s, paddingBottom: 4, borderBottomWidth: 2, borderBottomColor: color.ink },
  total: { justifyContent: "space-between", marginTop: space.s, paddingTop: 4, borderTopWidth: 2, borderTopColor: color.ink },
});
