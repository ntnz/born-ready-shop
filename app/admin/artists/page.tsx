import Link from "next/link";
import { desc } from "drizzle-orm";
import { db, artists } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { setApproved } from "../actions";

// admin only - approve new signups before they show up in the shop
export default async function ArtistsAdmin() {
  await requireAdmin();
  const all = db.select().from(artists).orderBy(desc(artists.id)).all();
  const waiting = all.filter((a) => !a.approved);
  const live = all.filter((a) => a.approved);

  const row = (a: (typeof all)[number]) => (
    <tr key={a.id}>
      <td>
        <Link href={`/artists/${a.slug}`}>{a.name}</Link>
      </td>
      <td>
        <a href={`mailto:${a.email}`}>{a.email}</a>
      </td>
      <td>{a.instagram && <a href={`https://instagram.com/${a.instagram}`}>@{a.instagram}</a>}</td>
      <td>{new Date(a.createdAt * 1000).toLocaleDateString("en-NZ")}</td>
      <td>
        <form action={setApproved}>
          <input type="hidden" name="id" value={a.id} />
          <input type="hidden" name="approved" value={a.approved ? "" : "on"} />
          <input type="submit" value={a.approved ? "Hide" : "Approve"} />
        </form>
      </td>
    </tr>
  );

  const table = (list: typeof all) => (
    <table className="list">
      <thead>
        <tr>
          <th>Name</th>
          <th>Email</th>
          <th>Instagram</th>
          <th>Signed up</th>
          <th></th>
        </tr>
      </thead>
      <tbody>{list.map(row)}</tbody>
    </table>
  );

  return (
    <>
      <p className="small">
        <Link href="/admin">&laquo; back</Link>
      </p>
      <h2>Artists</h2>
      <h3>Waiting for approval</h3>
      {waiting.length ? table(waiting) : <p>No artists waiting.</p>}
      <h3>In the shop</h3>
      {live.length ? table(live) : <p>No artists yet.</p>}
    </>
  );
}
