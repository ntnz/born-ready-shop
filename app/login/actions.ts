"use server";

import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { db, artists } from "@/db";
import { startSession } from "@/lib/auth";
import { freeCode } from "@/lib/codes";

function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export async function signup(form: FormData) {
  const name = String(form.get("name") || "").trim();
  const email = String(form.get("email") || "")
    .trim()
    .toLowerCase();
  const password = String(form.get("password") || "");

  const fail = (msg: string) => redirect("/signup?err=" + encodeURIComponent(msg));

  if (!name || !email.includes("@")) fail("Need a name and an email.");
  if (password.length < 8) fail("Password needs to be at least 8 characters.");
  if (db.select().from(artists).where(eq(artists.email, email)).get()) fail("That email already has an account.");

  // make sure the slug is free, tack a number on if not
  let slug = slugify(name) || "artist";
  for (let n = 2; db.select().from(artists).where(eq(artists.slug, slug)).get(); n++) {
    slug = slugify(name) + "-" + n;
  }

  const artist = db
    .insert(artists)
    .values({ name, email, slug, code: freeCode(name), passwordHash: await bcrypt.hash(password, 10) })
    .returning()
    .get();

  await startSession(artist.id);
  redirect("/admin/profile?welcome=1");
}

export async function login(form: FormData) {
  const email = String(form.get("email") || "")
    .trim()
    .toLowerCase();
  const password = String(form.get("password") || "");

  const artist = db.select().from(artists).where(eq(artists.email, email)).get();
  if (!artist || !(await bcrypt.compare(password, artist.passwordHash))) {
    redirect("/login?err=1");
  }

  await startSession(artist.id);
  redirect("/admin");
}
