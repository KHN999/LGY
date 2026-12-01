import AsyncStorage from "@react-native-async-storage/async-storage";
import type { SaleKind } from "@/lib/types";

/** Remembers the last price used per shop, item and sale kind, so the price
 *  step starts with a sensible number instead of 0. Only a suggestion. */
const key = (shop: string, itemTypeId: number, kind: SaleKind) => `lgy.lastPrice.${shop}.${kind}.${itemTypeId}`;

export async function getLastPrice(shop: string, itemTypeId: number, kind: SaleKind): Promise<number | null> {
  try {
    const v = await AsyncStorage.getItem(key(shop, itemTypeId, kind));
    return v ? Number(v) || null : null;
  } catch {
    return null;
  }
}

export async function setLastPrice(shop: string, itemTypeId: number, kind: SaleKind, price: number): Promise<void> {
  try {
    await AsyncStorage.setItem(key(shop, itemTypeId, kind), String(price));
  } catch {
    /* best effort */
  }
}
