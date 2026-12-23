"use server";

import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { and, eq, gte, inArray, sql } from "drizzle-orm";
import { db, artists, products, variants, orders, orderItems } from "@/db";
import { getCart, saveCart, cartRows, cartRowsFor } from "@/lib/cart";
import { itemName } from "@/lib/variants";
import { salePrice, money } from "@/lib/money";
import { deliveryFor } from "@/lib/delivery";
import { sendMail } from "@/lib/mail";
import { buyerEmail } from "@/lib/emails";

export async function addToCart(form: FormData) {
  const id = Number(form.get("variant"));
  const qty = Math.max(1, parseInt(String(form.get("qty"))) || 1);

  const row = db
    .select({ v: variants, p: products })
    .from(variants)
    .innerJoin(products, eq(variants.productId, products.id))
    .where(eq(variants.id, id))
    .get();
  if (!row || row.p.hidden) redirect("/");
  const seller = db.select({ approved: artists.approved }).from(artists).where(eq(artists.id, row.p.artistId)).get();
  if (!seller?.approved) redirect("/");

  const back = `/item/${row.p.id}?err=`;

  const cart = await getCart();
  const have = cart[id] || 0;
  const left = row.v.stock - have;

  if (left <= 0) {
    const msg = have ? `You've already got all ${row.v.stock} in your cart.` : "Sorry, that one's sold out.";
    redirect(back + encodeURIComponent(msg));
  }

  cart[id] = have + Math.min(qty, left);
  await saveCart(cart);

  if (qty > left) {
    const what = itemName(row.p.name, row.v.label);
    redirect(
      "/cart?msg=" +
        encodeURIComponent(`There were only ${left} "${what}" left, so that's how many we've put in your cart.`),
    );
  }
  redirect("/cart");
}

export async function updateCart(form: FormData) {
  const cart = await getCart();
  for (const id in cart) {
    cart[id] = parseInt(String(form.get("qty_" + id))) || 0;
  }

  // don't let anyone ask for more than there is
  let capped = false;
  for (const { v } of await cartRowsFor(cart)) {
    if (cart[v.id] > v.stock) {
      cart[v.id] = v.stock;
      capped = true;
    }
  }

  await saveCart(cart);
  redirect(
    capped
      ? "/cart?msg=" +
          encodeURIComponent("Some of those don't have that many left, so we've turned them down to what's available.")
      : "/cart",
  );
}

class OutOfStock extends Error {}

export async function checkout(form: FormData) {
  const name = String(form.get("name") || "").trim();
  const email = String(form.get("email") || "").trim();
  const address = String(form.get("address") || "").trim();
  const note = String(form.get("note") || "").trim();

  const fail = (msg: string) => redirect("/cart?err=" + encodeURIComponent(msg));
  if (!name || !email.includes("@")) fail("Please fill in your name and email.");

  const rows = await cartRows();
  if (!rows.length) redirect("/cart");

  // one order per artist since each artist gets paid separately
  const byArtist: Record<number, typeof rows> = {};
  for (const r of rows) (byArtist[r.p.artistId] ||= []).push(r);

  // post or pickup for each artist, whichever they picked (if it's possible for everything they're getting)
  const artistRows = db
    .select()
    .from(artists)
    .where(inArray(artists.id, Object.keys(byArtist).map(Number)))
    .all();
  const delivery: Record<number, { how: "post" | "pickup"; postage: number }> = {};
  for (const b of artistRows) {
    if (!b.approved) fail(`${b.name} isn't taking orders yet, sorry. Take their stuff out of your cart to carry on.`);
    const opts = deliveryFor(
      b,
      byArtist[b.id].map((r) => r.p),
    );
    if (!opts.post && !opts.pickup)
      fail(
        `Some of your ${b.name} stuff can only be posted and some can only be picked up. You'll need to order them separately.`,
      );
    const how = form.get("delivery_" + b.id) === "pickup" && opts.pickup ? "pickup" : opts.post ? "post" : "pickup";
    delivery[b.id] = { how, postage: how === "post" ? opts.postage : 0 };
  }
  if (!address && Object.values(delivery).some((d) => d.how === "post")) {
    fail("We need your address to post your stuff.");
  }

  // all in one transaction so it's all or nothing.
  // the stock update only works if there's still enough - covers two people buying the last one at once
  let made: number[] = [];
  try {
    made = db.transaction((tx) => {
      const ids: number[] = [];
      for (const artistId in byArtist) {
        const items = byArtist[artistId];
        const d = delivery[Number(artistId)];
        const total = items.reduce((sum, { p, v, qty }) => sum + salePrice(p, v) * qty, 0) + d.postage;

        const o = tx
          .insert(orders)
          .values({
            artistId: Number(artistId),
            name,
            email,
            address: d.how === "post" ? address : "",
            note,
            total,
            delivery: d.how,
            postage: d.postage,
          })
          .returning({ id: orders.id })
          .get();

        for (const { p, v, qty } of items) {
          const res = tx
            .update(variants)
            .set({ stock: sql`${variants.stock} - ${qty}` })
            .where(and(eq(variants.id, v.id), gte(variants.stock, qty)))
            .run();
          if (p.hidden || !res.changes) throw new OutOfStock(itemName(p.name, v.label));

          tx.insert(orderItems)
            .values({
              orderId: o.id,
              productId: p.id,
              variantId: v.id,
              name: p.name,
              variant: v.label,
              price: salePrice(p, v),
              qty,
            })
            .run();
        }
        ids.push(o.id);
      }
      return ids;
    });
  } catch (err) {
    if (!(err instanceof OutOfStock)) throw err;
    redirect(
      "/cart?err=" +
        encodeURIComponent(`Sorry, there's not enough "${err.message}" left any more. Please change your cart.`),
    );
  }

  for (const id of made) await emailOrder(id);

  await saveCart({});
  const jar = await cookies();
  jar.set("last_orders", made.join(","), { path: "/", maxAge: 60 * 60 * 24 });
  redirect("/thanks");
}

async function emailOrder(orderId: number) {
  const o = db.select().from(orders).where(eq(orders.id, orderId)).get()!;
  const artist = db.select().from(artists).where(eq(artists.id, o.artistId)).get()!;
  const items = db.select().from(orderItems).where(eq(orderItems.orderId, orderId)).all();
  const site = process.env.SITE_URL || "http://localhost:3000";

  const lines = items.map((i) => `  ${i.qty} x ${itemName(i.name, i.variant)} @ ${money(i.price)}`).join("\n");

  const mail = buyerEmail({
    orderId: o.id,
    buyer: o.name,
    artistName: artist.name,
    lines,
    total: o.total,
    paymentInfo: artist.paymentInfo || "",
    delivery: o.delivery === "pickup" ? "pickup" : "post",
    postage: o.postage,
    pickupInfo: artist.pickupInfo,
  });
  await sendMail(o.email, mail.subject, mail.text, { name: artist.name, address: artist.email });

  await sendMail(
    artist.email,
    `New order #${o.id} - ${o.name}`,
    `You've got a new order!

${lines}
${o.delivery === "pickup" ? "" : `  Postage: ${o.postage ? money(o.postage) : "free"}\n`}
Total: ${money(o.total)}

Name: ${o.name}
Email: ${o.email}
${o.delivery === "pickup" ? "Delivery: PICKUP - they're collecting it from you" : `Delivery: post it to\n${o.address}`}
${o.note ? "\nNote: " + o.note + "\n" : ""}
They've been sent your payment details. Once you're paid, mark it off here:
${site}/admin/orders/${o.id}`,
    { name: o.name, address: o.email },
  );
}
