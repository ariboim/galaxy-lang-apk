import { ROLEPLAY_SCRIPTS } from "../../shared/roleplay";
import { CURATED_BASIC_FOUNDATIONS } from "./basicFoundations";
import { buildKidsSectionQuizQuestions } from "./kidsLessons";
import { CURATED_EXERCISES } from "./languages";
import { getCuratedExercisesForLevel } from "./levelLessons";
import type { BasicFoundationPack, DifficultyLevel, LanguageItem } from "../types";

export interface SectionQuizQuestion {
  id: string;
  promptId: string;
  targetPhrase?: string;
  romanization?: string;
  options: string[];
  correctIndex: number;
  explanationId: string;
}

export const SECTION_QUIZ_PASS_PERCENT = 80;
export const SECTION_QUIZ_XP_BONUS = 50;

const CURATED_SECTION_QUIZZES: Record<string, Record<number, SectionQuizQuestion[]>> = {
  es: {
    1: [
      {
        id: "es-s1-q1",
        promptId: "Bagaimana cara membaca kata 'Hola' dalam bahasa Spanyol?",
        targetPhrase: "Hola",
        romanization: "o-la",
        options: [
          "Dibaca 'o-la' karena huruf H selalu diam",
          "Dibaca 'ho-la' dengan huruf H tegas",
          "Dibaca 'ko-la' karena H diikuti vokal O",
          "Dibaca 'yo-la' seperti huruf LL",
        ],
        correctIndex: 0,
        explanationId: "Huruf H (Hache) di awal kata bahasa Spanyol selalu diam, sehingga 'Hola' dibaca 'o-la'.",
      },
      {
        id: "es-s1-q2",
        promptId: "Apa arti kata 'Agua' dalam bahasa Indonesia?",
        targetPhrase: "Agua",
        romanization: "a-gwa",
        options: ["Kopi", "Air", "Susu", "Roti"],
        correctIndex: 1,
        explanationId: "'Agua' berarti air.",
      },
      {
        id: "es-s1-q3",
        promptId: "Bagaimana pelafalan huruf ganda 'LL' pada kata 'Me llamo'?",
        targetPhrase: "Me llamo",
        romanization: "me ya-mo",
        options: [
          "Dibaca 'el-el'",
          "Dibaca 'k' tegas",
          "Dibaca 'y' sehingga menjadi 'me ya-mo'",
          "Huruf LL dihilangkan seluruhnya",
        ],
        correctIndex: 2,
        explanationId: "Gabungan huruf LL umumnya dilafalkan seperti bunyi 'y' pada kata 'ya'.",
      },
      {
        id: "es-s1-q4",
        promptId: "Ungkapan mana yang tepat untuk mengatakan 'Tolong / silakan' secara ramah?",
        targetPhrase: "Por favor",
        romanization: "por fa-vor",
        options: ["Muchas gracias", "Por favor", "Buenos días", "Lo siento"],
        correctIndex: 1,
        explanationId: "'Por favor' dipakai untuk mengatakan tolong atau silakan saat memesan atau meminta sesuatu.",
      },
      {
        id: "es-s1-q5",
        promptId: "Apa arti kalimat 'Hola, un café por favor.'?",
        targetPhrase: "Hola, un café por favor.",
        romanization: "o-la, un ka-FE por fa-vor",
        options: [
          "Halo, apakah tempat ini buka?",
          "Terima kasih banyak atas kopinya.",
          "Halo, saya tidak minum kopi.",
          "Halo, minta satu kopi tolong.",
        ],
        correctIndex: 3,
        explanationId: "'Hola' (halo), 'un café' (satu kopi), 'por favor' (tolong).",
      },
    ],
    2: [
      {
        id: "es-s2-q1",
        promptId: "Ungkapan paling natural yang dipakai penutur asli Spanyol saat memesan kopi di kafe adalah...",
        targetPhrase: "¿Me pones un café con leche frío, por favor?",
        romanization: "me PO-nes un ka-FE kon LE-che FRI-o",
        options: [
          "¿Me pones...?",
          "Yo necesito comprar...",
          "Dame ahora...",
          "Es obligatorio...",
        ],
        correctIndex: 0,
        explanationId: "Di kafe Spanyol, '¿Me pones...?' (boleh buatin/ambilin?) terdengar jauh lebih akrab dan natural.",
      },
      {
        id: "es-s2-q2",
        promptId: "Jika barista bertanya '¿Para tomar aquí o para llevar?' dan kamu ingin bawa pulang, jawab apa?",
        targetPhrase: "Para llevar, gracias.",
        romanization: "PA-ra ye-VAR, GRA-syas",
        options: [
          "Para mañana, gracias.",
          "Para llevar, gracias.",
          "Para trabajar, gracias.",
          "Para beber aquí, no.",
        ],
        correctIndex: 1,
        explanationId: "'Para llevar' artinya untuk dibawa pulang (take away).",
      },
      {
        id: "es-s2-q3",
        promptId: "Apa maksud ungkapan 'Ese pastel tiene muy buena pinta'?",
        targetPhrase: "Ese pastel tiene muy buena pinta, me llevo uno.",
        romanization: "E-se pas-TEL TYE-ne muy BWE-na PIN-ta",
        options: [
          "Kue itu harganya terlalu mahal",
          "Kue itu baru saja terjual habis",
          "Kue itu kelihatan enak banget",
          "Saya tidak suka rasa kue itu",
        ],
        correctIndex: 2,
        explanationId: "'Tener buena pinta' adalah idiom populer yang berarti terlihat lezat / menarik.",
      },
      {
        id: "es-s2-q4",
        promptId: "Bagaimana mengucapkan 'Terima kasih banyak, teman' dengan tata bahasa yang tepat?",
        targetPhrase: "Muchas gracias, amigo.",
        romanization: "mu-chas gra-syas, a-mi-go",
        options: [
          "Mucho gracia, amigo.",
          "Muchas gracias, amigo.",
          "Muy gracias, amigo.",
          "Poco gracias, amigo.",
        ],
        correctIndex: 1,
        explanationId: "'Gracias' bersifat jamak feminin sehingga dipasangkan dengan 'Muchas'.",
      },
      {
        id: "es-s2-q5",
        promptId: "Apa arti frasa 'café con leche frío'?",
        targetPhrase: "café con leche frío",
        romanization: "ka-FE kon LE-che FRI-o",
        options: [
          "Teh manis hangat",
          "Kopi hitam tanpa gula",
          "Jus jeruk dingin",
          "Es kopi susu",
        ],
        correctIndex: 3,
        explanationId: "'Café' (kopi) + 'con leche' (dengan susu) + 'frío' (dingin/es).",
      },
    ],
    3: [
      {
        id: "es-s3-q1",
        promptId: "Saat menanyakan harga makanan di pasar Spanyol dengan sopan, kalimat mana yang paling tepat?",
        targetPhrase: "Disculpe, ¿cuánto cuesta esto?",
        romanization: "dis-KUL-pe, KWAN-to KWES-ta ES-to",
        options: [
          "Disculpe, ¿cuánto cuesta esto?",
          "¿Dónde está la estación?",
          "¿Qué hora es ahora?",
          "Quiero dormir aquí.",
        ],
        correctIndex: 0,
        explanationId: "'¿Cuánto cuesta esto?' artinya 'Berapa harga ini?'.",
      },
      {
        id: "es-s3-q2",
        promptId: "Bagaimana menanyakan apakah kereta menuju ke pusat kota?",
        targetPhrase: "Perdón, ¿este tren va al centro?",
        romanization: "per-DON, ES-te tren ba al SEN-tro",
        options: [
          "¿Cuánto vale el boleto?",
          "¿Este tren va al centro?",
          "¿A qué hora cierran el mercado?",
          "¿Tiene agua fría?",
        ],
        correctIndex: 1,
        explanationId: "'¿Este tren va al centro?' artinya 'Apakah kereta ini menuju pusat kota?'.",
      },
      {
        id: "es-s3-q3",
        promptId: "Apa arti kata 'La estación' saat naik transportasi umum?",
        targetPhrase: "La estación",
        romanization: "la es-ta-SYON",
        options: ["Pasar malam", "Kedai kopi", "Stasiun", "Rumah sakit"],
        correctIndex: 2,
        explanationId: "'La estación' berarti stasiun.",
      },
      {
        id: "es-s3-q4",
        promptId: "Jika teman mengajak '¿Qué hacemos este sábado?', maksudnya adalah...",
        targetPhrase: "¿Qué hacemos este sábado?",
        romanization: "ke a-SE-mos ES-te SA-ba-do",
        options: [
          "Jam berapa kita makan siang?",
          "Kenapa kamu terlambat kemarin?",
          "Di mana kamu membeli baju itu?",
          "Kita mau ngapain hari Sabtu ini?",
        ],
        correctIndex: 3,
        explanationId: "'¿Qué hacemos...?' (kita ngapain?) dan 'este sábado' (Sabtu ini).",
      },
      {
        id: "es-s3-q5",
        promptId: "Untuk bilang 'Terserah kamu / aku ikut saja' dengan santai kepada teman, pakai frasa...",
        targetPhrase: "Como tú quieras, por mí está bien.",
        romanization: "KO-mo tu KYE-ras",
        options: [
          "Como tú quieras.",
          "No entiendo nada.",
          "Hasta el año pasado.",
          "Muchas disculpas.",
        ],
        correctIndex: 0,
        explanationId: "'Como tú quieras' berarti 'Terserah kamu / sesuai keinginanmu saja'.",
      },
    ],
  },
  ja: {
    1: [
      {
        id: "ja-s1-q1",
        promptId: "Bunyi vokal dasar bahasa Jepang yang mirip huruf 'a-i-u-e-o' ditulis dalam hiragana sebagai...",
        targetPhrase: "あ い う え お",
        romanization: "a i u e o",
        options: [
          "あ い う え お",
          "か き く け こ",
          "さ し す せ そ",
          "な に ぬ ね の",
        ],
        correctIndex: 0,
        explanationId: "Deretan pertama hiragana adalah 5 vokal murni: あ (a), い (i), う (u), え (e), お (o).",
      },
      {
        id: "ja-s1-q2",
        promptId: "Apa arti kata 'すみません' (Sumimasen)?",
        targetPhrase: "すみません",
        romanization: "Sumimasen",
        options: [
          "Selamat tidur",
          "Permisi / maaf",
          "Sama-sama",
          "Sampai jumpa besok",
        ],
        correctIndex: 1,
        explanationId: "'Sumimasen' dipakai untuk permisi memanggil pelayan atau meminta maaf dengan sopan.",
      },
      {
        id: "ja-s1-q3",
        promptId: "Arti dari kata '一つ' (Hitotsu) adalah...",
        targetPhrase: "一つ",
        romanization: "hitotsu",
        options: ["Lima buah", "Gratis", "Satu buah", "Panas"],
        correctIndex: 2,
        explanationId: "'一つ (hitotsu)' adalah hitungan umum untuk satu benda/pesanan.",
      },
      {
        id: "ja-s1-q4",
        promptId: "Saat mengucap 'お願いします' (Onegaishimasu), maknanya dalam percakapan adalah...",
        targetPhrase: "お願いします",
        romanization: "Onegaishimasu",
        options: [
          "Tidak jadi pesan",
          "Sudah kenyang",
          "Terlalu mahal",
          "Mohon / tolong (untuk permintaan sopan)",
        ],
        correctIndex: 3,
        explanationId: "'Onegaishimasu' adalah ungkapan sopan yang sangat sering dipakai saat memesan atau meminta bantuan.",
      },
      {
        id: "ja-s1-q5",
        promptId: "Apa arti kata 'ここ' (Koko)?",
        targetPhrase: "ここ",
        romanization: "Koko",
        options: ["Di sini", "Di sana jauh", "Besok pagi", "Kemarin"],
        correctIndex: 0,
        explanationId: "'ここ (koko)' berarti di sini.",
      },
    ],
    2: [
      {
        id: "ja-s2-q1",
        promptId: "Cara paling natural memesan es kopi latte di kafe Jepang adalah...",
        targetPhrase: "すみません、アイスカフェラテを一つお願いします。",
        romanization: "Sumimasen, aisu kaferate o hitotsu onegaishimasu.",
        options: [
          "アイスカフェラテを一つお願いします。",
          "私はカフェラテを食べます。",
          "昨日カフェラテでした。",
          "さようならカフェラテ。",
        ],
        correctIndex: 0,
        explanationId: "Pola '[pesanan] o hitotsu onegaishimasu' adalah cara standar dan natural di kafe Jepang.",
      },
      {
        id: "ja-s2-q2",
        promptId: "Bagaimana bilang 'Saya bawa pulang saja (takeout)' di kasir Jepang?",
        targetPhrase: "テイクアウトでお願いします。",
        romanization: "Teikuauto de onegaishimasu.",
        options: [
          "いってきます。",
          "テイクアウトでお願いします。",
          "おやすみなさい。",
          "わかりません。",
        ],
        correctIndex: 1,
        explanationId: "'テイクアウトで (teikuauto de)' artinya untuk dibawa pulang.",
      },
      {
        id: "ja-s2-q3",
        promptId: "Apa arti kalimat 'ここ、すごく落ち着く雰囲気ですね！'?",
        targetPhrase: "ここ、すごく落ち着く雰囲気ですね！",
        romanization: "Koko, sugoku ochitsuku fun'iki desu ne!",
        options: [
          "Di sini sangat ramai dan berisik!",
          "Minumannya terasa terlalu manis!",
          "Di sini suasananya nyaman dan menenangkan banget ya!",
          "Toko ini mau tutup sebentar lagi!",
        ],
        correctIndex: 2,
        explanationId: "'落ち着く (ochitsuku)' menggambarkan suasana yang cozy/tenang, dan '雰囲気 (fun'iki)' berarti suasana.",
      },
      {
        id: "ja-s2-q4",
        promptId: "Partikel 'を' (o) dalam kalimat 'アイスカフェラテを一つお願いします' berfungsi sebagai...",
        targetPhrase: "アイスカフェラテを一つお願いします",
        romanization: "Aisu kaferate o hitotsu onegaishimasu",
        options: [
          "Penanda waktu lampau",
          "Penanya lokasi tempat",
          "Penanda kata sifat",
          "Penanda objek yang dipesan",
        ],
        correctIndex: 3,
        explanationId: "Partikel を (dibaca 'o') menandai objek langsung dari kata kerja atau permintaan.",
      },
      {
        id: "ja-s2-q5",
        promptId: "Kata 'すごく' (sugoku) dipakai untuk menyatakan...",
        targetPhrase: "すごく",
        romanization: "sugoku",
        options: ["Sangat / banget", "Sedikit saja", "Tidak pernah", "Hampir selesai"],
        correctIndex: 0,
        explanationId: "'すごく (sugoku)' adalah bentuk percakapan akrab untuk 'sangat / banget'.",
      },
    ],
    3: [
      {
        id: "ja-s3-q1",
        promptId: "Saat menanyakan harga jajanan kaki lima di Jepang, ungkapan yang tepat adalah...",
        targetPhrase: "これ、いくらですか？",
        romanization: "Kore, ikura desu ka?",
        options: [
          "これ、いくらですか？",
          "駅はどこですか？",
          "何時ですか？",
          "お名前は何ですか？",
        ],
        correctIndex: 0,
        explanationId: "'いくらですか (ikura desu ka)' berarti 'berapa harganya?'.",
      },
      {
        id: "ja-s3-q2",
        promptId: "Apa arti 'この電車は渋谷に行きますか？'?",
        targetPhrase: "この電車は渋谷に行きますか？",
        romanization: "Kono densha wa Shibuya ni ikimasu ka?",
        options: [
          "Di mana pintu keluar stasiun?",
          "Apakah kereta ini pergi ke Shibuya?",
          "Berapa harga tiket ke Shibuya?",
          "Kapan kereta terakhir berangkat?",
        ],
        correctIndex: 1,
        explanationId: "'この電車 (kono densha)' = kereta ini, '〜に行きますか' = apakah pergi ke...?",
      },
      {
        id: "ja-s3-q3",
        promptId: "Kata '駅' (えき / eki) berarti...",
        targetPhrase: "駅",
        romanization: "eki",
        options: ["Kafe", "Pasar", "Stasiun kereta", "Restoran"],
        correctIndex: 2,
        explanationId: "Kanji '駅 (eki)' berarti stasiun.",
      },
      {
        id: "ja-s3-q4",
        promptId: "Bagaimana menanyakan rencana akhir pekan teman dengan akrab?",
        targetPhrase: "今週末、何か予定ある？",
        romanization: "Konshuumatsu, nanika yotei aru?",
        options: [
          "昨日、何をしましたか？",
          "駅はどちらですか？",
          "お会計お願いします。",
          "今週末、何か予定ある？",
        ],
        correctIndex: 3,
        explanationId: "'今週末 (konshuumatsu)' = akhir pekan ini, '予定ある？' = ada rencana nggak?",
      },
      {
        id: "ja-s3-q5",
        promptId: "Saat makanan terasa sangat enak, ekspresi spontan penutur Jepang adalah...",
        targetPhrase: "これ、めっちゃ美味しい！",
        romanization: "Kore, meccha oishii!",
        options: [
          "これ、めっちゃ美味しい！",
          "もう時間がないです。",
          "切符をなくしました。",
          "道に迷いました。",
        ],
        correctIndex: 0,
        explanationId: "'めっちゃ美味しい (meccha oishii)' artinya 'ini enak banget!'.",
      },
    ],
  },
  ko: {
    1: [
      {
        id: "ko-s1-q1",
        promptId: "Huruf Hangul vokal 'ㅏ' dibaca sebagai bunyi...",
        targetPhrase: "아",
        romanization: "a",
        options: [
          "'a' seperti pada kata 'aku'",
          "'u' seperti pada kata 'untuk'",
          "'i' seperti pada kata 'ini'",
          "'o' bulat seperti 'oto'",
        ],
        correctIndex: 0,
        explanationId: "Vokal ㅏ selalu berbunyi 'a' jelas.",
      },
      {
        id: "ko-s1-q2",
        promptId: "Apa arti kata '물' (mul) dalam bahasa Indonesia?",
        targetPhrase: "물",
        romanization: "mul",
        options: ["Kopi", "Air", "Susu", "Roti"],
        correctIndex: 1,
        explanationId: "'물 (mul)' artinya air.",
      },
      {
        id: "ko-s1-q3",
        promptId: "Bagaimana cara meminta air dengan sopan dan natural di restoran Korea?",
        targetPhrase: "물 주세요",
        romanization: "mul ju-se-yo",
        options: ["물 안녕", "물 네", "물 주세요", "물 커피"],
        correctIndex: 2,
        explanationId: "Cukup sebutkan benda diikuti '주세요 (ju-se-yo)' yang berarti tolong berikan/minta.",
      },
      {
        id: "ko-s1-q4",
        promptId: "Arti ungkapan '감사합니다' (gam-sa-ham-ni-da) adalah...",
        targetPhrase: "감사합니다",
        romanization: "gam-sa-ham-ni-da",
        options: [
          "Permisi",
          "Sampai jumpa",
          "Maafkan saya",
          "Terima kasih",
        ],
        correctIndex: 3,
        explanationId: "'감사합니다' adalah ungkapan terima kasih sopan dalam bahasa Korea.",
      },
      {
        id: "ko-s1-q5",
        promptId: "Kata '네' (ne) dipakai untuk menjawab...",
        targetPhrase: "네",
        romanization: "ne",
        options: ["Ya / baik", "Tidak mau", "Berapa harganya", "Di mana"],
        correctIndex: 0,
        explanationId: "'네 (ne)' artinya ya / baik secara sopan.",
      },
    ],
    2: [
      {
        id: "ko-s2-q1",
        promptId: "Saat memesan 1 gelas es Americano di kafe Korea, kata satuan 'gelas' yang dipakai adalah...",
        targetPhrase: "아이스 아메리카노 한 잔 주세요.",
        romanization: "Aiseu amerikano han jan juseyo.",
        options: [
          "한 잔 (han jan)",
          "한 시간 (han sigan)",
          "한 살 (han sal)",
          "한 달 (han dal)",
        ],
        correctIndex: 0,
        explanationId: "'한 잔 (han jan)' berarti satu cangkir / satu gelas.",
      },
      {
        id: "ko-s2-q2",
        promptId: "Jika ingin minum di dalam kafe, jawaban paling natural adalah...",
        targetPhrase: "먹고 갈게요.",
        romanization: "Meokgo galgeyo.",
        options: [
          "어제 왔어요.",
          "먹고 갈게요.",
          "집에 있어요.",
          "모르겠어요.",
        ],
        correctIndex: 1,
        explanationId: "'먹고 갈게요 (meokgo galgeyo)' berarti minum/makan di tempat sebelum pergi.",
      },
      {
        id: "ko-s2-q3",
        promptId: "Apa arti kalimat '오늘 날씨 진짜 좋다!'?",
        targetPhrase: "오늘 날씨 진짜 좋다!",
        romanization: "Oneul nalssi jinjja jota!",
        options: [
          "Kopi hari ini pahit sekali!",
          "Stasiun hari ini penuh banget!",
          "Cuaca hari ini bagus banget!",
          "Besok saya mau pulang!",
        ],
        correctIndex: 2,
        explanationId: "'오늘 (oneul)' = hari ini, '날씨 (nalssi)' = cuaca, '진짜 좋다' = beneran bagus.",
      },
      {
        id: "ko-s2-q4",
        promptId: "Dalam percakapan santai Korea, kata '진짜' (jinjja) artinya...",
        targetPhrase: "진짜",
        romanization: "jinjja",
        options: ["Kemarin", "Sedikit", "Jarang", "Beneran / banget"],
        correctIndex: 3,
        explanationId: "'진짜 (jinjja)' sering dipakai penutur asli untuk arti 'sungguh / beneran / banget'.",
      },
      {
        id: "ko-s2-q5",
        promptId: "Jika ingin membawa pulang pesanan (takeout) di Korea, kata yang umum digunakan adalah...",
        targetPhrase: "포장이요.",
        romanization: "Pojang-iyo.",
        options: ["포장이요 (pojang-iyo)", "날씨요 (nalssi-yo)", "안녕히 가세요", "아침이요"],
        correctIndex: 0,
        explanationId: "'포장 (pojang)' berarti dibungkus / dibawa pulang.",
      },
    ],
    3: [
      {
        id: "ko-s3-q1",
        promptId: "Saat menanyakan harga makanan di pasar Korea, kalimat mana yang benar?",
        targetPhrase: "이거 얼마예요?",
        romanization: "Igeo eolmayeyo?",
        options: [
          "이거 얼마예요?",
          "지하철역 어디예요?",
          "오늘 몇 시예요?",
          "어디에서 왔어요?",
        ],
        correctIndex: 0,
        explanationId: "'이거 얼마예요?' artinya 'Ini harganya berapa?'.",
      },
      {
        id: "ko-s3-q2",
        promptId: "Apa arti pertanyaan '지하철역이 어디예요?'?",
        targetPhrase: "지하철역이 어디예요?",
        romanization: "Jihacheolyeogi eodiyeyo?",
        options: [
          "Kapan toko ini buka?",
          "Di mana stasiun kereta bawah tanah?",
          "Apakah makanan ini pedas?",
          "Berapa ongkos taksinya?",
        ],
        correctIndex: 1,
        explanationId: "'지하철역 (jihacheolyeok)' berarti stasiun subway / kereta bawah tanah.",
      },
      {
        id: "ko-s3-q3",
        promptId: "Bagaimana menanyakan 'Apakah kereta ini menuju ke Gangnam?'",
        targetPhrase: "이 열차 강남 가요?",
        romanization: "I yeolcha Gangnam gayo?",
        options: [
          "이 음식 맛있어요?",
          "오늘 시간 있어요?",
          "이 열차 강남 가요?",
          "지금 집에 가요?",
        ],
        correctIndex: 2,
        explanationId: "'이 열차 (kereta ini) + 강남 가요? (pergi ke Gangnam?)'.",
      },
      {
        id: "ko-s3-q4",
        promptId: "Apa arti frasa '주말에 뭐 할 거예요?'?",
        targetPhrase: "주말에 뭐 할 거예요?",
        romanization: "Jumare mwo hal geoyeyo?",
        options: [
          "Kamu tinggal di mana?",
          "Kenapa hari ini hujan?",
          "Kamu mau pesan minuman apa?",
          "Kamu mau ngapain akhir pekan ini?",
        ],
        correctIndex: 3,
        explanationId: "'주말 (jumal)' = akhir pekan, '뭐 할 거예요?' = mau melakukan apa?.",
      },
      {
        id: "ko-s3-q5",
        promptId: "Untuk menyatakan setuju dengan ajakan teman ('Kedengarannya seru! / Oke banget!'), ucapkan...",
        targetPhrase: "좋아요! 같이 가요.",
        romanization: "Joayo! Gachi gayo.",
        options: [
          "좋아요! 같이 가요.",
          "너무 비싸요.",
          "잘 못 들었어요.",
          "내일 비가 와요.",
        ],
        correctIndex: 0,
        explanationId: "'좋아요! 같이 가요.' artinya 'Bagus/Oke! Yuk pergi bareng.'",
      },
    ],
  },
  fr: {
    1: [
      {
        id: "fr-s1-q1",
        promptId: "Bagaimana cara membaca gabungan huruf 'EAU' pada kata 'Eau' (air)?",
        targetPhrase: "Eau",
        romanization: "o",
        options: [
          "Dibaca satu bunyi 'o'",
          "Dibaca 'e-a-u'",
          "Dibaca 'iw'",
          "Dibaca 'aw'",
        ],
        correctIndex: 0,
        explanationId: "Gabungan tiga huruf 'eau' dalam bahasa Prancis cukup dibaca satu bunyi 'o'.",
      },
      {
        id: "fr-s1-q2",
        promptId: "Apa arti kata 'Merci' dalam bahasa Indonesia?",
        targetPhrase: "Merci",
        romanization: "mer-si",
        options: ["Halo", "Terima kasih", "Permisi", "Air"],
        correctIndex: 1,
        explanationId: "'Merci' berarti terima kasih.",
      },
      {
        id: "fr-s1-q3",
        promptId: "Huruf 'Ç' (C Cedilla) seperti pada frasa 'Ça va' selalu dibaca seperti huruf...",
        targetPhrase: "Ça va",
        romanization: "sa va",
        options: ["K", "G", "S", "Z"],
        correctIndex: 2,
        explanationId: "Huruf Ç selalu dilafalkan sebagai bunyi 's', sehingga 'Ça va' dibaca 'sa va'.",
      },
      {
        id: "fr-s1-q4",
        promptId: "Bagaimana cara membaca kata 'Oui'?",
        targetPhrase: "Oui",
        romanization: "wi",
        options: ["o-i", "uy", "wa", "wi"],
        correctIndex: 3,
        explanationId: "'Oui' (ya) dibaca singkat menjadi 'wi'.",
      },
      {
        id: "fr-s1-q5",
        promptId: "Arti kalimat 'Bonjour, un café s'il vous plaît.' adalah...",
        targetPhrase: "Bonjour, un café s'il vous plaît.",
        romanization: "bon-zhur, oeng ka-fe sil vu ple",
        options: [
          "Halo, satu kopi tolong.",
          "Selamat malam, saya sudah makan.",
          "Terima kasih banyak atas tehnya.",
          "Permisi, di mana pintu keluar?",
        ],
        correctIndex: 0,
        explanationId: "'Bonjour' (halo) + 'un café' (satu kopi) + 's'il vous plaît' (tolong).",
      },
    ],
    2: [
      {
        id: "fr-s2-q1",
        promptId: "Cara paling natural & sopan memesan di toko roti Prancis adalah memakai frasa...",
        targetPhrase: "Bonjour, je vais prendre un croissant et un café, s'il vous plaît.",
        romanization: "bon-zhur, zhe ve pran-dre oeng krwa-san",
        options: [
          "Je vais prendre...",
          "Donne-moi vite...",
          "Je déteste...",
          "C'est interdit...",
        ],
        correctIndex: 0,
        explanationId: "'Je vais prendre...' (saya ambil/pesan...) adalah ungkapan paling alami di kafe/boulangerie Prancis.",
      },
      {
        id: "fr-s2-q2",
        promptId: "Apa arti frasa 'À emporter' saat membeli kopi?",
        targetPhrase: "Ce sera à emporter, merci !",
        romanization: "se se-ra a am-por-te, mer-si",
        options: [
          "Makan di tempat",
          "Dibawa pulang (take away)",
          "Dibayar nanti",
          "Ditambah es batu",
        ],
        correctIndex: 1,
        explanationId: "'À emporter' artinya dibawa pulang, sedangkan 'Sur place' artinya dinikmati di tempat.",
      },
      {
        id: "fr-s2-q3",
        promptId: "Apa arti ungkapan 'Ça sent super bon ici !'?",
        targetPhrase: "Ça sent super bon ici !",
        romanization: "sa san su-per bon i-si",
        options: [
          "Cuacanya dingin sekali di luar!",
          "Antreannya panjang sekali!",
          "Di sini baunya harum / enak banget!",
          "Tokonya sangat jauh dari sini!",
        ],
        correctIndex: 2,
        explanationId: "'Ça sent super bon' adalah ekspresi spontan saat mencium aroma lezat.",
      },
      {
        id: "fr-s2-q4",
        promptId: "Bagaimana pelafalan yang tepat untuk kata 'Beaucoup' (banyak)?",
        targetPhrase: "Oui, merci beaucoup !",
        romanization: "wi, mer-si bo-ku",
        options: ["be-aw-kup", "ba-kup", "bi-ko", "bo-ku"],
        correctIndex: 3,
        explanationId: "'eau' dibaca 'o', 'ou' dibaca 'u', dan huruf 'p' di akhir tidak dibaca -> 'bo-ku'.",
      },
      {
        id: "fr-s2-q5",
        promptId: "Mengapa menyapa 'Bonjour' sangat penting ketika masuk ke toko di Prancis?",
        targetPhrase: "Bonjour",
        romanization: "bon-zhur",
        options: [
          "Merupakan etika dasar keramahan sebelum mulai bertanya/memesan",
          "Hanya dipakai saat tengah malam",
          "Hanya diucapkan setelah membayar",
          "Artinya sama dengan 'permisi saya mau pulang'",
        ],
        correctIndex: 0,
        explanationId: "Di budaya Prancis, selalu buka percakapan di toko dengan 'Bonjour' terlebih dahulu.",
      },
    ],
    3: [
      {
        id: "fr-s3-q1",
        promptId: "Bagaimana menanyakan harga barang di pasar Prancis?",
        targetPhrase: "Excusez-moi, c'est combien ?",
        romanization: "eks-ku-ze mwa, se kom-byeng",
        options: [
          "Excusez-moi, c'est combien ?",
          "Où est le métro ?",
          "Quelle heure est-il ?",
          "Je suis étudiant.",
        ],
        correctIndex: 0,
        explanationId: "'C'est combien ?' adalah cara paling umum untuk menanyakan 'Berapa harganya?'.",
      },
      {
        id: "fr-s3-q2",
        promptId: "Apa arti kalimat 'Est-ce que ce train va au centre-ville ?'?",
        targetPhrase: "Est-ce que ce train va au centre-ville ?",
        romanization: "es-ke se treng va o san-tre vil",
        options: [
          "Kapan tiket bisa dibeli?",
          "Apakah kereta ini pergi ke pusat kota?",
          "Di mana kamar mandi umum?",
          "Berapa lama perjalanan ke bandara?",
        ],
        correctIndex: 1,
        explanationId: "'Ce train' (kereta ini), 'va au centre-ville' (pergi ke pusat kota).",
      },
      {
        id: "fr-s3-q3",
        promptId: "Kata 'La gare' berarti...",
        targetPhrase: "La gare",
        romanization: "la gar",
        options: ["Toko roti", "Pasar buah", "Stasiun kereta", "Kantor pos"],
        correctIndex: 2,
        explanationId: "'La gare' adalah stasiun kereta api.",
      },
      {
        id: "fr-s3-q4",
        promptId: "Untuk bertanya 'Kamu ada rencana apa akhir pekan ini?', gunakan...",
        targetPhrase: "Tu fais quoi ce week-end ?",
        romanization: "tu fe kwa se wi-kend",
        options: [
          "Tu habites où ?",
          "Tu t'appelles comment ?",
          "C'était bien hier ?",
          "Tu fais quoi ce week-end ?",
        ],
        correctIndex: 3,
        explanationId: "'Tu fais quoi ce week-end ?' adalah kalimat kasual yang sering dipakai antar teman.",
      },
      {
        id: "fr-s3-q5",
        promptId: "Apa arti respons 'Avec plaisir !'?",
        targetPhrase: "Avec plaisir !",
        romanization: "a-vek ple-zir",
        options: [
          "Dengan senang hati!",
          "Saya tidak setuju!",
          "Mungkin lain tahun!",
          "Tolong ulangi perlahan!",
        ],
        correctIndex: 0,
        explanationId: "'Avec plaisir !' artinya 'Dengan senang hati!'.",
      },
    ],
  },
  en: {
    1: [
      {
        id: "en-s1-q1",
        promptId: "Sapaan paling santai dan ramah saat bertemu teman di keseharian adalah...",
        targetPhrase: "Hey there! How's it going?",
        options: [
          "Hey there! How's it going?",
          "I hereby greet you, sir.",
          "Excuse me, goodbye.",
          "Where is the hospital?",
        ],
        correctIndex: 0,
        explanationId: "'Hey there! How's it going?' terdengar hangat dan natural seperti penutur asli.",
      },
      {
        id: "en-s1-q2",
        promptId: "Apa arti kata 'Thank you so much'?",
        targetPhrase: "Thank you so much",
        options: ["Sama-sama", "Terima kasih banyak", "Sampai jumpa", "Maaf sekali"],
        correctIndex: 1,
        explanationId: "'Thank you so much' berarti terima kasih banyak.",
      },
      {
        id: "en-s1-q3",
        promptId: "Jika seseorang berkata 'Nice to meet you', balasan yang tepat adalah...",
        targetPhrase: "Nice to meet you too!",
        options: [
          "I am hungry too.",
          "See you yesterday.",
          "Nice to meet you too!",
          "No problem at all, bye.",
        ],
        correctIndex: 2,
        explanationId: "'Nice to meet you too!' berarti 'Senang bertemu denganmu juga!'.",
      },
      {
        id: "en-s1-q4",
        promptId: "Kata bahasa Inggris untuk 'Air minum' adalah...",
        targetPhrase: "Water",
        options: ["Bread", "Coffee", "Sugar", "Water"],
        correctIndex: 3,
        explanationId: "'Water' berarti air.",
      },
      {
        id: "en-s1-q5",
        promptId: "Mana kalimat permintaan yang sopan dan natural?",
        targetPhrase: "Could I get a glass of water, please?",
        options: [
          "Could I get a glass of water, please?",
          "Give me water right now.",
          "Water you want.",
          "I water please.",
        ],
        correctIndex: 0,
        explanationId: "'Could I get..., please?' sangat sopan dan lazim dipakai penutur asli.",
      },
    ],
    2: [
      {
        id: "en-s2-q1",
        promptId: "Di kedai kopi berbahasa Inggris, kalimat pemesanan yang paling natural adalah...",
        targetPhrase: "Can I get an iced latte to go, please?",
        options: [
          "Can I get an iced latte to go, please?",
          "I demand one cold coffee.",
          "Give iced latte to me.",
          "Coffee is my favorite drink.",
        ],
        correctIndex: 0,
        explanationId: "'Can I get... to go, please?' adalah ungkapan sehari-hari di kafe.",
      },
      {
        id: "en-s2-q2",
        promptId: "Apa arti frasa 'For here or to go?' dari kasir kafe?",
        targetPhrase: "For here or to go?",
        options: [
          "Panas atau dingin?",
          "Minum di sini atau dibawa pulang?",
          "Tunai atau kartu?",
          "Ukuran kecil atau besar?",
        ],
        correctIndex: 1,
        explanationId: "'For here' = dinikmati di tempat, 'to go' = dibawa pulang.",
      },
      {
        id: "en-s2-q3",
        promptId: "Saat baru kenal seseorang dan ingin bertanya asalnya dengan santai, ucapkan...",
        targetPhrase: "So, where are you from?",
        options: [
          "Why are you standing here?",
          "How old is your house?",
          "So, where are you from?",
          "When did you eat breakfast?",
        ],
        correctIndex: 2,
        explanationId: "'Where are you from?' menanyakan asal kota/negara seseorang.",
      },
      {
        id: "en-s2-q4",
        promptId: "Apa arti ungkapan 'Sounds great!' dalam percakapan?",
        targetPhrase: "Sounds great!",
        options: [
          "Suaranya terlalu keras!",
          "Saya kurang mengerti!",
          "Waktunya sudah habis!",
          "Kedengarannya bagus / seru banget!",
        ],
        correctIndex: 3,
        explanationId: "'Sounds great!' dipakai untuk menyetujui ide atau rencana dengan antusias.",
      },
      {
        id: "en-s2-q5",
        promptId: "Jika barista berkata 'Here you go!', maksudnya adalah...",
        targetPhrase: "Here you go!",
        options: [
          "Ini pesananmu, silakan!",
          "Tolong keluar sekarang!",
          "Mesinnya sedang rusak!",
          "Besok datang lagi ya!",
        ],
        correctIndex: 0,
        explanationId: "'Here you go!' diucapkan saat menyerahkan barang/pesanan kepada seseorang.",
      },
    ],
    3: [
      {
        id: "en-s3-q1",
        promptId: "Bagaimana menanyakan arah ke stasiun kereta dengan sopan?",
        targetPhrase: "Excuse me, how do I get to the train station?",
        options: [
          "Excuse me, how do I get to the train station?",
          "How much does a train weigh?",
          "Do you like trains?",
          "Where did you buy that jacket?",
        ],
        correctIndex: 0,
        explanationId: "'How do I get to...?' adalah cara standar menanyakan rute arah ke suatu tempat.",
      },
      {
        id: "en-s3-q2",
        promptId: "Saat menanyakan apakah kereta menuju pusat kota, ucapkan...",
        targetPhrase: "Does this train go downtown?",
        options: [
          "Is this train made in Japan?",
          "Does this train go downtown?",
          "How many seats are green?",
          "Where is the bakery?",
        ],
        correctIndex: 1,
        explanationId: "'Downtown' merujuk pada pusat kota.",
      },
      {
        id: "en-s3-q3",
        promptId: "Apa arti frasa 'Just looking, thanks!' saat di pasar/toko?",
        targetPhrase: "Just looking, thanks!",
        options: [
          "Saya mau beli semuanya!",
          "Boleh minta diskon besar?",
          "Cuma lihat-lihat dulu, terima kasih!",
          "Apakah toko ini mau tutup?",
        ],
        correctIndex: 2,
        explanationId: "'Just looking, thanks!' sopan dipakai saat pelayan menawarkan bantuan namun kamu masih melihat-lihat.",
      },
      {
        id: "en-s3-q4",
        promptId: "Untuk mengajak teman nongkrong akhir pekan, kalimat yang natural adalah...",
        targetPhrase: "Are you free to hang out this Saturday?",
        options: [
          "Did you sleep well last month?",
          "Where is your passport?",
          "How fast can you run?",
          "Are you free to hang out this Saturday?",
        ],
        correctIndex: 3,
        explanationId: "'Hang out' adalah ungkapan kasual untuk jalan/nongkrong bareng.",
      },
      {
        id: "en-s3-q5",
        promptId: "Apa arti ungkapan 'Let's call it a day'?",
        targetPhrase: "Let's call it a day",
        options: [
          "Yuk kita akhiri aktivitas/kerjaan hari ini!",
          "Ayo telepon teman kita siang ini!",
          "Hari ini cuacanya sangat panas!",
          "Jangan lupa sarapan besok!",
        ],
        correctIndex: 0,
        explanationId: "'Let's call it a day' adalah idiom populer yang artinya cukup sampai di sini untuk hari ini.",
      },
    ],
  },
  de: {
    1: [
      {
        id: "de-s1-q1",
        promptId: "Apa arti sapaan 'Guten Tag!' dalam bahasa Jerman?",
        targetPhrase: "Guten Tag!",
        romanization: "gu-ten tak",
        options: ["Selamat siang / Halo", "Terima kasih", "Selamat tidur", "Permisi"],
        correctIndex: 0,
        explanationId: "'Guten Tag!' adalah sapaan sopan pada siang hari.",
      },
      {
        id: "de-s1-q2",
        promptId: "Kata 'Danke schön' artinya adalah...",
        targetPhrase: "Danke schön",
        romanization: "dang-ke syon",
        options: ["Tolong", "Terima kasih banyak", "Tidak masalah", "Sampai besok"],
        correctIndex: 1,
        explanationId: "'Danke schön' berarti terima kasih banyak.",
      },
      {
        id: "de-s1-q3",
        promptId: "Kata bahasa Jerman untuk 'Air' adalah...",
        targetPhrase: "Wasser",
        romanization: "va-ser",
        options: ["Kaffee", "Brot", "Wasser", "Milch"],
        correctIndex: 2,
        explanationId: "'Wasser' berarti air (ingat huruf W Jerman dibaca seperti 'v').",
      },
      {
        id: "de-s1-q4",
        promptId: "Bagaimana mengatakan 'Ya' dan 'Tidak' dalam bahasa Jerman?",
        targetPhrase: "Ja / Nein",
        romanization: "ya / nain",
        options: ["Oui / Non", "Sí / No", "Hai / Iie", "Ja / Nein"],
        correctIndex: 3,
        explanationId: "'Ja' (dibaca ya) = ya, 'Nein' (dibaca nain) = tidak.",
      },
      {
        id: "de-s1-q5",
        promptId: "Apa arti frasa 'Einen Kaffee, bitte.'?",
        targetPhrase: "Einen Kaffee, bitte.",
        romanization: "ai-nen ka-fe, bi-te",
        options: [
          "Satu kopi, tolong.",
          "Kopi ini sangat mahal.",
          "Saya tidak minum kopi.",
          "Di mana kedai kopi?",
        ],
        correctIndex: 0,
        explanationId: "'Bitte' artinya tolong / silakan.",
      },
    ],
    2: [
      {
        id: "de-s2-q1",
        promptId: "Cara paling natural memesan kopi di kafe Jerman adalah...",
        targetPhrase: "Ich hätte gern einen Eiskaffee, bitte.",
        romanization: "ikh he-te gern ai-nen ais-ka-fe, bi-te",
        options: [
          "Ich hätte gern einen Eiskaffee, bitte.",
          "Wo ist das Krankenhaus?",
          "Gestern war Montag.",
          "Ich schlafe jetzt.",
        ],
        correctIndex: 0,
        explanationId: "'Ich hätte gern...' (saya mau pesan...) terdengar sopan dan sangat natural.",
      },
      {
        id: "de-s2-q2",
        promptId: "Jika ingin membawa pulang pesanan di Jerman, ucapkan...",
        targetPhrase: "Zum Mitnehmen, bitte.",
        romanization: "tsum mit-ne-men, bi-te",
        options: [
          "Zum Essen hier.",
          "Zum Mitnehmen, bitte.",
          "Auf Wiedersehen.",
          "Guten Morgen.",
        ],
        correctIndex: 1,
        explanationId: "'Zum Mitnehmen' berarti untuk dibawa pulang.",
      },
      {
        id: "de-s2-q3",
        promptId: "Apa arti pertanyaan 'Wie geht's dir?' kepada teman?",
        targetPhrase: "Wie geht's dir?",
        romanization: "vi gets dir",
        options: [
          "Siapa namamu?",
          "Jam berapa sekarang?",
          "Apa kabarmu?",
          "Berapa harganya?",
        ],
        correctIndex: 2,
        explanationId: "'Wie geht's dir?' artinya 'Apa kabarmu?'.",
      },
      {
        id: "de-s2-q4",
        promptId: "Apa arti respons 'Alles klar!'?",
        targetPhrase: "Alles klar!",
        romanization: "a-les klar",
        options: ["Saya lupa!", "Terlalu jauh!", "Tidak mungkin!", "Siap / Oke jelas!"],
        correctIndex: 3,
        explanationId: "'Alles klar!' sering dipakai sehari-hari untuk bilang 'Oke, beres / jelas!'.",
      },
      {
        id: "de-s2-q5",
        promptId: "Untuk mengucap 'Permisi / Maaf', kata Jerman yang dipakai adalah...",
        targetPhrase: "Entschuldigung",
        romanization: "ent-syul-di-gung",
        options: ["Entschuldigung", "Herzlichen Glückwunsch", "Frühstück", "Bahnhof"],
        correctIndex: 0,
        explanationId: "'Entschuldigung' dipakai untuk permisi atau meminta maaf.",
      },
    ],
    3: [
      {
        id: "de-s3-q1",
        promptId: "Bagaimana menanyakan harga makanan di pasar Jerman?",
        targetPhrase: "Entschuldigung, was kostet das?",
        romanization: "ent-syul-di-gung, vas kos-tet das",
        options: [
          "Was kostet das?",
          "Wo liegt Berlin?",
          "Wie spät ist es?",
          "Wann fährt der Bus?",
        ],
        correctIndex: 0,
        explanationId: "'Was kostet das?' berarti 'Berapa harga ini?'.",
      },
      {
        id: "de-s3-q2",
        promptId: "Kata 'Der Bahnhof' dalam transportasi umum berarti...",
        targetPhrase: "Der Bahnhof",
        romanization: "der ban-hof",
        options: ["Kantor polisi", "Stasiun kereta", "Pasar buah", "Bandara"],
        correctIndex: 1,
        explanationId: "'Bahnhof' adalah stasiun kereta.",
      },
      {
        id: "de-s3-q3",
        promptId: "Apa arti pertanyaan 'Fährt dieser Zug ins Zentrum?'?",
        targetPhrase: "Fährt dieser Zug ins Zentrum?",
        romanization: "fert di-zer tsuk ins tsen-trum",
        options: [
          "Kapan toko buku buka?",
          "Di mana loket tiket?",
          "Apakah kereta ini menuju ke pusat kota?",
          "Berapa lama kita menunggu?",
        ],
        correctIndex: 2,
        explanationId: "'Dieser Zug' (kereta ini) + 'ins Zentrum' (ke pusat kota).",
      },
      {
        id: "de-s3-q4",
        promptId: "Untuk bertanya rencana akhir pekan, kalimat yang tepat adalah...",
        targetPhrase: "Was machst du am Wochenende?",
        romanization: "vas makhst du am vo-khen-en-de",
        options: [
          "Wo wohnst du?",
          "Wie heißt du?",
          "Was trinkst du gern?",
          "Was machst du am Wochenende?",
        ],
        correctIndex: 3,
        explanationId: "'Am Wochenende' berarti di akhir pekan.",
      },
      {
        id: "de-s3-q5",
        promptId: "Apa arti frasa 'Das schmeckt sehr lecker!'?",
        targetPhrase: "Das schmeckt sehr lecker!",
        romanization: "das smekt zer le-ker",
        options: [
          "Ini rasanya enak sekali!",
          "Ini terlalu pedas!",
          "Saya mau bayar dengan kartu!",
          "Keretanya sudah berangkat!",
        ],
        correctIndex: 0,
        explanationId: "'Lecker' artinya lezat / enak.",
      },
    ],
  },
  zh: {
    1: [
      {
        id: "zh-s1-q1",
        promptId: "Apa arti sapaan '你好' (Nǐ hǎo)?",
        targetPhrase: "你好",
        romanization: "Nǐ hǎo",
        options: ["Halo / Apa kabar", "Terima kasih", "Sampai jumpa", "Maaf"],
        correctIndex: 0,
        explanationId: "'你好 (Nǐ hǎo)' adalah sapaan dasar paling populer dalam bahasa Mandarin.",
      },
      {
        id: "zh-s1-q2",
        promptId: "Bagaimana mengucapkan 'Terima kasih' dalam bahasa Mandarin?",
        targetPhrase: "谢谢",
        romanization: "Xièxie",
        options: ["不客气 (Bú kèqi)", "谢谢 (Xièxie)", "对不起 (Duìbuqǐ)", "没关系 (Méi guānxi)"],
        correctIndex: 1,
        explanationId: "'谢谢 (Xièxie)' berarti terima kasih.",
      },
      {
        id: "zh-s1-q3",
        promptId: "Karakter Mandarin '水' (shuǐ) berarti...",
        targetPhrase: "水",
        romanization: "shuǐ",
        options: ["Kopi", "Teh", "Air", "Nasi"],
        correctIndex: 2,
        explanationId: "'水 (shuǐ)' artinya air.",
      },
      {
        id: "zh-s1-q4",
        promptId: "Bagaimana memesan dengan sopan menggunakan kata '请' (qǐng)?",
        targetPhrase: "请给我一杯水。",
        romanization: "Qǐng gěi wǒ yì bēi shuǐ.",
        options: [
          "我不喝水。",
          "水在哪里？",
          "再见，水。",
          "请给我一杯水。",
        ],
        correctIndex: 3,
        explanationId: "'请给我... (Qǐng gěi wǒ...)' artinya 'Tolong berikan saya...'.",
      },
      {
        id: "zh-s1-q5",
        promptId: "Arti dari '一杯咖啡' (yì bēi kāfēi) adalah...",
        targetPhrase: "一杯咖啡",
        romanization: "yì bēi kāfēi",
        options: ["Secangkir kopi", "Dua botol air", "Semangkuk mie", "Tiga potong kue"],
        correctIndex: 0,
        explanationId: "'一杯 (yì bēi)' = satu gelas/cangkir, '咖啡 (kāfēi)' = kopi.",
      },
    ],
    2: [
      {
        id: "zh-s2-q1",
        promptId: "Cara natural memesan satu es kopi di kafe Mandarin adalah...",
        targetPhrase: "你好，我要一杯冰咖啡。",
        romanization: "Nǐ hǎo, wǒ yào yì bēi bīng kāfēi.",
        options: [
          "你好，我要一杯冰咖啡。",
          "现在几点了？",
          "火车站在哪里？",
          "我明天不去。",
        ],
        correctIndex: 0,
        explanationId: "'我要一杯冰咖啡' berarti 'Saya mau pesan satu gelas es kopi'.",
      },
      {
        id: "zh-s2-q2",
        promptId: "Jika pesanan ingin dibawa pulang (take away), kata Mandarin-nya adalah...",
        targetPhrase: "打包带走。",
        romanization: "Dǎbāo dài zǒu.",
        options: ["在这里吃。", "打包带走。", "没问题。", "太贵了。"],
        correctIndex: 1,
        explanationId: "'打包 (dǎbāo)' atau '带走 (dài zǒu)' artinya dibungkus / bawa pulang.",
      },
      {
        id: "zh-s2-q3",
        promptId: "Apa arti respons '没关系' (Méi guānxi)?",
        targetPhrase: "没关系",
        romanization: "Méi guānxi",
        options: [
          "Terlalu pedas",
          "Saya tidak tahu",
          "Tidak apa-apa / santai saja",
          "Selamat pagi",
        ],
        correctIndex: 2,
        explanationId: "'没关系 (Méi guānxi)' dipakai untuk menjawab permintaan maaf dengan ramah ('tidak masalah').",
      },
      {
        id: "zh-s2-q4",
        promptId: "Jika seseorang memuji '你的中文很好！', artinya adalah...",
        targetPhrase: "你的中文很好！",
        romanization: "Nǐ de Zhōngwén hěn hǎo!",
        options: [
          "Kopi kamu dingin sekali!",
          "Nama kamu siapa?",
          "Kamu mau pergi ke mana?",
          "Bahasa Mandarin kamu bagus banget!",
        ],
        correctIndex: 3,
        explanationId: "'中文 (Zhōngwén)' = bahasa Mandarin, '很好 (hěn hǎo)' = sangat bagus.",
      },
      {
        id: "zh-s2-q5",
        promptId: "Untuk bertanya 'Apakah kamu suka minum kopi?', kalimat yang tepat adalah...",
        targetPhrase: "你喜欢喝咖啡吗？",
        romanization: "Nǐ xǐhuan hē kāfēi ma?",
        options: [
          "你喜欢喝咖啡吗？",
          "咖啡多少钱？",
          "这里有人吗？",
          "今天星期几？",
        ],
        correctIndex: 0,
        explanationId: "'喜欢 (xǐhuan)' = suka, '喝 (hē)' = minum.",
      },
    ],
    3: [
      {
        id: "zh-s3-q1",
        promptId: "Saat menanyakan harga barang di pasar, kalimat Mandarin yang dipakai adalah...",
        targetPhrase: "这个多少钱？",
        romanization: "Zhège duōshao qián?",
        options: [
          "这个多少钱？",
          "地铁站在哪儿？",
          "你叫什么名字？",
          "今天天气怎么样？",
        ],
        correctIndex: 0,
        explanationId: "'多少钱 (duōshao qián)' berarti 'berapa harganya?'.",
      },
      {
        id: "zh-s3-q2",
        promptId: "Apa arti kalimat '请问，去市中心坐哪路车？'?",
        targetPhrase: "请问，去市中心坐哪路车？",
        romanization: "Qǐngwèn, qù shìzhōngxīn zuò nǎ lù chē?",
        options: [
          "Apakah makanan ini halal?",
          "Permisi, naik kendaraan/rute mana untuk ke pusat kota?",
          "Kapan toko ini tutup?",
          "Berapa nomor teleponmu?",
        ],
        correctIndex: 1,
        explanationId: "'市中心 (shìzhōngxīn)' berarti pusat kota.",
      },
      {
        id: "zh-s3-q3",
        promptId: "Kata '火车站' (huǒchēzhàn) berarti...",
        targetPhrase: "火车站",
        romanization: "huǒchēzhàn",
        options: ["Rumah makan", "Pasar buah", "Stasiun kereta api", "Bandara"],
        correctIndex: 2,
        explanationId: "'火车站 (huǒchēzhàn)' adalah stasiun kereta api.",
      },
      {
        id: "zh-s3-q4",
        promptId: "Bagaimana menanyakan rencana akhir pekan teman?",
        targetPhrase: "这个周末你有什么计划？",
        romanization: "Zhège zhōumò nǐ yǒu shénme jìhuà?",
        options: [
          "昨天你去了哪里？",
          "这杯茶多少钱？",
          "洗手间在哪里？",
          "这个周末你有什么计划？",
        ],
        correctIndex: 3,
        explanationId: "'周末 (zhōumò)' = akhir pekan, '计划 (jìhuà)' = rencana.",
      },
      {
        id: "zh-s3-q5",
        promptId: "Jika makanan rasanya sangat lezat, kamu bisa bilang...",
        targetPhrase: "太好吃了！",
        romanization: "Tài hǎochī le!",
        options: [
          "太好吃了！",
          "太远了！",
          "我迷路了。",
          "请等一下。",
        ],
        correctIndex: 0,
        explanationId: "'太好吃了 (Tài hǎochī le!)' artinya 'Enak banget!'.",
      },
    ],
  },
  ar: {
    1: [
      {
        id: "ar-s1-q1",
        promptId: "Apa arti sapaan 'أهلاً' (Ahlan) dalam bahasa Indonesia?",
        targetPhrase: "أهلاً",
        romanization: "Ahlan",
        options: ["Halo / Selamat datang", "Sampai jumpa", "Maaf", "Berapa"],
        correctIndex: 0,
        explanationId: "'أهلاً (Ahlan)' adalah sapaan ramah yang berarti halo / selamat datang.",
      },
      {
        id: "ar-s1-q2",
        promptId: "Bagaimana mengucapkan 'Terima kasih' dalam bahasa Arab?",
        targetPhrase: "شكراً",
        romanization: "Syukran",
        options: ["عفواً ('Afwan)", "شكراً (Syukran)", "نعم (Na'am)", "لا (La)"],
        correctIndex: 1,
        explanationId: "'شكراً (Syukran)' artinya terima kasih.",
      },
      {
        id: "ar-s1-q3",
        promptId: "Kata bahasa Arab untuk 'Air' adalah...",
        targetPhrase: "ماء",
        romanization: "Mā'",
        options: ["قهوة (Qahwah)", "شاي (Syāy)", "ماء (Mā')", "خبز (Khubz)"],
        correctIndex: 2,
        explanationId: "'ماء (Mā')' berarti air.",
      },
      {
        id: "ar-s1-q4",
        promptId: "Ungkapan sopan untuk mengatakan 'Tolong / Silakan' adalah...",
        targetPhrase: "من فضلك",
        romanization: "Min fadlik",
        options: ["مع السلامة", "صباح الخير", "كيف حالك", "من فضلك"],
        correctIndex: 3,
        explanationId: "'من فضلك (Min fadlik)' berarti tolong / permisi dengan sopan.",
      },
      {
        id: "ar-s1-q5",
        promptId: "Apa arti kata 'نعم' (Na'am)?",
        targetPhrase: "نعم",
        romanization: "Na'am",
        options: ["Ya", "Tidak", "Besok", "Di sana"],
        correctIndex: 0,
        explanationId: "'نعم (Na'am)' berarti ya.",
      },
    ],
    2: [
      {
        id: "ar-s2-q1",
        promptId: "Kalimat sopan untuk memesan satu kopi di kafe adalah...",
        targetPhrase: "قهوة واحدة، من فضلك.",
        romanization: "Qahwah wāhidah, min fadlik.",
        options: [
          "قهوة واحدة، من فضلك.",
          "أين المحطة؟",
          "كم الساعة الآن؟",
          "أنا ذاهب إلى النوم.",
        ],
        correctIndex: 0,
        explanationId: "'قهوة واحدة، من فضلك' berarti 'Satu kopi, tolong.'",
      },
      {
        id: "ar-s2-q2",
        promptId: "Jika ingin menjawab 'Kabar saya baik, terima kasih', ucapkan...",
        targetPhrase: "أنا بخير، شكراً!",
        romanization: "Anā bikhair, syukran!",
        options: [
          "لا أعرف.",
          "أنا بخير، شكراً!",
          "هذا غالي جداً.",
          "انتظر لحظة.",
        ],
        correctIndex: 1,
        explanationId: "'بخير (bikhair)' berarti baik-baik saja.",
      },
      {
        id: "ar-s2-q3",
        promptId: "Apa arti balasan 'عفواً' ('Afwan) setelah orang berterima kasih?",
        targetPhrase: "عفواً",
        romanization: "'Afwan",
        options: ["Sampai besok", "Silakan duduk", "Sama-sama / permisi", "Selamat malam"],
        correctIndex: 2,
        explanationId: "'عفواً ('Afwan)' dipakai sebagai balasan 'sama-sama' atau juga 'permisi'.",
      },
      {
        id: "ar-s2-q4",
        promptId: "Untuk bilang 'Saya senang berkenalan denganmu', ucapkan...",
        targetPhrase: "تشرفت بمعرفتك.",
        romanization: "Tasyarraftu bima'rifatik.",
        options: [
          "أين السوق؟",
          "كم السعر؟",
          "أريد فاتورة.",
          "تشرفت بمعرفتك.",
        ],
        correctIndex: 3,
        explanationId: "'تشرفت بمعرفتك' adalah ungkapan hangat saat baru berkenalan.",
      },
      {
        id: "ar-s2-q5",
        promptId: "Apa arti kata 'لذيذ' (Ladzīdz)?",
        targetPhrase: "لذيذ",
        romanization: "Ladzīdz",
        options: ["Lezat / Enak", "Pahit", "Mahal", "Dingin"],
        correctIndex: 0,
        explanationId: "'لذيذ (Ladzīdz)' artinya lezat atau enak.",
      },
    ],
    3: [
      {
        id: "ar-s3-q1",
        promptId: "Bagaimana menanyakan harga barang di pasar dalam bahasa Arab?",
        targetPhrase: "بكم هذا؟",
        romanization: "Bikam hādzā?",
        options: [
          "بكم هذا؟",
          "أين المطار؟",
          "ما اسمك؟",
          "متى يغلق المتجر؟",
        ],
        correctIndex: 0,
        explanationId: "'بكم هذا؟ (Bikam hādzā?)' berarti 'Berapa harga ini?'.",
      },
      {
        id: "ar-s3-q2",
        promptId: "Apa arti kalimat 'أين محطة القطار؟'?",
        targetPhrase: "أين محطة القطار؟",
        romanization: "Ayna mahattatul qitār?",
        options: [
          "Kapan makan malam?",
          "Di mana stasiun kereta?",
          "Berapa ongkos bus?",
          "Apakah kafe ini buka?",
        ],
        correctIndex: 1,
        explanationId: "'محطة القطار' berarti stasiun kereta.",
      },
      {
        id: "ar-s3-q3",
        promptId: "Kata 'السوق' (As-sūq) artinya...",
        targetPhrase: "السوق",
        romanization: "As-sūq",
        options: ["Bandara", "Stasiun", "Pasar", "Kafe"],
        correctIndex: 2,
        explanationId: "'السوق (As-sūq)' berarti pasar.",
      },
      {
        id: "ar-s3-q4",
        promptId: "Untuk bertanya 'Apa rencanamu di akhir pekan?', kalimat yang tepat adalah...",
        targetPhrase: "ما هي خططك لعطلة نهاية الأسبوع؟",
        romanization: "Mā hiya khutatuka li'utlati nihāyatil usbū'?",
        options: [
          "أين تسكن؟",
          "هل تشرب القهوة؟",
          "كم عمرك؟",
          "ما هي خططك لعطلة نهاية الأسبوع؟",
        ],
        correctIndex: 3,
        explanationId: "'عطلة نهاية الأسبوع' berarti libur akhir pekan.",
      },
      {
        id: "ar-s3-q5",
        promptId: "Ungkapan antusias untuk berkata 'Ide bagus! Ayo!' adalah...",
        targetPhrase: "فكرة رائعة! هيا بنا.",
        romanization: "Fikrah rā'i'ah! Hayyā binā.",
        options: [
          "فكرة رائعة! هيا بنا.",
          "لا وقت لدي.",
          "لقد نسيت الحقيبة.",
          "السعر مرتفع جداً.",
        ],
        correctIndex: 0,
        explanationId: "'فكرة رائعة' = ide cemerlang, 'هيا بنا' = ayo kita berangkat!.",
      },
    ],
  },
};

