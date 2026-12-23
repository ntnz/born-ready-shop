"use client";

import { useState } from "react";
import { setOrderStatus } from "@/app/admin/actions";

type Props = {
  id: number;
  status: string;
  pickup: boolean;
};

// status dropdown on the order page. picking "posted" opens a message box
// before the button, so they write it first rather than after
export default function StatusForm({ id, status, pickup }: Props) {
  const [picked, setPicked] = useState(status);
  const posting = !pickup && picked === "sent" && status !== "sent";

  return (
    <form action={setOrderStatus} style={{ marginTop: 12 }}>
      <input type="hidden" name="id" value={id} />
      <b>Status:</b>{" "}
      <select name="status" value={picked} onChange={(e) => setPicked(e.target.value)}>
        <option value="new">new</option>
        <option value="paid">paid</option>
        <option value="sent">{pickup ? "picked up" : "posted"}</option>
        <option value="done">completed</option>
        <option value="cancelled">cancelled</option>
      </select>
      {posting ? (
        <div className="box" style={{ marginTop: 8 }}>
          We&apos;ll email them to say it&apos;s on its way. Anything to add?{" "}
          <span className="small">(optional - eg a tracking number)</span>
          <br />
          <textarea name="message" style={{ height: 50, marginTop: 4 }} maxLength={1000} />
          <br />
          <input type="submit" value="Mark as posted & email them" />
        </div>
      ) : (
        <>
          {" "}
          <input type="submit" value="Update" />
          {picked === "cancelled" && status !== "cancelled" && (
            <span className="small"> (cancelling puts the stock back)</span>
          )}
        </>
      )}
    </form>
  );
}
