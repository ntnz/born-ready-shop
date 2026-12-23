import { eq } from "drizzle-orm";
import crypto from "crypto";
import { db, artists, passwordResets } from "@/db";

export const HOUR = 60 * 60;
export const hashToken = (t: string) => crypto.createHash("sha256").update(t).digest("hex");

// the artist (if any) a reset link belongs to, as long as it hasn't run out
export async function artistForReset(token: string) {
  if (!token) return null;
  const row = db
    .select()
    .from(passwordResets)
    .where(eq(passwordResets.tokenHash, hashToken(token)))
    .get();
  if (!row || row.expiresAt < Date.now() / 1000) return null;
  return db.select().from(artists).where(eq(artists.id, row.artistId)).get() || null;
}