function readCachedBasicPack(langCode: string): BasicFoundationPack | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(`superlingo_basic_pack_${langCode}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<BasicFoundationPack>;
    if (!parsed || !Array.isArray(parsed.words) || parsed.words.length === 0) {
      return null;
    }
    return parsed as BasicFoundationPack;
  } catch {
    return null;
  }
}

function buildDynamicFallbackQuiz(
  language: LanguageItem,
  sectionNumber: number
): SectionQuizQuestion[] {
  const curatedFoundation = CURATED_BASIC_FOUNDATIONS[language.code] || readCachedBasicPack(language.code);
  const curatedExercises = CURATED_EXERCISES[language.code]?.["u1-n1"] || [];
  const questions: SectionQuizQuestion[] = [];

  if (sectionNumber === 1 && curatedFoundation) {
    const { letters, words, sentences } = curatedFoundation;
    if (letters[0]) {
      const target = letters[0];
      const distractors = letters.slice(1, 4).map((l) => `${l.name} (${l.exampleReading})`);
      questions.push({
        id: `${language.code}-dyn-s1-1`,
        promptId: `Manakah bunyi/contoh bacaan untuk huruf '${target.symbol}' (${target.name})?`,
        targetPhrase: target.exampleWord || target.symbol,
        romanization: target.exampleReading,
        options: [
          `${target.exampleReading} — ${target.exampleMeaningId}`,
          ...distractors.slice(0, 3),
        ].slice(0, 4),
        correctIndex: 0,
        explanationId: target.readingGuide,
      });
    }

    words.slice(0, 3).forEach((wordItem, idx) => {
      const otherMeanings = words
        .filter((w) => w.word !== wordItem.word)
        .map((w) => w.meaningId)
        .slice(0, 3);
      while (otherMeanings.length < 3) {
        otherMeanings.push(["malam hari", "toko buku", "stasiun kereta"][otherMeanings.length]);
      }
      const correctPos = (idx + 1) % 4;
      const opts = [...otherMeanings];
      opts.splice(correctPos, 0, wordItem.meaningId);
      questions.push({
        id: `${language.code}-dyn-s1-w-${idx}`,
        promptId: `Apa arti kata '${wordItem.word}' (${wordItem.readingGuide}) dalam bahasa ${language.name}?`,
        targetPhrase: wordItem.word,
        romanization: wordItem.readingGuide,
        options: opts.slice(0, 4),
        correctIndex: correctPos,
        explanationId: wordItem.usageTipId || `'${wordItem.word}' berarti '${wordItem.meaningId}'.`,
      });
    });

    if (sentences[0]) {
      const s = sentences[0];
      questions.push({
        id: `${language.code}-dyn-s1-sent`,
        promptId: `Apa arti kalimat '${s.targetSentence}'?`,
        targetPhrase: s.targetSentence,
        romanization: s.readingGuide,
        options: [
          s.sentenceMeaningId,
          "Maaf, saya sedang mencari stasiun kereta.",
          "Kapan toko ini akan tutup malam ini?",
          "Cuaca hari ini terasa dingin sekali.",
        ],
        correctIndex: 0,
        explanationId: s.nativeNoteId || s.sentenceMeaningId,
      });
    }
  }

  if (sectionNumber === 2 && curatedExercises.length > 0) {
    curatedExercises.slice(0, 3).forEach((ex, idx) => {
      const others = curatedExercises
        .filter((o) => o.id !== ex.id)
        .map((o) => o.indonesianPrompt);
      while (others.length < 3) {
        others.push(
          [
            "Di mana lokasi pintu keluar stasiun?",
            "Berapa ongkos kereta ke pusat kota?",
            "Maaf, saya lupa membawa dompet.",
          ][others.length]
        );
      }
      const correctPos = idx % 4;
      const opts = [...others.slice(0, 3)];
      opts.splice(correctPos, 0, ex.indonesianPrompt);
      questions.push({
        id: `${language.code}-dyn-s2-${idx}`,
        promptId: `Apa maksud ungkapan natural berikut dalam bahasa ${language.name}: "${ex.targetSentence}"?`,
        targetPhrase: ex.targetSentence,
        romanization: ex.romanization,
        options: opts,
        correctIndex: correctPos,
        explanationId: ex.nativeNote,
      });
    });
  }

  // Ensure every language in the 44-language catalog always gets 5 authentic questions
  const genericPool: SectionQuizQuestion[] = [
    {
      id: `${language.code}-gen-1`,
      promptId: `Apa arti sapaan khas ${language.name}: "${language.greeting}"?`,
      targetPhrase: language.greeting,
      options: [
        language.greetingId,
        "Maaf, di mana stasiun kereta terdekat?",
        "Tolong tagihan pembayarannya ya.",
        "Saya harus pulang lebih awal hari ini.",
      ],
      correctIndex: 0,
      explanationId: `Dalam bahasa ${language.name} (${language.nativeName}), "${language.greeting}" berarti "${language.greetingId}".`,
    },
    {
      id: `${language.code}-gen-2`,
      promptId: `Bagaimana nama asli bahasa ${language.name} di wilayah ${language.region}?`,
      targetPhrase: language.greeting,
      options: [
        `${language.name} (${language.nativeName})`,
        "Bahasa Kuno Tengah",
        "Dialek Kepulauan Utara",
        "Bahasa Dagang Klasik",
      ],
      correctIndex: 0,
      explanationId: `Penutur asli menyebut bahasa ${language.name} sebagai ${language.nativeName}.`,
    },
    {
      id: `${language.code}-gen-3`,
      promptId:
        sectionNumber === 1
          ? `Dalam tahap fondasi Section 1 (${language.name}), strategi terbaik agar pelafalan terdengar seperti penutur asli adalah...`
          : sectionNumber === 2
            ? `Saat memesan minuman di kafe lokal wilayah ${language.region}, pendekatan paling natural adalah...`
            : `Saat bertanya arah di stasiun atau pasar lokal dalam bahasa ${language.name}, langkah paling efektif adalah...`,
      options:
        sectionNumber === 1
          ? [
              "Mendengarkan audio penutur asli, meniru ritme suku kata, lalu menyusun frasa utuh",
              "Menghafal daftar kata terpisah tanpa pernah mengucapkannya",
              "Menggunakan terjemahan kata per kata yang kaku secara langsung",
              "Menghindari latihan intonasi kalimat",
            ]
          : sectionNumber === 2
            ? [
                "Membuka dengan sapaan hangat lokal lalu memakai ungkapan sopan yang ringkas",
                "Langsung menyebut angka tanpa menyapa pelayan",
                "Memakai kalimat buku teks yang sangat panjang dan kaku",
                "Tidak mendengarkan pertanyaan balik dari kasir",
              ]
            : [
                "Mengawali dengan 'permisi' sopan lalu menyebut tujuan tempat/harga secara jelas",
                "Berbicara terlalu cepat tanpa konteks tempat",
                "Menebak platform kereta tanpa konfirmasi",
                "Menghindari pertanyaan klarifikasi",
              ],
      correctIndex: 0,
      explanationId: `Penguasaan frasa situasional ${language.name} membuat percakapan terdengar jauh lebih alami.`,
    },
    {
      id: `${language.code}-gen-4`,
      promptId: `Jika penutur asli ${language.name} menyapa kamu dengan "${language.greeting}", respons terbaik untuk membuka obrolan hangat adalah...`,
      targetPhrase: language.greeting,
      options: [
        "Menjawab dengan sapaan balik yang ramah dan menyebutkan kabar hari ini",
        "Diam saja tanpa membalas sapaan",
        "Langsung menanyakan harga tiket pulang",
        "Menutup pembicaraan seketika",
      ],
      correctIndex: 0,
      explanationId: "Membalas sapaan dengan hangat membangun kenyamanan langsung dalam percakapan lokal.",
    },
    {
      id: `${language.code}-gen-5`,
      promptId:
        sectionNumber === 1
          ? `Mengapa memahami arti per kata sekaligus arti kalimat utuh sangat penting di Section 1 bahasa ${language.name}?`
          : sectionNumber === 2
            ? `Apa tujuan utama latihan Roleplay Kafe di Section 2 bahasa ${language.name}?`
            : `Apa keterampilan inti yang diukur pada akhir Section 3 bahasa ${language.name}?`,
      options:
        sectionNumber === 1
          ? [
              "Agar paham struktur kalimat natural sekaligus fleksibel mengganti kosakata",
              "Supaya tidak perlu belajar mengucapkan kalimat sama sekali",
              "Agar bisa mengabaikan tanda baca dan nada",
              "Hanya untuk mengisi waktu luang tanpa konteks",
            ]
          : sectionNumber === 2
            ? [
                "Melatih respons spontan dalam transaksi dan basa-basi harian yang akrab",
                "Menghafal teori tata bahasa kuno tanpa praktik",
                "Membaca dokumen hukum yang rumit",
                "Menghitung kurs mata uang internasional",
              ]
            : [
                "Kemampuan navigasi kota, tawar-menawar sopan, dan menyusun rencana akhir pekan secara alami",
                "Menulis puisi klasik berhalaman-halaman",
                "Mengingat tanggal sejarah abad pertengahan",
                "Mengetik tanpa membaca artinya",
              ],
      correctIndex: 0,
      explanationId: `Target utama Superlingo adalah membuatmu siap berkomunikasi secara alami dalam situasi nyata berbahasa ${language.name}.`,
    },
  ];

  for (const gq of genericPool) {
    if (questions.length >= 5) break;
    questions.push(gq);
  }

  return questions.slice(0, 5);
}

function buildLevelSectionQuiz(
  language: LanguageItem,
  sectionNumber: number,
  level: Exclude<DifficultyLevel, "beginner" | "kids">
): SectionQuizQuestion[] {
  const levelLabel = level === "advanced" ? "Advanced" : "Intermediate";
  const questions: SectionQuizQuestion[] = [];
  const unitOneNodeId = level === "intermediate" ? "int-u1-n1" : "adv-u1-n1";
  const curatedLevelExercises = getCuratedExercisesForLevel(
    language.code,
    unitOneNodeId,
    level
  );

  // Use curated Intermediate/Advanced exercises in Section 1 when available
  if (sectionNumber === 1 && curatedLevelExercises && curatedLevelExercises.length > 0) {
    curatedLevelExercises.slice(0, 2).forEach((ex, idx) => {
      const fallbackDistractors = [
        "Maaf, saya harus membatalkan pertemuan hari ini.",
        "Tolong tunjukkan jalan menuju pintu keluar stasiun.",
        "Berapa biaya tambahan untuk tas bawaan ini?",
      ];
      const otherMeanings = curatedLevelExercises
        .filter((o) => o.id !== ex.id)
        .map((o) => o.indonesianPrompt);
      const distractors = [...otherMeanings, ...fallbackDistractors]
        .filter((d) => d !== ex.indonesianPrompt)
        .slice(0, 3);
      const correctPos = idx % 4;
      const opts = [...distractors];
      opts.splice(correctPos, 0, ex.indonesianPrompt);
      questions.push({
        id: `${language.code}-${level}-s1-cur-${idx}`,
        promptId: `[${levelLabel}] Apa arti paling tepat dari ungkapan ${language.name} berikut: "${ex.targetSentence}"?`,
        targetPhrase: ex.targetSentence,
        romanization: ex.romanization,
        options: opts.slice(0, 4),
        correctIndex: correctPos,
        explanationId: ex.nativeNote,
      });
    });
  }

  // Pull real target-language dialogue lines & options from ROLEPLAY_SCRIPTS
  const pack = ROLEPLAY_SCRIPTS[language.code] || ROLEPLAY_SCRIPTS.en;
  const scenarioOrder =
    sectionNumber === 1
      ? (["friends", "cafe"] as const)
      : sectionNumber === 2
        ? (["market", "friends"] as const)
        : (["transit", "market"] as const);

  const allPoolEntries = Object.values(pack.scenarios).flatMap((sc) =>
    sc.steps.flatMap((step) => [
      { target: step.prompt, indonesian: step.translationId },
      ...step.options.map((opt) => ({
        target: opt.target,
        indonesian: opt.indonesian,
      })),
    ])
  );

  let stepQuestionIdx = 0;
  for (const scenarioId of scenarioOrder) {
    const scenario = pack.scenarios[scenarioId];
    if (!scenario) continue;
    const targetStepIdx =
      level === "advanced"
        ? Math.max(0, scenario.steps.length - 1)
        : Math.min(scenario.steps.length - 1, 1);
    const step = scenario.steps[targetStepIdx];
    const optIdx =
      level === "advanced"
        ? Math.max(0, step.options.length - 1)
        : Math.min(step.options.length - 1, 1);
    const chosenOption = step.options[optIdx] || step.options[0];
    const targetPhrase = chosenOption ? chosenOption.target : step.prompt;
    const correctIndonesian = chosenOption
      ? chosenOption.indonesian
      : step.translationId;

    const distractorSet = new Set<string>();
    for (const entry of allPoolEntries) {
      if (
        entry.indonesian &&
        entry.indonesian !== correctIndonesian &&
        distractorSet.size < 3
      ) {
        distractorSet.add(entry.indonesian);
      }
    }
    const extraDistractors = [
      "Permisi, di mana ruang tunggu keberangkatan berikutnya?",
      "Maaf, bisakah Anda mengulangi penjelasannya lebih pelan?",
      "Saya lebih memilih jadwal yang lebih fleksibel minggu depan.",
    ];
    for (const extra of extraDistractors) {
      if (distractorSet.size >= 3) break;
      if (extra !== correctIndonesian) distractorSet.add(extra);
    }

    const correctPos = (stepQuestionIdx + sectionNumber) % 4;
    const opts = Array.from(distractorSet).slice(0, 3);
    opts.splice(correctPos, 0, correctIndonesian);

    questions.push({
      id: `${language.code}-${level}-s${sectionNumber}-rp-${stepQuestionIdx}`,
      promptId: `[${levelLabel}] Dalam percakapan ${language.name} (${scenarioId}), apa maksud respons "${targetPhrase}"?`,
      targetPhrase,
      options: opts.slice(0, 4),
      correctIndex: correctPos,
      explanationId: `Pada level ${levelLabel}, frasa "${targetPhrase}" dipakai penutur asli ${language.name} untuk menyatakan "${correctIndonesian}".`,
    });
    stepQuestionIdx += 1;
  }

  // Pragmatic & structure questions tailored to Intermediate vs Advanced
  const pragmaticPool: SectionQuizQuestion[] =
    level === "advanced"
      ? [
          {
            id: `${language.code}-adv-prag-1`,
            promptId: `[Advanced · Section ${sectionNumber}] Mengapa penutur asli ${language.name} membedakan register formal dan kasual saat berbicara dengan rekan baru vs sahabat dekat?`,
            options: [
              "Untuk menjaga kesopanan sosial, kedekatan emosional, dan ketepatan konteks budaya",
              "Karena kata kerja hanya boleh dipakai dalam situasi formal saja",
              "Agar kalimat selalu terdengar kaku seperti dokumen hukum",
              "Supaya tidak perlu menggunakan kata penghubung sama sekali",
            ],
            correctIndex: 0,
            explanationId: `Pada tahap Advanced bahasa ${language.name} (${language.nativeName}), ketepatan register sama pentingnya dengan tata bahasa.`,
          },
          {
            id: `${language.code}-adv-prag-2`,
            promptId: `[Advanced · Section ${sectionNumber}] Saat menyampaikan ketidaksetujuan atau negosiasi halus dalam bahasa ${language.name}, strategi terbaik adalah...`,
            options: [
              "Mengakui poin lawan bicara lebih dulu, lalu memakai penanda kontras yang sopan",
              "Memotong pembicaraan dengan satu kata penolakan keras",
              "Menghindari penyebutan alasan agar terdengar misterius",
              "Mengulang frasa dasar berulang kali tanpa variasi",
            ],
            correctIndex: 0,
            explanationId: "Menggunakan penanda kontras & kalimat pelunak menjaga alur negosiasi tetap profesional dan persuasif.",
          },
          {
            id: `${language.code}-adv-prag-3`,
            promptId: `[Advanced · Section ${sectionNumber}] Apa keunggulan memakai ungkapan idiomatik natural dalam percakapan ${language.name} tingkat lanjut?`,
            options: [
              "Menyampaikan nuansa sikap dan opini secara ringkas seperti penutur asli",
              "Menghilangkan seluruh arti kalimat agar tidak dipahami",
              "Mengganti semua kata benda menjadi angka",
              "Membuat percakapan hanya cocok untuk anak kecil",
            ],
            correctIndex: 0,
            explanationId: `Penguasaan idiom dan wacana kompleks membantu kamu terdengar fasih dan autentik dalam bahasa ${language.name}.`,
          },
        ]
      : [
          {
            id: `${language.code}-int-prag-1`,
            promptId: `[Intermediate · Section ${sectionNumber}] Apa fungsi utama kata penghubung sebab-akibat ('karena', 'jadi', 'walaupun') di level Intermediate bahasa ${language.name}?`,
            options: [
              "Menghubungkan dua ide menjadi percakapan yang mengalir dan logis",
              "Menghapus subjek dari seluruh kalimat",
              "Mengubah kata kerja menjadi tanda baca",
              "Membatasi percakapan hanya satu kata per giliran",
            ],
            correctIndex: 0,
            explanationId: `Pada level Intermediate, kamu beralih dari frasa terpisah ke kalimat utuh berpenghubung dalam bahasa ${language.name}.`,
          },
          {
            id: `${language.code}-int-prag-2`,
            promptId: `[Intermediate · Section ${sectionNumber}] Saat meminta penyesuaian pesanan atau klarifikasi jadwal di situasi sehari-hari ${language.name}, cara paling tepat adalah...`,
            options: [
              "Menggunakan frasa pembuka sopan lalu menyebut permintaan secara spesifik",
              "Berbicara tanpa konteks dan langsung menutup pembicaraan",
              "Hanya menyebutkan sapaan pembuka berulang-ulang",
              "Menolak menjawab pertanyaan balik dari lawan bicara",
            ],
            correctIndex: 0,
            explanationId: "Kombinasi pembuka sopan dan rincian spesifik membuat interaksi harian di kafe, toko, atau stasiun berjalan mulus.",
          },
          {
            id: `${language.code}-int-prag-3`,
            promptId: `[Intermediate · Section ${sectionNumber}] Jika ada perubahan rencana atau keterlambatan transportasi, fokus utama respons Intermediate berbahasa ${language.name} adalah...`,
            options: [
              "Menjelaskan situasi dengan tenang serta menanyakan alternatif waktu atau rute",
              "Menghafal alfabet dasar dari awal",
              "Diam saja tanpa memberi kabar kepada lawan bicara",
              "Menggunakan istilah hukum klasik yang tidak umum",
            ],
            correctIndex: 0,
            explanationId: `Di Section ${sectionNumber} Intermediate, kemampuan menjelaskan masalah ringan dan mencari solusi sangat diutamakan.`,
          },
        ];

  for (const pq of pragmaticPool) {
    if (questions.length >= 5) break;
    questions.push(pq);
  }

  return questions.slice(0, 5);
}

export function getSectionQuizQuestions(
  language: LanguageItem,
  sectionNumber: number,
  level: DifficultyLevel = "beginner"
): SectionQuizQuestion[] {
  try {
    if (level === "kids") {
      const kidsQs = buildKidsSectionQuizQuestions(language, sectionNumber);
      if (kidsQs.length > 0) {
        return kidsQs.slice(0, 5);
      }
      return buildDynamicFallbackQuiz(language, 1);
    }
    if (level !== "beginner") {
      return buildLevelSectionQuiz(language, sectionNumber, level);
    }
    const curated = CURATED_SECTION_QUIZZES[language.code]?.[sectionNumber];
    if (curated && curated.length >= 5) {
      return curated.slice(0, 5);
    }
    return buildDynamicFallbackQuiz(language, sectionNumber);
  } catch {
    return buildDynamicFallbackQuiz(language, 1);
  }
}
