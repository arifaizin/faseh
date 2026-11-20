"use client";

import { useEffect, useState } from "react";
import { InviteButtons } from "@/components/InviteButtons";
import { Bar, Gate, Screen, ScoreRows } from "@/components/ui";
import { cloudEnabled, currentUserId, pushState, sendMagicLink, signOut, supabase } from "@/lib/cloud";
import { LEVELS } from "@/lib/content";
import { BADGES, FREEZE_PRICE, MAX_FREEZE, avgScores, rankOf } from "@/lib/game";
import { cleanSquad } from "@/lib/invite";
import { speak } from "@/lib/speech";
import { useGame } from "@/lib/store";

export default function Page() {
  return (
    <Gate>
      <Profil />
    </Gate>
  );
}

function Profil() {
  const s = useGame();
  const rank = rankOf(s.xp);
  const skills = avgScores(s.logs.slice(0, 20));
  const [uid, setUid] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [mailState, setMailState] = useState<"idle" | "sending" | "sent" | string>("idle");
  const [squad, setSquad] = useState(s.profile.squad);
  const [confirmReset, setConfirmReset] = useState(false);
  const [leaving, setLeaving] = useState<"idle" | "confirm" | "saving" | "error">("idle");

  useEffect(() => {
    if (!supabase) return;
    currentUserId().then(setUid);
    // Sinkron progres saat login ditangani CloudSync (src/components/CloudSync.tsx).
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUid(session?.user.id ?? null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setMailState("sending");
    try {
      await sendMagicLink(email.trim());
      setMailState("sent");
    } catch (err) {
      setMailState(err instanceof Error ? err.message : "Gagal kirim link.");
    }
  }

  /** Keluar = simpan dulu ke cloud, lalu bersihkan HP ini supaya orang berikutnya mulai dari nol. */
  async function logout() {
    setLeaving("saving");
    try {
      await pushState();
    } catch {
      setLeaving("error");
      return;
    }
    await signOut();
    s.reset();
  }

  function saveSquad() {
    const code = cleanSquad(squad) || s.profile.squad;
    setSquad(code);
    s.updateProfile({ squad: code });
    pushState();
  }

  return (
    <Screen title="Profil" tabs>
      <div className="space-y-4">
        <section className="card flex items-center gap-4 bg-violet text-white">
          <span className="grid size-16 place-items-center rounded-full border-2 border-ink bg-white text-4xl">{s.profile.avatar}</span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-xl font-extrabold">{s.profile.name}</div>
            <div className="text-sm font-bold opacity-90">
              {rank.cur.emoji} {rank.cur.name} · {s.xp} XP
            </div>
            <div className="mt-2">
              <Bar value={rank.progress} className="bg-lime" />
            </div>
          </div>
        </section>

        <section className="grid grid-cols-4 gap-2 text-center">
          {[
            ["🔥", s.streak, "Streak"],
            ["🏅", s.bestStreak, "Rekor"],
            ["📋", s.reportCount, "Lapor"],
            ["🪙", s.coins, "Koin"],
          ].map(([e, v, l]) => (
            <div key={l} className="card p-2!">
              <div className="text-lg">{e}</div>
              <div className="text-lg font-extrabold tabular-nums">{v}</div>
              <div className="text-[11px] font-bold text-ink/60">{l}</div>
            </div>
          ))}
        </section>

        <section className="card space-y-3">
          <h2 className="font-extrabold">Level materi</h2>
          <div className="grid grid-cols-4 gap-2">
            {LEVELS.map((l) => (
              <button key={l.id} onClick={() => s.updateProfile({ level: l.id })} className={`rounded-xl border-2 border-ink py-2 text-sm font-extrabold ${s.profile.level === l.id ? "bg-sun" : "bg-white"}`}>
                {l.id}
              </button>
            ))}
          </div>
          <p className="text-sm text-ink/70">
            {LEVELS.find((l) => l.id === s.profile.level)?.name}. Naik otomatis kalau skormu stabil tinggi; kamu juga bisa ganti sendiri.
          </p>
          {Object.keys(skills).length > 0 && (
            <>
              <h3 className="pt-1 text-sm font-extrabold">Rata-rata 20 latihan terakhir</h3>
              <ScoreRows scores={skills} />
            </>
          )}
        </section>

        <section className="card">
          <h2 className="mb-3 font-extrabold">Lencana</h2>
          <div className="grid grid-cols-3 gap-2">
            {Object.entries(BADGES).map(([id, b]) => {
              const got = s.badges.includes(id);
              return (
                <div key={id} className={`rounded-xl border-2 border-ink p-2 text-center ${got ? "bg-lime" : "bg-white opacity-45"}`} title={b.desc}>
                  <div className={`text-2xl ${got ? "" : "grayscale"}`}>{b.emoji}</div>
                  <div className="text-[11px] leading-tight font-extrabold">{b.name}</div>
                  <div className="text-[10px] leading-tight text-ink/70">{b.desc}</div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="card">
          <h2 className="mb-2 font-extrabold">Koleksi frasa ({s.phrases.length})</h2>
          {s.phrases.length === 0 ? (
            <p className="text-sm text-ink/60">Frasa dari feedback Kak Beo bakal ngumpul di sini.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {s.phrases.slice(0, 20).map((p) => (
                <button key={p} className="chip text-left" onClick={() => speak(p, { accent: s.profile.accent })}>
                  🔊 {p}
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="card flex items-center gap-3 bg-sky">
          <span className="text-3xl">🧊</span>
          <div className="flex-1">
            <div className="font-extrabold">
              Pelindung Streak ({s.freezes}/{MAX_FREEZE})
            </div>
            <div className="text-sm">Nyelametin streak kalau bolong sehari</div>
          </div>
          <button className="btn min-h-10 bg-white px-3 py-1.5 text-sm" disabled={s.coins < FREEZE_PRICE || s.freezes >= MAX_FREEZE} onClick={() => s.buyFreeze()}>
            🪙 {FREEZE_PRICE}
          </button>
        </section>

        <section className="card space-y-3">
          <h2 className="font-extrabold">Pengaturan</h2>
          <div>
            <div className="mb-1.5 text-sm font-bold">Target harian</div>
            <div className="grid grid-cols-3 gap-2">
              {[30, 50, 80].map((g) => (
                <button key={g} onClick={() => s.updateProfile({ dailyGoal: g })} className={`rounded-xl border-2 border-ink py-2 text-sm font-extrabold ${s.profile.dailyGoal === g ? "bg-sun" : "bg-white"}`}>
                  {g} XP
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="mb-1.5 text-sm font-bold">Aksen suara native</div>
            <div className="grid grid-cols-2 gap-2">
              {(["en-US", "en-GB"] as const).map((a) => (
                <button
                  key={a}
                  onClick={() => {
                    s.updateProfile({ accent: a });
                    speak("Hello! This is how I sound.", { accent: a });
                  }}
                  className={`rounded-xl border-2 border-ink py-2 text-sm font-extrabold ${s.profile.accent === a ? "bg-sun" : "bg-white"}`}
                >
                  {a === "en-US" ? "🇺🇸 Amerika" : "🇬🇧 Inggris"}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="card space-y-3">
          <h2 className="font-extrabold">Akun & squad</h2>
          {!cloudEnabled ? (
            <p className="text-sm text-ink/70">Mode lokal: progres tersimpan di perangkat ini saja. Login dan squad beneran aktif setelah cloud (Supabase) dinyalakan.</p>
          ) : uid ? (
            <>
              <p className="text-sm font-bold text-good">✅ Login aktif, progres tersinkron ke cloud.</p>
              <div>
                <div className="mb-1.5 text-sm font-bold">Kode squad</div>
                <div className="flex gap-2">
                  <input value={squad} onChange={(e) => setSquad(e.target.value)} maxLength={12} className="min-w-0 flex-1 rounded-xl border-2 border-ink bg-white px-3 py-2 font-bold uppercase outline-none" />
                  <button className="btn min-h-10 bg-lime px-4 py-1.5 text-sm" onClick={saveSquad}>
                    Simpan
                  </button>
                </div>
                <p className="mt-1 text-xs text-ink/60">Squad itu privat. Mau gabung squad teman? Buka link ajakan mereka, atau masukkan kodenya lalu Simpan.</p>
                <div className="mt-2">
                  <InviteButtons code={s.profile.squad} compact />
                </div>
              </div>
              {leaving === "idle" ? (
                <button className="text-sm font-bold underline" onClick={() => setLeaving("confirm")}>
                  Keluar
                </button>
              ) : (
                <div className="space-y-2 rounded-xl border-2 border-ink bg-cream p-3 text-sm">
                  <p>
                    Progresmu disimpan ke akun dulu, lalu <b>dihapus dari HP ini</b> biar aman kalau HP-nya dipakai orang lain. Login lagi kapan aja buat lanjut.
                  </p>
                  {leaving === "error" && <p className="font-bold text-bad">Gagal menyimpan ke cloud. Cek internet, lalu coba lagi.</p>}
                  <div className="flex gap-2">
                    <button className="btn min-h-10 flex-1 bg-white py-1.5 text-sm" onClick={() => setLeaving("idle")} disabled={leaving === "saving"}>
                      Batal
                    </button>
                    <button className="btn min-h-10 flex-1 bg-ink py-1.5 text-sm text-white" onClick={logout} disabled={leaving === "saving"}>
                      {leaving === "saving" ? "Menyimpan…" : "Simpan & keluar"}
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : mailState === "sent" ? (
            <p className="text-sm font-bold text-good">Link login udah dikirim ke emailmu. Buka dari HP ini ya.</p>
          ) : (
            <form onSubmit={login} className="space-y-2">
              <p className="text-sm text-ink/70">Login biar progres aman dan bisa gabung squad beneran.</p>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email@kamu.com" className="w-full rounded-xl border-2 border-ink bg-white px-3 py-2 outline-none" />
              <button className="btn w-full bg-lime" disabled={mailState === "sending"}>
                {mailState === "sending" ? "Mengirim…" : "Kirim link login"}
              </button>
              {mailState !== "idle" && mailState !== "sending" && <p className="text-sm font-bold text-bad">{mailState}</p>}
            </form>
          )}
        </section>

        <section className="text-center">
          {confirmReset ? (
            <div className="card space-y-2 border-bad">
              <p className="text-sm font-bold">Semua progres di perangkat ini bakal hilang. Yakin?</p>
              <div className="grid grid-cols-2 gap-2">
                <button className="btn min-h-10 bg-white py-1.5 text-sm" onClick={() => setConfirmReset(false)}>
                  Batal
                </button>
                <button className="btn min-h-10 bg-bad py-1.5 text-sm text-white" onClick={() => s.reset()}>
                  Hapus
                </button>
              </div>
            </div>
          ) : (
            <button className="text-xs font-bold text-ink/50 underline" onClick={() => setConfirmReset(true)}>
              Reset progres
            </button>
          )}
        </section>
      </div>
    </Screen>
  );
}
