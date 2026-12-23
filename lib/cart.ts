import { cookies } from "next/headers";
import { eq, inArray } from "drizzle-orm";
import { db, products, variants } from "@/db";

// cart is just { variantId: qty } in a cookie. no need for a table
export type Cart = Record<string, number>;

export async function getCart(): Promise<Cart> {
  const jar = await cookies();
  try {
    return JSON.parse(jar.get("cart")?.value || "{}");
  } catch {
    return {};
  }
}

export async function saveCart(cart: Cart) {
  const jar = await cookies();
  // drop anything at 0, and anything that's been deleted since
  const ids = Object.keys(cart).map(Number);
  const real = ids.length
    ? db
        .select({ id: variants.id })
        .from(variants)
        .where(inArray(variants.id, ids))
        .all()
        .map((r) => String(r.id))
    : [];
  for (const k in cart) if (!(cart[k] > 0) || !real.includes(k)) delete cart[k];
  jar.set("cart", JSON.stringify(cart), { path: "/", maxAge: 60 * 60 * 24 * 14 });
}

// what's in the cart with the product + variant info.
// anything that's been deleted since just drops out
export async function cartRows() {
  return cartRowsFor(await getCart());
}

export async function cartRowsFor(cart: Cart) {
  const ids = Object.keys(cart).map(Number);
  if (!ids.length) return [];

  return db
    .select({ v: variants, p: products })
    .from(variants)
    .innerJoin(products, eq(variants.productId, products.id))
    .where(inArray(variants.id, ids))
    .all()
    .map((r) => ({ ...r, qty: cart[r.v.id] }));
}
