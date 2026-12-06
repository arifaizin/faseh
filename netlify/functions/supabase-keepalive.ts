export default async function handler() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    console.error("keepalive: env Supabase belum diisi");
    return new Response("env missing", { status: 500 });
  }

  const res = await fetch(`${url}/rest/v1/profiles?select=id&limit=1`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  });
  console.log(`keepalive: Supabase membalas ${res.status}`);
  return new Response(String(res.status), { status: res.ok ? 200 : 502 });
}

export const config = { schedule: "0 6 */3 * *" };
