import { cookies } from "next/headers";
import { eq, inArray } from "drizzle-orm";
import { db, orders, artists } from "@/db";
import { money } from "@/lib/money";

export default async function Thanks() {
  const jar = await cookies();
  const ids = (jar.get("last_orders")?.value || "").split(",").map(Number).filter(Boolean);

  const rows = ids.length
    ? db
        .select({ o: orders, artist: artists })
        .from(orders)
        .innerJoin(artists, eq(orders.artistId, artists.id))
        .where(inArray(orders.id, ids))
        .all()
    : [];

  return (
    <>
      <h2>Thanks for your order!</h2>
      <p>We&apos;ve emailed you a copy of all this. Here&apos;s how to pay:</p>

      {rows.map(({ o, artist }) => (
        <div className="box" key={o.id}>
          <b>Order #{o.id}</b> - {artist.name} - <span className="price">{money(o.total)}</span>
          <div className="pay" style={{ marginTop: 6 }}>
            {artist.paymentInfo || "The artist will be in touch about payment."}
          </div>
          <div className="small">If you&apos;re paying by bank transfer, use #{o.id} as the reference.</div>
          {o.delivery === "pickup" ? (
            <div style={{ marginTop: 6 }}>
              <b>Picking it up:</b> {artist.pickupInfo || "the artist will be in touch to sort it out."}
            </div>
          ) : (
            <div className="small">Includes {o.postage ? money(o.postage) : "free"} postage.</div>
          )}
        </div>
      ))}
    </>
  );
}
