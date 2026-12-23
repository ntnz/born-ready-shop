import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db, artists, products, photos } from "@/db";
import { Price } from "@/components/ItemRow";
import { productCode } from "@/lib/codes";
import { money, salePrice } from "@/lib/money";
import { deliveryFor } from "@/lib/delivery";
import AddToCart from "@/components/AddToCart";
import { currentArtist } from "@/lib/auth";
import { getVariants, parseOptions } from "@/lib/variants";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ err?: string }>;
};

export default async function ItemPage({ params, searchParams }: Props) {
  const { id } = await params;
  const { err } = await searchParams;
  const p = db
    .select()
    .from(products)
    .where(eq(products.id, Number(id)))
    .get();
  if (!p || p.hidden) notFound();

  const artist = db.select().from(artists).where(eq(artists.id, p.artistId)).get()!;
  if (!artist.approved && (await currentArtist())?.id !== artist.id) notFound();
  const pics = db.select().from(photos).where(eq(photos.productId, p.id)).orderBy(asc(photos.id)).all();
  const vars = getVariants(p.id);
  const stock = vars.reduce((n, v) => n + v.stock, 0);
  const postage = p.postage ?? artist.postage;
  const d = deliveryFor(artist, [p]);
  // "Size / Colour", "Size / Paper" etc
  const optNames =
    parseOptions(p.options)
      .map((o) => o.name)
      .join(" / ") || "Choose";
  const prices = vars.map((v) => v.price ?? p.price);
  const range: [number, number] = [Math.min(...prices), Math.max(...prices)];

  return (
    <>
      <div className="small">
        <Link href={`/artists/${artist.slug}`}>{artist.name}</Link> &raquo; {p.name}
      </div>
      <h2>{p.name}</h2>
      <div className="catno" style={{ marginTop: -6, marginBottom: 8 }}>
        {productCode(artist.code, p.num)}
      </div>
      {err && <div className="err">{err}</div>}

      <table width="100%" className="itempage">
        <tbody>
          <tr>
            <td width="320" valign="top" className="pics">
              {pics.length === 0 && <div className="noimg big">no pic</div>}
              {pics.map((ph, i) => (
                <a key={ph.id} href={`/uploads/${ph.filename}`} target="_blank">
                  <img src={`/uploads/${ph.filename}`} alt="" className={i === 0 ? "mainpic" : "thumb"} />
                </a>
              ))}
            </td>
            <td valign="top">
              <div style={{ fontSize: 13 }}>
                <Price p={p} range={range} />
              </div>
              <p style={{ whiteSpace: "pre-wrap" }}>{p.description}</p>
              <p className="small">
                {stock > 0 ? (
                  vars.length > 1 ? (
                    "In stock"
                  ) : (
                    `${stock} in stock`
                  )
                ) : (
                  <span className="badge badge-soldout">sold out</span>
                )}{" "}
                &middot; sold by <Link href={`/artists/${artist.slug}`}>{artist.name}</Link>
              </p>

              <div className="deliv">
                <b>Delivery:</b>
                {d.post && (
                  <div className="yes">
                    &#10003; Post - {postage ? money(postage) : "free"} <span className="small">(once per order)</span>
                  </div>
                )}
                {d.pickup && (
                  <div className="yes">&#10003; Pick up{artist.pickupInfo && <> - {artist.pickupInfo}</>}</div>
                )}
              </div>

              {stock > 0 && (
                <AddToCart
                  label={optNames}
                  vars={vars.map((v) => ({ ...v, price: range[0] !== range[1] ? salePrice(p, v) : null }))}
                />
              )}
            </td>
          </tr>
        </tbody>
      </table>
    </>
  );
}
