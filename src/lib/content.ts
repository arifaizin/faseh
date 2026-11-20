import type { ActivityKind, Level } from "./types";

export const LEVELS: { id: Level; name: string; desc: string }[] = [
  { id: "A1", name: "Baru Mulai", desc: "Masih bingung mau ngomong apa, kosakata dikit" },
  { id: "A2", name: "Bisa Dikit-Dikit", desc: "Bisa kalimat pendek, tapi sering mentok" },
  { id: "B1", name: "Lumayan Nyambung", desc: "Bisa ngobrol santai, masih mikir lama & grammar belepotan" },
  { id: "B2", name: "Udah Lancar", desc: "Ngobrol oke, pengin lebih natural & pede" },
];

export const GOALS = [
  { id: "kerja", emoji: "💼", label: "Kerja remote / karier naik" },
  { id: "kuliah", emoji: "🎓", label: "Kuliah & beasiswa luar negeri" },
  { id: "konten", emoji: "🎬", label: "Bikin konten & nambah relasi" },
  { id: "jalan", emoji: "✈️", label: "Traveling tanpa bengong" },
  { id: "pede", emoji: "😎", label: "Pede aja, capek jadi silent reader" },
];

export const AVATARS = ["🦜", "🐯", "🦊", "🐼", "🐸", "🦄", "🐙", "🐧", "🦖", "🐱"];

export const ACTIVITIES: Record<
  ActivityKind,
  { name: string; emoji: string; desc: string; xp: number; color: string; href: string; mins: string }
> = {
  ngobrol: { name: "Ngobrol Bareng Kak Beo", emoji: "💬", desc: "Roleplay situasi nyata, dikoreksi halus", xp: 30, color: "bg-violet text-white", href: "/latihan/ngobrol", mins: "5 mnt" },
  cerita: { name: "Cerita 60 Detik", emoji: "⏱️", desc: "Ngomong bebas 1 menit, langsung dapat feedback", xp: 25, color: "bg-pink", href: "/latihan/cerita", mins: "3 mnt" },
  shadowing: { name: "Shadowing", emoji: "🦜", desc: "Dengar native, tirukan persis kayak beo", xp: 20, color: "bg-lime", href: "/latihan/shadowing", mins: "4 mnt" },
  lidah: { name: "Lidah Kepleset", emoji: "👅", desc: "Bunyi yang susah buat lidah Indonesia", xp: 15, color: "bg-sun", href: "/latihan/lidah", mins: "3 mnt" },
  kuping: { name: "Kuping Native", emoji: "🎧", desc: "Latih telinga nangkep omongan native", xp: 15, color: "bg-sky", href: "/latihan/kuping", mins: "3 mnt" },
  lainnya: { name: "Aktivitas Lain", emoji: "🍿", desc: "Nonton, podcast, nyanyi — tetap dihitung", xp: 5, color: "bg-white", href: "/latihan/lainnya", mins: "bebas" },
};

export const CORE_KINDS: ActivityKind[] = ["shadowing", "cerita", "lidah", "ngobrol", "kuping"];

export interface DrillItem {
  text: string;
  id?: string;
}

