import type { RefObject } from "react";
import * as Sharing from "expo-sharing";
import { captureRef } from "react-native-view-shot";

/**
 * Share a piece of the screen (a receipt) as a JPEG picture through the phone's
 * share sheet — Viber, Messenger, Telegram. A picture opens anywhere, unlike a PDF.
 */
export async function shareViewAsJpeg(ref: RefObject<unknown>, title: string): Promise<void> {
  const uri = await captureRef(ref as RefObject<never>, { format: "jpg", quality: 0.92, result: "tmpfile" });
  await Sharing.shareAsync(uri, { mimeType: "image/jpeg", dialogTitle: title, UTI: "public.jpeg" });
}
