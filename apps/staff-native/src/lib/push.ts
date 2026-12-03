import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { api, setPushDevice } from "./api";

/** Kinds of notification an admin can turn on or off. Same keys as the API. */
export const TOPICS = [
  { key: "sale", label: "အရောင်း", sub: "ရောင်း၊ ပြန်အမ်း၊ ပယ်ဖျက်" },
  { key: "money", label: "ငွေလက်ခံ", sub: "ကြွေးဆပ်ငွေ" },
  { key: "stock", label: "ပစ္စည်း", sub: "ဆိုင်ပို့၊ အလိပ်ဖြတ်၊ အရည်အသွေး မြှင့်" },
  { key: "expense", label: "ကုန်ကျစရိတ်", sub: "နေ့စဉ် အသုံးစရိတ်" },
] as const;

const SAVED_TOKEN = "lgy_push_token";
const supported = Platform.OS === "android";

// Show notifications even while the app is open.
if (supported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
}

export type PushState = { status: "on"; topics: string[] } | { status: "denied" } | { status: "unsupported" };

/**
 * Ask permission, get this phone's Expo push address and register it with the
 * API (admins only). Returns which kinds this phone gets.
 */
export async function registerPush(): Promise<PushState> {
  if (!supported) return { status: "unsupported" };
  await Notifications.setNotificationChannelAsync("activity", {
    name: "ဆိုင် လှုပ်ရှားမှု",
    importance: Notifications.AndroidImportance.HIGH,
    lightColor: "#0F6E56",
  });
  let perm = await Notifications.getPermissionsAsync();
  if (!perm.granted && perm.canAskAgain) perm = await Notifications.requestPermissionsAsync();
  if (!perm.granted) return { status: "denied" };
  const projectId = Constants.expoConfig?.extra?.eas?.projectId as string | undefined;
  const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
  await AsyncStorage.setItem(SAVED_TOKEN, token);
  setPushDevice(token);
  const r = await api.put<{ topics: string[] }>("/push/devices", { token });
  return { status: "on", topics: r.topics };
}

export async function setTopics(topics: string[]): Promise<string[]> {
  const token = await AsyncStorage.getItem(SAVED_TOKEN);
  if (!token) throw new Error("not registered");
  const r = await api.put<{ topics: string[] }>("/push/devices", { token, topics });
  return r.topics;
}

export function sendTest(): Promise<{ sent: number; error?: string }> {
  return api.post("/push/test");
}

/** Before logout: this phone stops getting the account's notifications. */
export async function unregisterPush(): Promise<void> {
  const token = await AsyncStorage.getItem(SAVED_TOKEN);
  if (!token) return;
  try {
    await api.post("/push/devices/remove", { token });
  } catch {
    /* offline: the API forgets it when Expo reports it gone, or on next login */
  }
  await AsyncStorage.removeItem(SAVED_TOKEN);
  setPushDevice(null);
}
