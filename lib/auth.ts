import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq, ne } from "drizzle-orm";
import crypto from "crypto";
import { db, artists, sessions } from "@/db";

const COOKIE = "sid";
const MONTH = 60 * 60 * 24 * 30;

export async function startSession(artistId: number) {
  const id = crypto.randomBytes(24).toString("hex");
  const expiresAt = Math.floor(Date.now() / 1000) + MONTH;
  db.insert(sessions).values({ id, artistId, expiresAt }).run();

  const jar = await cookies();
  jar.set(COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: MONTH,
    path: "/",
  });
}

export async function endSession() {
  const jar = await cookies();
  const id = jar.get(COOKIE)?.value;
  if (id) db.delete(sessions).where(eq(sessions.id, id)).run();
  jar.delete(COOKIE);
}

// returns the logged in artist or null
export async function currentArtist() {
  const jar = await cookies();
  const id = jar.get(COOKIE)?.value;
  if (!id) return null;

  const row = db
    .select({ artist: artists, expiresAt: sessions.expiresAt })
    .from(sessions)
    .innerJoin(artists, eq(sessions.artistId, artists.id))
    .where(eq(sessions.id, id))
    .get();

  if (!row || row.expiresAt < Date.now() / 1000) return null;
  return row.artist;
}

// for admin pages - bounce to login if not logged in
export async function requireArtist() {
  const artist = await currentArtist();
  if (!artist) redirect("/login");
  return artist;
}

// after a password change - keep this login, kill the rest
export async function endOtherSessions(artistId: number) {
  const id = (await cookies()).get(COOKIE)?.value || "";
  db.delete(sessions)
    .where(and(eq(sessions.artistId, artistId), ne(sessions.id, id)))
    .run();
}
