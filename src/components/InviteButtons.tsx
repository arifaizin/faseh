"use client";

import { useState } from "react";
import { inviteLink, inviteText } from "@/lib/invite";

/** Tombol "Salin link" (selalu ada) + "Bagikan" (kalau HP mendukung menu share bawaan). */
export function InviteButtons({ code, compact }: { code: string; compact?: boolean }) {
  const [copied, setCopied] = useState(false);
  // Komponen ini hanya dirender di klien (di dalam Gate), jadi navigator aman dibaca langsung.
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  async function copy() {
    const link = inviteLink(code);
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      // Clipboard API diblokir (mis. bukan HTTPS): pakai cara lama.
      const t = document.createElement("textarea");
      t.value = link;
      document.body.appendChild(t);
      t.select();
      document.execCommand("copy");
      t.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function share() {
    try {
      await navigator.share({ title: "Gabung squad Faseh", text: inviteText(code), url: inviteLink(code) });
    } catch {
      /* dibatalkan user */
    }
  }

  const size = compact ? "min-h-9 py-1 text-xs" : "min-h-10 py-1.5 text-sm";
  return (
    <div className="flex gap-2">
      <button type="button" className={`btn flex-1 bg-white px-3 ${size}`} onClick={copy}>
        {copied ? "Link tersalin ✓" : "🔗 Salin link"}
      </button>
      {canShare && (
        <button type="button" className={`btn flex-1 bg-violet px-3 text-white ${size}`} onClick={share}>
          📤 Bagikan
        </button>
      )}
    </div>
  );
}
