import { Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

export const PUSH_TOPICS = ["sale", "money", "stock", "expense"] as const;
export type PushTopic = (typeof PUSH_TOPICS)[number];

export interface PushMessage {
  topic: PushTopic;
  title: string;
  body: string;
  /** Opened in the app when the notification is tapped. */
  data: { shop: string; url?: string };
  /** The phone the action was done on — it doesn't need to be told. Only that
   *  phone: the same person's other phones, and the website, still count. */
  skipToken: string | null;
}

const EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";
const MAX_TRIES = 3;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Push notifications to the admins' phones through Expo's push service (which
 * hands them to Google FCM). Free; no secret needed here — the FCM key lives on
 * Expo. EXPO_ACCESS_TOKEN is used only if "enhanced push security" is turned on.
 *
 * Like Telegram, sending never blocks or fails the action: messages go through
 * an in-memory queue with a few retries, and phones that uninstalled the app
 * are forgotten.
 */
@Injectable()
export class PushService {
  private readonly log = new Logger("Push");
  private readonly accessToken = process.env.EXPO_ACCESS_TOKEN?.trim() || "";
  private queue: Promise<void> = Promise.resolve();

  constructor(private readonly prisma: PrismaService) {}

  /** Queue a notification. Returns immediately; never throws. */
  notify(m: PushMessage): void {
    this.queue = this.queue.then(() => this.deliver(m)).catch((e: unknown) => this.log.error(`push failed: ${String(e)}`));
  }

  /** Send now to one person's phones (the "send a test" button). */
  async test(userId: number): Promise<{ sent: number; error?: string }> {
    const devices = await this.prisma.main.pushDevice.findMany({ where: { userId } });
    if (!devices.length) return { sent: 0, error: "No phone registered" };
    const r = await this.send(
      devices.map((d) => d.token),
      { title: "LGY စမ်းသပ်", body: "အသိပေးချက် ရောက်ပါတယ်", data: { shop: "main" } },
    );
    return r.ok ? { sent: devices.length } : { sent: 0, error: r.error };
  }

  private async deliver(m: PushMessage): Promise<void> {
    const devices = await this.prisma.main.pushDevice.findMany({
      where: { topics: { has: m.topic }, ...(m.skipToken ? { token: { not: m.skipToken } } : {}) },
      select: { token: true },
    });
    if (!devices.length) {
      this.log.log(`${m.topic}: no phone to tell`);
      return;
    }
    for (let attempt = 1; attempt <= MAX_TRIES; attempt++) {
      const r = await this.send(devices.map((d) => d.token), m);
      if (r.ok) this.log.log(`${m.topic}: sent to ${devices.length} phone(s)`);
      if (r.ok || !r.retry) return;
      if (attempt < MAX_TRIES) await sleep(attempt * 3000);
      else this.log.error(`notification dropped after ${MAX_TRIES} tries: ${r.error}`);
    }
  }

  private async send(
    tokens: string[],
    m: Pick<PushMessage, "title" | "body" | "data">,
  ): Promise<{ ok: boolean; retry?: boolean; error?: string }> {
    const messages = tokens.map((to) => ({
      to,
      title: m.title,
      body: m.body,
      data: m.data,
      channelId: "activity",
      priority: "high",
      sound: "default",
    }));
    try {
      const res = await fetch(EXPO_PUSH_URL, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: "application/json",
          ...(this.accessToken ? { authorization: `Bearer ${this.accessToken}` } : {}),
        },
        body: JSON.stringify(messages),
        signal: AbortSignal.timeout(15_000),
      });
      const json = (await res.json().catch(() => null)) as
        | { data?: { status: string; message?: string; details?: { error?: string } }[]; errors?: { message: string }[] }
        | null;
      if (!res.ok) {
        return { ok: false, retry: res.status >= 500 || res.status === 429, error: json?.errors?.[0]?.message ?? `HTTP ${res.status}` };
      }
      // One ticket per message, in order. Forget phones that no longer have the app.
      const gone = (json?.data ?? [])
        .map((t, i) => (t.status === "error" && t.details?.error === "DeviceNotRegistered" ? tokens[i] : null))
        .filter((t): t is string => !!t);
      if (gone.length) await this.prisma.main.pushDevice.deleteMany({ where: { token: { in: gone } } });
      const failed = (json?.data ?? []).filter((t) => t.status === "error" && t.details?.error !== "DeviceNotRegistered");
      if (failed.length) this.log.warn(`${failed.length} push(es) refused: ${failed[0].message ?? failed[0].details?.error}`);
      return { ok: true };
    } catch (e) {
      return { ok: false, retry: true, error: e instanceof Error ? e.name : "network error" };
    }
  }
}
