import thumbBusinessInterview from "../assets/images/video_thumb_business_interview_1796741603921.jpg";
import thumbBusinessMultitask from "../assets/images/video_thumb_business_multitask_1796741604305.jpg";
import thumbBizNegotiation from "../assets/images/video_thumb_biz_negotiation_1796747471509.jpg";
import thumbBizKeynote from "../assets/images/video_thumb_biz_keynote_1796747471126.jpg";
import thumbMediaPodcast from "../assets/images/video_thumb_media_podcast_1796741603751.jpg";
import thumbMediaCinema from "../assets/images/video_thumb_media_cinema_1796741604992.jpg";
import thumbMediaNewsroom from "../assets/images/video_thumb_media_newsroom_1796747470363.jpg";
import thumbMediaDocumentary from "../assets/images/video_thumb_media_documentary_1796747471663.jpg";
import thumbSocialCafe from "../assets/images/video_thumb_social_cafe_1796741605914.jpg";
import thumbSocialTravel from "../assets/images/video_thumb_social_travel_1796741606743.jpg";
import thumbSocialDinner from "../assets/images/video_thumb_social_dinner_1796747469946.jpg";
import thumbSocialGallery from "../assets/images/video_thumb_social_gallery_1796747473144.jpg";
import type { LanguageItem } from "../types";
import {
  JAPANESE_VIDEO_LESSONS,
  STARTER_VIDEO_LESSONS_BY_LANG,
} from "./localizedVideoLessons";

import { buildKidsVideoLessonsForLanguage } from "./kidsVideoLessons";

export type VideoCategory = "Business" | "Media" | "Social";
export type VideoLevel = "For Kids" | "Beginner" | "Intermediate" | "Advanced";

export type VideoSceneVariant =
  | "office-pitch"
  | "desk-email"
  | "podcast-mic"
  | "film-review"
  | "street-chat"
  | "lounge-chat"
  | "kids-greetings"
  | "kids-colors"
  | "kids-animals"
  | "kids-family";

export interface VideoLessonCaption {
  startSec: number;
  endSec: number;
  speaker: string;
  text: string;
  translationId: string;
}

export interface VideoLessonPhrase {
  phrase: string;
  meaningId: string;
}

export interface VideoLessonItem {
  id: string;
  title: string;
  category: VideoCategory;
  subCategory: string;
  level: VideoLevel;
  levelBadgeNumber: number;
  duration: string;
  durationSeconds: number;
  thumbnailSrc?: string;
  sceneVariant?: VideoSceneVariant;
  summaryId: string;
  speechLang: string;
  youtubeSearchQuery: string;
  isRecommended?: boolean;
  isTrialFree?: boolean;
  isFallbackLanguage?: boolean;
  keyPhrases: VideoLessonPhrase[];
  captions: VideoLessonCaption[];
}

export const VIDEO_CATEGORIES: VideoCategory[] = ["Business", "Media", "Social"];

export const VIDEO_LEVELS: VideoLevel[] = [
  "For Kids",
  "Beginner",
  "Intermediate",
  "Advanced",
];

export const VIDEO_CATEGORY_META: Record<
  VideoCategory,
  { label: string; subtitleId: string }
> = {
  Business: {
    label: "Business",
    subtitleId: "Wawancara kerja, presentasi rapat, negosiasi, & kepemimpinan.",
  },
  Media: {
    label: "Media",
    subtitleId: "Talk show santai, podcast, berita langsung, & dokumenter.",
  },
  Social: {
    label: "Social",
    subtitleId: "Obrolan kafe, perjalanan, jamuan makan, & diskusi budaya.",
  },
};

