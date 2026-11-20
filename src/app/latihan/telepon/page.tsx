"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { FeedbackCard } from "@/components/FeedbackCard";
import { Beo, Done, Gate, Loading, Screen } from "@/components/ui";
import { getFeedback, liveToken } from "@/lib/ai";
import { currentUserId } from "@/lib/cloud";
import { ACTIVITIES, SCENARIOS, type Scenario } from "@/lib/content";
import { startCall, type LiveCall, type LiveEvent, type LiveStatus } from "@/lib/live";
import { fluencyScore, metrics, words } from "@/lib/scoring";
import { useGame, type ActivityOutcome } from "@/lib/store";
import type { Feedback, Scores } from "@/lib/types";

export default function Page() {
  return (
    <Gate>
      <Telepon />
    </Gate>
  );
}

const MIN_WORDS = 15;

interface Line {
  role: "user" | "beo";
  text: string;
}

type Phase = "pick" | "call" | "ended";

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.max(0, s) % 60).padStart(2, "0")}`;
const tidy = (s: string) => s.replace(/\s+/g, " ").trim();

function Telepon() {
  const profile = useGame((s) => s.profile);
  const addActivity = useGame((s) => s.addActivity);
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [maxSeconds, setMaxSeconds] = useState(300);
  const [dailyCalls, setDailyCalls] = useState(3);
  const [needsLogin, setNeedsLogin] = useState(false);
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [sc, setSc] = useState<Scenario | null>(null);
  const [phase, setPhase] = useState<Phase>("pick");
  const [status, setStatus] = useState<LiveStatus>("connecting");
  const [lines, setLines] = useState<Line[]>([]);
  const [muted, setMuted] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ fb: Feedback; scores: Scores } | null>(null);
  const [outcome, setOutcome] = useState<ActivityOutcome | null>(null);

  const call = useRef<LiveCall | null>(null);
  const log = useRef<Line[]>([]);
  const beoClosed = useRef(true);
  const userSpan = useRef<{ start: number; last: number } | null>(null);
  const spokenMs = useRef(0);
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/ai/live-token")
      .then((r) => r.json())
      .then((d) => {
        setEnabled(Boolean(d.enabled));
        if (d.maxSeconds) setMaxSeconds(d.maxSeconds);
        if (d.dailyCalls) setDailyCalls(d.dailyCalls);
        setNeedsLogin(Boolean(d.needsLogin));
      })
      .catch(() => setEnabled(false));
    currentUserId().then((id) => setLoggedIn(Boolean(id)));
    return () => call.current?.hangUp();
  }, []);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [lines]);

  // Pengatur waktu panggilan; tutup otomatis saat batas tercapai.
  useEffect(() => {
    if (phase !== "call" || status === "connecting") return;
    const t = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(t);
  }, [phase, status]);

  useEffect(() => {
    if (phase === "call" && elapsed >= maxSeconds) call.current?.hangUp();
  }, [elapsed, maxSeconds, phase]);

  function closeUserSpan() {
    const s = userSpan.current;
    if (s) spokenMs.current += s.last - s.start + 800;
    userSpan.current = null;
  }

  function onEvent(e: LiveEvent) {
    const l = log.current;
    const last = l[l.length - 1];
    switch (e.type) {
      case "status":
        setStatus(e.status);
        if (e.status === "ended") {
          closeUserSpan();
          call.current = null;
          setPhase("ended");
        }
        return;
      case "user":
        if (!userSpan.current) userSpan.current = { start: e.at, last: e.at };
        userSpan.current.last = e.at;
        if (last?.role === "user") last.text += e.text;
        else l.push({ role: "user", text: e.text });
        break;
      case "beo":
        closeUserSpan();
        if (last?.role === "beo" && !beoClosed.current) last.text += e.text;
        else l.push({ role: "beo", text: e.text });
        beoClosed.current = false;
        break;
      case "turn":
      case "interrupted":
        beoClosed.current = true;
        return;
      case "error":
        setErr(e.message);
        return;
    }
    setLines(l.map((x) => ({ ...x })));
  }

  async function dial(s: Scenario) {
    setSc(s);
    setPhase("call");
    setErr(null);
    setElapsed(0);
    setMuted(false);
    log.current = [];
    setLines([]);
    spokenMs.current = 0;
    userSpan.current = null;
    beoClosed.current = true;
    try {
      call.current = await startCall({
        getToken: async () => {
          const t = await liveToken({ level: profile.level, goal: profile.goal, scenarioId: s.id });
          setMaxSeconds(t.maxSeconds);
          setRemaining(t.remaining);
          return t;
        },
        emit: onEvent,
      });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Gagal menyambung.");
      setPhase("pick");
    }
  }

  function toggleMute() {
    const m = !muted;
    setMuted(m);
    call.current?.setMuted(m);
  }

  const mine = lines.filter((l) => l.role === "user").map((l) => tidy(l.text));
  const myWords = words(mine.join(" ")).length;

  async function wrapUp() {
    if (!sc) return;
    setBusy(true);
    setErr(null);
    try {
      const focusAreas = useGame.getState().logs.map((l) => l.focus).filter((f): f is string => Boolean(f)).slice(0, 3);
      const transcript = mine.join("\n");
      const fb = await getFeedback({ level: profile.level, goal: profile.goal, topic: `Live phone role-play with ${sc.role}. It opened with: "${sc.opener}"`, transcript, focusAreas });
      const scores: Scores = { grammar: fb.grammar, vocab: fb.vocab };
      if (spokenMs.current >= 5000) scores.fluency = fluencyScore(metrics({ transcript: mine.join(" "), durationMs: spokenMs.current, confidence: null }));
      setResult({ fb, scores });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Gagal minta feedback.");
    } finally {
      setBusy(false);
    }
  }

  function finish() {
    if (!result || !sc) return;
    setOutcome(
      addActivity({
        kind: "ngobrol",
        title: `Telepon: ${sc.title}`,
        baseXp: ACTIVITIES.ngobrol.xp,
        scores: result.scores,
        strength: result.fb.strength,
        focus: result.fb.focus,
        phrase: result.fb.phrase || undefined,
      }),
    );
  }

  if (outcome) {
    return (
      <Screen title="Telepon 📞">
        <Done outcome={outcome} againHref="/latihan" />
      </Screen>
    );
  }

  if (sc && (result || busy)) {
    return (
      <Screen title={`📞 ${sc.title}`}>
        <div className="space-y-4">
          {busy && <Loading text="Kak Beo lagi ngerangkum teleponan kalian…" />}
          {result && (
            <>
              <FeedbackCard fb={result.fb} scores={result.scores} />
              <button className="btn w-full bg-lime" onClick={finish}>
                Selesai 🎉
              </button>
            </>
          )}
        </div>
      </Screen>
    );
  }

  if (phase === "pick" || !sc) {
    return (
      <Screen title="Telepon Kak Beo 📞" back="/latihan/ngobrol">
        <div className="space-y-3">
          {(enabled === null || (enabled && needsLogin && loggedIn === null)) && <Loading text="Ngecek sinyal…" />}
          {enabled && needsLogin && loggedIn === false && (
            <div className="card space-y-2 text-sm">
              <b>Mode Telepon khusus yang udah login.</b>
              <p>Teleponan pakai suara AI beneran, jadi tiap akun dapat jatah {dailyCalls}x telepon per hari. Login dulu pakai email, gratis.</p>
              <Link href="/profil" className="btn block w-full bg-lime text-center">
                Login di Profil
              </Link>
              <Link href="/latihan/ngobrol" className="block text-center font-bold underline">
                Latihan lewat chat suara dulu
              </Link>
            </div>
          )}
          {enabled === false && (
            <div className="card space-y-2 text-sm">
              <b>Mode Telepon belum aktif.</b>
              <p>Admin perlu mengisi <code>GEMINI_API_KEY</code> di server. Sementara itu, latihan lewat chat suara dulu ya.</p>
              <Link href="/latihan/ngobrol" className="btn block w-full bg-violet text-center text-white">
                Ke Ngobrol 💬
              </Link>
            </div>
          )}
          {enabled && (!needsLogin || loggedIn) && (
            <>
              <Beo>
                Kali ini kita teleponan beneran: langsung ngomong aja, nggak usah pencet tombol. Kamu boleh nyela aku kapan pun. Maksimal {Math.round(maxSeconds / 60)} menit.
              </Beo>
              {needsLogin && (
                <p className="text-sm font-bold text-ink/70">
                  📞 {remaining === null ? `Jatah ${dailyCalls}x telepon per hari.` : `Sisa jatah hari ini: ${remaining}x.`}
                </p>
              )}
              <p className="text-sm font-bold text-ink/70">🎧 Pakai earphone biar suaraku nggak ketangkep mikrofon.</p>
              {SCENARIOS[profile.level].map((s) => (
                <button key={s.id} className="card flex w-full items-center gap-3 text-left" onClick={() => dial(s)}>
                  <span className="text-3xl">{s.emoji}</span>
                  <span className="flex-1 text-lg font-extrabold">{s.title}</span>
                  <span className="text-2xl">📞</span>
                </button>
              ))}
            </>
          )}
          {err && <div className="card border-bad text-sm font-bold text-bad">{err}</div>}
        </div>
      </Screen>
    );
  }

  if (phase === "ended") {
    return (
      <Screen title={`📞 ${sc.title}`} back="/latihan/telepon">
        <div className="space-y-3 pb-40">
          <Beo mood="👋">Telepon selesai ({fmt(elapsed)}). Ini obrolan kita tadi:</Beo>
          <Transcript lines={lines} />
          {err && <div className="card border-bad text-sm font-bold text-bad">{err}</div>}
        </div>
        <div className="fixed inset-x-0 bottom-0 border-t-2 border-ink bg-cream pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="mx-auto max-w-md space-y-2 px-4 pt-3">
            {myWords >= MIN_WORDS ? (
              <button className="btn w-full bg-lime" onClick={wrapUp}>
                Lihat feedback 🎯
              </button>
            ) : (
              <p className="text-center text-sm font-bold">Kamu baru ngomong {myWords} kata. Minimal {MIN_WORDS} kata buat dapat feedback.</p>
            )}
            <button className="w-full text-sm font-bold underline" onClick={() => dial(sc)}>
              Telepon lagi
            </button>
          </div>
        </div>
      </Screen>
    );
  }

  const left = maxSeconds - elapsed;
  const label = status === "connecting" ? "Nyambungin…" : status === "speaking" ? "Kak Beo lagi ngomong" : muted ? "Mikrofon mati" : "Giliranmu, ngomong aja";

  return (
    <Screen title={`📞 ${sc.title}`}>
      <div className="space-y-3 pb-64">
        <Transcript lines={lines} live />
        {err && <div className="card border-bad text-sm font-bold text-bad">{err}</div>}
        <div ref={bottom} />
      </div>
      <div className="fixed inset-x-0 bottom-0 border-t-2 border-ink bg-cream pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto flex max-w-md flex-col items-center gap-3 px-4 pt-4">
          <div className={`flex size-20 items-center justify-center rounded-full border-2 border-ink text-4xl transition-transform ${status === "speaking" ? "scale-110 bg-sun" : "bg-white"} ${status === "listening" && !muted ? "animate-pulse" : ""}`}>
            🦜
          </div>
          <div className="text-center">
            <div className="font-extrabold">{label}</div>
            <div className={`text-sm font-bold ${left <= 30 ? "text-bad" : "text-ink/60"}`}>
              {status === "connecting" ? "…" : `${fmt(elapsed)} · sisa ${fmt(left)}`}
            </div>
          </div>
          <div className="flex w-full gap-3">
            <button className="btn flex-1 bg-white" onClick={toggleMute} disabled={status === "connecting"}>
              {muted ? "🎙️ Nyalakan" : "🔇 Bisukan"}
            </button>
            <button className="btn flex-1 bg-bad text-white" onClick={() => call.current?.hangUp()}>
              📵 Tutup
            </button>
          </div>
        </div>
      </div>
    </Screen>
  );
}

function Transcript({ lines, live }: { lines: Line[]; live?: boolean }) {
  if (!lines.length) return <p className="text-center text-sm font-bold text-ink/50">{live ? "Teks obrolan bakal muncul di sini." : "Belum ada obrolan."}</p>;
  return (
    <>
      {lines.map((l, i) =>
        l.role === "beo" ? (
          <div key={i} className="flex items-end gap-2">
            <span className="text-2xl">🦜</span>
            <div className="max-w-[80%] rounded-2xl rounded-bl-sm border-2 border-ink bg-white px-3.5 py-2.5 text-[15px] font-medium">{tidy(l.text)}</div>
          </div>
        ) : (
          <div key={i} className="flex justify-end">
            <div className="max-w-[80%] rounded-2xl rounded-br-sm border-2 border-ink bg-violet px-3.5 py-2.5 text-[15px] font-medium text-white">{tidy(l.text)}</div>
          </div>
        ),
      )}
    </>
  );
}
