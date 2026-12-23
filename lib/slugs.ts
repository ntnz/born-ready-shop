import { and, eq, ne } from "drizzle-orm";
import { db, artists, oldSlugs } from "@/db";

// "Possum Riot!" -> "possum-riot"
export function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

// a page address nobody else has, tack a number on if it's taken. pass the artist's id
// when they're renaming so their own current address doesn't count as taken
export function freeSlug(name: string, artistId = 0) {
  const base = slugify(name) || "artist";
  let slug = base;
  for (let n = 2; ; n++) {
    const current = db
      .select()
      .from(artists)
      .where(and(eq(artists.slug, slug), ne(artists.id, artistId)))
      .get();
    const old = db
      .select()
      .from(oldSlugs)
      .where(and(eq(oldSlugs.slug, slug), ne(oldSlugs.artistId, artistId)))
      .get();
    if (!current && !old) return slug;
    slug = base + "-" + n;
  }
}
