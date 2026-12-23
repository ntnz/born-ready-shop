import "./style.css";
import Link from "next/link";
import { and, asc, eq, notInArray, sql } from "drizzle-orm";
import { db, artists, orders } from "@/db";
import { currentArtist } from "@/lib/auth";
import { currentAdmin } from "@/lib/admin";
import { cartRows } from "@/lib/cart";
import { money, salePrice } from "@/lib/money";

export const metadata = {
  title: "Better Yet Shop",
};

export default async function Layout({ children }: { children: React.ReactNode }) {
  const admin = await currentAdmin();
  const artist = admin ? null : await currentArtist();
  // orders that aren't finished yet, shown as "my stuff [2]". for the admin it's people waiting for approval
  const todo = admin
    ? db
        .select({ n: sql<number>`count(*)` })
        .from(artists)
        .where(eq(artists.approved, false))
        .get()!.n
    : artist
      ? db
          .select({ n: sql<number>`count(*)` })
          .from(orders)
          .where(and(eq(orders.artistId, artist.id), notInArray(orders.status, ["done", "cancelled"])))
          .get()!.n
      : 0;
  const newBadge = todo > 0 && (
    <span className="count" title={admin ? `${todo} waiting` : `${todo} open order${todo > 1 ? "s" : ""}`}>
      {todo}
    </span>
  );
  const rows = await cartRows(); // not the raw cookie, so deleted stuff doesn't get counted
  const count = rows.reduce((n, r) => n + r.qty, 0);
  const total = rows.reduce((n, r) => n + salePrice(r.p, r.v) * r.qty, 0);
  const allArtists = db
    .select({ name: artists.name, slug: artists.slug, shout: artists.shout })
    .from(artists)
    .where(eq(artists.approved, true))
    .orderBy(asc(artists.name))
    .all();
  const shouts = allArtists.filter((b) => b.shout);
  // slower the more there is to read, about 6 characters a second
  const scrollSecs = Math.max(20, shouts.reduce((n, b) => n + b.name.length + b.shout.length, 0) / 6);

  return (
    <html lang="en">
      <body>
        <div id="wrap">
          <div id="header">
            <h1>
              <Link href="/">
                <img src="/better-yet.svg" alt="Better Yet" />
                <span className="sticker">Shop</span>
              </Link>
            </h1>
          </div>
          {shouts.length > 0 && (
            <div className="marquee">
              <span className="track" style={{ animationDuration: scrollSecs + "s" }}>
                {shouts.map((b, i) => (
                  <span key={b.slug}>
                    {i > 0 && <i>&#9733;</i>}
                    <Link href={`/artists/${b.slug}`}>{b.name}</Link>: {b.shout}
                  </span>
                ))}
              </span>
            </div>
          )}
          <div id="nav">
            <span className="right">
              {admin ? (
                <>
                  logged in as <b>{admin.name}</b> | <Link href="/manage">manage</Link>
                  {newBadge} | <a href="/logout">log out</a>
                </>
              ) : artist ? (
                <>
                  logged in as <b>{artist.name}</b> | <Link href="/admin">my stuff</Link>
                  {newBadge} | <a href="/logout">log out</a>
                </>
              ) : (
                <>
                  <Link href="/login">artist login</Link> | <Link href="/signup">artist sign up</Link>
                </>
              )}
            </span>
            <Link href="/">home</Link>
            <Link href="/artists">artists</Link>
            <Link href="/cart">cart ({count})</Link>
            <Link href="/help">help</Link>
          </div>

          <div id="main">
            <div id="side">
              <div className="sbox">
                <b className="t">Your cart</b>
                <div>
                  {count ? (
                    <>
                      <Link href="/cart">
                        {count} item{count === 1 ? "" : "s"}
                      </Link>{" "}
                      &middot; {money(total)}
                    </>
                  ) : (
                    "Your cart is empty."
                  )}
                </div>
              </div>

              <div className="sbox">
                <b className="t">Artists</b>
                <div>
                  <ul>
                    {allArtists.slice(0, 25).map((b) => (
                      <li key={b.slug}>
                        &raquo; <Link href={`/artists/${b.slug}`}>{b.name}</Link>
                      </li>
                    ))}
                  </ul>
                  {allArtists.length > 25 && <Link href="/artists">all {allArtists.length}...</Link>}
                  {!allArtists.length && "No artists yet."}
                </div>
              </div>

              <div className="sbox">
                <b className="t">Make stuff?</b>
                <div>
                  {admin ? (
                    <>
                      <Link href="/manage">Approve artists</Link>
                      {newBadge}
                    </>
                  ) : artist ? (
                    <>
                      <Link href="/admin">Go to your stuff</Link>
                      {newBadge}
                    </>
                  ) : (
                    <>
                      Sell your stuff here for free. <Link href="/signup">Sign up</Link>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div id="content">{children}</div>
          </div>

          <div id="footer">
            Better Yet Shop &middot; Born Ready &copy; {new Date().getFullYear()}
            <br />
            Hosted at Nathan&apos;s house
          </div>
        </div>
      </body>
    </html>
  );
}