const SHADOW: Record<Level, [string, string][]> = {
  A1: [
    ["Hi, my name is Dina.", "Hai, namaku Dina."],
    ["Nice to meet you.", "Senang kenalan sama kamu."],
    ["I am from Indonesia.", "Aku dari Indonesia."],
    ["I like coffee and music.", "Aku suka kopi dan musik."],
    ["Can you help me, please?", "Bisa bantu aku?"],
    ["I don't understand.", "Aku nggak ngerti."],
    ["How much is this?", "Ini harganya berapa?"],
    ["See you tomorrow.", "Sampai ketemu besok."],
  ],
  A2: [
    ["I usually wake up at six in the morning.", "Aku biasanya bangun jam enam pagi."],
    ["What do you do in your free time?", "Kamu ngapain kalau lagi senggang?"],
    ["I'm looking for a good place to eat.", "Aku lagi nyari tempat makan yang enak."],
    ["Could you say that again, please?", "Bisa diulang nggak?"],
    ["I went to Bandung with my friends last weekend.", "Minggu lalu aku ke Bandung bareng teman."],
    ["I'm not sure, let me check.", "Aku nggak yakin, bentar aku cek."],
    ["This is my first time trying this.", "Ini pertama kalinya aku nyobain."],
    ["Sorry, I'm running a little late.", "Maaf, aku agak telat."],
  ],
  B1: [
    ["To be honest, I've been pretty busy lately.", "Jujur, akhir-akhir ini aku lumayan sibuk."],
    ["I'm thinking about applying for a remote job.", "Aku kepikiran ngelamar kerja remote."],
    ["It depends on how much time we have.", "Tergantung kita punya waktu berapa lama."],
    ["Let me walk you through what I did.", "Aku jelasin ya apa yang aku kerjain."],
    ["I couldn't agree more with what you said.", "Aku setuju banget sama omonganmu."],
    ["If I were you, I would give it a try.", "Kalau aku jadi kamu, aku bakal coba."],
    ["It took me a while to get used to it.", "Butuh waktu sampai aku terbiasa."],
    ["That's not exactly what I meant.", "Maksudku bukan gitu persisnya."],
  ],
  B2: [
    ["I'd rather figure it out myself than wait for someone to fix it.", "Mending aku cari tahu sendiri daripada nunggu orang."],
    ["What struck me the most was how quickly things changed.", "Yang paling bikin aku kaget, semuanya berubah cepat banget."],
    ["Had I known about it earlier, I would have prepared differently.", "Kalau tahu dari awal, persiapanku bakal beda."],
    ["It's not so much about talent as it is about consistency.", "Ini bukan soal bakat, tapi soal konsisten."],
    ["We ended up scrapping the whole plan and starting from scratch.", "Akhirnya rencananya kami buang dan mulai dari nol."],
    ["I tend to overthink things when I'm under pressure.", "Aku gampang overthinking kalau lagi ditekan."],
    ["The thing is, nobody really told us what to expect.", "Masalahnya, nggak ada yang ngasih tahu bakal kayak gimana."],
    ["By the time we got there, the event had already wrapped up.", "Pas kami sampai, acaranya udah kelar."],
  ],
};

export function shadowItems(level: Level) {
  return SHADOW[level].map(([text, id]) => ({ text, id }));
}

export interface SoundSet {
  key: string;
  title: string;
  tip: string;
  items: string[];
}

/** Bunyi yang paling sering kepleset buat penutur bahasa Indonesia. */
export const SOUND_SETS: SoundSet[] = [
  {
    key: "th",
    title: "TH — bukan T, bukan D",
    tip: "Julurin ujung lidah dikit di antara gigi, terus tiup. \"Think\" bukan \"ting\", \"this\" bukan \"dis\".",
    items: ["think", "three", "this", "mother", "I think this is the third month."],
  },
  {
    key: "vf",
    title: "V vs F",
    tip: "V itu bergetar: gigi atas nempel bibir bawah, pita suara nyala. \"Very\" bukan \"feri\".",
    items: ["very", "van", "five", "leave", "I have five very good friends."],
  },
  {
    key: "sh",
    title: "SH vs S",
    tip: "SH: bibir agak monyong, kayak nyuruh diam \"ssshh\". \"She\" beda sama \"see\".",
    items: ["she", "shop", "fish", "wash", "She sells fish at the shop."],
  },
  {
    key: "z",
    title: "Z yang bergetar",
    tip: "Posisi sama kayak S, tapi pita suara nyala. \"Zoo\" bukan \"su\", \"is\" ujungnya z.",
    items: ["zoo", "easy", "busy", "because", "The zoo is busy on Sundays."],
  },
  {
    key: "end",
    title: "Huruf akhir jangan ditelan",
    tip: "Orang kita suka ngilangin konsonan akhir. Bunyiin t, d, k, s di ujung kata dengan jelas.",
    items: ["asked", "worked", "world", "texts", "I asked my friend and worked late."],
  },
  {
    key: "vowel",
    title: "Vokal panjang vs pendek",
    tip: "\"Ship\" pendek, \"sheep\" panjaaang. Salah panjang bisa beda arti (hati-hati \"beach\").",
    items: ["ship", "sheep", "live", "leave", "I live near the beach, please leave it clean."],
  },
];

export interface ListenItem {
  audio: string;
  q: string;
  options: string[];
  answer: number;
}

