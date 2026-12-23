import Link from "next/link";
import { cartRows } from "@/lib/cart";
import { money, salePrice } from "@/lib/money";
import { deliveryFor } from "@/lib/delivery";
import { itemName } from "@/lib/variants";
import { updateCart, checkout } from "./actions";
import { inArray } from "drizzle-orm";
import { db, artists } from "@/db";
import DeliveryPicker from "@/components/DeliveryPicker";

export default async function CartPage({ searchParams }: { searchParams: Promise<{ err?: string; msg?: string }> }) {
  const { err, msg } = await searchParams;
  const rows = await cartRows();
  const total = rows.reduce((sum, { p, v, qty }) => sum + salePrice(p, v) * qty, 0);

  // each artist's bit of the cart, with their delivery options
  const artistIds = [...new Set(rows.map((r) => r.p.artistId))];
  const artistRows = artistIds.length ? db.select().from(artists).where(inArray(artists.id, artistIds)).all() : [];
  const deliveryArtists = artistRows.map((b) => {
    const mine = rows.filter((r) => r.p.artistId === b.id);
    const opts = deliveryFor(
      b,
      mine.map((r) => r.p),
    );
    return {
      id: b.id,
      name: b.name,
      subtotal: mine.reduce((n, r) => n + salePrice(r.p, r.v) * r.qty, 0),
      offerPost: opts.post,
      postage: opts.postage,
      offerPickup: opts.pickup,
      pickupInfo: b.pickupInfo,
    };
  });

  if (!rows.length) {
    return (
      <>
        <h2>Your cart</h2>
        <p>Your cart is empty.</p>
      </>
    );
  }

  return (
    <>
      <h2>Your cart</h2>
      {err && <div className="err">{err}</div>}
      {msg && <div className="box">{msg}</div>}

      <form action={updateCart}>
        <table className="list">
          <thead>
            <tr>
              <th>Item</th>
              <th>Price</th>
              <th>Qty</th>
              <th>Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ p, v, qty }) => (
              <tr key={v.id}>
                <td>
                  <Link href={`/item/${p.id}`}>{itemName(p.name, v.label)}</Link>
                </td>
                <td>{money(salePrice(p, v))}</td>
                <td>
                  <input type="number" name={`qty_${v.id}`} defaultValue={qty} min={0} style={{ width: 45 }} />
                  {qty > v.stock && <span className="sale"> only {v.stock} left</span>}
                </td>
                <td>{money(salePrice(p, v) * qty)}</td>
              </tr>
            ))}
            <tr>
              <td colSpan={3} align="right">
                <b>Total:</b> <span className="small">(before postage)</span>
              </td>
              <td>
                <b>{money(total)}</b>
              </td>
            </tr>
          </tbody>
        </table>
        <p>
          <input type="submit" value="Update cart" /> <span className="small">(set qty to 0 to remove)</span>
        </p>
      </form>

      <h2>Checkout</h2>
      <p className="small">
        There&apos;s no online payment. Once you&apos;ve ordered, we&apos;ll email you an order confirmation and the
        artist will be in touch about how to pay and get it posted or collected.
      </p>
      <form action={checkout}>
        <table className="form">
          <tbody>
            <tr>
              <td className="label">Name:</td>
              <td>
                <input type="text" name="name" size={40} required />
              </td>
            </tr>
            <tr>
              <td className="label">Email:</td>
              <td>
                <input type="email" name="email" size={40} required />
              </td>
            </tr>
            <DeliveryPicker artists={deliveryArtists} />
            <tr>
              <td className="label">Order note:</td>
              <td>
                <textarea name="note" style={{ height: 50 }} />
              </td>
            </tr>
            <tr>
              <td></td>
              <td>
                <input type="submit" value="Place order" />
              </td>
            </tr>
          </tbody>
        </table>
      </form>
    </>
  );
}
