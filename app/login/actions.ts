"use server";

import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { db, artists, admins, sessions, passwordResets } from "@/db";
import { HOUR, hashToken, artistForReset } from "@/lib/resets";
import { startSession } from "@/lib/auth";
import { startAdminSession, adminEmails } from "@/lib/admin";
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
  const taken =
    db.select().from(artists).where(eq(artists.email, email)).get() ||
    db.select().from(admins).where(eq(admins.email, email)).get();
  if (taken) {
    fail("That email already has an account.");
  }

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
    })
    .returning()
    .get();

  // let the admins know there's someone to approve
  const site = process.env.SITE_URL || "http://localhost:3000";
  for (const to of adminEmails()) {
    await sendMail(
      to,
      `New artist signup: ${name}`,
      `${name} (${email}) just signed up.\n\nHave a look and approve them here:\n${site}/manage`,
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

  // admins and artists both log in here
  const admin = db.select().from(admins).where(eq(admins.email, email)).get();
  const artist = admin ? null : db.select().from(artists).where(eq(artists.email, email)).get();
  const hash = admin?.passwordHash || artist?.passwordHash;
  if (!hash || !(await bcrypt.compare(password, hash))) {
    hit("login:" + email);
    hit("login-ip:" + ip);
    redirect("/login?err=1");
  }

  if (admin) {
    await startAdminSession(admin.id);
    redirect("/manage");
  }

  await startSession(artist!.id);
  redirect("/admin");
}

// "forgot password" - email them a link. always says it's sent, so nobody can
// use this to find out who has an account
export async function requestReset(form: FormData) {
  const email = String(form.get("email") || "")
    .trim()
    .toLowerCase();
  const ip = await clientIp();
  if (tooMany("reset:" + ip, 5, 60) || tooMany("reset:" + email, 3, 60)) redirect("/forgot?sent=1");
  hit("reset:" + ip);
  hit("reset:" + email);

  const artist = db.select().from(artists).where(eq(artists.email, email)).get();
  if (artist) {
    const token = crypto.randomBytes(32).toString("hex");
    // only the newest link works
    db.delete(passwordResets).where(eq(passwordResets.artistId, artist.id)).run();
    db.insert(passwordResets)
      .values({ tokenHash: hashToken(token), artistId: artist.id, expiresAt: Math.floor(Date.now() / 1000) + HOUR })
      .run();

    const site = process.env.SITE_URL || "http://localhost:3000";
    await sendMail(
      artist.email,
      "Reset your Better Yet Shop password",
      `Hi ${artist.name},\n\nSomeone (hopefully you) asked to reset your password. Pick a new one here:\n${site}/reset?token=${token}\n\nThe link works for an hour. If you didn't ask for this, just ignore it and nothing changes.\n\nCheers,\nBetter Yet Shop`,
    );
  }
  redirect("/forgot?sent=1");
}

export async function resetPassword(form: FormData) {
  const token = String(form.get("token") || "");
  const password = String(form.get("password") || "");
  const artist = await artistForReset(token);
  if (!artist) redirect("/reset");
  if (password.length < 8) {
    redirect(`/reset?token=${token}&err=` + encodeURIComponent("Password needs to be at least 8 characters."));
  }

  db.transaction((tx) => {
    tx.update(artists)
      .set({ passwordHash: bcrypt.hashSync(password, 10) })
      .where(eq(artists.id, artist.id))
      .run();
    // link's used up, and log out everywhere in case someone else was in
    tx.delete(passwordResets).where(eq(passwordResets.artistId, artist.id)).run();
    tx.delete(sessions).where(eq(sessions.artistId, artist.id)).run();
  });
  redirect("/login?reset=1");
}
