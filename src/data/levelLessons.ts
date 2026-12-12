import { ROLEPLAY_SCRIPTS } from "../../shared/roleplay";
import type {
  DifficultyLevel,
  ExerciseItem,
  JourneyNode,
  LanguageItem,
} from "../types";
import { getKidsExercisesForNode } from "./kidsLessons";
import { CURATED_EXERCISES, LANGUAGES } from "./languages";

const LEVEL_CURATED_EXERCISES: Record<
  DifficultyLevel,
  Record<string, Record<string, ExerciseItem[]>>
> = {
  kids: {},
  beginner: CURATED_EXERCISES,
  intermediate: {
    ja: {
      "int-u1-n1": [
        {
          id: "ja-int-u1-1",
          type: "word-bank",
          indonesianPrompt:
            "Karena minggu ini pekerjaannya sibuk, saya agak capek belakangan ini.",
          targetSentence: "今週は仕事が忙しいので、ちょっと疲れています。",
          romanization: "Konshuu wa shigoto ga isogashii node, chotto tsukarete imasu.",
          words: ["今週は", "仕事が", "忙しいので、", "ちょっと", "疲れています。"],
          distractors: ["昨日", "安くて", "食べます"],
          wordBreakdown: [
            { token: "今週は", reading: "konshuu wa", meaningId: "minggu ini" },
            { token: "仕事が", reading: "shigoto ga", meaningId: "pekerjaan" },
            { token: "忙しいので、", reading: "isogashii node", meaningId: "karena sibuk" },
            { token: "ちょっと", reading: "chotto", meaningId: "sedikit / agak" },
            { token: "疲れています。", reading: "tsukarete imasu", meaningId: "sedang lelah" },
          ],
          nativeNote:
            "Pola '~node' dipakai untuk menjelaskan alasan secara halus dan natural dalam percakapan sehari-hari di Jepang.",
        },
        {
          id: "ja-int-u1-2",
          type: "speak",
          indonesianPrompt:
            "Kalau akhir pekan nanti ada waktu, mau minum kopi bareng?",
          targetSentence: "週末に時間があったら、一緒にコーヒーでも飲みませんか。",
          romanization: "Shuumatsu ni jikan ga attara, issho ni koohii demo nomimasen ka.",
          words: ["週末に", "時間が", "あったら、", "一緒に", "コーヒーでも", "飲みませんか。"],
          distractors: ["毎日", "帰ります"],
          wordBreakdown: [
            { token: "週末に", reading: "shuumatsu ni", meaningId: "di akhir pekan" },
            { token: "時間があったら、", reading: "jikan ga attara", meaningId: "kalau ada waktu" },
            { token: "一緒に", reading: "issho ni", meaningId: "bersama" },
            { token: "コーヒーでも", reading: "koohii demo", meaningId: "kopi atau semacamnya" },
            { token: "飲みませんか。", reading: "nomimasen ka", meaningId: "mau minum?" },
          ],
          nativeNote:
            "Menambahkan partikel 'demo' setelah 'koohii' membuat ajakan terasa santai dan tidak memaksa lawan bicara.",
        },
        {
          id: "ja-int-u1-3",
          type: "word-bank",
          indonesianPrompt:
            "Menurutku kafe yang dekat stasiun lebih tenang daripada tempat ini.",
          targetSentence: "駅の近くのカフェの方がここより静かだと思います。",
          romanization: "Eki no chikaku no kafe no hou ga koko yori shizuka da to omoimasu.",
          words: ["駅の", "近くの", "カフェの方が", "ここより", "静かだと", "思います。"],
          distractors: ["高い", "昨日", "とても"],
          wordBreakdown: [
            { token: "駅の近くの", reading: "eki no chikaku no", meaningId: "yang dekat stasiun" },
            { token: "カフェの方が", reading: "kafe no hou ga", meaningId: "kafe itu lebih..." },
            { token: "ここより", reading: "koko yori", meaningId: "daripada di sini" },
            { token: "静かだと", reading: "shizuka da to", meaningId: "tenang" },
            { token: "思います。", reading: "omoimasu", meaningId: "menurut saya" },
          ],
          nativeNote:
            "Pola perbandingan 'A no hou ga B yori ...' sangat sering dipakai saat membandingkan dua tempat atau pilihan.",
        },
      ],
    },
    ko: {
      "int-u1-n1": [
        {
          id: "ko-int-u1-1",
          type: "word-bank",
          indonesianPrompt:
            "Maaf, apakah bisa dibuat tidak terlalu manis?",
          targetSentence: "혹시 덜 달게 만들어 주실 수 있나요?",
          romanization: "Hoksi deol dalge mandeureo jusil su innayo?",
          words: ["혹시", "덜", "달게", "만들어", "주실", "수", "있나요?"],
          distractors: ["내일", "아주", "비싸요"],
          wordBreakdown: [
            { token: "혹시", reading: "hoksi", meaningId: "kalau boleh tahu / apakah bisa" },
            { token: "덜 달게", reading: "deol dalge", meaningId: "kurang manis" },
            { token: "만들어", reading: "mandeureo", meaningId: "dibuatkan" },
            { token: "주실 수 있나요?", reading: "jusil su innayo", meaningId: "bisakah Anda?" },
          ],
          nativeNote:
            "Mengawali permintaan dengan 'Hoksi' dan menutup dengan '-eojusil su innayo' membuat kalimat terdengar sopan dan natural.",
        },
        {
          id: "ko-int-u1-2",
          type: "speak",
          indonesianPrompt:
            "Karena cuacanya cerah, saya berencana jalan kaki ke taman.",
          targetSentence: "날씨가 좋아서 공원까지 걸어갈 생각이에요.",
          romanization: "Nalssiga joaseo gongwonkkaji georeogal saenggagieyo.",
          words: ["날씨가", "좋아서", "공원까지", "걸어갈", "생각이에요."],
          distractors: ["어제", "지하철"],
          wordBreakdown: [
            { token: "날씨가 좋아서", reading: "nalssiga joaseo", meaningId: "karena cuacanya bagus" },
            { token: "공원까지", reading: "gongwonkkaji", meaningId: "sampai ke taman" },
            { token: "걸어갈 생각이에요.", reading: "georeogal saenggagieyo", meaningId: "berencana jalan kaki" },
          ],
          nativeNote:
            "Pola '-(eu)l saenggagieyo' adalah cara paling umum bagi penutur asli Korea untuk menyatakan niat atau rencana ringan.",
        },
        {
          id: "ko-int-u1-3",
          type: "word-bank",
          indonesianPrompt:
            "Walaupun tempat ini agak ramai, kopinya tetap paling enak.",
          targetSentence: "여기가 좀 시끄럽지만 커피는 제일 맛있어요.",
          romanization: "Yeogiga jom sikkeureopjiman keopineun jeil masisseoyo.",
          words: ["여기가", "좀", "시끄럽지만", "커피는", "제일", "맛있어요."],
          distractors: ["조용하고", "내일", "가끔"],
          wordBreakdown: [
            { token: "여기가 좀", reading: "yeogiga jom", meaningId: "di sini agak" },
            { token: "시끄럽지만", reading: "sikkeureopjiman", meaningId: "berisik, tetapi" },
            { token: "커피는", reading: "keopineun", meaningId: "kopinya" },
            { token: "제일 맛있어요.", reading: "jeil masisseoyo", meaningId: "paling enak" },
          ],
          nativeNote:
            "Akhiran '-jiman' menghubungkan dua informasi yang kontras dengan rapi dalam satu kalimat.",
        },
      ],
    },
    es: {
      "int-u1-n1": [
        {
          id: "es-int-u1-1",
          type: "word-bank",
          indonesianPrompt:
            "Kalau akhir pekan ini kamu ada waktu, mau coba kedai baru itu?",
          targetSentence: "Si tienes tiempo este fin de semana, ¿vamos a probar esa cafetería nueva?",
          romanization: "si TYE-nes TYEM-po ES-te fin de se-MA-na, BA-mos a pro-BAR E-sa ka-fe-te-RI-a NWE-va",
          words: ["Si", "tienes", "tiempo", "este", "fin", "de", "semana,", "¿vamos", "a", "probar", "esa", "cafetería", "nueva?"],
          distractors: ["ayer", "nunca", "trabaja"],
          wordBreakdown: [
            { token: "Si tienes tiempo", reading: "si tye-nes tyem-po", meaningId: "kalau kamu punya waktu" },
            { token: "este fin de semana,", reading: "es-te fin de se-ma-na", meaningId: "akhir pekan ini" },
            { token: "¿vamos a probar", reading: "ba-mos a pro-bar", meaningId: "mau kita coba" },
            { token: "esa cafetería nueva?", reading: "e-sa ka-fe-te-ri-a nwe-va", meaningId: "kafe baru itu?" },
          ],
          nativeNote:
            "Penutur asli Spanyol memakai '¿vamos a + infinitif?' sebagai ajakan santai yang sangat akrab.",
        },
        {
          id: "es-int-u1-2",
          type: "speak",
          indonesianPrompt:
            "Sebenarnya saya lebih suka datang lebih pagi supaya tidak terlalu ramai.",
          targetSentence: "La verdad es que prefiero venir temprano para evitar tanta gente.",
          romanization: "la ver-DAD es ke pre-FYE-ro ve-NIR tem-PRA-no pa-ra e-vi-TAR TAN-ta HEN-te",
          words: ["La", "verdad", "es", "que", "prefiero", "venir", "temprano", "para", "evitar", "tanta", "gente."],
          distractors: ["tarde", "anoche"],
          wordBreakdown: [
            { token: "La verdad es que", reading: "la ver-dad es ke", meaningId: "sebenarnya / jujur saja" },
            { token: "prefiero venir temprano", reading: "pre-fye-ro ve-nir tem-pra-no", meaningId: "lebih suka datang pagi" },
            { token: "para evitar tanta gente.", reading: "pa-ra e-vi-tar tan-ta hen-te", meaningId: "supaya menghindari keramaian" },
          ],
          nativeNote:
            "'La verdad es que...' adalah pembuka kalimat favorit penutur asli untuk menyampaikan preferensi pribadi dengan ramah.",
        },
        {
          id: "es-int-u1-3",
          type: "word-bank",
          indonesianPrompt:
            "Tadi saya sudah pesan roti, tetapi pelayannya lupa membawakan kopinya.",
          targetSentence: "Pedí un pan hace un rato, pero se olvidaron de traerme el café.",
          romanization: "pe-DI un pan A-se un RA-to, PE-ro se ol-vi-DA-ron de tra-ER-me el ka-FE",
          words: ["Pedí", "un", "pan", "hace", "un", "rato,", "pero", "se", "olvidaron", "de", "traerme", "el", "café."],
          distractors: ["mañana", "siempre", "duermo"],
          wordBreakdown: [
            { token: "Pedí un pan", reading: "pe-di un pan", meaningId: "saya pesan roti" },
            { token: "hace un rato,", reading: "a-se un ra-to", meaningId: "beberapa waktu lalu" },
            { token: "pero se olvidaron de", reading: "pe-ro se ol-vi-da-ron de", meaningId: "tapi mereka lupa" },
            { token: "traerme el café.", reading: "tra-er-me el ka-fe", meaningId: "membawakan kopi saya" },
          ],
          nativeNote:
            "Struktur lampau 'Pedí...' + 'hace un rato' sangat berguna saat menjelaskan kejadian yang baru saja berlangsung.",
        },
      ],
    },
    fr: {
      "int-u1-n1": [
        {
          id: "fr-int-u1-1",
          type: "word-bank",
          indonesianPrompt:
            "Karena hujan terus sejak pagi, saya memilih bekerja dari kafe.",
          targetSentence: "Comme il pleut depuis ce matin, j'ai choisi de travailler au café.",
          romanization: "kom il plo de-pwi se ma-teng, zhe shwa-zi de tra-va-ye o ka-fe",
          words: ["Comme", "il", "pleut", "depuis", "ce", "matin,", "j'ai", "choisi", "de", "travailler", "au", "café."],
          distractors: ["demain", "jamais", "soleil"],
          wordBreakdown: [
            { token: "Comme il pleut", reading: "kom il plo", meaningId: "karena hujan" },
            { token: "depuis ce matin,", reading: "de-pwi se ma-teng", meaningId: "sejak pagi ini" },
            { token: "j'ai choisi de travailler", reading: "zhe shwa-zi de tra-va-ye", meaningId: "saya memilih bekerja" },
            { token: "au café.", reading: "o ka-fe", meaningId: "di kafe" },
          ],
          nativeNote:
            "Meletakkan 'Comme...' di awal kalimat adalah cara paling elegan dan natural untuk memberi alasan dalam bahasa Prancis.",
        },
        {
          id: "fr-int-u1-2",
          type: "speak",
          indonesianPrompt:
            "Menurut kamu apakah tempat ini cocok untuk rapat singkat?",
          targetSentence: "À ton avis, est-ce que cet endroit convient pour une courte réunion ?",
          romanization: "a ton a-vi, es-ke set an-drwa kon-vyeng pur un kurt re-u-nyon",
          words: ["À", "ton", "avis,", "est-ce", "que", "cet", "endroit", "convient", "pour", "une", "courte", "réunion", "?"],
          distractors: ["hier", "manger"],
          wordBreakdown: [
            { token: "À ton avis,", reading: "a ton a-vi", meaningId: "menurut kamu" },
            { token: "cet endroit convient", reading: "set an-drwa kon-vyeng", meaningId: "tempat ini cocok" },
            { token: "pour une courte réunion ?", reading: "pur un kurt re-u-nyon", meaningId: "untuk rapat singkat?" },
          ],
          nativeNote:
            "'À ton avis' terdengar jauh lebih alami saat meminta pendapat teman dibanding menerjemahkan kata per kata.",
        },
      ],
    },
    en: {
      "int-u1-n1": [
        {
          id: "en-int-u1-1",
          type: "word-bank",
          indonesianPrompt:
            "Sejujurnya aku lagi agak keteteran kerjaan minggu ini, tapi tetap semangat.",
          targetSentence: "To be honest, I've been swamped with work this week, though I'm hanging in there.",
          romanization: "tu bi A-nest, aiv bin swompt widh werk dhis wik",
          words: ["To", "be", "honest,", "I've", "been", "swamped", "with", "work", "this", "week,", "though", "I'm", "hanging", "in", "there."],
          distractors: ["yesterday", "never", "bored"],
          wordBreakdown: [
            { token: "To be honest,", reading: "tu bi a-nest", meaningId: "sejujurnya" },
            { token: "I've been swamped", reading: "aiv bin swompt", meaningId: "aku lagi sibuk banget" },
            { token: "with work this week,", reading: "widh werk dhis wik", meaningId: "sama kerjaan minggu ini" },
            { token: "though I'm hanging in there.", reading: "dhou aim hang-ing in dher", meaningId: "tapi masih bisa bertahan/jalan terus" },
          ],
          nativeNote:
            "'Swamped with work' dan 'hanging in there' adalah dua ungkapan kasual menengah yang sangat sering dipakai native speaker.",
        },
        {
          id: "en-int-u1-2",
          type: "speak",
          indonesianPrompt:
            "Kira-kira lebih baik kita berangkat lebih awal supaya tidak kena macet.",
          targetSentence: "We'd probably be better off leaving early so we don't hit traffic.",
          romanization: "wid PRA-ba-bli bi BE-ter of LI-ving ER-li",
          words: ["We'd", "probably", "be", "better", "off", "leaving", "early", "so", "we", "don't", "hit", "traffic."],
          distractors: ["late", "drove"],
          wordBreakdown: [
            { token: "We'd probably be better off", reading: "wid pra-ba-bli bi be-ter of", meaningId: "sebaiknya kita" },
            { token: "leaving early", reading: "li-ving er-li", meaningId: "berangkat lebih awal" },
            { token: "so we don't hit traffic.", reading: "sou wi dont hit tra-fik", meaningId: "supaya nggak kena macet" },
          ],
          nativeNote:
            "'Hit traffic' adalah kolokasi alami (alih-alih 'meet traffic jam').",
        },
      ],
    },
  },
  advanced: {
    ja: {
      "adv-u1-n1": [
        {
          id: "ja-adv-u1-1",
          type: "word-bank",
          indonesianPrompt:
            "Perkataan Anda memang masuk akal, tetapi tergantung situasinya sudut pandang lain juga perlu dipertimbangkan.",
          targetSentence: "おっしゃる通りですが、状況によっては別の視点も踏まえるべきかもしれません。",
          romanization: "Ossharu toori desu ga, joukyou ni yotte wa betsu no shiten mo fumaeru beki kamo shiremasen.",
          words: ["おっしゃる通りですが、", "状況によっては", "別の視点も", "踏まえるべき", "かもしれません。"],
          distractors: ["昨日", "美味しい", "すぐ"],
          wordBreakdown: [
            { token: "おっしゃる通りですが、", reading: "ossharu toori desu ga", meaningId: "memang benar seperti kata Anda, namun" },
            { token: "状況によっては", reading: "joukyou ni yotte wa", meaningId: "tergantung situasinya" },
            { token: "別の視点も", reading: "betsu no shiten mo", meaningId: "sudut pandang lain juga" },
            { token: "踏まえるべきかもしれません。", reading: "fumaeru beki kamo shiremasen", meaningId: "mungkin perlu dipertimbangkan" },
          ],
          nativeNote:
            "Dalam diskusi profesional Jepang, membuka sanggahan dengan 'Ossharu toori desu ga...' (Anda benar, tetapi...) menjaga harmoni komunikasi tanpa terdengar konfrontatif.",
        },
        {
          id: "adv-adv-u1-2",
          type: "speak",
          indonesianPrompt:
            "Meskipun jadwalnya agak padat, sepertinya kita masih bisa menanganinya kalau prioritasnya jelas.",
          targetSentence: "スケジュールは少々タイトですが、優先順位さえ明確なら十分対応できそうです。",
          romanization: "Sukejuuru wa shoushou taito desu ga, yuusen jun'i sae meikaku nara juubun taiou dekisou desu.",
          words: ["スケジュールは", "少々タイトですが、", "優先順位さえ", "明確なら", "十分対応できそうです。"],
          distractors: ["無理です", "忘れた"],
          wordBreakdown: [
            { token: "少々タイトですが、", reading: "shoushou taito desu ga", meaningId: "agak ketat, tetapi" },
            { token: "優先順位さえ明確なら", reading: "yuusen jun'i sae meikaku nara", meaningId: "asalkan prioritasnya jelas" },
            { token: "十分対応できそうです。", reading: "juubun taiou dekisou desu", meaningId: "kelihatannya bisa ditangani dengan baik" },
          ],
          nativeNote:
            "Pola '~sae ... nara' menekankan syarat kunci ('asalkan...') secara elegan dalam percakapan tingkat lanjut.",
        },
      ],
    },
    ko: {
      "adv-u1-n1": [
        {
          id: "ko-adv-u1-1",
          type: "word-bank",
          indonesianPrompt:
            "Pendapat tersebut juga ada benarnya, namun jika dilihat dalam jangka panjang kita perlu lebih berhati-hati.",
          targetSentence: "그 말씀도 일리가 있지만, 장기적으로 보면 조금 더 신중할 필요가 있어요.",
          romanization: "Geu malsseumdo illiga itjiman, janggijeogeuro bomyeon jogeum deo sinjunghal piryoga isseoyo.",
          words: ["그", "말씀도", "일리가", "있지만,", "장기적으로", "보면", "조금", "더", "신중할", "필요가", "있어요."],
          distractors: ["어제", "갑자기", "쉽네요"],
          wordBreakdown: [
            { token: "그 말씀도 일리가 있지만,", reading: "geu malsseumdo illiga itjiman", meaningId: "perkataan itu juga masuk akal, namun" },
            { token: "장기적으로 보면", reading: "janggijeogeuro bomyeon", meaningId: "jika dilihat dalam jangka panjang" },
            { token: "조금 더 신중할 필요가 있어요.", reading: "jogeum deo sinjunghal piryoga isseoyo", meaningId: "perlu sedikit lebih berhati-hati" },
          ],
          nativeNote:
            "Idiom 'illiga itda' (ada benarnya / masuk akal) sangat halus dipakai saat memberi pandangan berbeda dalam diskusi Korea.",
        },
        {
          id: "ko-adv-u1-2",
          type: "speak",
          indonesianPrompt:
            "Awalnya sempat terasa canggung, tapi begitu mengobrol suasananya langsung mencair.",
          targetSentence: "처음에는 다소 어색했는데 대화를 나누다 보니 금방 분위기가 풀렸어요.",
          romanization: "Cheoeumeneun daso eosaekhaenneunde daehwareul nanuda boni geumbang bunwigiga pullyeosseoyo.",
          words: ["처음에는", "다소", "어색했는데", "대화를", "나누다", "보니", "금방", "분위기가", "풀렸어요."],
          distractors: ["내일", "맛있어서"],
          wordBreakdown: [
            { token: "다소 어색했는데", reading: "daso eosaekhaenneunde", meaningId: "sempat agak canggung, lalu" },
            { token: "대화를 나누다 보니", reading: "daehwareul nanuda boni", meaningId: "seiring mengobrol ternyata" },
            { token: "금방 분위기가 풀렸어요.", reading: "geumbang bunwigiga pullyeosseoyo", meaningId: "suasananya cepat mencair" },
          ],
          nativeNote:
            "Ungkapan 'bunwigiga pullida' (suasana mencair) adalah kolokasi alami tingkat lanjut yang tidak ditemukan di buku pemula.",
        },
      ],
    },
    es: {
      "adv-u1-n1": [
        {
          id: "es-adv-u1-1",
          type: "word-bank",
          indonesianPrompt:
            "Sebagus apa pun tempat ini, hari ini saya lebih ingin mencoba sesuatu yang berbeda.",
          targetSentence: "Por mucho que me encante este sitio, hoy preferiría probar algo distinto.",
          romanization: "por MU-cho ke me en-KAN-te ES-te SI-tyo, oy pre-fe-ri-RI-a pro-BAR AL-go dis-TIN-to",
          words: ["Por", "mucho", "que", "me", "encante", "este", "sitio,", "hoy", "preferiría", "probar", "algo", "distinto."],
          distractors: ["ayer", "siempre", "comimos"],
          wordBreakdown: [
            { token: "Por mucho que me encante", reading: "por mu-cho ke me en-kan-te", meaningId: "sebesar apa pun aku menyukai (subjungtif)" },
            { token: "este sitio,", reading: "es-te si-tyo", meaningId: "tempat ini" },
            { token: "hoy preferiría probar", reading: "oy pre-fe-ri-ri-a pro-bar", meaningId: "hari ini aku lebih memilih mencoba" },
            { token: "algo distinto.", reading: "al-go dis-tin-to", meaningId: "sesuatu yang berbeda" },
          ],
          nativeNote:
            "Kombinasi 'Por mucho que + subjuntivo' dan bentuk kondisional 'preferiría' menunjukkan penguasaan nuansa bahasa Spanyol tingkat lanjut.",
        },
        {
          id: "es-adv-u1-2",
          type: "speak",
          indonesianPrompt:
            "Kalau dipikir-pikir lagi, keputusan itu justru memberi dampak positif jangka panjang.",
          targetSentence: "Pensándolo bien, aquella decisión terminó teniendo un impacto muy positivo a largo plazo.",
          romanization: "pen-SAN-do-lo byen, a-KE-ya de-si-SYON ter-mi-NO te-NYEN-do un im-PAK-to muy po-si-TI-vo",
          words: ["Pensándolo", "bien,", "aquella", "decisión", "terminó", "teniendo", "un", "impacto", "muy", "positivo", "a", "largo", "plazo."],
          distractors: ["nunca", "ayer"],
          wordBreakdown: [
            { token: "Pensándolo bien,", reading: "pen-san-do-lo byen", meaningId: "kalau dipikir-pikir lagi" },
            { token: "terminó teniendo", reading: "ter-mi-no te-nyen-do", meaningId: "akhirnya memiliki" },
            { token: "a largo plazo.", reading: "a lar-go pla-so", meaningId: "dalam jangka panjang" },
          ],
          nativeNote:
            "'Pensándolo bien' dan 'a largo plazo' membuat argumen terdengar matang dan terstruktur.",
        },
      ],
    },
    fr: {
      "adv-u1-n1": [
        {
          id: "fr-adv-u1-1",
          type: "word-bank",
          indonesianPrompt:
            "Meskipun proyeknya menantang, hasilnya sangat sepadan jika kita melihat gambaran besarnya.",
          targetSentence: "Bien que le projet soit exigeant, le résultat en vaut vraiment la peine avec du recul.",
          romanization: "byeng ke le pro-zhe swa eg-zi-zhan, le re-zul-ta an vo vre-man la pen",
          words: ["Bien", "que", "le", "projet", "soit", "exigeant,", "le", "résultat", "en", "vaut", "vraiment", "la", "peine", "avec", "du", "recul."],
          distractors: ["demain", "jamais", "facile"],
          wordBreakdown: [
            { token: "Bien que le projet soit", reading: "byeng ke le pro-zhe swa", meaningId: "meskipun proyeknya (subjungtif)" },
            { token: "en vaut vraiment la peine", reading: "an vo vre-man la pen", meaningId: "benar-benar sepadan" },
            { token: "avec du recul.", reading: "a-vek du re-kul", meaningId: "jika dilihat dari sudut pandang lebih luas" },
          ],
          nativeNote:
            "Idiom 'en valoir la peine' (sepadan) dan 'avec du recul' (dengan perspektif matang) sangat khas penutur asli terpelajar.",
        },
      ],
    },
    en: {
      "adv-u1-n1": [
        {
          id: "en-adv-u1-1",
          type: "word-bank",
          indonesianPrompt:
            "Sekilas ide itu terdengar menjanjikan, tetapi pelaksanaannya jauh lebih rumit dari yang terlihat.",
          targetSentence: "On the surface it sounds promising, yet pulling it off is far trickier than it looks.",
          romanization: "on dhe SER-fes it saunds PRA-mi-sing",
          words: ["On", "the", "surface", "it", "sounds", "promising,", "yet", "pulling", "it", "off", "is", "far", "trickier", "than", "it", "looks."],
          distractors: ["yesterday", "always", "simply"],
          wordBreakdown: [
            { token: "On the surface", reading: "on dhe ser-fes", meaningId: "sekilas / di permukaan" },
            { token: "pulling it off", reading: "pul-ing it of", meaningId: "mewujudkannya / mengeksekusinya" },
            { token: "far trickier than it looks.", reading: "far tri-ki-er dhan it luks", meaningId: "jauh lebih rumit dari kelihatannya" },
          ],
          nativeNote:
            "Phrasal verb 'pull it off' (berhasil mewujudkan hal sulit) dan penanda kontras 'on the surface ... yet' sangat efektif untuk diskusi tingkat lanjut.",
        },
      ],
    },
  },
};

