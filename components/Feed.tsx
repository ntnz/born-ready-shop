"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type Shout = { name: string; slug: string; shout: string };

const SPEED = 50; // px a second, easy to read

// the scrolling bar of artist messages. if there's enough to fill the bar it loops forever
// (two copies back to back, slide one copy's width, jump back). if not, one copy just
// scrolls across from the right and starts again, so you don't get the same thing on repeat
export default function Feed({ shouts }: { shouts: Shout[] }) {
  const bar = useRef<HTMLDivElement>(null);
  const copy = useRef<HTMLSpanElement>(null);
  const [loop, setLoop] = useState(false);
  const [secs, setSecs] = useState(30);

  useEffect(() => {
    function measure() {
      if (!bar.current || !copy.current) return;
      // offsetWidth ignores the page zoom, same units as the animation
      const barW = bar.current.offsetWidth;
      const copyW = copy.current.offsetWidth;
      const fits = copyW >= barW;
      setLoop(fits);
      setSecs((fits ? copyW : barW + copyW) / SPEED);
    }
    measure();
    const ro = new ResizeObserver(measure);
    if (bar.current) ro.observe(bar.current);
    return () => ro.disconnect();
  }, [shouts]);

  const items = (dup: boolean) =>
    shouts.map((b) => (
      <span key={b.slug}>
        <i>&#9733;</i>
        <Link href={`/artists/${b.slug}`} tabIndex={dup ? -1 : undefined}>
          {b.name}
        </Link>{" "}
        says: &ldquo;{b.shout}&rdquo;
      </span>
    ));

  return (
    <div className="scroller" ref={bar}>
      <span className={loop ? "track loop" : "track"} style={{ animationDuration: secs + "s" }}>
        <span ref={copy}>{items(false)}</span>
        {loop && (
          <span className="dup" aria-hidden>
            {items(true)}
          </span>
        )}
      </span>
    </div>
  );
}
