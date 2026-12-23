"use client";

import { useState } from "react";
import { buyerEmail } from "@/lib/emails";
import { money } from "@/lib/money";

type Props = {
  value: string;
  artistName: string;
  sample: { name: string; price: number; postage: number }; // one of their items, to make the preview look real
  postage: number | null; // null if they don't post, then the preview shows a pickup
  pickupInfo: string;
};

// payment info box with a preview of the email buyers get, updating as you type
export default function PaymentInfoField({ value, artistName, sample, postage, pickupInfo }: Props) {
  const [info, setInfo] = useState(value);

  // build it with a placeholder where their text goes, so we can highlight it
  const SPOT = "@@PAY@@";
  const mail = buyerEmail({
    orderId: 123,
    buyer: "Rex",
    artistName,
    lines: `  1 x ${sample.name} @ ${money(sample.price)}`,
    total: sample.price + (postage || 0),
    paymentInfo: info.trim() ? SPOT : "",
    delivery: postage === null ? "pickup" : "post",
    postage: postage || 0,
    pickupInfo,
  });
  const [before, after] = mail.text.split(SPOT);

  return (
    <>
      <textarea name="paymentInfo" value={info} onChange={(e) => setInfo(e.target.value)} style={{ height: 120 }} />
      <div className="small">
        Whatever works for you - a bank account number, &quot;DM us on insta @yourhandle&quot;, cash at a show...
        Here&apos;s the email a buyer gets after ordering
      </div>
      <div className="mailpreview">
        <div className="mailhead">
          <b>From:</b> Better Yet Shop
          <br />
          <b>To:</b> Rex
          <br />
          <b>Subject:</b> {mail.subject}
        </div>
        <pre>
          {after === undefined ? (
            mail.text
          ) : (
            <>
              {before}
              <mark>{info.trim()}</mark>
              {after}
            </>
          )}
        </pre>
      </div>
    </>
  );
}
