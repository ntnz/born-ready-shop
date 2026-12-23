import Link from "next/link";
import { requireArtist } from "@/lib/auth";
import { saveProfile, deleteAccount, updateLogin } from "../actions";
import { productCode } from "@/lib/codes";
import { asc, eq } from "drizzle-orm";
import { db, products } from "@/db";
import { salePrice } from "@/lib/money";
import PaymentInfoField from "@/components/PaymentInfoField";

export default async function Profile({
  searchParams,
}: {
  searchParams: Promise<{
    saved?: string;
    welcome?: string;
    err?: string;
    delerr?: string;
    login?: string;
    loginerr?: string;
  }>;
}) {
  const artist = await requireArtist();
  const { saved, welcome, err, delerr, login, loginerr } = await searchParams;

  // one of their own items for the email preview, or a made up one if they haven't got any yet
  const first = db.select().from(products).where(eq(products.artistId, artist.id)).orderBy(asc(products.id)).get();
  const sample = first
    ? { name: first.name, price: salePrice(first), postage: first.postage ?? artist.postage }
    : { name: "Logo Tee", price: 3500, postage: artist.postage };

  return (
    <>
      <p className="small">
        <Link href="/admin">&laquo; back</Link>
      </p>
      <h2>Your info</h2>
      {welcome && <div className="ok">Welcome! Fill in your details below, then go add some stuff to sell.</div>}
      {saved && <div className="ok">Saved.</div>}
      {err && <div className="err">{err}</div>}

      <form action={saveProfile}>
        <table className="form">
          <tbody>
            <tr>
              <td className="label">Name:</td>
              <td>
                <input type="text" name="name" defaultValue={artist.name} size={40} />
              </td>
            </tr>
            <tr>
              <td className="label">Scrolling message:</td>
              <td>
                <input type="text" name="shout" defaultValue={artist.shout} size={50} maxLength={140} />
                <div className="small">
                  Some text that scrolls across the top of the website for everyone, with your name in front. Each
                  artist gets to put one in. You can leave it blank if you want.
                </div>
              </td>
            </tr>
            <tr>
              <td className="label">Product code:</td>
              <td>
                <input
                  type="text"
                  name="code"
                  defaultValue={artist.code}
                  size={6}
                  maxLength={5}
                  style={{ textTransform: "uppercase", width: 70 }}
                />
                <span className="small">
                  {" "}
                  (your stuff gets numbered <span className="catno">{productCode(artist.code, 1)}</span>,{" "}
                  <span className="catno">{productCode(artist.code, 2)}</span> and so on)
                </span>
              </td>
            </tr>
            <tr>
              <td className="label">Logo:</td>
              <td>
                {artist.logo && (
                  <div style={{ marginBottom: 4 }}>
                    <img
                      src={`/uploads/${artist.logo}`}
                      alt=""
                      style={{ maxWidth: 200, maxHeight: 100, border: "1px solid #999" }}
                    />
                    <br />
                    <label>
                      <input type="checkbox" name="removelogo" /> Remove it
                    </label>
                  </div>
                )}
                <input type="file" name="logo" accept="image/*" />
                <div className="small">Shows up at the top of your page.</div>
              </td>
            </tr>
            <tr>
              <td className="label">About:</td>
              <td>
                <textarea name="bio" defaultValue={artist.bio || ""} />
              </td>
            </tr>
            <tr>
              <td className="label">Instagram:</td>
              <td>
                @
                <input
                  type="text"
                  name="instagram"
                  defaultValue={artist.instagram}
                  size={24}
                  placeholder="yourhandle"
                />
                <span className="small"> (optional, shows on your page)</span>
              </td>
            </tr>
            <tr>
              <td className="label">Delivery:</td>
              <td>
                <label>
                  <input type="checkbox" name="offerPost" defaultChecked={artist.offerPost} /> <b>Post it</b>
                </label>{" "}
                &middot; postage ${" "}
                <input
                  type="text"
                  name="postage"
                  defaultValue={(artist.postage / 100).toFixed(2)}
                  size={6}
                  style={{ width: 60 }}
                />{" "}
                per order
                <div className="small">Charged once per order, 0 for free. You can change it for single items too.</div>
                <div style={{ marginTop: 6 }}>
                  <label>
                    <input type="checkbox" name="offerPickup" defaultChecked={artist.offerPickup} />{" "}
                    <b>Pick up / sort it out in person</b>
                  </label>
                  <br />
                  <input
                    type="text"
                    name="pickupInfo"
                    defaultValue={artist.pickupInfo}
                    size={50}
                    maxLength={200}
                    placeholder="eg DM us on insta @yourhandle and we'll sort it"
                  />
                </div>
                <div className="small">
                  However suits you - grab it at a show, from your place, message you to organise it, whatever. Buyers
                  see this if they pick it. You can leave it blank too.
                </div>
              </td>
            </tr>
            <tr>
              <td className="label">How to pay you:</td>
              <td>
                <PaymentInfoField
                  value={artist.paymentInfo || ""}
                  artistName={artist.name}
                  sample={sample}
                  postage={artist.offerPost ? sample.postage : null}
                  pickupInfo={artist.pickupInfo}
                />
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
      <p className="small">
        Your page: <Link href={`/artists/${artist.slug}`}>/artists/{artist.slug}</Link>
      </p>

      <h3 id="login">Login details</h3>
      {login && <div className="ok">Login details saved.</div>}
      {loginerr && <div className="err">{loginerr}</div>}
      <form action={updateLogin}>
        <table className="form">
          <tbody>
            <tr>
              <td className="label">Email:</td>
              <td>
                <input type="email" name="email" defaultValue={artist.email} size={40} required />
              </td>
            </tr>
            <tr>
              <td className="label">New password:</td>
              <td>
                <input type="password" name="password" size={30} minLength={8} autoComplete="new-password" />
                <span className="small"> (leave blank to keep it)</span>
              </td>
            </tr>
            <tr>
              <td className="label">Current password:</td>
              <td>
                <input type="password" name="current" size={30} required autoComplete="current-password" />
              </td>
            </tr>
            <tr>
              <td></td>
              <td>
                <input type="submit" value="Save login details" />
              </td>
            </tr>
          </tbody>
        </table>
      </form>

      <h3>Delete your account</h3>
      {delerr && <div className="err">{delerr}</div>}
      <form action={deleteAccount}>
        <label>
          <input type="checkbox" name="sure" /> Yes, really delete my account
        </label>{" "}
        <input type="submit" value="Delete account" />
        <div className="small">Gets rid of your page, your stuff and your old orders. Can&apos;t be undone.</div>
      </form>
    </>
  );
}
