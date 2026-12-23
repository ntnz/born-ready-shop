import { eq, max } from "drizzle-orm";
import { db, artists, products } from "@/db";

// "The Wet Socks" -> "WS", "3 Dead Mice" -> "3DM", "Moth" -> "MOT"
export function initials(name: string) {
  const words = name
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, "")
    .split(/\s+/)
    .filter(Boolean);
  if (words.length > 1 && words[0] === "THE") words.shift();

  let code =
    words.length > 1
      ? words
          .map((w) => w[0])
          .join("")
          .slice(0, 4)
      : (words[0] || "").slice(0, 3);
  if (code.length < 2) code = "BR";
  return code;
}

// initials, with a number on the end if another artist already has them
export function freeCode(name: string) {
  const base = initials(name);
  let code = base;
  for (let n = 2; db.select().from(artists).where(eq(artists.code, code)).get(); n++) code = base + n;
  return code;
}

// next number for a new product from this artist
export function nextNum(artistId: number) {
  const row = db
    .select({ n: max(products.num) })
    .from(products)
    .where(eq(products.artistId, artistId))
    .get();
  return (row?.n || 0) + 1;
}

// "WS", 3 -> "WS-003"
export function productCode(code: string, num: number) {
  return `${code}-${String(num).padStart(3, "0")}`;
}
