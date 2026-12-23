"use client";

import { useState } from "react";
import { money } from "@/lib/money";

type Artist = {
  id: number;
  name: string;
  subtotal: number;
  offerPost: boolean;
  postage: number;
  offerPickup: boolean;
  pickupInfo: string;
};

// post or pickup for each artist in the cart, the total, and the address box if anything's getting posted
export default function DeliveryPicker({ artists }: { artists: Artist[] }) {
  const [how, setHow] = useState<Record<number, string>>(
    Object.fromEntries(artists.map((b) => [b.id, b.offerPost ? "post" : "pickup"])),
  );

  const total = artists.reduce((n, b) => n + b.subtotal + (how[b.id] === "post" ? b.postage : 0), 0);
  const posting = artists.some((b) => how[b.id] === "post");

  return (
    <>
      <tr>
        <td className="label">Delivery:</td>
        <td>
          {artists.map((b) => (
            <div key={b.id} className="delivery">
              <b>{b.name}</b> <span className="small">({money(b.subtotal)})</span>
              {!b.offerPost && !b.offerPickup && (
                <div className="sale" style={{ marginLeft: 12 }}>
                  Some of this can only be posted and some can only be picked up - you&apos;ll need to order them
                  separately.
                </div>
              )}
              {b.offerPost && (
                <label>
                  <input
                    type="radio"
                    name={`delivery_${b.id}`}
                    value="post"
                    checked={how[b.id] === "post"}
                    onChange={() => setHow({ ...how, [b.id]: "post" })}
                  />{" "}
                  Post it {b.postage ? `(+${money(b.postage)})` : "(free)"}
                </label>
              )}
              {b.offerPickup && (
                <label>
                  <input
                    type="radio"
                    name={`delivery_${b.id}`}
                    value="pickup"
                    checked={how[b.id] === "pickup"}
                    onChange={() => setHow({ ...how, [b.id]: "pickup" })}
                  />{" "}
                  Pick up{b.pickupInfo && <span className="small"> - {b.pickupInfo}</span>}
                </label>
              )}
            </div>
          ))}
          <div style={{ marginTop: 6 }}>
            <b>Total: {money(total)}</b>
          </div>
        </td>
      </tr>
      {posting && (
        <tr>
          <td className="label">Postal address:</td>
          <td>
            <textarea name="address" required />
          </td>
        </tr>
      )}
    </>
  );
}
