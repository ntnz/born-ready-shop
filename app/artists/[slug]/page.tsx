import { notFound, permanentRedirect } from "next/navigation";
import { and, desc, eq } from "drizzle-orm";
import { db, artists, products, oldSlugs } from "@/db";
import { coverPhotos } from "@/lib/products";
import { stockTotals, priceRanges } from "@/lib/variants";
import ItemRow from "@/components/ItemRow";
import { currentArtist } from "@/lib/auth";

export default async function ArtistPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const artist = db.select().from(artists).where(eq(artists.slug, slug)).get();
  if (!artist) {
    // they've changed their name since, send people to the new address
    const old = db
      .select({ slug: artists.slug })
      .from(oldSlugs)
      .innerJoin(artists, eq(oldSlugs.artistId, artists.id))
      .where(eq(oldSlugs.slug, slug))
      .get();
    if (old) permanentRedirect(`/artists/${old.slug}`);
    notFound();
  }
  const me = await currentArtist();
  if (!artist.approved && me?.id !== artist.id) notFound();

  const items = db
    .select()
    .from(products)
    .where(and(eq(products.artistId, artist.id), eq(products.hidden, false)))
    .orderBy(desc(products.id))
    .all();
  const ids = items.map((p) => p.id);
  const pics = coverPhotos(ids);
  const stock = stockTotals(ids);
  const prices = priceRanges(ids);

  return (
    <>
      <h2>{artist.name}</h2>
      {artist.logo && <img src={`/uploads/${artist.logo}`} alt={artist.name} className="artistlogo" />}
      {artist.bio && <p style={{ whiteSpace: "pre-wrap" }}>{artist.bio}</p>}
      {artist.instagram && (
        <p>
          Instagram:{" "}
          <a href={`https://instagram.com/${artist.instagram}`} target="_blank" rel="noopener">
            @{artist.instagram}
          </a>
        </p>
      )}

      <h3>For sale</h3>
      {items.length === 0 && <p>No items yet.</p>}
      {items.map((p) => (
        <ItemRow key={p.id} p={p} photo={pics[p.id]} code={artist.code} stock={stock[p.id] || 0} range={prices[p.id]} />
      ))}
    </>
  );
}
