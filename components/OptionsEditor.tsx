"use client";

import { useState } from "react";
import { SIZES, cleanOption, variantLabel } from "@/lib/options";

type Opt = { name: string; values: string[] };

type Props = {
  clothing: boolean;
  opts: Opt[]; // what's saved already, up to 2
  stock: Record<string, number>; // keyed by label, eg "M / Black"
  prices: Record<string, number | null>; // cents, same keys. null = normal price
};

const toDollars = (c: number | null | undefined) => (c == null ? "" : (c / 100).toFixed(2));

// the options/stock bit of the product form.
// clothes get size tick boxes + colours. anything else gets up to two options they name themselves
// (Size: A4, A3 / Paper: Matte, Gloss etc). stock boxes appear as you go
export default function OptionsEditor(props: Props) {
  const { clothing } = props;
  const [names, setNames] = useState([
    props.opts[0]?.name || (clothing ? "Size" : ""),
    props.opts[1]?.name || (clothing ? "Colour" : ""),
  ]);
  const [values, setValues] = useState([
    clothing ? props.opts[0]?.values || [] : [...(props.opts[0]?.values || []), ""],
    [...(props.opts[1]?.values || []), ""],
  ]);
  const [stock, setStock] = useState<Record<string, string | number>>(props.stock);
  const [prices, setPrices] = useState<Record<string, string>>(
    Object.fromEntries(Object.entries(props.prices).map(([k, v]) => [k, toDollars(v)])),
  );
  const [diffPrices, setDiffPrices] = useState(Object.values(props.prices).some((v) => v != null));

  function toggleSize(s: string) {
    const sizes = values[0];
    setValues([sizes.includes(s) ? sizes.filter((x) => x !== s) : [...sizes, s], values[1]]);
  }

  function changeValue(o: number, i: number, val: string) {
    const next = [...values[o]];
    next[i] = val;
    // always keep one empty box on the end
    if (next[next.length - 1].trim()) next.push("");
    setValues(o === 0 ? [next, values[1]] : [values[0], next]);
  }

  // what we'll actually save - same cleanup as the server does
  const use = [
    clothing ? SIZES.filter((s) => values[0].includes(s)) : [...new Set(values[0].map(cleanOption).filter(Boolean))],
    [...new Set(values[1].map(cleanOption).filter(Boolean))],
  ];
  const second = clothing || use[0].length > 0 || use[1].length > 0;

  // grid is the first option across the top, second down the side
  const cols = use[0].length ? use[0] : [""];
  const rows = use[1].length ? use[1] : [""];
  const many = cols.length * rows.length > 1;

  const cell = (label: string) => (
    <>
      <input
        type="number"
        name={"stock:" + label}
        value={stock[label] ?? 0}
        onChange={(e) => setStock({ ...stock, [label]: e.target.value })}
        min={0}
        style={{ width: 50 }}
        title="how many"
      />
      {many && diffPrices && (
        <div style={{ marginTop: 2 }}>
          $
          <input
            type="text"
            name={"price:" + label}
            value={prices[label] ?? ""}
            onChange={(e) => setPrices({ ...prices, [label]: e.target.value })}
            style={{ width: 46 }}
            placeholder="price"
          />
        </div>
      )}
    </>
  );

  // one option row for "something else" items: name box then value boxes
  const optRow = (o: number) => (
    <tr key={o}>
      <td className="label">{o === 0 ? "Options:" : ""}</td>
      <td>
        <input
          type="text"
          name={`opt${o}name`}
          value={names[o]}
          onChange={(e) => setNames(o === 0 ? [e.target.value, names[1]] : [names[0], e.target.value])}
          size={10}
          placeholder={o === 0 ? "eg Size" : "eg Paper"}
          style={{ fontWeight: "bold", marginRight: 6 }}
        />
        :{" "}
        {values[o].map((v, i) => (
          <input
            key={i}
            type="text"
            name={`opt${o}`}
            value={v}
            onChange={(e) => changeValue(o, i, e.target.value)}
            size={8}
            style={{ marginRight: 4, marginBottom: 2 }}
            placeholder={i === 0 ? (o === 0 ? "eg A4" : "eg Matte") : ""}
          />
        ))}
        {o === 0 && (
          <div className="small">
            Only if it comes in different versions - sizes, colours, formats, whatever. Leave blank if there&apos;s just
            one kind.
          </div>
        )}
      </td>
    </tr>
  );

  return (
    <>
      {clothing ? (
        <>
          <tr>
            <td className="label">Sizes:</td>
            <td>
              <input type="hidden" name="opt0name" value="Size" />
              {SIZES.map((s) => (
                <label key={s} style={{ marginRight: 8 }}>
                  <input
                    type="checkbox"
                    name="opt0"
                    value={s}
                    checked={values[0].includes(s)}
                    onChange={() => toggleSize(s)}
                  />{" "}
                  {s}
                </label>
              ))}
            </td>
          </tr>
          <tr>
            <td className="label">Colours:</td>
            <td>
              <input type="hidden" name="opt1name" value="Colour" />
              {values[1].map((c, i) => (
                <input
                  key={i}
                  type="text"
                  name="opt1"
                  value={c}
                  onChange={(e) => changeValue(1, i, e.target.value)}
                  size={10}
                  style={{ marginRight: 4, marginBottom: 2 }}
                  placeholder={i === 0 ? "eg Black" : ""}
                />
              ))}
              <div className="small">One colour per box. Leave blank if it only comes in one colour.</div>
            </td>
          </tr>
        </>
      ) : (
        <>
          {optRow(0)}
          {second && optRow(1)}
        </>
      )}
      <tr>
        <td className="label">Stock:</td>
        <td>
          {!many ? (
            cell(variantLabel(cols[0], rows[0]))
          ) : (
            <>
              <table className="stockgrid">
                <tbody>
                  {use[0].length > 0 && (
                    <tr>
                      <th></th>
                      {cols.map((s) => (
                        <th key={s}>{s}</th>
                      ))}
                    </tr>
                  )}
                  {rows.map((c) => (
                    <tr key={c}>
                      <th>{c}</th>
                      {cols.map((s) => (
                        <td key={s}>{cell(variantLabel(s, c))}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              <label className="small">
                <input
                  type="checkbox"
                  name="diffPrices"
                  checked={diffPrices}
                  onChange={(e) => setDiffPrices(e.target.checked)}
                />{" "}
                Some of these cost different amounts (eg bigger sizes cost more). Leave a price blank to use the normal
                price.
              </label>
            </>
          )}
        </td>
      </tr>
    </>
  );
}
