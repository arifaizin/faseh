/** Pembatas sederhana per IP (in-memory). Cukup untuk MVP satu instance; ganti ke Redis/Upstash saat skala naik. */
const hits = new Map<string, { n: number; reset: number }>();

export function allow(req: Request, limit = 40, windowMs = 10 * 60 * 1000): boolean {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const now = Date.now();
  const h = hits.get(ip);
  if (!h || h.reset < now) {
    hits.set(ip, { n: 1, reset: now + windowMs });
    return true;
  }
  h.n++;
  return h.n <= limit;
}

export const clip = (s: unknown, max: number) => String(s ?? "").slice(0, max);

const LEVELS = ["A1", "A2", "B1", "B2"] as const;
export const asLevel = (v: unknown) => (LEVELS.includes(v as (typeof LEVELS)[number]) ? (v as (typeof LEVELS)[number]) : "A2");