export const VIDEO_LESSONS_CATALOG: VideoLessonItem[] = [
  // ================= BUSINESS (6 videos: 2 Beginner, 2 Intermediate, 2 Advanced) =================
  {
    id: "biz-polite-meeting-intro",
    title: "Opening a Team Meeting Smoothly",
    category: "Business",
    subCategory: "Business: Meetings",
    level: "Beginner",
    levelBadgeNumber: 1,
    duration: "00:52",
    durationSeconds: 20,
    sceneVariant: "office-pitch",
    summaryId:
      "Kalimat pembuka rapat singkat dan sopan untuk pemula saat memimpin diskusi kerja.",
    speechLang: "en-US",
    youtubeSearchQuery: "Beginner business English opening a meeting",
    keyPhrases: [
      {
        phrase: "Thank you everyone for joining on time.",
        meaningId: "Terima kasih semuanya sudah bergabung tepat waktu.",
      },
      {
        phrase: "Today's agenda has two quick updates.",
        meaningId: "Agenda hari ini memiliki dua pembaruan singkat.",
      },
    ],
    captions: [
      {
        startSec: 0,
        endSec: 5,
        speaker: "Host",
        text: "Good morning, everyone. Thank you for joining on time today.",
        translationId: "Selamat pagi semuanya. Terima kasih sudah bergabung tepat waktu hari ini.",
      },
      {
        startSec: 5,
        endSec: 10,
        speaker: "Host",
        text: "Today's agenda has two quick updates on our launch schedule.",
        translationId: "Agenda hari ini punya dua pembaruan singkat tentang jadwal peluncuran.",
      },
      {
        startSec: 10,
        endSec: 15,
        speaker: "Host",
        text: "Let's start with progress from the design team.",
        translationId: "Mari kita mulai dengan perkembangan dari tim desain.",
      },
      {
        startSec: 15,
        endSec: 20,
        speaker: "Host",
        text: "Feel free to share questions in the chat anytime.",
        translationId: "Silakan sampaikan pertanyaan di kolom chat kapan saja.",
      },
    ],
  },
  {
    id: "biz-email-followup",
    title: "Polite Follow-Up With Clients",
    category: "Business",
    subCategory: "Business: Client Communication",
    level: "Beginner",
    levelBadgeNumber: 2,
    duration: "00:45",
    durationSeconds: 20,
    sceneVariant: "desk-email",
    summaryId:
      "Ungkapan ramah dan profesional saat menanyakan kabar proposal atau jadwal meeting ke klien.",
    speechLang: "en-US",
    youtubeSearchQuery: "Polite client follow up English business phrases",
    keyPhrases: [
      {
        phrase: "I am just checking in on our proposal.",
        meaningId: "Saya hanya ingin menanyakan perkembangan proposal kami.",
      },
      {
        phrase: "Please let me know what time works best.",
        meaningId: "Silakan beri tahu waktu yang paling cocok untuk Anda.",
      },
    ],
    captions: [
      {
        startSec: 0,
        endSec: 5,
        speaker: "Staff",
        text: "Hi Clara, I am just checking in on the proposal I sent Monday.",
        translationId: "Hai Clara, saya ingin menanyakan kabar proposal yang saya kirim Senin.",
      },
      {
        startSec: 5,
        endSec: 10,
        speaker: "Client",
        text: "Thanks for reaching out! Our team reviewed the budget this morning.",
        translationId: "Terima kasih sudah menghubungi! Tim kami baru meninjau anggarannya pagi ini.",
      },
      {
        startSec: 10,
        endSec: 15,
        speaker: "Staff",
        text: "Wonderful. Would you like a short call tomorrow afternoon?",
        translationId: "Bagus sekali. Apakah Anda bersedia panggilan singkat besok siang?",
      },
      {
        startSec: 15,
        endSec: 20,
        speaker: "Client",
        text: "Sure, please send a calendar invite for two o'clock.",
        translationId: "Tentu, silakan kirim undangan kalender untuk pukul dua.",
      },
    ],
  },
  {
    id: "biz-rejected-interview",
    title: "Turning Rejection Into Confidence",
    category: "Business",
    subCategory: "Business: Interviews & Career",
    level: "Intermediate",
    levelBadgeNumber: 3,
    duration: "00:59",
    durationSeconds: 24,
    thumbnailSrc: thumbBusinessInterview,
    summaryId:
      "Pelajari cara menjawab pertanyaan sulit dalam wawancara kerja dengan tenang dan tetap percaya diri.",
    speechLang: "en-US",
    youtubeSearchQuery: "English job interview confidence tips",
    isRecommended: true,
    isTrialFree: true,
    keyPhrases: [
      {
        phrase: "I learned a valuable lesson from that experience.",
        meaningId: "Saya mendapat pelajaran berharga dari pengalaman itu.",
      },
      {
        phrase: "I am ready to contribute from day one.",
        meaningId: "Saya siap berkontribusi sejak hari pertama.",
      },
    ],
    captions: [
      {
        startSec: 0,
        endSec: 6,
        speaker: "Interviewer",
        text: "Tell me about a time you faced rejection and how you responded.",
        translationId: "Ceritakan saat Anda menghadapi penolakan dan bagaimana sikap Anda.",
      },
      {
        startSec: 6,
        endSec: 12,
        speaker: "Candidate",
        text: "Earlier in my career, I was turned down for a role I really wanted.",
        translationId: "Di awal karier saya, saya pernah ditolak untuk posisi yang sangat saya inginkan.",
      },
      {
        startSec: 12,
        endSec: 18,
        speaker: "Candidate",
        text: "Instead of giving up, I asked for clear feedback and improved my portfolio.",
        translationId: "Alih-alih menyerah, saya meminta masukan yang jelas dan memperbaiki portofolio saya.",
      },
      {
        startSec: 18,
        endSec: 24,
        speaker: "Candidate",
        text: "That experience taught me resilience, and I am ready to contribute from day one.",
        translationId: "Pengalaman itu melatih ketangguhan saya, dan saya siap berkontribusi sejak hari pertama.",
      },
    ],
  },
  {
    id: "biz-multitasking-effective",
    title: "Is Multitasking Really Effective?",
    category: "Business",
    subCategory: "Business: Productivity & Career",
    level: "Intermediate",
    levelBadgeNumber: 4,
    duration: "00:40",
    durationSeconds: 20,
    thumbnailSrc: thumbBusinessMultitask,
    summaryId:
      "Ungkapan praktis untuk membahas fokus kerja, tenggat waktu, dan prioritas tim di kantor.",
    speechLang: "en-US",
    youtubeSearchQuery: "Is multitasking effective business English",
    isRecommended: true,
    keyPhrases: [
      {
        phrase: "Let's prioritize the most urgent task first.",
        meaningId: "Mari kita prioritaskan tugas yang paling mendesak dulu.",
      },
      {
        phrase: "Deep focus saves more time than switching tasks.",
        meaningId: "Fokus penuh lebih menghemat waktu daripada berpindah-pindah tugas.",
      },
    ],
    captions: [
      {
        startSec: 0,
        endSec: 5,
        speaker: "Presenter",
        text: "Many people feel proud when they juggle three tasks at the same time.",
        translationId: "Banyak orang merasa bangga saat mengerjakan tiga tugas sekaligus.",
      },
      {
        startSec: 5,
        endSec: 10,
        speaker: "Presenter",
        text: "However, constant task switching actually slows down your brain.",
        translationId: "Namun, terus-menerus berpindah tugas justru memperlambat fokus otak.",
      },
      {
        startSec: 10,
        endSec: 15,
        speaker: "Presenter",
        text: "Let's prioritize the most urgent task first and finish it cleanly.",
        translationId: "Mari prioritaskan tugas paling mendesak dulu dan selesaikan dengan rapi.",
      },
      {
        startSec: 15,
        endSec: 20,
        speaker: "Presenter",
        text: "Deep focus saves more time and reduces silly mistakes at work.",
        translationId: "Fokus penuh lebih menghemat waktu dan mengurangi kesalahan kecil di kantor.",
      },
    ],
  },
  {
    id: "biz-executive-negotiation",
    title: "Navigating High-Stakes Deal Terms",
    category: "Business",
    subCategory: "Business: Executive Negotiation",
    level: "Advanced",
    levelBadgeNumber: 5,
    duration: "01:18",
    durationSeconds: 24,
    thumbnailSrc: thumbBizNegotiation,
    summaryId:
      "Strategi bahasa diplomatis tingkat lanjut untuk menawar kontrak, menjaga win-win, dan menutup kesepakatan.",
    speechLang: "en-US",
    youtubeSearchQuery: "Advanced business English contract negotiation phrases",
    isRecommended: true,
    keyPhrases: [
      {
        phrase: "Where do we have room to meet halfway on the timeline?",
        meaningId: "Di bagian mana kita bisa berkompromi soal jadwal pengerjaan?",
      },
      {
        phrase: "Let's structure the milestone incentives transparently.",
        meaningId: "Mari susun insentif pencapaian proyek secara transparan.",
      },
    ],
    captions: [
      {
        startSec: 0,
        endSec: 6,
        speaker: "Director",
        text: "We value the long-term partnership, yet the proposed retainer exceeds our Q3 ceiling.",
        translationId: "Kami menghargai kemitraan jangka panjang ini, namun biaya kontraknya melampaui batas Q3 kami.",
      },
      {
        startSec: 6,
        endSec: 12,
        speaker: "Partner",
        text: "That makes sense. Where do we have room to meet halfway on deliverables and timeline?",
        translationId: "Masuk akal. Di bagian mana kita bisa berkompromi soal hasil kerja dan jadwalnya?",
      },
      {
        startSec: 12,
        endSec: 18,
        speaker: "Director",
        text: "If we phase the rollout across two quarters, we can lock in the full enterprise tier.",
        translationId: "Jika peluncurannya dibagi ke dua kuartal, kami bisa menyetujui paket enterprise penuh.",
      },
      {
        startSec: 18,
        endSec: 24,
        speaker: "Partner",
        text: "Agreed. Let's structure the milestone incentives transparently before signing.",
        translationId: "Sepakat. Mari susun insentif pencapaian secara transparan sebelum penandatanganan.",
      },
    ],
  },
  {
    id: "biz-keynote-storytelling",
    title: "Delivering a Persuasive Tech Keynote",
    category: "Business",
    subCategory: "Business: Public Speaking",
    level: "Advanced",
    levelBadgeNumber: 6,
    duration: "01:25",
    durationSeconds: 24,
    thumbnailSrc: thumbBizKeynote,
    summaryId:
      "Teknik retorika panggung dan transisi data yang memukau untuk presentasi tingkat eksekutif.",
    speechLang: "en-US",
    youtubeSearchQuery: "Advanced English keynote presentation storytelling",
    keyPhrases: [
      {
        phrase: "The data underscores a pivotal shift in user behavior.",
        meaningId: "Data ini menegaskan perubahan penting dalam perilaku pengguna.",
      },
      {
        phrase: "Our mission hinges on turning complexity into clarity.",
        meaningId: "Misi kami bertumpu pada mengubah kerumitan menjadi kejelasan.",
      },
    ],
    captions: [
      {
        startSec: 0,
        endSec: 6,
        speaker: "Founder",
        text: "Three years ago, small teams spent nearly half their week reconciling fragmented tools.",
        translationId: "Tiga tahun lalu, tim kecil menghabiskan hampir separuh minggunya menyinkronkan alat yang terpisah.",
      },
      {
        startSec: 6,
        endSec: 12,
        speaker: "Founder",
        text: "Looking closely at the chart, the data underscores a pivotal shift in workflow speed.",
        translationId: "Jika melihat grafik lebih dekat, data ini menegaskan lonjakan penting pada kecepatan kerja.",
      },
      {
        startSec: 12,
        endSec: 18,
        speaker: "Founder",
        text: "Rather than adding more features, our mission hinges on turning complexity into clarity.",
        translationId: "Alih-alih menambah banyak fitur, misi kami bertumpu pada mengubah kerumitan menjadi kejelasan.",
      },
      {
        startSec: 18,
        endSec: 24,
        speaker: "Founder",
        text: "When every decision becomes effortless, teams unlock extraordinary momentum.",
        translationId: "Ketika setiap keputusan terasa ringan, tim mampu membuka momentum luar biasa.",
      },
    ],
  },

  // ================= MEDIA (6 videos: 2 Beginner, 2 Intermediate, 2 Advanced) =================
  {
    id: "media-talkshow-puppies",
    title: "Cozy Talk Show With Puppies",
    category: "Media",
    subCategory: "Media: Talk Shows",
    level: "Beginner",
    levelBadgeNumber: 1,
    duration: "01:07",
    durationSeconds: 24,
    thumbnailSrc: thumbMediaPodcast,
    summaryId:
      "Ekspresi natural dan ekspresif dalam acara talk show ringan saat merespons hal lucu dan hangat.",
    speechLang: "en-US",
    youtubeSearchQuery: "English talk show interview funny clips",
    isRecommended: true,
    keyPhrases: [
      {
        phrase: "That just made my whole week!",
        meaningId: "Itu benar-benar membuat mingguku jadi menyenangkan!",
      },
      {
        phrase: "You can tell how energetic he is.",
        meaningId: "Kelihatan sekali betapa aktif dan bersemangatnya dia.",
      },
    ],
    captions: [
      {
        startSec: 0,
        endSec: 6,
        speaker: "Host",
        text: "Welcome back to the show! Look who decided to join us on the couch today.",
        translationId: "Selamat datang kembali! Lihat siapa yang ikut duduk di sofa hari ini.",
      },
      {
        startSec: 6,
        endSec: 12,
        speaker: "Guest",
        text: "Honestly, holding this little puppy just made my whole week!",
        translationId: "Jujur, memeluk anak anjing kecil ini membuat mingguku terasa indah!",
      },
      {
        startSec: 12,
        endSec: 18,
        speaker: "Host",
        text: "You can tell how energetic he is. Does he have a favorite toy?",
        translationId: "Kelihatan sekali betapa aktifnya dia. Apakah dia punya mainan favorit?",
      },
      {
        startSec: 18,
        endSec: 24,
        speaker: "Guest",
        text: "Yes, he chases a yellow tennis ball around the living room all morning.",
        translationId: "Ya, dia mengejar bola tenis kuning keliling ruang tamu sepanjang pagi.",
      },
    ],
  },
  {
    id: "media-podcast-storytelling",
    title: "Inside a Morning Podcast Studio",
    category: "Media",
    subCategory: "Media: Podcasts",
    level: "Beginner",
    levelBadgeNumber: 2,
    duration: "01:12",
    durationSeconds: 20,
    sceneVariant: "podcast-mic",
    summaryId:
      "Kosakata podcast dan wawancara santai agar kamu nyaman bercerita tentang keseharian.",
    speechLang: "en-US",
    youtubeSearchQuery: "Beginner English podcast daily routine",
    keyPhrases: [
      {
        phrase: "Let's dive right into today's story.",
        meaningId: "Mari langsung masuk ke cerita hari ini.",
      },
      {
        phrase: "That sounds like a fun morning routine.",
        meaningId: "Kedengarannya seperti rutinitas pagi yang seru.",
      },
    ],
    captions: [
      {
        startSec: 0,
        endSec: 5,
        speaker: "Host",
        text: "Hey listeners! Let's dive right into today's morning story.",
        translationId: "Hai pendengar! Mari langsung masuk ke cerita pagi hari ini.",
      },
      {
        startSec: 5,
        endSec: 10,
        speaker: "Co-host",
        text: "Before recording, I always brew black coffee and check our notes.",
        translationId: "Sebelum rekaman, saya selalu menyeduh kopi hitam dan mengecek catatan.",
      },
      {
        startSec: 10,
        endSec: 15,
        speaker: "Host",
        text: "That sounds like a fun morning routine. Ready for our first question?",
        translationId: "Kedengarannya seperti rutinitas pagi yang seru. Siap untuk pertanyaan pertama?",
      },
      {
        startSec: 15,
        endSec: 20,
        speaker: "Co-host",
        text: "Always ready! Let's hear what our community sent in.",
        translationId: "Selalu siap! Ayo dengarkan pertanyaan dari komunitas kita.",
      },
    ],
  },
  {
    id: "media-enjoy-working-hard",
    title: "Why I Enjoy Working Hard",
    category: "Media",
    subCategory: "Media: Celebrities & Film",
    level: "Intermediate",
    levelBadgeNumber: 3,
    duration: "00:41",
    durationSeconds: 20,
    thumbnailSrc: thumbMediaCinema,
    summaryId:
      "Pola kalimat inspiratif dari wawancara aktor film tentang dedikasi, hobi, dan proses kreatif.",
    speechLang: "en-US",
    youtubeSearchQuery: "Actor interview enjoying hard work English",
    keyPhrases: [
      {
        phrase: "I genuinely love the preparation process.",
        meaningId: "Saya benar-benar menikmati proses persiapannya.",
      },
      {
        phrase: "Every project brings a fresh challenge.",
        meaningId: "Setiap proyek membawa tantangan baru.",
      },
    ],
    captions: [
      {
        startSec: 0,
        endSec: 5,
        speaker: "Reporter",
        text: "You have filmed three movies back to back. Do you ever get tired?",
        translationId: "Anda baru menyelesaikan tiga film berturut-turut. Pernah merasa lelah?",
      },
      {
        startSec: 5,
        endSec: 10,
        speaker: "Actor",
        text: "Of course I rest, but I genuinely love the preparation process.",
        translationId: "Tentu saya beristirahat, tapi saya sangat menyukai proses persiapannya.",
      },
      {
        startSec: 10,
        endSec: 15,
        speaker: "Actor",
        text: "Every project brings a fresh challenge and new skills to master.",
        translationId: "Setiap proyek menghadirkan tantangan baru dan keahlian baru untuk dikuasai.",
      },
      {
        startSec: 15,
        endSec: 20,
        speaker: "Actor",
        text: "When you enjoy what you build, hard work feels deeply rewarding.",
        translationId: "Saat menikmati apa yang dikerjakan, kerja keras terasa sangat memuaskan.",
      },
    ],
  },
  {
    id: "media-music-review-chat",
    title: "Breaking Down a Soundtrack Score",
    category: "Media",
    subCategory: "Media: Reviews & Music",
    level: "Intermediate",
    levelBadgeNumber: 4,
    duration: "00:58",
    durationSeconds: 20,
    sceneVariant: "film-review",
    summaryId:
      "Cara mengulas film, musik latar, dan emosi adegan menggunakan kosakata deskriptif yang hidup.",
    speechLang: "en-US",
    youtubeSearchQuery: "Movie soundtrack review English intermediate",
    keyPhrases: [
      {
        phrase: "The acoustic theme sets an unforgettable mood.",
        meaningId: "Tema akustiknya membangun suasana yang sulit dilupakan.",
      },
      {
        phrase: "It builds tension without overpowering the dialogue.",
        meaningId: "Musik ini membangun ketegangan tanpa menenggelamkan dialog.",
      },
    ],
    captions: [
      {
        startSec: 0,
        endSec: 5,
        speaker: "Critic",
        text: "What stood out most in this film was definitely the opening soundtrack.",
        translationId: "Yang paling menonjol di film ini jelas musik pembukanya.",
      },
      {
        startSec: 5,
        endSec: 10,
        speaker: "Host",
        text: "I noticed that too! The acoustic theme sets an unforgettable mood.",
        translationId: "Saya juga menyadarinya! Tema akustiknya membangun suasana tak terlupakan.",
      },
      {
        startSec: 10,
        endSec: 15,
        speaker: "Critic",
        text: "Exactly. It builds quiet tension without overpowering the dialogue.",
        translationId: "Betul. Musiknya membangun ketegangan tenang tanpa menenggelamkan dialog.",
      },
      {
        startSec: 15,
        endSec: 20,
        speaker: "Host",
        text: "No wonder fans have been streaming the album all week long.",
        translationId: "Tak heran penggemar memutar albumnya sepanjang minggu ini.",
      },
    ],
  },
  {
    id: "media-live-news-analysis",
    title: "Live Broadcast: Global Climate Desk",
    category: "Media",
    subCategory: "Media: Journalism & News",
    level: "Advanced",
    levelBadgeNumber: 5,
    duration: "01:14",
    durationSeconds: 24,
    thumbnailSrc: thumbMediaNewsroom,
    summaryId:
      "Pahami gaya laporan jurnalis televisi profesional dengan struktur kalimat analitis dan tempo siaran.",
    speechLang: "en-US",
    youtubeSearchQuery: "Advanced English news anchor broadcast listening",
    isRecommended: true,
    isTrialFree: true,
    keyPhrases: [
      {
        phrase: "Coastal cities are accelerating resilience investments.",
        meaningId: "Kota-kota pesisir mempercepat investasi ketahanan infrastruktur.",
      },
      {
        phrase: "Analysts warn that piecemeal policies are no longer enough.",
        meaningId: "Para analis mengingatkan kebijakan setengah hati tidak lagi cukup.",
      },
    ],
    captions: [
      {
        startSec: 0,
        endSec: 6,
        speaker: "Anchor",
        text: "Good evening. Fresh summit findings show coastal cities accelerating resilience investments.",
        translationId: "Selamat malam. Temuan KTT terbaru menunjukkan kota pesisir mempercepat investasi ketahanan.",
      },
      {
        startSec: 6,
        endSec: 12,
        speaker: "Anchor",
        text: "While renewable adoption hit record highs, grid storage remains a critical bottleneck.",
        translationId: "Meski adopsi energi terbarukan mencetak rekor, penyimpanan daya jaringan masih menjadi hambatan utama.",
      },
      {
        startSec: 12,
        endSec: 18,
        speaker: "Correspondent",
        text: "Indeed, analysts warn that piecemeal policies are no longer sufficient for long-term stability.",
        translationId: "Benar, analis memperingatkan kebijakan tambal sulam tidak lagi memadai bagi stabilitas jangka panjang.",
      },
      {
        startSec: 18,
        endSec: 24,
        speaker: "Anchor",
        text: "We will examine the regional funding blueprint right after this brief break.",
        translationId: "Kami akan mengulas cetak biru pendanaan regional tepat setelah jeda singkat berikut.",
      },
    ],
  },
  {
    id: "media-documentary-craft",
    title: "Directing Authentic Field Documentaries",
    category: "Media",
    subCategory: "Media: Documentary & Cinema",
    level: "Advanced",
    levelBadgeNumber: 6,
    duration: "01:30",
    durationSeconds: 24,
    thumbnailSrc: thumbMediaDocumentary,
    summaryId:
      "Diskusi mendalam sutradara tentang estetika visual, narasi nonfiksi, dan etika pengambilan gambar.",
    speechLang: "en-US",
    youtubeSearchQuery: "Documentary filmmaking storytelling interview advanced English",
    keyPhrases: [
      {
        phrase: "Patience lets unscripted moments reveal deeper truth.",
        meaningId: "Kesabaran membiarkan momen spontan mengungkap kebenaran yang lebih dalam.",
      },
      {
        phrase: "We let natural ambience carry the emotional arc.",
        meaningId: "Kami membiarkan suasana alami membawa alur emosional cerita.",
      },
    ],
    captions: [
      {
        startSec: 0,
        endSec: 6,
        speaker: "Director",
        text: "When filming in remote highlands, rigid scripts rarely capture authentic human emotion.",
        translationId: "Saat syuting di dataran tinggi terpencil, naskah kaku jarang menangkap emosi manusia yang tulus.",
      },
      {
        startSec: 6,
        endSec: 12,
        speaker: "Cinematographer",
        text: "Agreed. Patience lets unscripted moments reveal a far deeper narrative truth.",
        translationId: "Setuju. Kesabaran membiarkan momen tanpa skenario mengungkap kebenaran cerita yang jauh lebih dalam.",
      },
      {
        startSec: 12,
        endSec: 18,
        speaker: "Director",
        text: "Notice how natural wind and quiet pauses carry the entire emotional arc here.",
        translationId: "Perhatikan bagaimana suara angin alami dan jeda hening menopang seluruh alur emosional di sini.",
      },
      {
        startSec: 18,
        endSec: 24,
        speaker: "Cinematographer",
        text: "That restraint is precisely what makes documentary cinema resonate worldwide.",
        translationId: "Pengendalian seperti itulah yang membuat film dokumenter menyentuh penonton dunia.",
      },
    ],
  },

  // ================= SOCIAL (6 videos: 2 Beginner, 2 Intermediate, 2 Advanced) =================
  {
    id: "social-cafe-catchup",
    title: "Catching Up Over Coffee",
    category: "Social",
    subCategory: "Social: Daily Conversation",
    level: "Beginner",
    levelBadgeNumber: 1,
    duration: "00:46",
    durationSeconds: 20,
    thumbnailSrc: thumbSocialCafe,
    summaryId:
      "Percakapan santai bertemu teman di kafe: menanyakan kabar, pekerjaan baru, dan rencana akhir pekan.",
    speechLang: "en-US",
    youtubeSearchQuery: "Coffee shop casual English conversation beginner",
    isRecommended: true,
    isTrialFree: true,
    keyPhrases: [
      {
        phrase: "Long time no see! How have you been?",
        meaningId: "Lama tidak jumpa! Bagaimana kabarmu belakangan ini?",
      },
      {
        phrase: "Let's grab coffee again next weekend.",
        meaningId: "Ayo ngopi bareng lagi akhir pekan depan.",
      },
    ],
    captions: [
      {
        startSec: 0,
        endSec: 5,
        speaker: "Maya",
        text: "Hey Daniel! Long time no see. How have you been lately?",
        translationId: "Hai Daniel! Lama tidak jumpa. Bagaimana kabarmu belakangan ini?",
      },
      {
        startSec: 5,
        endSec: 10,
        speaker: "Daniel",
        text: "I have been great! I just started a new graphic design course.",
        translationId: "Kabarku baik sekali! Aku baru mulai ikut kursus desain grafis.",
      },
      {
        startSec: 10,
        endSec: 15,
        speaker: "Maya",
        text: "Awesome! Tell me all about it while we order our lattes.",
        translationId: "Keren! Ceritakan semuanya sambil kita pesan kopi latte.",
      },
      {
        startSec: 15,
        endSec: 20,
        speaker: "Daniel",
        text: "Sure! Let's grab coffee again next weekend too.",
        translationId: "Siap! Ayo ngopi bareng lagi akhir pekan depan juga.",
      },
    ],
  },
  {
    id: "social-asking-directions",
    title: "Asking Directions While Traveling",
    category: "Social",
    subCategory: "Social: Travel & Culture",
    level: "Beginner",
    levelBadgeNumber: 2,
    duration: "00:55",
    durationSeconds: 20,
    thumbnailSrc: thumbSocialTravel,
    summaryId:
      "Cara sopan bertanya arah jalan ke stasiun atau museum saat liburan ke luar negeri.",
    speechLang: "en-US",
    youtubeSearchQuery: "Asking for directions English travel conversation",
    keyPhrases: [
      {
        phrase: "Excuse me, could you point me toward the train station?",
        meaningId: "Permisi, bisakah Anda tunjukkan arah ke stasiun kereta?",
      },
      {
        phrase: "Walk straight for two blocks, then turn left.",
        meaningId: "Jalan lurus dua blok, lalu belok kiri.",
      },
    ],
    captions: [
      {
        startSec: 0,
        endSec: 5,
        speaker: "Traveler",
        text: "Excuse me, could you point me toward the central train station?",
        translationId: "Permisi, bisakah Anda menunjukkan arah ke stasiun kereta pusat?",
      },
      {
        startSec: 5,
        endSec: 10,
        speaker: "Local",
        text: "Sure! Walk straight for two blocks until you see the bakery.",
        translationId: "Tentu! Jalan lurus dua blok sampai Anda melihat toko roti.",
      },
      {
        startSec: 10,
        endSec: 15,
        speaker: "Local",
        text: "Then turn left at the corner, and the entrance is right ahead.",
        translationId: "Lalu belok kiri di sudut jalan, pintu masuknya tepat di depan.",
      },
      {
        startSec: 15,
        endSec: 20,
        speaker: "Traveler",
        text: "Thank you so much for your help! Have a wonderful afternoon.",
        translationId: "Terima kasih banyak atas bantuannya! Selamat menikmati sore ini.",
      },
    ],
  },
  {
    id: "social-small-talk-events",
    title: "Making Friendly Small Talk",
    category: "Social",
    subCategory: "Social: Community & Events",
    level: "Intermediate",
    levelBadgeNumber: 3,
    duration: "00:48",
    durationSeconds: 20,
    sceneVariant: "street-chat",
    summaryId:
      "Trik membuka obrolan hangat di acara komunitas agar tidak canggung saat bertemu orang baru.",
    speechLang: "en-US",
    youtubeSearchQuery: "How to make small talk English conversation",
    keyPhrases: [
      {
        phrase: "What brought you to this event today?",
        meaningId: "Apa yang membuat Anda tertarik datang ke acara hari ini?",
      },
      {
        phrase: "It was really nice chatting with you!",
        meaningId: "Senang sekali bisa mengobrol dengan Anda!",
      },
    ],
    captions: [
      {
        startSec: 0,
        endSec: 5,
        speaker: "Alex",
        text: "Hi there! What brought you to this language meetup today?",
        translationId: "Hai! Apa yang membuat Anda tertarik datang ke acara bahasa hari ini?",
      },
      {
        startSec: 5,
        endSec: 10,
        speaker: "Nadia",
        text: "I want to practice speaking more naturally before my trip abroad.",
        translationId: "Saya ingin melatih berbicara lebih natural sebelum perjalanan ke luar negeri.",
      },
      {
        startSec: 10,
        endSec: 15,
        speaker: "Alex",
        text: "Same here! Finding friendly partners makes practice much easier.",
        translationId: "Sama! Menemukan teman ngobrol yang ramah membuat latihan jauh lebih mudah.",
      },
      {
        startSec: 15,
        endSec: 20,
        speaker: "Nadia",
        text: "Definitely. It was really nice chatting with you!",
        translationId: "Betul sekali. Senang sekali bisa mengobrol dengan Anda!",
      },
    ],
  },
  {
    id: "social-weekend-hobby-plans",
    title: "Coordinating Group Weekend Plans",
    category: "Social",
    subCategory: "Social: Friends & Lifestyle",
    level: "Intermediate",
    levelBadgeNumber: 4,
    duration: "00:54",
    durationSeconds: 20,
    sceneVariant: "lounge-chat",
    summaryId:
      "Bernegosiasi santai bersama teman soal pilihan restoran, waktu kumpul, dan rencana akhir pekan.",
    speechLang: "en-US",
    youtubeSearchQuery: "Making weekend plans English intermediate conversation",
    keyPhrases: [
      {
        phrase: "I'm up for whatever works for everyone.",
        meaningId: "Saya ikut saja mana yang paling cocok buat semuanya.",
      },
      {
        phrase: "Should we book a table just in case?",
        meaningId: "Perlu kita pesan meja dulu untuk jaga-jaga?",
      },
    ],
    captions: [
      {
        startSec: 0,
        endSec: 5,
        speaker: "Liam",
        text: "Are we still hiking Saturday morning, or switching to brunch?",
        translationId: "Kita jadi mendaki Sabtu pagi, atau ganti ke makan siang santai?",
      },
      {
        startSec: 5,
        endSec: 10,
        speaker: "Sora",
        text: "Forecast predicts light rain, so indoor brunch sounds safer.",
        translationId: "Prakiraan cuaca ada hujan ringan, jadi makan di dalam ruangan lebih aman.",
      },
      {
        startSec: 10,
        endSec: 15,
        speaker: "Liam",
        text: "I'm up for whatever works for everyone. How about eleven?",
        translationId: "Aku ikut saja mana yang cocok buat semua. Bagaimana kalau jam sebelas?",
      },
      {
        startSec: 15,
        endSec: 20,
        speaker: "Sora",
        text: "Great! Should we book a table online just in case it gets crowded?",
        translationId: "Oke! Perlu kita pesan meja online untuk jaga-jaga kalau ramai?",
      },
    ],
  },
  {
    id: "social-dinner-debate-etiquette",
    title: "Expressing Nuanced Opinions at Dinner",
    category: "Social",
    subCategory: "Social: Dining & Nuance",
    level: "Advanced",
    levelBadgeNumber: 5,
    duration: "01:10",
    durationSeconds: 24,
    thumbnailSrc: thumbSocialDinner,
    summaryId:
      "Seni berpendapat secara halus, menyetujui sebagian argumen, dan menjaga kehangatan diskusi meja makan.",
    speechLang: "en-US",
    youtubeSearchQuery: "Advanced English polite disagreement dinner table",
    isRecommended: true,
    keyPhrases: [
      {
        phrase: "I see where you're coming from, though there is another angle.",
        meaningId: "Saya paham sudut pandangmu, meski ada sisi lain yang menarik.",
      },
      {
        phrase: "That strikes a thoughtful balance between convenience and privacy.",
        meaningId: "Pendekatan itu menyeimbangkan kemudahan dan privasi dengan baik.",
      },
    ],
    captions: [
      {
        startSec: 0,
        endSec: 6,
        speaker: "Elena",
        text: "Do you think remote cities will eventually replace major downtown hubs?",
        translationId: "Menurutmu apakah kota kecil akan menggantikan pusat kota besar nantinya?",
      },
      {
        startSec: 6,
        endSec: 12,
        speaker: "Marco",
        text: "I see where you're coming from, though vibrant cities still spark spontaneous collaboration.",
        translationId: "Saya paham sudut pandangmu, meski kota besar tetap memicu kolaborasi spontan.",
      },
      {
        startSec: 12,
        endSec: 18,
        speaker: "Elena",
        text: "Fair point! Hybrid routines probably strike the most thoughtful balance for families.",
        translationId: "Masuk akal! Pola kerja hibrida mungkin memberi keseimbangan terbaik bagi keluarga.",
      },
      {
        startSec: 18,
        endSec: 24,
        speaker: "Marco",
        text: "Absolutely—nothing beats wrapping up work and sharing dinner like tonight.",
        translationId: "Betul sekali—tak ada yang mengalahkan selesai kerja lalu makan malam bersama seperti malam ini.",
      },
    ],
  },
  {
    id: "social-gallery-critique",
    title: "Discussing Art & Culture With Fluency",
    category: "Social",
    subCategory: "Social: Art & Ideas",
    level: "Advanced",
    levelBadgeNumber: 6,
    duration: "01:15",
    durationSeconds: 24,
    thumbnailSrc: thumbSocialGallery,
    summaryId:
      "Kosakata tingkat lanjut untuk membahas karya seni, perspektif budaya, dan kesan personal di pameran.",
    speechLang: "en-US",
    youtubeSearchQuery: "Advanced English discussing art exhibition conversation",
    keyPhrases: [
      {
        phrase: "The interplay of geometric contrast draws your eye immediately.",
        meaningId: "Perpaduan kontras geometrisnya langsung menarik perhatian mata.",
      },
      {
        phrase: "It invites viewers to interpret their own memories.",
        meaningId: "Karya ini mengajak pengunjung menafsirkan kenangan mereka sendiri.",
      },
    ],
    captions: [
      {
        startSec: 0,
        endSec: 6,
        speaker: "Claire",
        text: "Look at how the interplay of bold geometric contrast draws your eye right across the canvas.",
        translationId: "Lihat bagaimana perpaduan kontras geometris yang tegas langsung menarik pandangan melintasi kanvas.",
      },
      {
        startSec: 6,
        endSec: 12,
        speaker: "Hana",
        text: "True, yet the muted warm tones underneath keep the composition remarkably grounded.",
        translationId: "Benar, namun warna hangat lembut di bawahnya membuat komposisinya tetap terasa tenang.",
      },
      {
        startSec: 12,
        endSec: 18,
        speaker: "Claire",
        text: "That ambiguity invites each viewer to project their own memories onto the piece.",
        translationId: "Ambiguitas itu mengajak setiap pengunjung memproyeksikan kenangan masing-masing ke karya ini.",
      },
      {
        startSec: 18,
        endSec: 24,
        speaker: "Hana",
        text: "I could easily spend an entire afternoon exploring this exhibition.",
        translationId: "Rasanya saya betah menghabiskan satu sore penuh menjelajahi pameran ini.",
      },
    ],
  },
];

