import Link from "next/link";
import type { Product } from "@/db/schema";
import { money, salePrice } from "@/lib/money";
import { productCode } from "@/lib/codes";

type Props = {
  p: Product;
  photo?: string;
  artist?: { name: string; slug: string }; // leave out on the artist's own page
  code: string; // the artist's code, for the product number
  stock: number;
  range?: [number, number];
};

// one item in a list - pic on the left, details on the right
export default function ItemRow({ p, photo, artist, code, stock, range }: Props) {
  const url = `/item/${p.id}`;
  let desc = (p.description || "").replace(/\s+/g, " ").trim();
  if (desc.length > 140) desc = desc.slice(0, 140).replace(/\s\S*$/, "") + "...";

  return (
    <div className="row">
      <div className="pic">
        <Link href={url}>
          {photo ? <img src={`/uploads/${photo}`} alt={p.name} /> : <div className="noimg">no pic</div>}
        </Link>
      </div>
      <div className="info">
        <Link href={url} className="name">
          {p.name}
        </Link>{" "}
        <span className="catno">{productCode(code, p.num)}</span>
        {artist && (
          <div>
            by <Link href={`/artists/${artist.slug}`}>{artist.name}</Link>
          </div>
        )}
        {desc && <div className="desc">{desc}</div>}
        <div>
          <Price p={p} range={range} /> &middot;{" "}
          {stock < 1 ? (
            <span className="badge badge-soldout">sold out</span>
          ) : (
            <Link href={url}>more info &raquo;</Link>
          )}
        </div>
      </div>
    </div>
  );
}

// range is [cheapest, dearest] if the versions have different prices
export function Price({ p, range }: { p: Product; range?: [number, number] }) {
  const [low, high] = range || [p.price, p.price];
  const from = low !== high ? "from " : "";
  if (!p.discount)
    return (
      <span className="price">
        {from}
        {money(low)}
      </span>
    );
  return (
    <span>
      <span className="was">{money(low)}</span>{" "}
      <span className="price">
        {from}
        {money(salePrice({ ...p, price: low }))}
      </span>{" "}
      <span className="badge badge-sale">{p.discount}% off!</span>
    </span>
  );
}
