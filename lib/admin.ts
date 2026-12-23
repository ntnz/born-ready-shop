import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import crypto from "crypto";
import { db, admins, adminSessions } from "@/db";

// admins run the shop. separate logins from artists, with their own cookie
const COOKIE = "admin";
const WEEK = 60 * 60 * 24 * 7;

export async function startAdminSession(adminId: number) {
  const id = crypto.randomBytes(24).toString("hex");
  db.insert(adminSessions)
    .values({ id, adminId, expiresAt: Math.floor(Date.now() / 1000) + WEEK })
    .run();

  (await cookies()).set(COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: WEEK,
    path: "/",
  });
}

export async function endAdminSession() {
  const jar = await cookies();
  const id = jar.get(COOKIE)?.value;
  if (id) db.delete(adminSessions).where(eq(adminSessions.id, id)).run();
  jar.delete(COOKIE);
}

// the logged in admin, or null
export async function currentAdmin() {
  const id = (await cookies()).get(COOKIE)?.value;
  if (!id) return null;

  const row = db
    .select({ admin: admins, expiresAt: adminSessions.expiresAt })
    .from(adminSessions)
    .innerJoin(admins, eq(adminSessions.adminId, admins.id))
    .where(eq(adminSessions.id, id))
    .get();

  if (!row || row.expiresAt < Date.now() / 1000) return null;
  return row.admin;
}

export async function requireAdmin() {
  const admin = await currentAdmin();
  if (!admin) redirect("/login");
  return admin;
}

export function adminEmails() {
  return db
    .select({ email: admins.email })
    .from(admins)
    .all()
    .map((a) => a.email);
}
