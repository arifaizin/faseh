"use client";

/** Link ajakan squad: /gabung?kode=XXXXXX. Kode disimpan sementara kalau penerima belum onboarding. */
const PENDING_KEY = "faseh-join";

export const cleanSquad = (v: unknown) =>
  String(v ?? "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 12);

export const inviteLink = (code: string) => `${window.location.origin}/gabung?kode=${encodeURIComponent(code)}`;

export const inviteText = (code: string) => `Yuk latihan ngomong Inggris bareng di Faseh! Gabung squad-ku (${code}) lewat link ini:`;

export function setPendingSquad(code: string) {
  try {
    localStorage.setItem(PENDING_KEY, code);
  } catch {
    /* penyimpanan diblokir: kode dari link tidak ikut, user tetap dapat kode acak */
  }
}

export function peekPendingSquad(): string | null {
  try {
    return cleanSquad(localStorage.getItem(PENDING_KEY)) || null;
  } catch {
    return null;
  }
}

export function clearPendingSquad() {
  try {
    localStorage.removeItem(PENDING_KEY);
  } catch {
    /* abaikan */
  }
}
