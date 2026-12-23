import Link from "next/link";

export default function Help() {
  return (
    <>
      <h2>How it works</h2>

      <h3>Buying stuff</h3>
      <p>
        Put things in your cart and check out like normal, but there&apos;s no online payment. Once you&apos;ve ordered,
        we&apos;ll email you an order confirmation and the artist will be in touch about how to pay and get it posted or
        collected.
      </p>

      <h3>Problems with an order?</h3>
      <p>
        Get in touch with the artist directly, however they said to in your order email. We don&apos;t handle any money
        so we can&apos;t do refunds.
      </p>

      <h3>Selling stuff</h3>
      <p>
        If you&apos;re in a band, take photos, or make anything else, <Link href="/signup">sign up</Link> and add your
        stuff! It&apos;s free!
      </p>
    </>
  );
}