export const LISTEN: Record<Level, ListenItem[]> = {
  A1: [
    { audio: "The shop opens at nine o'clock.", q: "Tokonya buka jam berapa?", options: ["Jam 9", "Jam 5", "Jam 7"], answer: 0 },
    { audio: "I have two brothers and one sister.", q: "Dia punya berapa saudara laki-laki?", options: ["Satu", "Dua", "Tiga"], answer: 1 },
    { audio: "She is drinking tea in the kitchen.", q: "Dia lagi ngapain?", options: ["Masak di dapur", "Minum teh di dapur", "Minum kopi di kamar"], answer: 1 },
    { audio: "My birthday is in March.", q: "Ulang tahunnya bulan apa?", options: ["Mei", "Maret", "Agustus"], answer: 1 },
    { audio: "The bus stop is next to the bank.", q: "Halte busnya di mana?", options: ["Di sebelah bank", "Di depan sekolah", "Di belakang pasar"], answer: 0 },
    { audio: "I don't like spicy food.", q: "Apa yang dia nggak suka?", options: ["Makanan manis", "Makanan pedas", "Makanan asin"], answer: 1 },
  ],
  A2: [
    { audio: "I missed the train, so I took a taxi instead.", q: "Akhirnya dia naik apa?", options: ["Kereta", "Taksi", "Bus"], answer: 1 },
    { audio: "Let's meet at half past seven in front of the cinema.", q: "Janjiannya jam berapa?", options: ["07.00", "07.30", "08.30"], answer: 1 },
    { audio: "She used to live in Surabaya, but now she lives in Jakarta.", q: "Sekarang dia tinggal di mana?", options: ["Surabaya", "Jakarta", "Dua-duanya"], answer: 1 },
    { audio: "Could you turn down the music a little?", q: "Dia minta apa?", options: ["Musiknya dikecilin", "Musiknya dimatiin", "Musiknya dikencengin"], answer: 0 },
    { audio: "I'm saving money to buy a new phone.", q: "Dia nabung buat apa?", options: ["Liburan", "HP baru", "Laptop"], answer: 1 },
    { audio: "The weather was terrible, so we stayed home.", q: "Kenapa mereka di rumah aja?", options: ["Lagi sakit", "Cuacanya jelek", "Nggak punya uang"], answer: 1 },
  ],
  B1: [
    { audio: "I was going to call you, but my phone ran out of battery.", q: "Kenapa dia nggak jadi nelepon?", options: ["Lupa", "HP-nya habis baterai", "Nggak punya pulsa"], answer: 1 },
    { audio: "The meeting has been pushed back to Thursday afternoon.", q: "Apa yang terjadi sama meeting-nya?", options: ["Dibatalin", "Dimajuin", "Diundur ke Kamis sore"], answer: 2 },
    { audio: "I'd rather stay in tonight, I've had a long week.", q: "Malam ini dia mau ngapain?", options: ["Di rumah aja", "Keluar sama teman", "Lembur"], answer: 0 },
    { audio: "It turned out the restaurant was fully booked.", q: "Ternyata restorannya gimana?", options: ["Tutup", "Penuh", "Mahal banget"], answer: 1 },
    { audio: "You should have told me earlier, I could have helped.", q: "Maksud pembicara apa?", options: ["Dia nggak bisa bantu", "Dia nyesel nggak dikasih tahu dari awal", "Dia udah bantu"], answer: 1 },
    { audio: "I'm not really into horror movies, to be honest.", q: "Dia suka film horor?", options: ["Suka banget", "Nggak terlalu suka", "Belum pernah nonton"], answer: 1 },
  ],
  B2: [
    { audio: "We're a bit behind schedule, so we might need to cut a few corners.", q: "Apa rencana mereka?", options: ["Ngerjain seadanya biar cepat", "Nambah orang", "Minta perpanjangan"], answer: 0 },
    { audio: "I wouldn't go as far as calling it a failure, but it definitely fell short.", q: "Gimana penilaiannya?", options: ["Gagal total", "Belum sesuai harapan", "Sukses besar"], answer: 1 },
    { audio: "She came across as confident, even though she was nervous inside.", q: "Dia kelihatan gimana?", options: ["Gugup", "Percaya diri", "Cuek"], answer: 1 },
    { audio: "Let's put a pin in that and circle back after lunch.", q: "Maksudnya apa?", options: ["Topiknya ditunda dulu, dibahas lagi nanti", "Topiknya udah selesai", "Rapatnya bubar"], answer: 0 },
    { audio: "Not only did he miss the deadline, he also forgot to tell anyone.", q: "Dia salah apa?", options: ["Cuma telat", "Telat dan nggak ngabarin", "Lupa ngerjain"], answer: 1 },
    { audio: "I'm on the fence about accepting the offer.", q: "Dia gimana soal tawarannya?", options: ["Udah nerima", "Masih ragu", "Nolak"], answer: 1 },
  ],
};

