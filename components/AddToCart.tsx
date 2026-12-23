"use client";

import { useState } from "react";
import { addToCart } from "@/app/cart/actions";
import { money } from "@/lib/money";

type Props = {
  label: string; // "Size / Colour" etc
  vars: { id: number; label: string; stock: number; price: number | null }[]; // price only if they're not all the same
};

// the add to cart form on the item page. qty box can't go over the stock of whatever's picked
export default function AddToCart({ label, vars }: Props) {
  const single = vars.length === 1;
  const [picked, setPicked] = useState(single ? vars[0].id : 0);
  const [qty, setQty] = useState("1");
  const max = vars.find((v) => v.id === picked)?.stock;

  function pick(id: number) {
    setPicked(id);
    const stock = vars.find((v) => v.id === id)?.stock || 1;
    if (Number(qty) > stock) setQty(String(stock));
  }

  return (
    <form action={addToCart}>
      {single ? (
        <input type="hidden" name="variant" value={vars[0].id} />
      ) : (
        <p>
          {label}:{" "}
          <select name="variant" required value={picked || ""} onChange={(e) => pick(Number(e.target.value))}>
            <option value="" disabled>
              -- pick one --
            </option>
            {vars.map((v) => (
              <option key={v.id} value={v.id} disabled={v.stock < 1}>
                {v.label}
                {v.price !== null && ` - ${money(v.price)}`}
                {v.stock < 1 ? " - sold out" : v.stock <= 3 ? ` - only ${v.stock} left` : ""}
              </option>
            ))}
          </select>
        </p>
      )}
      Qty:{" "}
      <input
        type="number"
        name="qty"
        value={qty}
        onChange={(e) => setQty(e.target.value)}
        min={1}
        max={max}
        style={{ width: 50 }}
      />{" "}
      <input type="submit" value="Add to cart" />
    </form>
  );
}
