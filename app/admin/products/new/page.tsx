import Link from "next/link";
import { requireArtist } from "@/lib/auth";
import ProductForm from "@/components/ProductForm";

type Props = { searchParams: Promise<{ err?: string; kind?: string }> };

export default async function NewProduct({ searchParams }: Props) {
  const artist = await requireArtist();
  const { err, kind } = await searchParams;

  // pick a type first, then show the form for it
  if (kind !== "clothing" && kind !== "other") {
    return (
      <>
        <p className="small">
          <Link href="/admin">&laquo; back</Link>
        </p>
        <h2>Add new item</h2>
        <p>What are you adding?</p>
        <table cellPadding={8} className="choose">
          <tbody>
            <tr>
              <td className="box" width={220} valign="top">
                <b>
                  <Link href="/admin/products/new?kind=clothing">Clothing &raquo;</Link>
                </b>
                <div className="small">Shirts, hoodies, anything with sizes.</div>
              </td>
              <td className="box" width={220} valign="top">
                <b>
                  <Link href="/admin/products/new?kind=other">Something else &raquo;</Link>
                </b>
                <div className="small">CDs, vinyl, prints, hats, stickers and so on.</div>
              </td>
            </tr>
          </tbody>
        </table>
      </>
    );
  }

  return (
    <>
      <p className="small">
        <Link href="/admin/products/new">&laquo; back</Link>
      </p>
      <h2>Add new {kind === "clothing" ? "clothing" : "item"}</h2>
      {err && <div className="err">{err}</div>}
      <ProductForm kind={kind} artist={artist} />
    </>
  );
}