export const TOPICS: Record<Level, string[]> = {
  A1: [
    "Introduce yourself: name, city, and what you like.",
    "Describe your family.",
    "What do you eat for breakfast?",
    "Describe your room.",
    "What do you do on Sunday?",
    "Talk about your favorite food.",
  ],
  A2: [
    "Tell me about your daily routine.",
    "Describe your best friend.",
    "What did you do last weekend?",
    "Talk about a place you want to visit.",
    "What is your favorite app and why?",
    "Describe your hometown.",
  ],
  B1: [
    "Talk about a skill you want to learn this year and why.",
    "Describe a time you felt really proud of yourself.",
    "Is working from home better than working in an office? Why?",
    "Tell me about a movie or series you would recommend.",
    "What would you do if you had a free month?",
    "Describe a problem you solved recently.",
  ],
  B2: [
    "Should social media have an age limit? Give your reasons.",
    "Describe a decision that changed the direction of your life.",
    "What makes a good leader, in your opinion?",
    "Is a university degree still worth it? Argue your view.",
    "How has AI changed the way you study or work?",
    "Talk about a belief you used to have but changed your mind about.",
  ],
};

export interface Scenario {
  id: string;
  title: string;
  emoji: string;
  role: string;
  opener: string;
  /** Dipakai mode demo (tanpa API key) sebagai pertanyaan lanjutan. */
  followUps: string[];
}

export const SCENARIOS: Record<Level, Scenario[]> = {
  A1: [
    { id: "kenalan", title: "Kenalan sama bule", emoji: "👋", role: "a friendly tourist named Sam who just arrived in Indonesia", opener: "Hi! I'm Sam. What's your name?", followUps: ["Nice to meet you! Where are you from?", "Cool! What do you like to do?", "What food should I try here?", "Thank you! How do you say 'thank you' in Indonesian?"] },
    { id: "kafe", title: "Pesan di kafe", emoji: "☕", role: "a barista at a coffee shop", opener: "Hello! Welcome. What would you like to drink?", followUps: ["Hot or iced?", "What size do you want?", "Anything to eat?", "Okay! What's your name for the order?"] },
    { id: "arah", title: "Nanya arah", emoji: "🗺️", role: "a local person on the street in London", opener: "Hi there! You look lost. Can I help you?", followUps: ["Where do you want to go?", "Do you want to walk or take a bus?", "It's about ten minutes. Is that okay?", "Where are you from, by the way?"] },
  ],
  A2: [
    { id: "weekend", title: "Cerita weekend", emoji: "🛋️", role: "a friendly coworker chatting on Monday morning", opener: "Hey! How was your weekend?", followUps: ["Sounds nice! Who did you go with?", "What was the best part?", "Do you do that often?", "Any plans for next weekend?"] },
    { id: "hotel", title: "Check-in hotel", emoji: "🏨", role: "a hotel receptionist", opener: "Good evening! Do you have a reservation?", followUps: ["How many nights will you stay?", "Would you like breakfast included?", "Do you need help with your luggage?", "Is there anything else I can do for you?"] },
    { id: "hobi", title: "Ngobrolin hobi", emoji: "🎮", role: "a new friend you met at a community event", opener: "So, what do you like to do for fun?", followUps: ["How long have you been doing that?", "Why do you enjoy it?", "Is it expensive?", "Could you teach me sometime?"] },
  ],
  B1: [
    { id: "interview", title: "Interview kerja santai", emoji: "💼", role: "a recruiter at a tech startup doing a casual first interview", opener: "Thanks for joining! To start, could you tell me a little about yourself?", followUps: ["What made you interested in this role?", "Tell me about a challenge you faced and how you handled it.", "How do you like to work with a team?", "Do you have any questions for me?"] },
    { id: "curhat", title: "Curhat ke teman", emoji: "🫂", role: "a close friend who is a good listener", opener: "Hey, you seem a bit tired today. What's going on?", followUps: ["That sounds tough. How long has it been like that?", "What do you think is the main cause?", "What would make things easier for you?", "Is there anything you're looking forward to?"] },
    { id: "komplain", title: "Komplain pesanan", emoji: "📦", role: "a customer service agent for an online shop", opener: "Hello, thanks for contacting support. How can I help you today?", followUps: ["I'm sorry about that. When did you place the order?", "Could you describe the problem in more detail?", "Would you prefer a refund or a replacement?", "Is there anything else I can help with?"] },
  ],
  B2: [
    { id: "debat", title: "Debat santai", emoji: "🔥", role: "a thoughtful friend who enjoys playing devil's advocate", opener: "Hot take: remote work makes people less creative. What do you think?", followUps: ["Interesting. But isn't spontaneous collaboration harder online?", "What evidence would change your mind?", "How would you design the ideal setup, then?", "Fair enough. What's the biggest risk of your approach?"] },
    { id: "pitch", title: "Pitch ide ke bos", emoji: "📈", role: "a busy but open-minded manager", opener: "I've got five minutes. What's the idea you wanted to pitch?", followUps: ["What problem does it actually solve?", "What would it cost us in time and people?", "How would we know it's working?", "What do you need from me to get started?"] },
    { id: "nego", title: "Nego gaji", emoji: "💰", role: "an HR manager making a job offer", opener: "We'd love to have you on the team. How do you feel about the offer we sent?", followUps: ["What number did you have in mind?", "What makes you confident you're worth that?", "Salary aside, what else matters to you?", "If we met in the middle, could you start next month?"] },
  ],
};

