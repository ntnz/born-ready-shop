import { headers } from "next/headers";

// dead simple "too many tries" counter, kept in memory.
// resets if the server restarts, which is fine for a site this size
const hits = new Map<string, number[]>();

// true if this key has had `max` or more goes in the last `mins` minutes
export function tooMany(key: string, max: number, mins: number) {
  const since = Date.now() - mins * 60_000;
  const recent = (hits.get(key) || []).filter((t) => t > since);
  hits.set(key, recent);
  return recent.length >= max;
}

export function hit(key: string) {
  hits.set(key, [...(hits.get(key) || []), Date.now()]);
}

// cloudflare tells us who's really visiting, otherwise it's the tunnel
export async function clientIp() {
  const h = await headers();
  return h.get("cf-connecting-ip") || h.get("x-forwarded-for")?.split(",")[0].trim() || "local";
}
