import Link from "next/link";
import { login } from "./actions";

export default async function Login({ searchParams }: { searchParams: Promise<{ err?: string }> }) {
  const { err } = await searchParams;

  return (
    <>
      <h2>Artist login</h2>
      {err && <div className="err">Wrong email or password.</div>}

      <form action={login}>
        <table className="form">
          <tbody>
            <tr>
              <td className="label">Email:</td>
              <td>
                <input type="email" name="email" size={30} required />
              </td>
            </tr>
            <tr>
              <td className="label">Password:</td>
              <td>
                <input type="password" name="password" size={30} required />
              </td>
            </tr>
            <tr>
              <td></td>
              <td>
                <input type="submit" value="Log in" />
              </td>
            </tr>
          </tbody>
        </table>
      </form>
      <p className="small">
        No account? <Link href="/signup">Sign up</Link>.
      </p>
    </>
  );
}
