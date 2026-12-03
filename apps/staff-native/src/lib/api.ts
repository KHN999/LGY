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
/** This phone's push address, sent so the server doesn't notify the phone
 *  about its own actions. */
let pushDevice: string | null = null;
export function setPushDevice(t: string | null) {
  pushDevice = t;
}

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

export interface ErrorBody {
  message?: string | string[];
  /** Machine-readable reason, e.g. "DAY_CLOSED". */
  code?: string;
  day?: string;
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly body?: ErrorBody,
  ) {
    super(message);
  }
}

/** Shown when the phone has no connection. */
export const OFFLINE_MESSAGE = "အင်တာနက် မရပါ။ ခဏနေ ပြန်ကြိုးစားပါ။";

/* Connection state: flips to offline when a request cannot reach the server
   and back as soon as one succeeds. Screens read it with useOnline(). */
let online = true;
const listeners = new Set<() => void>();
function setOnline(v: boolean) {
  if (v === online) return;
  online = v;
  listeners.forEach((l) => l());
}
export const connection = {
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  get: () => online,
};

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(API_BASE + path, {
      method,
      headers: {
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(shop ? { "x-lgy-shop": shop } : {}),
        ...(pushDevice ? { "x-push-device": pushDevice } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    setOnline(false);
    throw new ApiError(0, OFFLINE_MESSAGE);
  }
  setOnline(true);
  if (!res.ok) {
    let msg = `${res.status}`;
    let body: ErrorBody | undefined;
    try {
      body = (await res.json()) as ErrorBody;
      if (body?.message) msg = Array.isArray(body.message) ? body.message.join(", ") : String(body.message);
    } catch {
      /* not JSON */
    }
    throw new ApiError(res.status, msg, body);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const api = {
  get: <T>(path: string) => request<T>("GET", path),
  post: <T>(path: string, body?: unknown) => request<T>("POST", path, body ?? {}),
  patch: <T>(path: string, body?: unknown) => request<T>("PATCH", path, body ?? {}),
  put: <T>(path: string, body?: unknown) => request<T>("PUT", path, body ?? {}),
};

export function errorText(e: unknown): string {
  return e instanceof Error ? e.message : "တစ်ခုခု မှားသွားပါတယ်";
}
