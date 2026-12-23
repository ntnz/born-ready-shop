import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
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

// whoever's email is ADMIN_EMAIL gets to approve new signups
export function isAdmin(artist: { email: string } | null) {
  const admin = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  return !!admin && artist?.email === admin;
}

export async function requireAdmin() {
  const artist = await currentArtist();
  if (!isAdmin(artist)) redirect("/admin");
  return artist!;
}

// for admin pages - bounce to login if not logged in
export async function requireArtist() {
  const artist = await currentArtist();
  if (!artist) redirect("/login");
  return artist;
}
