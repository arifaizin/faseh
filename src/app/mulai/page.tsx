"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Beo, Gate, Mic, Screen } from "@/components/ui";
import { AVATARS, GOALS, LEVELS } from "@/lib/content";
import { newSquadCode } from "@/lib/game";
import { clearPendingSquad, peekPendingSquad } from "@/lib/invite";
import { metrics } from "@/lib/scoring";
import { useGame } from "@/lib/store";
import type { Level } from "@/lib/types";
import { useRecorder } from "@/lib/useRecorder";

const ORDER: Level[] = ["A1", "A2", "B1", "B2"];
const TARGETS = [
  { xp: 30, label: "Santai", desc: "±5 menit sehari" },
  { xp: 50, label: "Serius", desc: "±10 menit sehari" },
  { xp: 80, label: "Ambis", desc: "±15 menit sehari" },
];

export default function Mulai() {
  return (
    <Gate open>
      <Flow />
    </Gate>
  );
}

function Flow() {
  const router = useRouter();
  const finish = useGame((s) => s.finishOnboarding);
  const rec = useRecorder();
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState("🦜");
  const [goal, setGoal] = useState("");
  const [level, setLevel] = useState<Level | null>(null);
  const [dailyGoal, setDailyGoal] = useState(50);
  const [heard, setHeard] = useState<{ text: string; level: Level } | null>(null);
  // Datang dari link ajakan (/gabung?kode=…): langsung masuk squad teman. Flow hanya dirender di klien (Gate).
  const [invitedTo] = useState(peekPendingSquad);

  const next = () => setStep((s) => s + 1);

  async function stopTest() {
    const r = await rec.stop();
    if (!r || !level) return;
    const m = metrics(r);
    let i = ORDER.indexOf(level);
    if (m.wordCount >= 45 && m.wpm >= 100) i = Math.min(ORDER.length - 1, i + 1);
    else if (m.wordCount < 8) i = Math.max(0, i - 1);
    setHeard({ text: r.transcript, level: ORDER[i] });
  }

  function done() {
    finish({ name: name.trim() || "Kamu", avatar, level: heard?.level ?? level ?? "A2", goal, dailyGoal, accent: "en-US", squad: invitedTo ?? newSquadCode() });
    clearPendingSquad();
    router.replace(invitedTo ? "/squad" : "/");
  }

  return (
    <Screen>
      <div className="mb-5 flex gap-1.5 pt-2">
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className={`h-2 flex-1 rounded-full border-2 border-ink ${i <= step ? "bg-violet" : "bg-white"}`} />
        ))}
      </div>

      {step === 0 && (
        <div className="space-y-5">
          <div className="text-center">
            <div className="text-7xl">🦜</div>
            <h1 className="mt-2 text-3xl leading-tight font-extrabold tracking-tight">Belajar Inggris dari SD, tapi masih kagok ngomong?</h1>
          </div>
          {invitedTo && (
            <div className="card bg-sun text-center text-sm font-bold">
              👥 Kamu diajak gabung squad <span className="tracking-widest">{invitedTo}</span>. Selesaikan kenalan singkat ini, nanti langsung masuk squad-nya.
            </div>
          )}
          <Beo>
            Bukan salahmu. Di sekolah kita disuruh <b>hafal rumus</b>, bukan <b>buka mulut</b>. Aku Kak Beo. Di Faseh kamu bakal ngomong tiap hari, 10 menit aja, sampai fasih beneran.
          </Beo>
          <button className="btn w-full bg-lime" onClick={next}>
            Gas, mulai! 🚀
          </button>
        </div>
      )}

      {step === 1 && (
        <div className="space-y-5">
          <Beo>Kenalan dulu dong. Aku manggil kamu siapa?</Beo>
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={20}
            placeholder="Nama panggilan"
            className="w-full rounded-2xl border-2 border-ink bg-white px-4 py-3 text-lg font-bold outline-none focus:ring-4 focus:ring-violet/30"
          />
          <div>
            <p className="mb-2 text-sm font-bold">Pilih avatar</p>
            <div className="grid grid-cols-5 gap-2">
              {AVATARS.map((a) => (
                <button key={a} onClick={() => setAvatar(a)} className={`aspect-square rounded-2xl border-2 border-ink text-3xl ${avatar === a ? "bg-sun shadow-[3px_3px_0_var(--color-ink)]" : "bg-white"}`}>
                  {a}
                </button>
              ))}
            </div>
          </div>
          <button className="btn w-full bg-lime" disabled={!name.trim()} onClick={next}>
            Lanjut
          </button>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <Beo>Hai {name.trim()}! Kenapa kamu pengin fasih? Ini yang bakal aku ingetin pas kamu lagi males.</Beo>
          {GOALS.map((g) => (
            <button key={g.id} onClick={() => setGoal(g.id)} className={`card flex w-full items-center gap-3 text-left font-bold ${goal === g.id ? "bg-sun" : ""}`}>
              <span className="text-2xl">{g.emoji}</span>
              {g.label}
            </button>
          ))}
          <button className="btn w-full bg-lime" disabled={!goal} onClick={next}>
            Lanjut
          </button>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4">
          <Beo>Jujur aja, sekarang kamu di mana? Nggak ada yang ngetawain kok.</Beo>
          {LEVELS.map((l) => (
            <button key={l.id} onClick={() => setLevel(l.id)} className={`card w-full text-left ${level === l.id ? "bg-sun" : ""}`}>
              <div className="font-extrabold">{l.name}</div>
              <div className="text-sm text-ink/70">{l.desc}</div>
            </button>
          ))}
          <button className="btn w-full bg-lime" disabled={!level} onClick={next}>
            Lanjut
          </button>
        </div>
      )}

      {step === 4 && (
        <div className="space-y-4">
          <Beo>Kunci fasih itu bukan lama, tapi <b>tiap hari</b>. Mau target harian yang mana?</Beo>
          {TARGETS.map((t) => (
            <button key={t.xp} onClick={() => setDailyGoal(t.xp)} className={`card flex w-full items-center justify-between text-left ${dailyGoal === t.xp ? "bg-sun" : ""}`}>
              <div>
                <div className="font-extrabold">{t.label}</div>
                <div className="text-sm text-ink/70">{t.desc}</div>
              </div>
              <div className="font-extrabold tabular-nums">{t.xp} XP</div>
            </button>
          ))}
          <button className="btn w-full bg-lime" onClick={next}>
            Lanjut
          </button>
        </div>
      )}

      {step === 5 && (
        <div className="space-y-5">
          <Beo>
            Tes suara bentar ya, biar materinya pas. Ngomong ±20 detik pakai bahasa Inggris:
            <span className="mt-2 block rounded-xl bg-lime px-3 py-2 font-extrabold">“Introduce yourself. What do you do, and what do you like?”</span>
          </Beo>
          {!heard ? (
            <Mic rec={rec} onStart={rec.start} onStop={stopTest} />
          ) : (
            <div className="card animate-pop space-y-2">
              <p className="text-sm text-ink/70">Yang aku dengar:</p>
              <p className="font-medium">“{heard.text}”</p>
              <p className="rounded-xl bg-sun px-3 py-2 font-extrabold">Level awal materi kamu: {heard.level} · {LEVELS.find((l) => l.id === heard.level)?.name}</p>
            </div>
          )}
          <button className="btn w-full bg-lime" onClick={next}>
            {heard ? "Lanjut" : "Lewati, pakai pilihanku tadi"}
          </button>
        </div>
      )}

      {step === 6 && (
        <div className="space-y-5">
          <div className="card bg-violet text-center text-white">
            <div className="text-5xl">{avatar}</div>
            <p className="mt-3 text-xl leading-snug font-extrabold">
              “Aku, {name.trim()}, janji latihan ngomong Inggris tiap hari, walau cuma 10 menit, walau masih belepotan.”
            </p>
          </div>
          <Beo>Tiap selesai latihan, kamu <b>lapor harian</b> ke squad. Lapor = streak 🔥 nyala. Bolong sehari, apinya padam.</Beo>
          <button className="btn w-full bg-lime" onClick={done}>
            Aku janji 🤝
          </button>
        </div>
      )}
    </Screen>
  );
}
