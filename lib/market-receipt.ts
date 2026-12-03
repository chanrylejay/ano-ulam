import { pesos } from "./basket.ts";
import type { CartGroup } from "./shopping-list.ts";

export const marketBrand = "ma, Ano ulam?";
export const marketWordmark = "/ma-ano-ulam-wordmark.webp";

export function cartEstimate(groups: CartGroup[]) {
  let count = 0, pending = 0, subtotal = 0;
  for (const group of groups) {
    for (const item of group.items) {
      count++;
      if (item.cents === null) pending++;
      else subtotal += item.cents;
    }
  }
  return {
    count,
    label: pending > 0 && pending < count ? "Known subtotal" : "Estimated total",
    total: pending && pending === count ? "Pending prices" : pesos(subtotal),
    note: pending ? `${pending} ${pending === 1 ? "item still needs a price" : "items still need prices"}.` : "",
  };
}

export function marketReceipt(groups: CartGroup[], day: string) {
  const date = new Intl.DateTimeFormat("en-PH", { dateStyle: "long", timeZone: "Asia/Manila" })
    .format(new Date(day + "T00:00:00+08:00"));
  return {
    day, date, ...cartEstimate(groups),
    items: groups.flatMap(group => group.items.map(item => ({
      key: group.key + "/" + item.name,
      name: item.name,
      quantity: item.quantity.replace(/(\d)(kg|g|ml|l)$/i, "$1 $2"),
      price: item.cents === null ? "Price needed" : pesos(item.cents),
    }))),
  };
}

export type MarketReceipt = ReturnType<typeof marketReceipt>;

export function receiptText(receipt: MarketReceipt) {
  const items = receipt.items.map(item => `• ${item.name} (${item.quantity}) · ${item.price}`).join("\n");
  const estimate = [receipt.label + " · " + receipt.total, receipt.note].filter(Boolean).join("\n");
  const dateAndCount = receipt.date + " · " + receipt.count + (receipt.count === 1 ? " item" : " items");
  return [marketBrand + "\n" + dateAndCount, items, estimate].join("\n\n");
}
