"use client";

import type { SpeechResult } from "./types";

/* ---------- Text-to-speech: suara "native" dari perangkat (gratis) ---------- */

let voicesReady: Promise<SpeechSynthesisVoice[]> | null = null;

function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return Promise.resolve([]);
  if (voicesReady) return voicesReady;
  voicesReady = new Promise((resolve) => {
    const now = speechSynthesis.getVoices();
    if (now.length) return resolve(now);
    const done = () => resolve(speechSynthesis.getVoices());
    speechSynthesis.addEventListener("voiceschanged", done, { once: true });
    setTimeout(done, 1500);
  });
  return voicesReady;
}

function pickVoice(voices: SpeechSynthesisVoice[], accent: string) {
  const en = voices.filter((v) => v.lang.replace("_", "-").startsWith("en"));
  const exact = en.filter((v) => v.lang.replace("_", "-") === accent);
  const pool = exact.length ? exact : en;
  const good = /natural|neural|google|samantha|daniel|aria|jenny|libby|sonia/i;
  return pool.find((v) => good.test(v.name)) ?? pool[0] ?? null;
}

export function ttsSupported() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export async function speak(text: string, opts: { rate?: number; accent?: string } = {}): Promise<void> {
  if (!ttsSupported()) return;
  const voices = await loadVoices();
  speechSynthesis.cancel();
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    const v = pickVoice(voices, opts.accent ?? "en-US");
    if (v) u.voice = v;
    u.lang = v?.lang ?? opts.accent ?? "en-US";
    u.rate = opts.rate ?? 0.95;
    u.onend = () => resolve();
    u.onerror = () => resolve();
    speechSynthesis.speak(u);
  });
}

export function stopSpeaking() {
  if (ttsSupported()) speechSynthesis.cancel();
}

/* ---------- Speech-to-text ---------- */

export type SttEngine = "webspeech" | "whisper" | "none";

const PREFER_WHISPER = "faseh-prefer-whisper";

export function sttEngine(): SttEngine {
  if (typeof window === "undefined") return "none";
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const w = window as any;
  const hasWebSpeech = Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
  const hasRecorder = Boolean(navigator.mediaDevices && w.MediaRecorder);
  let preferWhisper = false;
  try {
    preferWhisper = localStorage.getItem(PREFER_WHISPER) === "1";
  } catch {}
  if (hasWebSpeech && !preferWhisper) return "webspeech";
  if (hasRecorder) return "whisper";
  return hasWebSpeech ? "webspeech" : "none";
}

export interface Session {
  stop: () => Promise<SpeechResult>;
  cancel: () => void;
}

export class SttError extends Error {
  constructor(
    public code: "denied" | "unavailable" | "failed",
    message: string,
  ) {
    super(message);
  }
}

