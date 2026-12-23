"use server";

import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { db, artists } from "@/db";
import { startSession, isAdmin } from "@/lib/auth";
import { sendMail } from "@/lib/mail";
import { tooMany, hit, clientIp } from "@/lib/ratelimit";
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

  const ip = await clientIp();
  if (tooMany("signup:" + ip, 5, 60)) fail("Too many signups from here, try again later.");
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
    .values({
      name,
      email,
      slug,
      code: freeCode(name),
      passwordHash: await bcrypt.hash(password, 10),
      approved: isAdmin({ email }),
    })
    .returning()
    .get();

  // let the admin know there's someone to approve
  if (!artist.approved && process.env.ADMIN_EMAIL) {
    const site = process.env.SITE_URL || "http://localhost:3000";
    await sendMail(
      process.env.ADMIN_EMAIL,
      `New artist signup: ${name}`,
      `${name} (${email}) just signed up.\n\nHave a look and approve them here:\n${site}/admin/artists`,
    );
  }

  hit("signup:" + ip);
  await startSession(artist.id);
  redirect("/admin/profile?welcome=1");
}

export async function login(form: FormData) {
  const email = String(form.get("email") || "")
    .trim()
    .toLowerCase();
  const password = String(form.get("password") || "");

  // slow down anyone guessing passwords - per account and per visitor
  const ip = await clientIp();
  if (tooMany("login:" + email, 10, 15) || tooMany("login-ip:" + ip, 30, 15)) redirect("/login?err=slow");

  const artist = db.select().from(artists).where(eq(artists.email, email)).get();
  if (!artist || !(await bcrypt.compare(password, artist.passwordHash))) {
    hit("login:" + email);
    hit("login-ip:" + ip);
    redirect("/login?err=1");
  }

  await startSession(artist.id);
  redirect("/admin");
}