export function isVideoLessonUnlocked(
  lesson: VideoLessonItem,
  hasActivePass: boolean
): boolean {
  try {
    if (hasActivePass) return true;
    return Boolean(lesson?.isTrialFree);
  } catch {
    return false;
  }
}

export type VideoCatalogMode =
  | "native_full"
  | "native_partial_with_fallback"
  | "fallback_english";

export interface LanguageVideoCatalogResult {
  lessons: VideoLessonItem[];
  mode: VideoCatalogMode;
  nativeCount: number;
  languageCode: string;
  languageName: string;
  languageFlag: string;
}

export function getVideoLessonsForLanguage(
  language?: LanguageItem | null
): LanguageVideoCatalogResult {
  const code = (language?.code || "en").trim().toLowerCase();
  const languageName = language?.name || "English";
  const languageFlag = language?.flag || "🇺🇸";

  try {
    let kidsLessons: VideoLessonItem[] = [];
    try {
      kidsLessons = buildKidsVideoLessonsForLanguage(language);
    } catch {
      kidsLessons = [];
    }

    if (code === "en") {
      return {
        lessons: [...kidsLessons, ...VIDEO_LESSONS_CATALOG],
        mode: "native_full",
        nativeCount: kidsLessons.length + VIDEO_LESSONS_CATALOG.length,
        languageCode: code,
        languageName,
        languageFlag,
      };
    }

    if (code === "ja") {
      return {
        lessons: [...kidsLessons, ...JAPANESE_VIDEO_LESSONS],
        mode: "native_full",
        nativeCount: kidsLessons.length + JAPANESE_VIDEO_LESSONS.length,
        languageCode: code,
        languageName,
        languageFlag,
      };
    }

    const starterList = STARTER_VIDEO_LESSONS_BY_LANG[code];
    if (Array.isArray(starterList) && starterList.length > 0) {
      const coveredSlots = new Set(
        starterList.map((item) => `${item.category}::${item.level}`)
      );
      const fallbackAdditions: VideoLessonItem[] = [];

      for (const fallbackItem of VIDEO_LESSONS_CATALOG) {
        const slotKey = `${fallbackItem.category}::${fallbackItem.level}`;
        if (coveredSlots.has(slotKey)) {
          // Keep 1 replacement slot covered by native starter and only add extra items from that category/level
          coveredSlots.delete(slotKey);
          continue;
        }
        fallbackAdditions.push({
          ...fallbackItem,
          isTrialFree: false,
          isFallbackLanguage: true,
          subCategory: `${fallbackItem.subCategory} · Global (EN)`,
        });
      }

      return {
        lessons: [...kidsLessons, ...starterList, ...fallbackAdditions],
        mode: "native_partial_with_fallback",
        nativeCount: kidsLessons.length + starterList.length,
        languageCode: code,
        languageName,
        languageFlag,
      };
    }

    const fallbackList = VIDEO_LESSONS_CATALOG.map((item) => ({
      ...item,
      isFallbackLanguage: true,
      subCategory: `${item.subCategory} · Global (EN)`,
    }));

    return {
      lessons: [...kidsLessons, ...fallbackList],
      mode: "fallback_english",
      nativeCount: kidsLessons.length,
      languageCode: code,
      languageName,
      languageFlag,
    };
  } catch {
    return {
      lessons: VIDEO_LESSONS_CATALOG,
      mode: "fallback_english",
      nativeCount: 0,
      languageCode: code,
      languageName,
      languageFlag,
    };
  }
}
