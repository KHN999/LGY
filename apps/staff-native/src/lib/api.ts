import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

/** Production API. Set EXPO_PUBLIC_API_BASE to point a dev build at a local API. */
export const API_BASE =
  process.env.EXPO_PUBLIC_API_BASE ?? "https://lgyapi-production.up.railway.app/api";
/** The website, for features the app does not have yet. */
export const WEB_BASE = process.env.EXPO_PUBLIC_WEB_BASE ?? "https://lgyweb-production.up.railway.app";

const TOKEN_KEY = "lgy_token";
const SHOP_KEY = "lgy_shop";

// SecureStore has no web implementation; the web build is only for testing.
const store = {
  get: (k: string) =>
    Platform.OS === "web" ? Promise.resolve(globalThis.localStorage?.getItem(k) ?? null) : SecureStore.getItemAsync(k),
  set: (k: string, v: string | null) => {
    if (Platform.OS === "web") {
      if (v === null) globalThis.localStorage?.removeItem(k);
      else globalThis.localStorage?.setItem(k, v);
      return Promise.resolve();
    }
    return v === null ? SecureStore.deleteItemAsync(k) : SecureStore.setItemAsync(k, v);
  },
};

let token: string | null = null;
let shop: string | null = null;

export async function loadSession(): Promise<{ token: string | null; shop: string | null }> {
  token = await store.get(TOKEN_KEY);
  shop = await store.get(SHOP_KEY);
  return { token, shop };
}
export async function setToken(t: string | null) {
  token = t;
  await store.set(TOKEN_KEY, t);
}
export async function setShop(s: string | null) {
  shop = s;
  await store.set(SHOP_KEY, s);
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Shown when the phone has no connection. */
export const OFFLINE_MESSAGE = "အင်တာနက် မရပါ။ ခဏနေ ပြန်ကြိုးစားပါ။";

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(API_BASE + path, {
      method,
      headers: {
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(shop ? { "x-lgy-shop": shop } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, OFFLINE_MESSAGE);
  }
  if (!res.ok) {
    let msg = `${res.status}`;
    try {
      const j = await res.json();
      if (j?.message) msg = Array.isArray(j.message) ? j.message.join(", ") : String(j.message);
    } catch {
      /* not JSON */
    }
    throw new ApiError(res.status, msg);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const api = {
  get: <T>(path: string) => request<T>("GET", path),
  post: <T>(path: string, body?: unknown) => request<T>("POST", path, body ?? {}),
};

export function errorText(e: unknown): string {
  return e instanceof Error ? e.message : "တစ်ခုခု မှားသွားပါတယ်";
}
