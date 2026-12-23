import Link from "next/link";
import { resetPassword } from "@/app/login/actions";
import { artistForReset } from "@/lib/resets";

export default async function Reset({ searchParams }: { searchParams: Promise<{ token?: string; err?: string }> }) {
  const { token = "", err } = await searchParams;
  const artist = await artistForReset(token);

  if (!artist) {
    return (
      <>
        <h2>Reset your password</h2>
        <div className="err">That link has run out or already been used.</div>
        <p>
          <Link href="/forgot">Send a new one</Link>
        </p>
      </>
    );
  }

  return (
    <>
      <h2>Reset your password</h2>
      <p>Pick a new password for {artist.name}.</p>
      {err && <div className="err">{err}</div>}
      <form action={resetPassword}>
        <input type="hidden" name="token" value={token} />
        <table className="form">
          <tbody>
            <tr>
              <td className="label">New password:</td>
              <td>
                <input type="password" name="password" size={30} required minLength={8} autoComplete="new-password" />
              </td>
            </tr>
            <tr>
              <td></td>
              <td>
                <input type="submit" value="Save new password" />
              </td>
            </tr>
          </tbody>
        </table>
      </form>
    </>
  );
}
