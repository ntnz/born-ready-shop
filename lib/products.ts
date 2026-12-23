import { inArray, asc } from "drizzle-orm";
import { db, photos } from "@/db";

// first photo for each product, as { productId: filename }
export function coverPhotos(ids: number[]) {
  const out: Record<number, string> = {};
  if (!ids.length) return out;

  const rows = db.select().from(photos).where(inArray(photos.productId, ids)).orderBy(asc(photos.id)).all();
  for (const r of rows) {
    if (!out[r.productId]) out[r.productId] = r.filename;
  }
  return out;
}