/** Speech-to-text bawaan browser. Gratis, hasil real-time, paling stabil di Chrome/Edge/Android. */
function startWebSpeech(onInterim: (t: string) => void): Promise<Session> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const w = window as any;
  const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rec: any = new Ctor();
  rec.lang = "en-US";
  rec.continuous = true;
  rec.interimResults = true;
  rec.maxAlternatives = 1;

  const startedAt = Date.now();
  let finalText = "";
  let interim = "";
  const confs: number[] = [];
  let ended = false;
  let wantStop = false;
  let fatal: SttError | null = null;
  let onEnd: (() => void) | null = null;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  rec.onresult = (e: any) => {
    interim = "";
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i];
      if (r.isFinal) {
        finalText += " " + r[0].transcript;
        if (r[0].confidence > 0) confs.push(r[0].confidence);
      } else interim += r[0].transcript;
    }
    onInterim((finalText + " " + interim).trim());
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  rec.onerror = (e: any) => {
    if (e.error === "not-allowed" || e.error === "service-not-allowed") {
      fatal = new SttError("denied", "Izin mikrofon ditolak. Aktifkan dulu di pengaturan browser ya.");
    } else if (e.error === "network" || e.error === "language-not-supported") {
      // Browser punya API-nya tapi layanannya tidak jalan (mis. Chromium tanpa layanan Google).
      try {
        localStorage.setItem(PREFER_WHISPER, "1");
      } catch {}
      fatal = new SttError("unavailable", "Pengenal suara browser ini nggak jalan. Tekan mic sekali lagi, aku ganti ke mesin cadangan.");
    }
  };
  rec.onend = () => {
    // Chrome menghentikan sesi sendiri saat hening lama; sambung lagi selama user belum menekan stop.
    if (!wantStop && !fatal) {
      try {
        rec.start();
        return;
      } catch {}
    }
    ended = true;
    onEnd?.();
  };

  return new Promise((resolve, reject) => {
    rec.onstart = () =>
      resolve({
        stop: () =>
          new Promise<SpeechResult>((res, rej) => {
            wantStop = true;
            const finish = () => {
              if (fatal && !finalText.trim()) return rej(fatal);
              res({
                transcript: (finalText + " " + interim).trim(),
                confidence: confs.length ? confs.reduce((a, b) => a + b, 0) / confs.length : null,
                durationMs: Date.now() - startedAt,
              });
            };
            if (ended) return finish();
            onEnd = finish;
            try {
              rec.stop();
            } catch {
              finish();
            }
            setTimeout(() => !ended && finish(), 2500);
          }),
        cancel: () => {
          wantStop = true;
          try {
            rec.abort();
          } catch {}
        },
      });
    const prevError = rec.onerror;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    rec.onerror = (e: any) => {
      prevError(e);
      if (fatal) reject(fatal);
    };
    try {
      rec.start();
    } catch {
      reject(new SttError("failed", "Mikrofon gagal dinyalakan. Coba lagi ya."));
    }
  });
}

/* Whisper di perangkat (transformers.js): cadangan gratis untuk browser tanpa Web Speech API.
   Model ±40 MB diunduh sekali lalu disimpan di cache browser; audio tidak pernah keluar dari perangkat. */

const TRANSFORMERS_CDN = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.0.2";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let whisper: Promise<any> | null = null;

function loadWhisper() {
  if (!whisper) {
    // Diimpor saat runtime dari CDN supaya tidak ikut membengkakkan bundle.
    const importer = new Function("u", "return import(u)") as (u: string) => Promise<{
      pipeline: (task: string, model: string, opts?: object) => Promise<unknown>;
    }>;
    whisper = importer(TRANSFORMERS_CDN)
      .then((m) => m.pipeline("automatic-speech-recognition", "onnx-community/whisper-tiny.en", { dtype: "q8" }))
      .catch((e) => {
        whisper = null;
        throw e;
      });
  }
  return whisper;
}

async function startWhisper(onInterim: (t: string) => void): Promise<Session> {
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch {
    throw new SttError("denied", "Izin mikrofon ditolak. Aktifkan dulu di pengaturan browser ya.");
  }
  const recorder = new MediaRecorder(stream);
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const startedAt = Date.now();
  recorder.start();
  loadWhisper().catch(() => {});
  onInterim("");

  const release = () => stream.getTracks().forEach((t) => t.stop());

  return {
    stop: async () => {
      const durationMs = Date.now() - startedAt;
      await new Promise<void>((r) => {
        recorder.onstop = () => r();
        recorder.stop();
      });
      release();
      try {
        const buf = await new Blob(chunks, { type: recorder.mimeType }).arrayBuffer();
        const ctx = new AudioContext({ sampleRate: 16000 });
        const audio = await ctx.decodeAudioData(buf);
        const samples = audio.getChannelData(0);
        ctx.close();
        const asr = await loadWhisper();
        const out = await asr(samples);
        const text = String(out?.text ?? "").replace(/\[[^\]]*\]/g, "").trim();
        return { transcript: text, confidence: null, durationMs };
      } catch {
        throw new SttError("failed", "Suaramu gagal diproses. Cek koneksi (model diunduh sekali) lalu coba lagi.");
      }
    },
    cancel: () => {
      try {
        recorder.stop();
      } catch {}
      release();
    },
  };
}

export function startListening(onInterim: (t: string) => void): Promise<Session> {
  const engine = sttEngine();
  if (engine === "webspeech") return startWebSpeech(onInterim);
  if (engine === "whisper") return startWhisper(onInterim);
  return Promise.reject(new SttError("unavailable", "Browser ini belum mendukung input suara."));
}
