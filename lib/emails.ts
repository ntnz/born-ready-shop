// email text that's shared between the real emails and the preview on the artist info page.
// no db stuff in here so the browser can use it too
import { money } from "./money";

type BuyerEmail = {
  orderId: number;
  buyer: string;
  artistName: string;
  lines: string; // "  1 x Logo Tee (M) @ $35.00" etc
  total: number; // including postage
  paymentInfo: string;
  delivery: "post" | "pickup";
  postage: number;
  pickupInfo: string;
};

export function buyerEmail(e: BuyerEmail) {
  const pickup = e.delivery === "pickup";

  const postageLine = pickup ? "" : `  Postage: ${e.postage ? money(e.postage) : "free"}\n`;
  const pickupBit = pickup
    ? `\nPICKING IT UP\n${e.pickupInfo.trim() || "The artist will be in touch to sort it out."}\n`
    : "";

  return {
    subject: `Your order #${e.orderId} from ${e.artistName}`,
    text: `Hi ${e.buyer},

Thanks for your order from ${e.artistName}!

${e.lines}
${postageLine}
Total: ${money(e.total)}

HOW TO PAY
${e.paymentInfo.trim() || "The artist will be in touch about payment."}
${pickupBit}
If you're paying by bank transfer, put #${e.orderId} as the reference.

Cheers,
Born Ready Shop`,
  };
}
