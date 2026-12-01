import { Redirect } from "expo-router";

/** Placeholder route behind the "Sell" tab; pressing the tab opens /sell instead. */
export default function NewSaleTab() {
  return <Redirect href="/sell" />;
}
