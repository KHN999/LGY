import { useEffect, useRef, useState } from "react";
import type { HostInstance } from "react-native";
import { Printer, Share2 } from "lucide-react-native";
import { errorText } from "@/lib/api";
import { loadReceipt, printReceipt, type ReceiptData } from "@/lib/receipt";
import { shareViewAsJpeg } from "@/lib/share-image";
import { space } from "@/lib/theme";
import { OffscreenA5, ReceiptCard } from "./receipt-card";
import { Button, ErrorBox, Loading, Row } from "./ui";

/** A sale's receipt with Print and Share buttons. Loads it, or shows `data` when the screen already has it. */
export function ReceiptPanel({ saleId, data }: { saleId: number; data?: ReceiptData | null }) {
  const [loaded, setR] = useState<ReceiptData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"print" | "share" | null>(null);
  const r = data !== undefined ? data : loaded;
  const paper = useRef<HostInstance>(null);

  useEffect(() => {
    if (data !== undefined) return;
    setR(null);
    loadReceipt(saleId)
      .then(setR)
      .catch((e) => setError(errorText(e)));
  }, [saleId, data]);

  async function run(kind: "print" | "share") {
    if (!r) return;
    setBusy(kind);
    setError(null);
    try {
      await (kind === "print" ? printReceipt(r) : shareViewAsJpeg(paper, `ပြေစာ #${r.saleId}`));
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <Row gap={space.m}>
        <Button label="ပရင့်ထုတ်" icon={Printer} variant="secondary" size="control" disabled={!r} loading={busy === "print"} onPress={() => run("print")} style={{ flex: 1 }} />
        <Button label="ပြေစာ ပို့မယ်" icon={Share2} variant="secondary" size="control" disabled={!r} loading={busy === "share"} onPress={() => run("share")} style={{ flex: 1 }} />
      </Row>
      <ErrorBox message={error} />
      {r ? <ReceiptCard r={r} /> : !error && <Loading />}
      {r && (
        <OffscreenA5>
          <ReceiptCard r={r} paperRef={paper} a5 />
        </OffscreenA5>
      )}
    </>
  );
}
