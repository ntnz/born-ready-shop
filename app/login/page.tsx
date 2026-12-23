import Link from "next/link";
import { login } from "./actions";

export default async function Login({ searchParams }: { searchParams: Promise<{ err?: string; reset?: string }> }) {
  const { err, reset } = await searchParams;

  return (
    <>
      <h2>Artist login</h2>
      {reset && <div className="ok">Password changed. Log in with your new one.</div>}
      {err === "slow" && <div className="err">Too many tries. Have a break and try again in 15 minutes.</div>}
      {err && err !== "slow" && <div className="err">Wrong email or password.</div>}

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
        <Link href="/forgot">Forgot your password?</Link> &middot; No account? <Link href="/signup">Sign up</Link>.
      </p>
    </>
  );
}
