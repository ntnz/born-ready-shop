"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db, artists, orders } from "@/db";
import { requireAdmin } from "@/lib/admin";
import { deleteArtist } from "@/lib/artists";
import { sendMail } from "@/lib/mail";

// let an artist into the shop (or take them back out)
export async function setApproved(form: FormData) {
  await requireAdmin();
  const id = Number(form.get("id"));
  const approved = form.get("approved") === "on";
  const a = db.select().from(artists).where(eq(artists.id, id)).get();
  if (!a) redirect("/manage");

  db.update(artists).set({ approved }).where(eq(artists.id, id)).run();

  if (approved && !a.approved) {
    const site = process.env.SITE_URL || "http://localhost:3000";
    await sendMail(
      a.email,
      "You're in the Better Yet Shop!",
      `Hi ${a.name},\n\nYou've been approved, so your page and stuff are now in the shop:\n${site}/artists/${a.slug}\n\nCheers,\nBetter Yet Shop`,
    );
  }
  revalidatePath("/", "layout");
  redirect("/manage");
}

// turn down a signup - deletes the account and anything they added.
// only for people who haven't been approved and have no orders
export async function rejectArtist(form: FormData) {
  await requireAdmin();
  const id = Number(form.get("id"));
  const a = db.select().from(artists).where(eq(artists.id, id)).get();
  if (!a || a.approved) redirect("/manage");
  if (db.select().from(orders).where(eq(orders.artistId, id)).get()) redirect("/manage");

  await deleteArtist(id);
  redirect("/manage?removed=" + encodeURIComponent(a.name));
}
