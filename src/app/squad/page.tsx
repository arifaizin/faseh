"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ReportCard } from "@/components/ReportCard";
import { Gate, Loading, Screen } from "@/components/ui";
import { cloudEnabled, currentUserId, demoFeed, fetchFeed, sendCheer, toggleReaction } from "@/lib/cloud";
import { CHEERS, REACTIONS } from "@/lib/content";
import { lastDays } from "@/lib/game";
import { useGame } from "@/lib/store";
import type { Report } from "@/lib/types";

export default function Page() {
  return (
    <Gate>
      <Squad />
    </Gate>
  );
}

function Squad() {
  const s = useGame();
  const [cloud, setCloud] = useState<Report[] | null>(null);
  const [loading, setLoading] = useState(cloudEnabled);
  const [err, setErr] = useState<string | null>(null);
  const [cheering, setCheering] = useState<string | null>(null);
  const [uid, setUid] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!cloudEnabled) return;
    try {
      setUid(await currentUserId());
      setCloud(await fetchFeed(s.profile.squad));
      setErr(null);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Feed gagal dimuat.");
    } finally {
      setLoading(false);
    }
  }, [s.profile.squad]);

  useEffect(() => {
    load();
  }, [load]);

  const online = cloud !== null;

  // Mode lokal: laporanmu + squad demo, dengan reaksi yang disimpan di perangkat.
  const local: Report[] = [
    ...s.myReports.map((r) => ({ ...r, reactions: { "🔥": 2, "👏": 1 } as Record<string, number> })),
    ...demoFeed(),
  ]
    .map((r) => {
      const mine = s.myReactions[r.id] ?? [];
      const reactions = { ...r.reactions };
      for (const e of mine) reactions[e] = (reactions[e] ?? 0) + 1;
      const cheers = [...r.cheers, ...(s.myCheers[r.id] ?? []).map((text) => ({ name: s.profile.name, text }))];
      return { ...r, reactions, mine, cheers };
    })
    .sort((a, b) => b.createdAt - a.createdAt);

  const feed = online ? cloud : local;
  const myId = online ? uid : s.localId;

  async function react(r: Report, emoji: string) {
    if (online) {
      const on = !r.mine.includes(emoji);
      setCloud((f) =>
        (f ?? []).map((x) =>
          x.id === r.id
            ? { ...x, mine: on ? [...x.mine, emoji] : x.mine.filter((e) => e !== emoji), reactions: { ...x.reactions, [emoji]: (x.reactions[emoji] ?? 0) + (on ? 1 : -1) } }
            : x,
        ),
      );
      await toggleReaction(r.id, emoji, on);
    } else s.toggleLocalReaction(r.id, emoji);
  }

  async function cheer(r: Report, text: string) {
    setCheering(null);
    if (online) {
      setCloud((f) => (f ?? []).map((x) => (x.id === r.id ? { ...x, cheers: [...x.cheers, { name: s.profile.name, text }] } : x)));
      await sendCheer(r.id, text);
    } else s.addLocalCheer(r.id, text);
  }

  const week = new Set(lastDays(7));
  const board = Object.values(
    feed
      .filter((r) => week.has(r.day))
      .reduce<Record<string, { name: string; avatar: string; xp: number; me: boolean }>>((acc, r) => {
        const me = r.userId === myId;
        acc[r.userId] ??= { name: r.name, avatar: r.avatar, xp: 0, me };
        acc[r.userId].xp += r.totalXp;
        return acc;
      }, {}),
  )
    .sort((a, b) => b.xp - a.xp)
    .slice(0, 5);

  return (
    <Screen title="Squad 👥" tabs>
      <div className="space-y-4">
        {!online && (
          <div className="card bg-sky text-sm font-medium">
            {cloudEnabled ? (
              <>
                Kamu belum login, jadi ini <b>squad demo</b> (isinya bot).{" "}
                <Link href="/profil" className="font-extrabold underline">
                  Login di Profil
                </Link>{" "}
                buat gabung squad beneran.
              </>
            ) : (
              <>
                Ini <b>squad demo</b>: teman-temannya bot, laporanmu tersimpan di perangkat ini. Squad beneran aktif setelah cloud dinyalakan.
              </>
            )}
          </div>
        )}
        {online && <InviteCard code={s.profile.squad} />}
        {loading && <Loading text="Ngambil kabar squad…" />}
        {err && <div className="card border-bad text-sm font-bold text-bad">{err}</div>}

        {board.length > 0 && (
          <section className="card">
            <h2 className="mb-2 font-extrabold">🏆 Papan minggu ini{online ? ` · ${s.profile.squad}` : ""}</h2>
            <ol className="space-y-1.5">
              {board.map((b, i) => (
                <li key={b.name + i} className={`flex items-center gap-2 rounded-xl px-2 py-1 text-sm font-bold ${b.me ? "bg-lime" : ""}`}>
                  <span className="w-5 text-center">{["🥇", "🥈", "🥉"][i] ?? i + 1}</span>
                  <span className="text-lg">{b.avatar}</span>
                  <span className="flex-1 truncate">{b.name}</span>
                  <span className="tabular-nums">{b.xp} XP</span>
                </li>
              ))}
            </ol>
          </section>
        )}

        {feed.map((r) => (
          <ReportCard
            key={r.id}
            r={r}
            me={r.userId === myId}
            footer={
              <div className="space-y-2 border-t-2 border-ink/10 pt-2.5">
                {r.cheers.length > 0 && (
                  <div className="space-y-1 text-sm">
                    {r.cheers.map((c, i) => (
                      <div key={i}>
                        <b>{c.name}</b> {c.text}
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-1.5">
                  {REACTIONS.map((e) => (
                    <button key={e} onClick={() => react(r, e)} aria-pressed={r.mine.includes(e)} className={`chip px-2.5 py-1 ${r.mine.includes(e) ? "bg-sun" : ""}`}>
                      {e} {r.reactions[e] ? <span className="tabular-nums">{r.reactions[e]}</span> : null}
                    </button>
                  ))}
                  <button onClick={() => setCheering(cheering === r.id ? null : r.id)} className="chip ml-auto px-2.5 py-1">
                    💬 Semangatin
                  </button>
                </div>
                {cheering === r.id && (
                  <div className="flex flex-wrap gap-1.5">
                    {CHEERS.map((c) => (
                      <button key={c} onClick={() => cheer(r, c)} className="chip bg-lime px-2.5 py-1">
                        {c}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            }
          />
        ))}
      </div>
    </Screen>
  );
}

/** Squad bersifat privat: hanya yang memasukkan kode yang sama bisa saling lihat laporan. */
function InviteCard({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  async function share() {
    const text = `Yuk latihan ngomong Inggris bareng di Faseh! Masuk squad-ku pakai kode ${code} (Profil → Kode squad). ${location.origin}`;
    try {
      if (navigator.share) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      /* dibatalkan user */
    }
  }
  return (
    <div className="card flex items-center gap-3 bg-sun">
      <div className="min-w-0 flex-1">
        <div className="text-xs font-extrabold uppercase">Kode squad-mu</div>
        <div className="text-2xl font-extrabold tracking-widest">{code}</div>
        <div className="text-xs text-ink/70">
          Cuma yang punya kode ini yang lihat laporanmu.{" "}
          <Link href="/profil" className="font-bold underline">
            Ganti / gabung squad teman
          </Link>
        </div>
      </div>
      <button className="btn min-h-10 shrink-0 bg-white px-3 py-1.5 text-sm" onClick={share}>
        {copied ? "Tersalin ✓" : "Ajak teman"}
      </button>
    </div>
  );
}
