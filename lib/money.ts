import type { Product } from "@/db/schema";

export function money(cents: number) {
  return "$" + (cents / 100).toFixed(2);
}

// price after discount, rounded to the cent.
// pass the variant too if it might have its own price
export function salePrice(p: Pick<Product, "price" | "discount">, v?: { price: number | null }) {
  const price = v?.price ?? p.price;
  if (!p.discount) return price;
  return Math.round((price * (100 - p.discount)) / 100);
}

// "12.50" -> 1250. returns NaN if it's rubbish
export function toCents(s: string) {
  const n = parseFloat(s.replace(/[$,\s]/g, ""));
  return Math.round(n * 100);
}

// postage for one artist's part of an order. it all goes in one parcel so it's
// the most expensive postage out of what they're buying, not added up.
// products with no postage of their own use the artist's usual amount
export function postageFor(artistPostage: number, items: { postage: number | null }[]) {
  return Math.max(0, ...items.map((p) => p.postage ?? artistPostage));
}
