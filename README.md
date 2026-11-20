# Faseh 🦜

PWA latihan speaking bahasa Inggris untuk orang Indonesia: ngomong tiap hari 10 menit, lapor harian ke squad, sampai fasih. Terinspirasi alur Stimuler (tes suara → latihan → feedback → latihan ulang), dibuat lebih fun dan berbasis kebiasaan.

## Menjalankan

```bash
npm install
npm run dev
```

Buka `http://localhost:3000` di Chrome (desktop atau Android) dan izinkan mikrofon. Tanpa konfigurasi apa pun, Faseh jalan dalam **mode demo** (feedback berbasis aturan) dan **mode lokal** (progres di perangkat, squad berisi bot).

## Menyalakan AI tutor

Salin `.env.example` ke `.env.local`, lalu isi `AI_API_KEY` dan `AI_MODEL`. Lapisan AI memakai format OpenAI-compatible (`src/lib/server/llm.ts`), jadi penyedia bisa ditukar hanya dengan mengganti `AI_BASE_URL`: Groq (ada tier gratis), Gemini, OpenRouter, OpenAI, atau Ollama lokal. Kalau panggilan AI gagal, endpoint otomatis jatuh ke mode demo.

## Menyalakan Mode Telepon (percakapan suara realtime)

Mode Telepon memakai **Gemini Live API**: user dan Kak Beo ngobrol langsung lewat audio, tanpa tombol, dan bisa saling menyela. Isi `GEMINI_API_KEY` di `.env.local`, lalu buka Ngobrol → Mode Telepon.

- Kalau Supabase aktif, Mode Telepon **wajib login** dan tiap akun dapat `LIVE_DAILY_CALLS` panggilan per hari (default 3, tanggal WIB). Kuota dicatat di tabel `live_usage` lewat fungsi `claim_live_call`, jadi biaya maksimal per user per hari = jatah × `LIVE_MAX_SECONDS`.
- `POST /api/ai/live-token` membuat token ephemeral sekali pakai. Token ini terkunci ke model, instruksi sistem skenario, dan batas waktu (`LIVE_MAX_SECONDS`, default 300). API key asli tidak pernah sampai ke browser.
- Browser tersambung langsung ke Gemini lewat WebSocket (`src/lib/live.ts`): mikrofon dikirim sebagai PCM 16-bit, balasan PCM 24 kHz diputar berurutan, dan antrean dibuang saat user menyela.
- Transkrip dua arah dari Gemini dipakai untuk feedback lewat `/api/ai/feedback` yang sama. Kelancaran dihitung dari perkiraan durasi bicara. XP dicatat sebagai aktivitas Ngobrol.
- Pakai earphone. Peredam gema browser tidak selalu menangkap audio Web Audio, jadi tanpa earphone suara Kak Beo bisa terdengar seperti selaan.

## Menyalakan cloud (login, sinkron, squad beneran)

1. Buat proyek Supabase, lalu jalankan migrasi: `npx supabase link` dan `npx supabase db push --remote` (isinya di `supabase/migrations/`).
2. Aktifkan login Email (magic link).
3. Isi `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY` di `.env.local`.

Cara data disimpan:
- Progres dikirim ke cloud otomatis 2 detik setelah berubah (`src/components/CloudSync.tsx`). Saat app dibuka, progres cloud yang lebih maju menimpa progres di perangkat.
- **Keluar** menyimpan progres ke akun, lalu menghapusnya dari perangkat.
- Tiap pengguna baru mendapat kode squad acak. Laporan, reaksi, dan semangat hanya terlihat oleh anggota squad yang sama (RLS).

## Aktivitas dan poin

| Aktivitas | XP | Yang dilatih |
| --- | --- | --- |
| Ngobrol Bareng Kak Beo | 30 | Roleplay 5 giliran, koreksi halus per jawaban |
| Cerita 60 Detik | 25 | Bicara bebas, feedback, ronde ulang (+10 XP) |
| Shadowing | 20 | Dengar suara native, tirukan, cek per kata |
| Lidah Kepleset | 15 | Bunyi sulit untuk lidah Indonesia (TH, V, SH, Z, konsonan akhir) |
| Kuping Native | 15 | Listening tanpa teks |
| Aktivitas Lain | 5–15 | Nonton, podcast, ngobrol di luar app (maks. 3/hari) |

Materi punya empat level (A1–B2), ditentukan saat onboarding dan naik otomatis ketika 8 latihan berskor terakhir rata-ratanya ≥ 4,2.

## Gamifikasi (Octalysis)

| Core Drive | Di Faseh |
| --- | --- |
| 1 Epic Meaning | Janji di onboarding, tujuan pribadi diingatkan Kak Beo |
| 2 Accomplishment | XP, pangkat (Malu-Malu → Sepuh Faseh), target harian, lencana |
| 3 Creativity & Feedback | Bicara bebas, pilih topik/skenario, bonus menerapkan feedback |
| 4 Ownership | Koleksi frasa, koin, avatar |
| 5 Social Influence | Lapor harian ke feed squad, reaksi, semangat, papan mingguan |
| 6 Scarcity | Misi Kilat: satu aktivitas XP dobel sampai tengah malam |
| 7 Unpredictability | Kotak Kejutan setelah lapor harian |
| 8 Loss Avoidance | Streak padam kalau tidak lapor, Pelindung Streak |

Streak bertambah saat **lapor harian dikirim**, bukan saat latihan selesai. Laporannya terisi otomatis; user hanya memilih chip.

## Cara penilaian (hybrid hemat)

- **Speech-to-text**: Web Speech API browser (gratis). Cadangan: Whisper di perangkat lewat transformers.js untuk browser tanpa Web Speech.
- **Pelafalan**: kecocokan kata target dengan hasil speech-to-text (shadowing/drill) atau tingkat keyakinan mesin (bicara bebas). Ini proksi, bukan analisis per fonem.
- **Kelancaran**: kata per menit dan kata pengisi.
- **Grammar & kosakata**: LLM (atau aturan sederhana di mode demo).
- **Suara native**: text-to-speech perangkat; kualitasnya tergantung HP.

## Belum ada di MVP

Pembayaran, notifikasi pengingat (web push), share ke WhatsApp, XP yang divalidasi server, audio native hasil rekaman/TTS berkualitas, penilaian per fonem.
