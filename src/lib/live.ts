"use client";

import { GoogleGenAI, Modality, type LiveServerMessage, type Session } from "@google/genai";

/**
 * Klien Gemini Live untuk Mode Telepon.
 * Mikrofon → PCM 16-bit (rate asli perangkat, diresample oleh API) → WebSocket.
 * Balasan audio PCM 24 kHz diputar berurutan; kalau user menyela, antrean dibuang.
 */

export type LiveStatus = "connecting" | "listening" | "speaking" | "ended";

export type LiveEvent =
  | { type: "status"; status: LiveStatus }
  | { type: "user"; text: string; at: number }
  | { type: "beo"; text: string }
  | { type: "turn" }
  | { type: "interrupted" }
  | { type: "error"; message: string };

export interface LiveCall {
  setMuted(muted: boolean): void;
  hangUp(): void;
}

const CAPTURE_WORKLET = `
class FasehCapture extends AudioWorkletProcessor {
  constructor() { super(); this.buf = new Int16Array(2048); this.n = 0; }
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (ch) {
      for (let i = 0; i < ch.length; i++) {
        const s = Math.max(-1, Math.min(1, ch[i]));
        this.buf[this.n++] = s < 0 ? s * 0x8000 : s * 0x7fff;
        if (this.n === this.buf.length) {
          this.port.postMessage(this.buf.buffer, [this.buf.buffer]);
          this.buf = new Int16Array(2048);
          this.n = 0;
        }
      }
    }
    return true;
  }
}
registerProcessor("faseh-capture", FasehCapture);
`;

function toBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

function fromBase64Pcm(b64: string): Float32Array<ArrayBuffer> {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const pcm = new Int16Array(bytes.buffer, 0, bytes.length >> 1);
  const out = new Float32Array(pcm.length);
  for (let i = 0; i < pcm.length; i++) out[i] = pcm[i] / 0x8000;
  return out;
}

export async function startCall(opts: {
  getToken: () => Promise<{ token: string; model: string }>;
  emit: (e: LiveEvent) => void;
}): Promise<LiveCall> {
  const { emit } = opts;
  // Buat AudioContext sebelum await apa pun supaya masih dalam gesture ketukan user.
  const mic = new AudioContext();
  const speaker = new AudioContext({ sampleRate: 24000 });
  let stream: MediaStream | null = null;
  let session: Session | null = null;
  let node: AudioWorkletNode | null = null;
  let muted = false;
  let ended = false;
  let nextAt = 0;
  const playing = new Set<AudioBufferSourceNode>();

  const setStatus = (status: LiveStatus) => emit({ type: "status", status });

  function flush() {
    playing.forEach((s) => {
      s.onended = null;
      try {
        s.stop();
      } catch {}
    });
    playing.clear();
    nextAt = 0;
  }

  function play(b64: string) {
    const data = fromBase64Pcm(b64);
    if (!data.length) return;
    const buf = speaker.createBuffer(1, data.length, 24000);
    buf.copyToChannel(data, 0);
    const src = speaker.createBufferSource();
    src.buffer = buf;
    src.connect(speaker.destination);
    const at = Math.max(nextAt, speaker.currentTime + 0.04);
    src.start(at);
    nextAt = at + buf.duration;
    playing.add(src);
    setStatus("speaking");
    src.onended = () => {
      playing.delete(src);
      if (!playing.size && !ended) setStatus("listening");
    };
  }

  function cleanup() {
    if (ended) return;
    ended = true;
    flush();
    node?.port.close();
    node?.disconnect();
    stream?.getTracks().forEach((t) => t.stop());
    mic.close().catch(() => {});
    speaker.close().catch(() => {});
    try {
      session?.close();
    } catch {}
    setStatus("ended");
  }

  function onMessage(msg: LiveServerMessage) {
    const sc = msg.serverContent;
    if (msg.goAway) emit({ type: "error", message: "Waktu telepon hampir habis." });
    if (!sc) return;
    if (sc.interrupted) {
      flush();
      emit({ type: "interrupted" });
      setStatus("listening");
    }
    if (sc.inputTranscription?.text) emit({ type: "user", text: sc.inputTranscription.text, at: Date.now() });
    if (sc.outputTranscription?.text) emit({ type: "beo", text: sc.outputTranscription.text });
    for (const part of sc.modelTurn?.parts ?? []) {
      if (part.inlineData?.data) play(part.inlineData.data);
    }
    if (sc.turnComplete) emit({ type: "turn" });
  }

  try {
    setStatus("connecting");
    await Promise.all([mic.resume(), speaker.resume()]);
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
    });
    const { token, model } = await opts.getToken();

    const url = URL.createObjectURL(new Blob([CAPTURE_WORKLET], { type: "text/javascript" }));
    await mic.audioWorklet.addModule(url);
    URL.revokeObjectURL(url);

    const ai = new GoogleGenAI({ apiKey: token, httpOptions: { apiVersion: "v1beta" } });
    session = await ai.live.connect({
      model,
      config: { responseModalities: [Modality.AUDIO] },
      callbacks: {
        onmessage: onMessage,
        onerror: (e) => emit({ type: "error", message: e.message || "Sambungan bermasalah." }),
        onclose: () => cleanup(),
      },
    });
    if (ended) throw new Error("Sambungan langsung terputus.");

    const mimeType = `audio/pcm;rate=${mic.sampleRate}`;
    node = new AudioWorkletNode(mic, "faseh-capture");
    node.port.onmessage = (e: MessageEvent<ArrayBuffer>) => {
      if (!muted && !ended) session?.sendRealtimeInput({ audio: { data: toBase64(e.data), mimeType } });
    };
    mic.createMediaStreamSource(stream).connect(node);
    // Worklet tidak menulis output (senyap), tapi harus tersambung ke destination supaya selalu diproses.
    node.connect(mic.destination);

    session.sendRealtimeInput({ text: "[call connected]" });
    setStatus("listening");
  } catch (e) {
    cleanup();
    const name = e instanceof DOMException ? e.name : "";
    throw new Error(
      name === "NotAllowedError" ? "Izin mikrofon ditolak. Nyalakan dulu di pengaturan browser ya." : e instanceof Error ? e.message : "Gagal menyambung.",
    );
  }

  return {
    setMuted(m) {
      muted = m;
      if (m && !ended) session?.sendRealtimeInput({ audioStreamEnd: true });
    },
    hangUp: cleanup,
  };
}
