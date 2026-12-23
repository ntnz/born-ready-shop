"use server";

import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { and, eq, inArray, notInArray, sql } from "drizzle-orm";
import { db, artists, admins, products, variants, photos, orders, orderItems, oldSlugs } from "@/db";
import { freeSlug, slugify } from "@/lib/slugs";
import { requireArtist, endSession, endOtherSessions } from "@/lib/auth";
import { deleteArtist } from "@/lib/artists";
import { toCents, money } from "@/lib/money";
import { saveImage, deleteImage } from "@/lib/uploads";
import { sendMail } from "@/lib/mail";
import { syncVariants, getVariants, itemName } from "@/lib/variants";
import { SIZES, cleanOption } from "@/lib/options";
import { nextNum } from "@/lib/codes";

export async function saveProfile(form: FormData) {
  const artist = await requireArtist();

  const fail = (msg: string) => redirect("/admin/profile?err=" + encodeURIComponent(msg));

  // product code prefix - letters and numbers only, and nobody else can have it
  let code = String(form.get("code") || "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 5);
  if (code.length < 2) code = artist.code;
  if (code !== artist.code && db.select().from(artists).where(eq(artists.code, code)).get()) {
    fail(`Someone else is already using ${code}, try something else.`);
  }

  // delivery - need at least one way of getting stuff to people
  const offerPost = form.get("offerPost") === "on";
  const offerPickup = form.get("offerPickup") === "on";
  const postage = toCents(String(form.get("postage") || "0") || "0");
  if (!offerPost && !offerPickup) fail("Tick post, pick up or both so people know how they'll get their stuff.");
  if (isNaN(postage) || postage < 0) fail("Postage price doesn't look right.");

  // people will paste all sorts in here - @handle, a full link, whatever. just keep the handle
  const instagram = String(form.get("instagram") || "")
    .trim()
    .replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, "")
    .replace(/^@/, "")
    .replace(/[/?].*$/, "");
  if (instagram && !/^[A-Za-z0-9._]{1,30}$/.test(instagram)) fail("That Instagram handle doesn't look right.");

  // new logo replaces the old one, or tick the box to get rid of it
  let logo = artist.logo;
  const file = form.get("logo");
  const uploaded = file instanceof File ? await saveImage(file) : null;
  if (uploaded || form.get("removelogo") === "on") {
    if (logo) await deleteImage(logo);
    logo = uploaded || "";
  }

  // new name, new page address. the old one goes in old_slugs so links people
  // already shared still get here
  const name = String(form.get("name") || "").trim() || artist.name;
  let slug = artist.slug;
  if (name !== artist.name && slugify(name) !== artist.slug) slug = freeSlug(name, artist.id);
  if (slug !== artist.slug) {
    db.delete(oldSlugs).where(eq(oldSlugs.slug, slug)).run(); // going back to an old one
    db.insert(oldSlugs).values({ slug: artist.slug, artistId: artist.id }).onConflictDoNothing().run();
  }

  db.update(artists)
    .set({
      name,
      slug,
      code,
      bio: String(form.get("bio") || ""),
      instagram,
      paymentInfo: String(form.get("paymentInfo") || ""),
      shout: String(form.get("shout") || "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 140),
      logo,
      offerPost,
      postage: offerPost ? postage : 0,
      offerPickup,
      pickupInfo: String(form.get("pickupInfo") || "").trim(),
    })
    .where(eq(artists.id, artist.id))
    .run();
  revalidatePath("/", "layout"); // name/shout show in the sidebar + marquee
  redirect("/admin/profile?saved=1");
}

// handles both new and edit - if there's an id it's an edit
export async function saveProduct(form: FormData) {
  const artist = await requireArtist();
  const id = Number(form.get("id")) || 0;
  const kind = form.get("kind") === "clothing" ? "clothing" : "other";
  const back = id ? `/admin/products/${id}?` : `/admin/products/new?kind=${kind}&`;

  const name = String(form.get("name") || "").trim();
  const price = toCents(String(form.get("price") || ""));
  const discount = Math.min(100, Math.max(0, parseInt(String(form.get("discount"))) || 0));

  if (!name) redirect(back + "err=" + encodeURIComponent("It needs a name."));
  if (isNaN(price) || price < 0) redirect(back + "err=" + encodeURIComponent("Price doesn't look right."));

  // the boxes only show for things the artist does, so leave the others alone
  const canPost = artist.offerPost ? form.get("canPost") === "on" : true;
  const canPickup = artist.offerPickup ? form.get("canPickup") === "on" : true;
  if (!(artist.offerPost && canPost) && !(artist.offerPickup && canPickup)) {
    redirect(
      back + "err=" + encodeURIComponent("It has to be able to be posted or picked up, otherwise nobody can get it!"),
    );
  }

  // blank postage means use the artist's usual. if the box isn't there (they don't post) leave it alone
  const postageIn = form.get("postage");
  const postage = postageIn === null ? undefined : String(postageIn).trim() === "" ? null : toCents(String(postageIn));
  if (postage != null && (isNaN(postage) || postage < 0))
    redirect(back + "err=" + encodeURIComponent("Postage doesn't look right."));

  const data = {
    name,
    price,
    discount,
    ...(postage !== undefined && { postage }),
    canPost,
    canPickup,
    kind,
    options: optionsFrom(form, kind),
    description: String(form.get("description") || ""),
    hidden: form.get("hidden") === "on",
  };

  let productId = id;
  if (id) {
    const res = db
      .update(products)
      .set(data)
      .where(and(eq(products.id, id), eq(products.artistId, artist.id)))
      .run();
    if (!res.changes) redirect("/admin");
  } else {
    productId = db
      .insert(products)
      .values({ ...data, artistId: artist.id, num: nextNum(artist.id) })
      .returning({ id: products.id })
      .get().id;
  }

  // stock fields are named "stock:<label>", eg "stock:M / Black"
  // if options were changed there'll be new variants with no field yet
  syncVariants(productId, data.options);
  let missing = false;
  let badPrice = false;
  for (const v of getVariants(productId)) {
    const val = form.get("stock:" + v.label);
    if (val === null) missing = true;
    else
      db.update(variants)
        .set({ stock: Math.max(0, parseInt(String(val)) || 0) })
        .where(eq(variants.id, v.id))
        .run();

    // own price for this version, blank = normal price
    const pr = String(form.get("price:" + v.label) ?? "").trim();
    const price = form.get("diffPrices") === "on" && pr ? toCents(pr) : null;
    if (price !== null && (isNaN(price) || price < 0)) badPrice = true;
    else db.update(variants).set({ price }).where(eq(variants.id, v.id)).run();
  }

  // remove ticked photos
  const del = form.getAll("delphoto").map(Number);
  if (del.length) {
    const gone = db
      .select()
      .from(photos)
      .where(and(eq(photos.productId, productId), inArray(photos.id, del)))
      .all();
    for (const ph of gone) await deleteImage(ph.filename);
    db.delete(photos)
      .where(and(eq(photos.productId, productId), inArray(photos.id, del)))
      .run();
  }

  // add any new ones
  for (const f of form.getAll("photos")) {
    if (!(f instanceof File)) continue;
    const filename = await saveImage(f);
    if (filename) db.insert(photos).values({ productId, filename }).run();
  }

  if (badPrice)
    redirect(
      `/admin/products/${productId}?err=` +
        encodeURIComponent("Saved, but one of the prices didn't look right so it's back to the normal price."),
    );
  redirect(`/admin/products/${productId}?saved=1${missing ? "&stock=1" : ""}`);
}

// old orders keep their own copy of the name/price so they're fine
export async function deleteProduct(form: FormData) {
  const artist = await requireArtist();
  const id = Number(form.get("id"));

  if (form.get("sure") !== "on") {
    redirect(`/admin/products/${id}?err=` + encodeURIComponent("Tick the box if you really want to delete it."));
  }

  const p = db
    .select()
    .from(products)
    .where(and(eq(products.id, id), eq(products.artistId, artist.id)))
    .get();
  if (!p) redirect("/admin");

  const pics = db.select().from(photos).where(eq(photos.productId, id)).all();
  for (const ph of pics) await deleteImage(ph.filename);

  db.transaction((tx) => {
    tx.delete(photos).where(eq(photos.productId, id)).run();
    tx.delete(variants).where(eq(variants.productId, id)).run();
    tx.delete(products).where(eq(products.id, id)).run();
  });

  redirect("/admin?deleted=" + encodeURIComponent(p.name));
}

// builds the options text from the size tick boxes + colour boxes,
// eg "Size: S, M\nColour: Red, Blue". only clothing gets sizes
function optionsFrom(form: FormData, kind: string) {
  const lines: string[] = [];
  for (const o of [0, 1]) {
    let values = [
      ...new Set(
        form
          .getAll("opt" + o)
          .map((v) => cleanOption(String(v)))
          .filter(Boolean),
      ),
    ];
    if (kind === "clothing" && o === 0) values = SIZES.filter((s) => values.includes(s)); // keeps XS..3XL order
    if (!values.length) continue;
    // they might not bother naming it. and two the same would be confusing
    let name = cleanOption(String(form.get(`opt${o}name`) || "")) || (o === 0 ? "Option" : "Option 2");
    if (lines.some((l) => l.startsWith(name + ":"))) name += " 2";
    lines.push(`${name}: ${values.join(", ")}`);
  }
  return lines.join("\n");
}

const STATUSES = ["new", "paid", "sent", "done", "cancelled"];

export async function setOrderStatus(form: FormData) {
  const artist = await requireArtist();
  const id = Number(form.get("id"));
  const status = String(form.get("status"));
  if (!STATUSES.includes(status)) redirect("/admin");

  const o = db
    .select()
    .from(orders)
    .where(and(eq(orders.id, id), eq(orders.artistId, artist.id)))
    .get();
  if (!o) redirect("/admin");
  if (o.status === status) redirect(`/admin/orders/${id}`);
  const message = status === "sent" && o.delivery === "post" ? String(form.get("message") || "").trim() : "";

  const items = db.select().from(orderItems).where(eq(orderItems.orderId, id)).all();

  // put stock back if cancelling, take it again if un-cancelling
  const diff = status === "cancelled" ? 1 : o.status === "cancelled" ? -1 : 0;
  const missed: string[] = [];

  db.transaction((tx) => {
    tx.update(orders)
      .set({ status, ...(message && { message }) })
      .where(eq(orders.id, id))
      .run();
    if (!diff) return;

    for (const i of items) {
      // the artist might have changed the options since the order, so the variant
      // could be gone. try the same label on the same product before giving up
      const v =
        (i.variantId && tx.select().from(variants).where(eq(variants.id, i.variantId)).get()) ||
        tx
          .select()
          .from(variants)
          .where(and(eq(variants.productId, i.productId), eq(variants.label, i.variant)))
          .get();

      if (!v) {
        missed.push(`${i.qty} x ${itemName(i.name, i.variant)}`);
        continue;
      }
      tx.update(variants)
        .set({ stock: sql`max(0, ${variants.stock} + ${i.qty * diff})` })
        .where(eq(variants.id, v.id))
        .run();
    }
  });

  // pickups don't need an "on its way" email, they've already got it
  if (status === "sent" && o.delivery === "post") {
    await sendMail(
      o.email,
      `Order #${o.id} is on its way!`,
      `Hi ${o.name},\n\n${artist.name} has posted your order:\n\n${items
        .map((i) => `  ${i.qty} x ${itemName(i.name, i.variant)}`)
        .join(
          "\n",
        )}\n\nTotal: ${money(o.total)}\n${message ? `\nMessage from ${artist.name}:\n${message}\n` : ""}\nCheers,\nBetter Yet Shop`,
      { name: artist.name, address: artist.email },
    );
  }

  // let them know if we couldn't sort the stock out for something
  const note = missed.length ? "?missed=" + encodeURIComponent(missed.join(", ")) + "&diff=" + diff : "";
  // the "my stuff [2]" count lives in the layout, which doesn't redraw on its own
  revalidatePath("/", "layout");
  redirect(`/admin/orders/${id}${note}`);
}

// artist deleting their own account
export async function deleteAccount(form: FormData) {
  const artist = await requireArtist();
  const fail = (msg: string) => redirect("/admin/profile?delerr=" + encodeURIComponent(msg));

  if (form.get("sure") !== "on") fail("Tick the box if you really want to delete your account.");
  const open = db
    .select({ id: orders.id })
    .from(orders)
    .where(and(eq(orders.artistId, artist.id), notInArray(orders.status, ["done", "cancelled"])))
    .all();
  if (open.length) {
    fail(`You've still got ${open.length} open order${open.length > 1 ? "s" : ""}. Complete or cancel them first.`);
  }

  await endSession();
  await deleteArtist(artist.id);
  revalidatePath("/", "layout");
  redirect("/?deleted=1");
}

// change login email and/or password. needs their current password to do either
export async function updateLogin(form: FormData) {
  const artist = await requireArtist();
  const fail = (msg: string) => redirect("/admin/profile?loginerr=" + encodeURIComponent(msg) + "#login");

  const email = String(form.get("email") || "")
    .trim()
    .toLowerCase();
  const password = String(form.get("password") || "");
  const current = String(form.get("current") || "");

  if (!(await bcrypt.compare(current, artist.passwordHash))) fail("Your current password wasn't right.");
  if (!email.includes("@")) fail("That doesn't look like an email.");
  if (password && password.length < 8) fail("New password needs to be at least 8 characters.");

  const emailChanged = email !== artist.email;
  if (emailChanged) {
    const taken =
      db.select().from(artists).where(eq(artists.email, email)).get() ||
      db.select().from(admins).where(eq(admins.email, email)).get();
    if (taken) fail("That email already has an account.");
  }
  if (!emailChanged && !password) fail("Nothing to change.");

  db.update(artists)
    .set({ email, ...(password ? { passwordHash: await bcrypt.hash(password, 10) } : {}) })
    .where(eq(artists.id, artist.id))
    .run();
  if (password) await endOtherSessions(artist.id);

  // heads up to the old address, in case it wasn't them
  if (emailChanged) {
    await sendMail(
      artist.email,
      "Your Better Yet Shop login email changed",
      `Hi ${artist.name},\n\nThe login email for your Better Yet Shop account was just changed to ${email}.\n\nIf that wasn't you, reply to this email and we'll sort it out.\n\nCheers,\nBetter Yet Shop`,
    );
  }
  redirect("/admin/profile?login=1#login");
}
