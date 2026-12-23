import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db, orders, orderItems } from "@/db";
import { requireArtist } from "@/lib/auth";
import { money } from "@/lib/money";
import { itemName } from "@/lib/variants";
import StatusForm from "@/components/StatusForm";
import StatusBadge from "@/components/StatusBadge";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ missed?: string; diff?: string }>;
};

export default async function OrderPage({ params, searchParams }: Props) {
  const artist = await requireArtist();
  const { id } = await params;
  const { missed, diff } = await searchParams;

  const o = db
    .select()
    .from(orders)
    .where(and(eq(orders.id, Number(id)), eq(orders.artistId, artist.id)))
    .get();
  if (!o) notFound();
  const items = db.select().from(orderItems).where(eq(orderItems.orderId, o.id)).all();

  return (
    <>
      <p className="small">
        <Link href="/admin">&laquo; back</Link>
      </p>
      <h2>
        Order #{o.id} <StatusBadge status={o.status} pickup={o.delivery === "pickup"} />
      </h2>
      {missed && (
        <div className="err">
          Couldn&apos;t {diff === "1" ? "put the stock back" : "take the stock off"} for: <b>{missed}</b>. That option
          doesn&apos;t exist on the item any more (it&apos;s probably been changed since this order), so you&apos;ll
          need to fix the stock up yourself on the item&apos;s page.
        </div>
      )}

      <table className="form">
        <tbody>
          <tr>
            <td className="label">Date:</td>
            <td>{new Date(o.createdAt * 1000).toLocaleString("en-NZ")}</td>
          </tr>
          <tr>
            <td className="label">Name:</td>
            <td>{o.name}</td>
          </tr>
          <tr>
            <td className="label">Email:</td>
            <td>
              <a href={`mailto:${o.email}`}>{o.email}</a>
            </td>
          </tr>
          {o.delivery === "pickup" ? (
            <tr>
              <td className="label">Delivery:</td>
              <td>
                <b>PICKUP</b> - they&apos;re collecting it from you
              </td>
            </tr>
          ) : (
            <tr>
              <td className="label">Post to:</td>
              <td style={{ whiteSpace: "pre-wrap" }}>{o.address}</td>
            </tr>
          )}
          {o.note && (
            <tr>
              <td className="label">Note:</td>
              <td style={{ whiteSpace: "pre-wrap" }}>{o.note}</td>
            </tr>
          )}
        </tbody>
      </table>

      <table className="list" style={{ marginTop: 10 }}>
        <thead>
          <tr>
            <th>Item</th>
            <th>Price</th>
            <th>Qty</th>
            <th>Subtotal</th>
          </tr>
        </thead>
        <tbody>
          {items.map((i) => (
            <tr key={i.id}>
              <td>{itemName(i.name, i.variant)}</td>
              <td>{money(i.price)}</td>
              <td>{i.qty}</td>
              <td>{money(i.price * i.qty)}</td>
            </tr>
          ))}
          {o.delivery === "post" && (
            <tr>
              <td colSpan={3} align="right">
                Postage:
              </td>
              <td>{o.postage ? money(o.postage) : "free"}</td>
            </tr>
          )}
          <tr>
            <td colSpan={3} align="right">
              <b>Total:</b>
            </td>
            <td>
              <b>{money(o.total)}</b>
            </td>
          </tr>
        </tbody>
      </table>

      <StatusForm id={o.id} status={o.status} pickup={o.delivery === "pickup"} />
      {o.message && (
        <div style={{ marginTop: 8 }}>
          <b>You said:</b> <span style={{ whiteSpace: "pre-wrap" }}>{o.message}</span>
        </div>
      )}
    </>
  );
}
