"use client";

import { useEffect } from "react";
import { pushState, supabase, syncAfterLogin } from "@/lib/cloud";
import { useGame } from "@/lib/store";

/**
 * Sinkron progres ke cloud di semua halaman.
 * - Saat app dibuka dalam keadaan login (atau baru login): ambil progres dari cloud dulu
 *   kalau lebih maju, supaya HP lain yang basi tidak menimpa progres terbaru.
 * - Setelah itu, setiap perubahan progres (latihan selesai, lapor, beli pelindung, ganti profil)
 *   dikirim ke cloud 2 detik kemudian.
 */
export function CloudSync() {
  useEffect(() => {
    const sb = supabase;
    if (!sb) return;
    let ready = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const { data } = sb.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || !session) {
        ready = false;
        clearTimeout(timer);
        return;
      }
      if (event === "INITIAL_SESSION" || event === "SIGNED_IN") {
        // Jangan panggil Supabase langsung di dalam callback auth (bisa macet); tunda satu tick.
        setTimeout(() => {
          syncAfterLogin()
            .catch(() => {})
            .finally(() => {
              ready = true;
            });
        }, 0);
      }
    });

    const unsub = useGame.subscribe(() => {
      if (!ready || !useGame.getState().onboarded) return;
      clearTimeout(timer);
      timer = setTimeout(() => pushState().catch(() => {}), 2000);
    });

    return () => {
      data.subscription.unsubscribe();
      unsub();
      clearTimeout(timer);
    };
  }, []);

  return null;
}