function tokenizeSentenceForLevel(sentence: string): string[] {
  const trimmed = sentence.trim();
  if (!trimmed) return [];
  const spaceTokens = trimmed.split(/\s+/).filter(Boolean);
  if (spaceTokens.length >= 3) return spaceTokens;
  // CJK / Thai without spaces: split smoothly into 2-4 readable chunks
  const chars = Array.from(trimmed);
  if (chars.length <= 4) return chars;
  const chunkSize = Math.max(2, Math.ceil(chars.length / 4));
  const chunks: string[] = [];
  for (let i = 0; i < chars.length; i += chunkSize) {
    chunks.push(chars.slice(i, i + chunkSize).join(""));
  }
  return chunks;
}

export function getCuratedExercisesForLevel(
  languageCode: string,
  nodeId: string,
  level: DifficultyLevel
): ExerciseItem[] | null {
  try {
    if (level === "kids") {
      const langObj =
        LANGUAGES.find((l) => l.code === languageCode) || LANGUAGES[0];
      const kidsEx = getKidsExercisesForNode(langObj, nodeId);
      return kidsEx.length > 0 ? kidsEx : null;
    }
    const byLevel = LEVEL_CURATED_EXERCISES[level]?.[languageCode]?.[nodeId];
    if (byLevel && byLevel.length > 0) {
      return byLevel;
    }
    // If user is on intermediate/advanced and taps a specific unit node, check unit-1 opener for that level too
    if (level !== "beginner" && nodeId.endsWith("-n1")) {
      const unitOneKey = level === "intermediate" ? "int-u1-n1" : "adv-u1-n1";
      const match = LEVEL_CURATED_EXERCISES[level]?.[languageCode]?.[unitOneKey];
      if (match && match.length > 0 && nodeId === unitOneKey) {
        return match;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function buildFallbackLevelExercises(
  language: LanguageItem,
  node: JourneyNode,
  level: DifficultyLevel
): ExerciseItem[] {
  if (level === "kids") {
    try {
      return getKidsExercisesForNode(language, node.id);
    } catch {
      // fall through cleanly
    }
  }
  const pack = ROLEPLAY_SCRIPTS[language.code] || ROLEPLAY_SCRIPTS.en;
  const lowerTitle = `${node.title} ${node.scenarioTitle}`.toLowerCase();
  const scenarioId =
    lowerTitle.includes("café") || lowerTitle.includes("cafe") || lowerTitle.includes("coffee")
      ? "cafe"
      : lowerTitle.includes("food") || lowerTitle.includes("market") || lowerTitle.includes("request")
        ? "market"
        : lowerTitle.includes("train") || lowerTitle.includes("transit") || lowerTitle.includes("delay")
          ? "transit"
          : "friends";

  const script = pack.scenarios[scenarioId] || pack.scenarios.cafe;
  const stepIndexOffset = level === "advanced" ? 2 : level === "intermediate" ? 1 : 0;

  const maxIdx = Math.max(0, script.steps.length - 1);
  const pickedSteps = [
    script.steps[Math.min(maxIdx, stepIndexOffset)],
    script.steps[Math.min(maxIdx, (stepIndexOffset + 1) % script.steps.length)],
    script.steps[Math.min(maxIdx, stepIndexOffset + 1)],
  ].filter(Boolean);

  const levelNotePrefix =
    level === "advanced"
      ? "Fokus Advanced: perhatikan nuansa register, idiom, serta alur kalimat penutur asli."
      : level === "intermediate"
        ? "Fokus Intermediate: latih kalimat penghubung dan respons percakapan harian yang lebih lengkap."
        : "Fokus Beginner: pahami struktur kalimat inti agar terdengar santai dan natural.";

  const exercises: ExerciseItem[] = pickedSteps.map((step, idx) => {
    const optIdx = level === "advanced" ? Math.min(2, step.options.length - 1) : level === "intermediate" ? Math.min(1, step.options.length - 1) : 0;
    const chosenOpt = step.options[optIdx];
    const targetSentence = chosenOpt ? chosenOpt.target : step.prompt;
    const indonesianPrompt = chosenOpt ? chosenOpt.indonesian : step.translationId;
    const words = tokenizeSentenceForLevel(targetSentence);
    const otherOptWords = step.options
      .filter((_, i) => i !== optIdx)
      .flatMap((o) => tokenizeSentenceForLevel(o.target))
      .filter((w) => !words.includes(w));
    const distractors = Array.from(new Set(otherOptWords)).slice(0, 2);

    return {
      id: `${language.code}-${level}-${node.id}-fb-${idx}`,
      type: idx === 1 ? "speak" : "word-bank",
      indonesianPrompt,
      targetSentence,
      romanization: "",
      words,
      distractors,
      wordBreakdown: words.map((w) => ({
        token: w,
        reading: "",
        meaningId: "ketuk untuk dengar",
      })),
      nativeNote: `${levelNotePrefix} (${node.title} · ${language.name})`,
    };
  });

  return exercises;
}
