import Link from "next/link";
import { signup } from "@/app/login/actions";

export default async function Signup({ searchParams }: { searchParams: Promise<{ err?: string }> }) {
  const { err } = await searchParams;

  return (
    <>
      <h2>Artist sign up</h2>
      <div className="box">
        <b>Just buying something?</b> You don&apos;t need an account. Add stuff to your <Link href="/cart">cart</Link>{" "}
        and check out.
      </div>
      <p>Make an account, put your stuff up, and we&apos;ll email you when someone orders.</p>
      {err && <div className="err">{err}</div>}

      <form action={signup}>
        <table className="form">
          <tbody>
            <tr>
              <td className="label">Band / artist name:</td>
              <td>
                <input type="text" name="name" size={30} required />
                <div className="small">This is what shows in the shop, not your own name.</div>
              </td>
            </tr>
            <tr>
              <td className="label">Email:</td>
              <td>
                <input type="email" name="email" size={30} required />
              </td>
            </tr>
            <tr>
              <td className="label">Password:</td>
              <td>
                <input type="password" name="password" size={30} required minLength={8} />
              </td>
            </tr>
            <tr>
              <td></td>
              <td>
                <input type="submit" value="Sign up" />
              </td>
            </tr>
          </tbody>
        </table>
      </form>
    </>
  );
}
