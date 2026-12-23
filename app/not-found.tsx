import Link from "next/link";

export const metadata = { title: "Page not found - Better Yet Shop" };

export default function NotFound() {
  return (
    <>
      <h2>Page not found</h2>
      <p>Nothing here.</p>
      <p>
        <Link href="/">Back to the shop</Link> | <Link href="/artists">See all the artists</Link>
      </p>
    </>
  );
}
