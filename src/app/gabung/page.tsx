"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Beo, Gate, Loading, Screen } from "@/components/ui";
import { cloudEnabled, currentUserId, pushState } from "@/lib/cloud";
import { cleanSquad, setPendingSquad } from "@/lib/invite";
import { useGame } from "@/lib/store";

/** Tujuan link ajakan: /gabung?kode=XXXXXX */
export default function Page() {
  return (
    <Gate open>
      <Gabung />
    </Gate>
  );
}

function Gabung() {
  const router = useRouter();
  const onboarded = useGame((s) => s.onboarded);
  const current = useGame((s) => s.profile.squad);
  const updateProfile = useGame((s) => s.updateProfile);
  // Gate merender halaman ini hanya di klien, jadi URL bisa dibaca langsung saat render pertama.
  const [code] = useState(() => cleanSquad(new URLSearchParams(window.location.search).get("kode")) || null);
  const [uid, setUid] = useState<string | null | undefined>(undefined);
  const [state, setState] = useState<"ask" | "saving" | "done">("ask");

  useEffect(() => {
    if (!code) {
      router.replace(onboarded ? "/squad" : "/mulai");
      return;
    }
    if (!onboarded) {
      // Belum punya profil di HP ini: simpan kodenya, onboarding akan memakainya.
      setPendingSquad(code);
      router.replace("/mulai");
      return;
    }
    currentUserId().then(setUid);
    // Hanya saat halaman dibuka; perubahan onboarded setelahnya tidak perlu diproses ulang.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function join() {
    if (!code) return;
    setState("saving");
    updateProfile({ squad: code });
    // Simpan langsung (bukan menunggu CloudSync) supaya feed squad baru langsung terbuka.
    if (uid) await pushState().catch(() => {});
    setState("done");
    if (uid) router.replace("/squad");
  }

  if (!code || uid === undefined) {
    return (
      <Screen>
        <Loading text="Ngecek undangan…" />
      </Screen>
    );
  }

  if (code === current && state !== "done") {
    return (
      <Screen title="Gabung squad 👥">
        <div className="space-y-4">
          <Beo>
            Kamu udah di squad <b>{code}</b>, kok. Gas lapor harian bareng!
          </Beo>
          <Link href="/squad" className="btn block w-full bg-lime text-center">
            Lihat squad
          </Link>
        </div>
      </Screen>
    );
  }

  if (state === "done") {
    return (
      <Screen title="Gabung squad 👥">
        <div className="space-y-4">
          <Beo mood="🥳">
            Kamu sekarang di squad <b>{code}</b>!
          </Beo>
          {cloudEnabled && !uid && (
            <div className="card space-y-2 text-sm">
              <p>Login dulu biar bisa lihat laporan teman-teman squad dan laporanmu kelihatan sama mereka.</p>
              <Link href="/profil" className="btn block w-full bg-lime text-center">
                Login di Profil
              </Link>
            </div>
          )}
          <Link href="/" className="btn block w-full bg-white text-center">
            Mulai latihan
          </Link>
        </div>
      </Screen>
    );
  }

  return (
    <Screen title="Gabung squad 👥">
      <div className="space-y-4">
        <Beo>
          Kamu diajak gabung squad <b>{code}</b>. Di squad, kalian saling lihat lapor harian, kasih reaksi, dan saling semangatin.
        </Beo>
        <div className="card space-y-1 text-sm">
          <div>
            Squad sekarang: <b>{current}</b>
          </div>
          <div>
            Pindah ke: <b>{code}</b>
          </div>
          <p className="pt-1 text-ink/70">Laporan yang udah terkirim tetap di squad lama. Mulai sekarang laporanmu masuk ke squad baru.</p>
        </div>
        <button className="btn w-full bg-lime" onClick={join} disabled={state === "saving"}>
          {state === "saving" ? "Masuk squad…" : `Gabung squad ${code} 🔥`}
        </button>
        <Link href="/" className="block text-center text-sm font-bold underline">
          Nggak jadi
        </Link>
      </div>
    </Screen>
  );
}
