import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { db, products, photos } from "@/db";
import { requireArtist } from "@/lib/auth";
import ProductForm from "@/components/ProductForm";
import { getVariants } from "@/lib/variants";
import { deleteProduct } from "../../actions";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ err?: string; saved?: string; stock?: string }>;
};

export default async function EditProduct({ params, searchParams }: Props) {
  const artist = await requireArtist();
  const { id } = await params;
  const { err, saved, stock } = await searchParams;

  const p = db
    .select()
    .from(products)
    .where(and(eq(products.id, Number(id)), eq(products.artistId, artist.id)))
    .get();
  if (!p) notFound();
  const pics = db.select().from(photos).where(eq(photos.productId, p.id)).orderBy(asc(photos.id)).all();
  const vars = getVariants(p.id);

  return (
    <>
      <p className="small">
        <Link href="/admin">&laquo; back</Link> | <Link href={`/item/${p.id}`}>view in shop</Link>
      </p>
      <h2>Edit: {p.name}</h2>
      {err && <div className="err">{err}</div>}
      {saved && <div className="ok">Saved.</div>}
      {stock && <div className="err">The options changed - fill in the stock for each one below and save again.</div>}
      <ProductForm p={p} pics={pics} vars={vars} artist={artist} />

      <h3>Delete this item</h3>
      <form action={deleteProduct}>
        <input type="hidden" name="id" value={p.id} />
        <label>
          <input type="checkbox" name="sure" /> yes, really delete this
        </label>{" "}
        <input type="submit" value="Delete item" />
        <div className="small">Can&apos;t be undone. Old orders for it will still show up.</div>
      </form>
    </>
  );
}
