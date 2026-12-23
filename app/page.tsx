import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import { db, products, artists } from "@/db";
import { coverPhotos } from "@/lib/products";
import { stockTotals, priceRanges } from "@/lib/variants";
import ItemRow from "@/components/ItemRow";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const { deleted } = await searchParams;
  const latest = db
    .select({ p: products, artist: { name: artists.name, slug: artists.slug, code: artists.code } })
    .from(products)
    .innerJoin(artists, eq(products.artistId, artists.id))
    .where(and(eq(products.hidden, false), eq(artists.approved, true)))
    .orderBy(desc(products.id))
    .limit(16)
    .all();

  const ids = latest.map((r) => r.p.id);
  const pics = coverPhotos(ids);
  const stock = stockTotals(ids);
  const prices = priceRanges(ids);

  return (
    <>
      {deleted && <div className="ok">Your account has been deleted.</div>}
      <div className="box">
        <b>Welcome!</b> The Better Yet Shop is a place for artists to sell their merch and stuff.{" "}
        <Link href="/help">More about how it works</Link>. Happy shopping!
      </div>

      <h2>Just added</h2>
      {latest.length === 0 && <p>No items yet.</p>}
      {latest.map(({ p, artist }) => (
        <ItemRow
          key={p.id}
          p={p}
          photo={pics[p.id]}
          artist={artist}
          code={artist.code}
          stock={stock[p.id] || 0}
          range={prices[p.id]}
        />
      ))}
    </>
  );
}
