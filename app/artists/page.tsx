import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { db, artists } from "@/db";

export const dynamic = "force-dynamic";

export default function Artists() {
  const all = db.select().from(artists).where(eq(artists.approved, true)).orderBy(asc(artists.name)).all();

  // group by first letter. numbers and symbols go under #
  const groups: Record<string, typeof all> = {};
  for (const b of all) {
    const first = b.name[0].toUpperCase();
    (groups[/[A-Z]/.test(first) ? first : "#"] ||= []).push(b);
  }
  const letters = "#ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

  return (
    <>
      <h2>All artists</h2>
      {all.length === 0 && <p>No artists yet.</p>}

      <div className="az">
        {letters.map((l) =>
          groups[l] ? (
            <a key={l} href={`#${l}`}>
              {l}
            </a>
          ) : (
            <span key={l} style={{ color: "#bbb", marginRight: 4 }}>
              {l}
            </span>
          ),
        )}
      </div>

      {letters
        .filter((l) => groups[l])
        .map((l) => (
          <div key={l}>
            <h3 id={l}>{l}</h3>
            {groups[l].map((b) => (
              <div key={b.id}>
                &raquo; <Link href={`/artists/${b.slug}`}>{b.name}</Link>
              </div>
            ))}
          </div>
        ))}
    </>
  );
}
