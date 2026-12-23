import { eq, inArray } from "drizzle-orm";
import { db, artists, products, variants, photos, orders, orderItems, sessions, passwordResets, oldSlugs } from "@/db";
import { deleteImage } from "@/lib/uploads";

// gets rid of an artist and everything of theirs - items, photos, orders, logins
export async function deleteArtist(id: number) {
  const a = db.select().from(artists).where(eq(artists.id, id)).get();
  if (!a) return;

  const ids = db
    .select({ id: products.id })
    .from(products)
    .where(eq(products.artistId, id))
    .all()
    .map((p) => p.id);
  const orderIds = db
    .select({ id: orders.id })
    .from(orders)
    .where(eq(orders.artistId, id))
    .all()
    .map((o) => o.id);

  const pics = ids.length ? db.select().from(photos).where(inArray(photos.productId, ids)).all() : [];
  for (const ph of pics) await deleteImage(ph.filename);
  if (a.logo) await deleteImage(a.logo);

  db.transaction((tx) => {
    if (orderIds.length) {
      tx.delete(orderItems).where(inArray(orderItems.orderId, orderIds)).run();
      tx.delete(orders).where(eq(orders.artistId, id)).run();
    }
    if (ids.length) {
      tx.delete(photos).where(inArray(photos.productId, ids)).run();
      tx.delete(variants).where(inArray(variants.productId, ids)).run();
      tx.delete(products).where(eq(products.artistId, id)).run();
    }
    tx.delete(sessions).where(eq(sessions.artistId, id)).run();
    tx.delete(passwordResets).where(eq(passwordResets.artistId, id)).run();
    tx.delete(oldSlugs).where(eq(oldSlugs.artistId, id)).run();
    tx.delete(artists).where(eq(artists.id, id)).run();
  });
}
