"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { FeedbackCard } from "@/components/FeedbackCard";
import { Beo, Done, Gate, Loading, Mic, Screen } from "@/components/ui";
import { chatTurn, getFeedback } from "@/lib/ai";
import { ACTIVITIES, SCENARIOS, type Scenario } from "@/lib/content";
import { confidenceScore, fluencyScore, metrics } from "@/lib/scoring";
import { speak, stopSpeaking } from "@/lib/speech";
import { useGame, type ActivityOutcome } from "@/lib/store";
import type { Feedback, Scores, SpeechResult } from "@/lib/types";
import { useRecorder } from "@/lib/useRecorder";

export default function Page() {
  return (
    <Gate>
      <Ngobrol />
    </Gate>
  );
}

const MAX_TURNS = 5;
const MIN_TURNS = 3;

interface Msg {
  role: "user" | "assistant";
  content: string;
  fix?: { better: string; note: string } | null;
}

function Ngobrol() {
  const profile = useGame((s) => s.profile);
  const addActivity = useGame((s) => s.addActivity);
  const rec = useRecorder();
  const [sc, setSc] = useState<Scenario | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [waiting, setWaiting] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [spoken, setSpoken] = useState<SpeechResult[]>([]);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ fb: Feedback; scores: Scores } | null>(null);
  const [outcome, setOutcome] = useState<ActivityOutcome | null>(null);
  const bottom = useRef<HTMLDivElement>(null);

  const userTurns = msgs.filter((m) => m.role === "user").length;
  const ended = userTurns >= MAX_TURNS && !waiting;

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs, waiting]);

  useEffect(() => () => stopSpeaking(), []);

  function begin(s: Scenario) {
    setSc(s);
    setMsgs([{ role: "assistant", content: s.opener }]);
    speak(s.opener, { accent: profile.accent });
  }

  async function send(content: string, r?: SpeechResult) {
    if (!sc || !content.trim() || waiting) return;
    const history: Msg[] = [...msgs, { role: "user", content: content.trim() }];
    setMsgs(history);
    setText("");
    if (r) setSpoken((s) => [...s, r]);
    setWaiting(true);
    setErr(null);
    try {
      const res = await chatTurn({
        level: profile.level,
        goal: profile.goal,
        scenarioId: sc.id,
        history: history.map(({ role, content }) => ({ role, content })),
        maxTurns: MAX_TURNS,
      });
      const withFix = history.map((m, i) => (i === history.length - 1 ? { ...m, fix: res.fix } : m));
      setMsgs([...withFix, { role: "assistant", content: res.reply }]);
      speak(res.reply, { accent: profile.accent });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Koneksi putus.");
      setMsgs(msgs);
      setText(content);
    } finally {
      setWaiting(false);
    }
  }

  async function onStop() {
    const r = await rec.stop();
    if (r) send(r.transcript, r);
  }

  async function wrapUp() {
    if (!sc) return;
    stopSpeaking();
    setBusy(true);
    setErr(null);
    try {
      const mine = msgs.filter((m) => m.role === "user").map((m) => m.content);
      const focusAreas = useGame.getState().logs.map((l) => l.focus).filter((f): f is string => Boolean(f)).slice(0, 3);
      const fb = await getFeedback({ level: profile.level, goal: profile.goal, topic: `Role-play with ${sc.role}. It opened with: "${sc.opener}"`, transcript: mine.join("\n"), focusAreas });
      const scores: Scores = { grammar: fb.grammar, vocab: fb.vocab };
      if (spoken.length) {
        const all: SpeechResult = {
          transcript: spoken.map((s) => s.transcript).join(" "),
          durationMs: spoken.reduce((a, s) => a + s.durationMs, 0),
          confidence: null,
        };
        scores.fluency = fluencyScore(metrics(all));
        const confs = spoken.map((s) => s.confidence).filter((c): c is number => c !== null);
        const p = confidenceScore(confs.length ? confs.reduce((a, b) => a + b, 0) / confs.length : null);
        if (p) scores.pronunciation = p;
      }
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
        title: `Ngobrol: ${sc.title}`,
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
      <Screen title="Ngobrol 💬">
        <Done outcome={outcome} againHref="/latihan" />
      </Screen>
    );
  }

  if (!sc) {
    return (
      <Screen title="Ngobrol Bareng Kak Beo 💬" back="/latihan">
        <div className="space-y-3">
          <Beo>Aku bakal jadi lawan bicaramu. Jawab pakai suara, {MAX_TURNS} giliran aja. Salah? Santai, nanti aku benerin pelan-pelan.</Beo>
          <Link href="/latihan/telepon" className="card flex w-full items-center gap-3 bg-sun text-left">
            <span className="text-3xl">📞</span>
            <span className="min-w-0 flex-1">
              <span className="block text-lg leading-tight font-extrabold">Mode Telepon</span>
              <span className="block text-sm opacity-80">Ngobrol langsung tanpa pencet tombol, boleh saling nyela</span>
            </span>
            <span className="rounded-full border border-ink bg-white px-2 py-0.5 text-xs font-bold">BETA</span>
          </Link>
          <p className="pt-1 text-sm font-bold text-ink/60">…atau chat suara gantian:</p>
          {SCENARIOS[profile.level].map((s) => (
            <button key={s.id} className="card flex w-full items-center gap-3 text-left" onClick={() => begin(s)}>
              <span className="text-3xl">{s.emoji}</span>
              <span className="text-lg font-extrabold">{s.title}</span>
            </button>
          ))}
        </div>
      </Screen>
    );
  }

  if (result || busy) {
    return (
      <Screen title={`${sc.emoji} ${sc.title}`}>
        <div className="space-y-4">
          {busy && <Loading text="Kak Beo lagi ngerangkum obrolan kalian…" />}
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

  return (
    <Screen title={`${sc.emoji} ${sc.title}`} back="/latihan">
      <div className="mb-3 flex items-center justify-between text-sm font-bold">
        <span>
          Giliran {Math.min(userTurns + 1, MAX_TURNS)}/{MAX_TURNS}
        </span>
        {userTurns >= MIN_TURNS && !ended && (
          <button className="underline" onClick={wrapUp}>
            Udahan & lihat feedback
          </button>
        )}
      </div>
      <div className="space-y-3 pb-56">
        {msgs.map((m, i) =>
          m.role === "assistant" ? (
            <div key={i} className="flex items-end gap-2">
              <span className="text-2xl">🦜</span>
              <button onClick={() => speak(m.content, { accent: profile.accent })} className="max-w-[80%] rounded-2xl rounded-bl-sm border-2 border-ink bg-white px-3.5 py-2.5 text-left text-[15px] font-medium">
                {m.content} <span className="opacity-50">🔊</span>
              </button>
            </div>
          ) : (
            <div key={i} className="flex flex-col items-end gap-1">
              <div className="max-w-[80%] rounded-2xl rounded-br-sm border-2 border-ink bg-violet px-3.5 py-2.5 text-[15px] font-medium text-white">{m.content}</div>
              {m.fix && (
                <div className="max-w-[85%] rounded-xl border-2 border-ink bg-sun px-3 py-1.5 text-sm">
                  <b>Lebih natural:</b> {m.fix.better}
                  {m.fix.note && <div className="text-xs text-ink/70">{m.fix.note}</div>}
                </div>
              )}
            </div>
          ),
        )}
        {waiting && <div className="pl-9 text-sm font-bold text-ink/50">Kak Beo lagi ngetik…</div>}
        {err && <div className="card border-bad text-sm font-bold text-bad">{err}</div>}
        <div ref={bottom} />
      </div>

      <div className="fixed inset-x-0 bottom-0 border-t-2 border-ink bg-cream pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto max-w-md space-y-3 px-4 pt-3">
          {ended ? (
            <button className="btn w-full bg-lime" onClick={wrapUp}>
              Lihat feedback 🎯
            </button>
          ) : (
            <>
              <Mic rec={rec} onStart={rec.start} onStop={onStop} label="Ketuk, lalu jawab" />
              <form
                className="flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  send(text);
                }}
              >
                <input value={text} onChange={(e) => setText(e.target.value)} placeholder="…atau ketik jawabanmu" className="min-w-0 flex-1 rounded-full border-2 border-ink bg-white px-4 py-2 text-sm outline-none" />
                <button disabled={!text.trim() || waiting} className="rounded-full border-2 border-ink bg-ink px-4 text-sm font-bold text-white disabled:opacity-40">
                  Kirim
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </Screen>
  );
}
