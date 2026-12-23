import { and, asc, eq, inArray, notInArray, sql } from "drizzle-orm";
import { db, products, variants } from "@/db";
import { parseOptions } from "./options";
export { SIZES, parseOptions } from "./options";

// every combination of the options, eg ["S / Black", "S / White", "M / Black", ...]
// no options = one blank label
export function combos(text: string) {
  let out = [""];
  for (const opt of parseOptions(text)) {
    out = out.flatMap((prefix) => opt.values.map((v) => (prefix ? prefix + " / " + v : v)));
  }
  return out;
}

// make the variants table match the product's options.
// keeps stock for labels that still exist, adds new ones at 0, removes the rest
export function syncVariants(productId: number, optionsText: string) {
  const labels = combos(optionsText);
  const existing = db.select().from(variants).where(eq(variants.productId, productId)).all();

  labels.forEach((label, i) => {
    const v = existing.find((e) => e.label === label);
    if (v) db.update(variants).set({ sort: i }).where(eq(variants.id, v.id)).run();
    else db.insert(variants).values({ productId, label, sort: i }).run();
  });

  db.delete(variants)
    .where(and(eq(variants.productId, productId), notInArray(variants.label, labels)))
    .run();
}

export function getVariants(productId: number) {
  return db.select().from(variants).where(eq(variants.productId, productId)).orderBy(asc(variants.sort)).all();
}

// total stock for each product, as { productId: n }
export function stockTotals(ids: number[]) {
  const out: Record<number, number> = {};
  if (!ids.length) return out;

  const rows = db
    .select({ productId: variants.productId, n: sql<number>`sum(${variants.stock})` })
    .from(variants)
    .where(inArray(variants.productId, ids))
    .groupBy(variants.productId)
    .all();
  for (const r of rows) out[r.productId] = r.n;
  return out;
}

// cheapest and dearest version of each product, before discount, as { productId: [low, high] }
export function priceRanges(ids: number[]) {
  const out: Record<number, [number, number]> = {};
  if (!ids.length) return out;

  const price = sql<number>`coalesce(${variants.price}, ${products.price})`;
  const rows = db
    .select({ productId: variants.productId, low: sql<number>`min(${price})`, high: sql<number>`max(${price})` })
    .from(variants)
    .innerJoin(products, eq(variants.productId, products.id))
    .where(inArray(variants.productId, ids))
    .groupBy(variants.productId)
    .all();
  for (const r of rows) out[r.productId] = [r.low, r.high];
  return out;
}

// "Tour Tee (M / Black)" or just "Tour Tee"
export function itemName(name: string, variant: string) {
  return variant ? `${name} (${variant})` : name;
}
