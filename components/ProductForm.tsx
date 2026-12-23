import type { Product, Variant } from "@/db/schema";
import { saveProduct } from "@/app/admin/actions";
import { parseOptions } from "@/lib/options";
import OptionsEditor from "./OptionsEditor";

type Props = {
  p?: Product;
  pics?: { id: number; filename: string }[];
  vars?: Variant[];
  kind?: string; // only needed for new ones, existing products know their kind
  artist: { offerPost: boolean; postage: number; offerPickup: boolean; pickupInfo: string };
};

// used for both adding and editing
export default function ProductForm({ p, pics = [], vars = [], kind = "other", artist }: Props) {
  if (p) kind = p.kind;
  const clothing = kind === "clothing";
  let opts = parseOptions(p?.options || "");
  // clothes always go Size then Colour, even if there's only colours
  if (clothing)
    opts = [
      opts.find((o) => o.name === "Size") || { name: "Size", values: [] },
      opts.find((o) => o.name !== "Size") || { name: "Colour", values: [] },
    ];
  const stock = Object.fromEntries(vars.map((v) => [v.label, v.stock]));
  const prices = Object.fromEntries(vars.map((v) => [v.label, v.price]));

  return (
    <form action={saveProduct}>
      {p && <input type="hidden" name="id" value={p.id} />}
      <input type="hidden" name="kind" value={kind} />
      <table className="form">
        <tbody>
          <tr>
            <td className="label">Name:</td>
            <td>
              <input type="text" name="name" defaultValue={p?.name} size={40} required />
            </td>
          </tr>
          <tr>
            <td className="label">Description:</td>
            <td>
              <textarea name="description" defaultValue={p?.description || ""} />
            </td>
          </tr>
          <tr>
            <td className="label">Price:</td>
            <td>
              $ <input type="text" name="price" defaultValue={p ? (p.price / 100).toFixed(2) : ""} size={8} required />
            </td>
          </tr>
          <tr>
            <td className="label">Discount:</td>
            <td>
              <input
                type="number"
                name="discount"
                defaultValue={p?.discount ?? 0}
                min={0}
                max={100}
                style={{ width: 50 }}
              />{" "}
              % off
            </td>
          </tr>
          {(artist.offerPost || artist.offerPickup) && (
            <tr>
              <td className="label">Delivery:</td>
              <td>
                {artist.offerPost && (
                  <div>
                    <label>
                      <input type="checkbox" name="canPost" defaultChecked={p?.canPost ?? true} /> Can be posted
                    </label>{" "}
                    &middot; postage ${" "}
                    <input
                      type="text"
                      name="postage"
                      defaultValue={p?.postage == null ? "" : (p.postage / 100).toFixed(2)}
                      size={6}
                      style={{ width: 60 }}
                      placeholder={(artist.postage / 100).toFixed(2)}
                    />
                  </div>
                )}
                {artist.offerPickup && (
                  <div style={{ marginTop: 4 }}>
                    <label>
                      <input type="checkbox" name="canPickup" defaultChecked={p?.canPickup ?? true} /> Can be picked up
                    </label>
                    {artist.pickupInfo && <span className="small"> ({artist.pickupInfo})</span>}
                  </div>
                )}
              </td>
            </tr>
          )}
          <OptionsEditor clothing={clothing} opts={opts} stock={stock} prices={prices} />
          <tr>
            <td className="label">Hidden:</td>
            <td>
              <label>
                <input type="checkbox" name="hidden" defaultChecked={p?.hidden} /> Don&apos;t show this in the shop
              </label>
            </td>
          </tr>
          {pics.length > 0 && (
            <tr>
              <td className="label">Photos:</td>
              <td>
                {pics.map((ph) => (
                  <label key={ph.id} style={{ display: "inline-block", textAlign: "center", marginRight: 6 }}>
                    <img
                      src={`/uploads/${ph.filename}`}
                      width={70}
                      height={70}
                      style={{ objectFit: "cover", border: "1px solid #999" }}
                      alt=""
                    />
                    <br />
                    <input type="checkbox" name="delphoto" value={ph.id} /> Delete
                  </label>
                ))}
              </td>
            </tr>
          )}
          <tr>
            <td className="label">Add photos:</td>
            <td>
              <input type="file" name="photos" accept="image/*" multiple />
              <div className="small">JPG, PNG, GIF or WebP, up to 5MB each. The first one is the main pic.</div>
            </td>
          </tr>
          <tr>
            <td></td>
            <td>
              <input type="submit" value="Save" />
            </td>
          </tr>
        </tbody>
      </table>
    </form>
  );
}
