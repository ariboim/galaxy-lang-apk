import thumbBusinessInterview from "../assets/images/video_thumb_business_interview_1796741603921.jpg";
import thumbBusinessMultitask from "../assets/images/video_thumb_business_multitask_1796741604305.jpg";
import thumbMediaPodcast from "../assets/images/video_thumb_media_podcast_1796741603751.jpg";
import thumbMediaCinema from "../assets/images/video_thumb_media_cinema_1796741604992.jpg";
import thumbSocialCafe from "../assets/images/video_thumb_social_cafe_1796741605914.jpg";
import thumbSocialTravel from "../assets/images/video_thumb_social_travel_1796741606743.jpg";

export type VideoCategory = "Business" | "Media" | "Social";
export type VideoLevel = "Beginner" | "Intermediate";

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
  sceneVariant?: "office-pitch" | "podcast-mic" | "street-chat";
  summaryId: string;
  speechLang: string;
  youtubeSearchQuery: string;
  isRecommended?: boolean;
  keyPhrases: VideoLessonPhrase[];
  captions: VideoLessonCaption[];
}

export const VIDEO_CATEGORIES: VideoCategory[] = ["Business", "Media", "Social"];

export const VIDEO_CATEGORY_META: Record<
  VideoCategory,
  { label: string; subtitleId: string }
> = {
  Business: {
    label: "Business",
    subtitleId: "Wawancara kerja, presentasi rapat, & produktivitas karier.",
  },
  Media: {
    label: "Media",
    subtitleId: "Talk show santai, hiburan populer, & cerita balik layar.",
  },
  Social: {
    label: "Social",
    subtitleId: "Obrolan kafe, perjalanan luar negeri, & interaksi sehari-hari.",
  },
};

export const VIDEO_LESSONS_CATALOG: VideoLessonItem[] = [
  {
    id: "biz-rejected-interview",
    title: "Turning Rejection Into Confidence",
    category: "Business",
    subCategory: "Business: Interviews & Career",
    level: "Intermediate",
    levelBadgeNumber: 4,
    duration: "00:59",
    durationSeconds: 24,
    thumbnailSrc: thumbBusinessInterview,
    summaryId:
      "Pelajari cara menjawab pertanyaan sulit dalam wawancara kerja dengan tenang dan tetap percaya diri.",
    speechLang: "en-US",
    youtubeSearchQuery: "English job interview confidence tips",
    isRecommended: true,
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
    id: "biz-polite-meeting-intro",
    title: "Opening a Team Meeting Smoothly",
    category: "Business",
    subCategory: "Business: Meetings",
    level: "Beginner",
    levelBadgeNumber: 2,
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
    id: "media-talkshow-puppies",
    title: "Cozy Talk Show With Puppies",
    category: "Media",
    subCategory: "Media: Talk Shows",
    level: "Beginner",
    levelBadgeNumber: 2,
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
    id: "media-enjoy-working-hard",
    title: "Why I Enjoy Working Hard",
    category: "Media",
    subCategory: "Media: Celebrities & Film",
    level: "Intermediate",
    levelBadgeNumber: 4,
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
];
