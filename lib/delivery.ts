// what delivery options there are for a artist's part of an order.
// no db in here so the checkout form can use it too
import { postageFor } from "./money";

type ArtistBits = { offerPost: boolean; postage: number; offerPickup: boolean };
type ProductBits = { canPost: boolean; canPickup: boolean; postage: number | null };

// everything in the parcel has to be able to go the same way
export function deliveryFor(artist: ArtistBits, items: ProductBits[]) {
  return {
    post: artist.offerPost && items.every((p) => p.canPost),
    pickup: artist.offerPickup && items.every((p) => p.canPickup),
    postage: postageFor(artist.postage, items),
  };
}