/** `unlimited`: tidak dihitung ke batas harian Aktivitas Lain (ngobrol beneran = latihan paling berharga). */
export const OTHER_ACTIVITIES: { id: string; emoji: string; label: string; xp: number; unlimited?: boolean }[] = [
  { id: "teman", emoji: "🗣️", label: "Ngobrol Inggris sama teman / bule", xp: 15, unlimited: true },
  { id: "film", emoji: "🍿", label: "Nonton film/series tanpa sub Indo", xp: 10 },
  { id: "kelas", emoji: "🏫", label: "Ikut kelas / les / webinar bahasa Inggris", xp: 10 },
  { id: "podcast", emoji: "🎙️", label: "Dengerin podcast / YouTube Inggris", xp: 8 },
  { id: "nulis", emoji: "✍️", label: "Nulis jurnal / caption pakai Inggris", xp: 8 },
  { id: "nyanyi", emoji: "🎤", label: "Nyanyi lagu Inggris sambil baca lirik", xp: 5 },
  { id: "baca", emoji: "📖", label: "Baca artikel / buku Inggris", xp: 5 },
];

export const MOODS = ["😎 Pede abis", "🙂 Lumayan lah", "😵‍💫 Belepotan tapi gas", "🥱 Ngantuk tapi tetap latihan"];

/**
 * Saran isi lapor harian per jenis aktivitas, supaya yang cuma latihan listening
 * tidak disodori fokus speaking (mis. "kurangi kata eee").
 */
export const REPORT_HINTS: Record<ActivityKind, { strength: string[]; focus: string[] }> = {
  ngobrol: {
    strength: ["Berani jawab tanpa mikir kelamaan", "Obrolannya nyambung sampai akhir"],
    focus: ["Jawab lebih panjang, kasih alasan", "Kurangi jeda & kata 'eee'"],
  },
  cerita: {
    strength: ["Ceritanya runtut dari awal sampai akhir", "Kosakata baru kepakai"],
    focus: ["Pakai kata penghubung: because, so, then", "Kurangi jeda & kata 'eee'"],
  },
  shadowing: {
    strength: ["Intonasi makin mirip native", "Pelafalan makin jelas"],
    focus: ["Tirukan ritme & tekanan kata, bukan cuma katanya", "Konsonan akhir jangan ditelan"],
  },
  lidah: {
    strength: ["Bunyi yang susah mulai keluar", "Pelafalan makin jelas"],
    focus: ["Bunyi TH dan V", "Konsonan akhir jangan ditelan"],
  },
  kuping: {
    strength: ["Nangkep inti tanpa lihat teks", "Kuping mulai biasa sama kecepatan native"],
    focus: ["Dengerin ulang bagian yang kelewat", "Tangkap kata kunci dulu, bukan semua kata", "Biasain dengar kata yang disambung (gonna, wanna)"],
  },
  lainnya: {
    strength: ["Inggris masuk ke kegiatan sehari-hari", "Nemu kosakata baru dari luar app"],
    focus: ["Catat 3 kata baru dari tontonan/bacaan", "Tirukan satu kalimat yang didengar pakai suara"],
  },
};

/** Saran fokus berdasarkan skill dengan skor terendah hari ini (hanya dari aktivitas yang berskor). */
export const SKILL_FOCUS = {
  pronunciation: "Ucapkan tiap kata sampai bunyi akhirnya jelas",
  fluency: "Kurangi jeda & kata 'eee'",
  grammar: "Cek tenses sebelum ngomong",
  vocab: "Pakai satu kata baru di tiap jawaban",
} as const;

export const GENERAL_HINTS = { strength: ["Konsisten latihan hari ini"], focus: ["Latihan lagi besok di jam yang sama"] };

export const CHEERS = ["Gas terus! 🔥", "Keren banget 👏", "Besok bareng ya 💪", "Auto fasih nih 🦜"];
export const REACTIONS = ["🔥", "👏", "💪", "😂"];
