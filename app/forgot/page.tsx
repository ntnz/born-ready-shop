import Link from "next/link";
import { requestReset } from "@/app/login/actions";

export default async function Forgot({ searchParams }: { searchParams: Promise<{ sent?: string }> }) {
  const { sent } = await searchParams;

  return (
    <>
      <h2>Forgot your password?</h2>
      {sent ? (
        <div className="ok">
          If that email has an account, we&apos;ve sent it a link to reset the password. Check your junk folder too.
        </div>
      ) : (
        <>
          <p>Put in the email you log in with and we&apos;ll send you a link to pick a new password.</p>
          <form action={requestReset}>
            <table className="form">
              <tbody>
                <tr>
                  <td className="label">Email:</td>
                  <td>
                    <input type="email" name="email" size={30} required />
                  </td>
                </tr>
                <tr>
                  <td></td>
                  <td>
                    <input type="submit" value="Send reset link" />
                  </td>
                </tr>
              </tbody>
            </table>
          </form>
        </>
      )}
      <p className="small">
        <Link href="/login">&laquo; back to login</Link>
      </p>
    </>
  );
}
