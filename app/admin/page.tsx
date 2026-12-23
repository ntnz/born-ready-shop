import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { db, artists, products, orders } from "@/db";
import { requireArtist, isAdmin } from "@/lib/auth";
import { money, salePrice } from "@/lib/money";
import { stockTotals, priceRanges } from "@/lib/variants";
import { productCode } from "@/lib/codes";
import StatusBadge from "@/components/StatusBadge";

export default async function Admin({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const artist = await requireArtist();
  const waiting = isAdmin(artist)
    ? db
        .select({ n: sql<number>`count(*)` })
        .from(artists)
        .where(eq(artists.approved, false))
        .get()!.n
    : 0;
  const { deleted } = await searchParams;
  const items = db.select().from(products).where(eq(products.artistId, artist.id)).orderBy(desc(products.id)).all();
  const stock = stockTotals(items.map((p) => p.id));
  const prices = priceRanges(items.map((p) => p.id));
  const orderList = db.select().from(orders).where(eq(orders.artistId, artist.id)).orderBy(desc(orders.id)).all();

  return (
    <>
      <h2>{artist.name} - control panel</h2>
      <p>
        <Link href="/admin/products/new">+ Add new item</Link> |{" "}
        <Link href="/admin/profile">Edit your info &amp; payment details</Link> |{" "}
        <Link href={`/artists/${artist.slug}`}>View your page</Link>
        {isAdmin(artist) && (
          <>
            {" "}
            | <Link href="/admin/artists">Approve artists</Link>
            {waiting > 0 && <span className="count">{waiting}</span>}
          </>
        )}
      </p>
      {!artist.approved && (
        <div className="box">
          <b>You&apos;re not in the shop yet.</b> Set up your page and add your stuff, and we&apos;ll email you once
          you&apos;ve been approved.
        </div>
      )}
      {deleted && <div className="ok">Deleted &quot;{deleted}&quot;.</div>}
      {!artist.paymentInfo && (
        <div className="err">
          You haven&apos;t put in any payment details yet! Buyers won&apos;t know how to pay you.{" "}
          <Link href="/admin/profile">Add them here</Link>.
        </div>
      )}

      <h3>Orders</h3>
      {orderList.length === 0 ? (
        <p>No orders yet.</p>
      ) : (
        <table className="list">
          <thead>
            <tr>
              <th>#</th>
              <th>Date</th>
              <th>Who</th>
              <th>Total</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {orderList.map((o) => (
              <tr key={o.id}>
                <td>
                  <Link href={`/admin/orders/${o.id}`}>#{o.id}</Link>
                </td>
                <td>{new Date(o.createdAt * 1000).toLocaleDateString("en-NZ")}</td>
                <td>{o.name}</td>
                <td>{money(o.total)}</td>
                <td>
                  <StatusBadge status={o.status} pickup={o.delivery === "pickup"} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h3>Your items</h3>
      {items.length === 0 ? (
        <p>
          No items yet. <Link href="/admin/products/new">Add one</Link>.
        </p>
      ) : (
        <table className="list">
          <thead>
            <tr>
              <th>Code</th>
              <th>Item</th>
              <th>Price</th>
              <th>Stock</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {items.map((p) => (
              <tr key={p.id}>
                <td className="catno">{productCode(artist.code, p.num)}</td>
                <td>
                  <Link href={`/admin/products/${p.id}`}>{p.name}</Link>
                  {p.hidden && <span className="small"> (hidden)</span>}
                </td>
                <td>
                  {prices[p.id] && prices[p.id][0] !== prices[p.id][1] && "from "}
                  {money(salePrice({ ...p, price: prices[p.id]?.[0] ?? p.price }))}
                  {p.discount > 0 && (
                    <>
                      {" "}
                      <span className="badge badge-sale">-{p.discount}%</span>
                    </>
                  )}
                </td>
                <td>{!stock[p.id] ? <span className="badge badge-soldout">sold out</span> : stock[p.id]}</td>
                <td>
                  <Link href={`/item/${p.id}`}>view</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
