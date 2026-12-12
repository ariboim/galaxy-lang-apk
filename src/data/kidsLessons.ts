import type { ExerciseItem, JourneyUnit, LanguageItem } from "../types";
import { KIDS_NUMBERS_1_TO_20, type KidsNumberEntry } from "./kidsNumbersByLang";
import {
  KIDS_VOCAB_BY_LANG,
  type KidsLangVocabPack,
  type KidsTuple,
} from "./kidsVocabByLang";

export interface KidsGameQuestion {
  id: string;
  categoryLabel: string;
  emoji: string;
  targetWord: string;
  reading?: string;
  meaningId: string;
  choices: {
    id: string;
    emoji: string;
    labelId: string;
  }[];
  correctIndex: number;
  tipId: string;
}

export interface KidsSectionQuizItem {
  id: string;
  promptId: string;
  targetPhrase?: string;
  romanization?: string;
  options: string[];
  correctIndex: number;
  explanationId: string;
}

export const KIDS_JOURNEY_UNITS: JourneyUnit[] = [
  {
    id: "kids-unit-1",
    number: 1,
    title: "Unit 1 · Greetings & Polite Words",
    description:
      "Halo, Selamat pagi, Terima kasih, Maaf, Sampai jumpa, dan memperkenalkan nama sendiri.",
    accentBg: "bg-amber-500",
    accentBorder: "border-amber-700",
    nodes: [
      {
        id: "kids-u1-n1",
        unitId: "kids-unit-1",
        title: "Sapaan & Kata Sopan",
        subtitle: "Halo, Selamat pagi, Terima kasih, Maaf",
        kind: "lesson",
        xpReward: 25,
        scenarioTitle: "Menyapa dengan Ramah",
        scenarioContext:
          "Belajar menyapa teman, berterima kasih, meminta maaf, dan berpamitan dengan ceria.",
        offset: "center",
      },
      {
        id: "kids-u1-n2",
        unitId: "kids-unit-1",
        title: "Kenalkan Namaku",
        subtitle: "Nama saya... & Sampai jumpa!",
        kind: "speak",
        xpReward: 30,
        scenarioTitle: "Perkenalan Anak Ceria",
        scenarioContext:
          "Latih suara untuk mengucapkan sapaan ramah dan memperkenalkan nama dengan percaya diri.",
        offset: "right",
      },
    ],
  },
  {
    id: "kids-unit-2",
    number: 2,
    title: "Unit 2 · Numbers (1–20) & Colors",
    description:
      "Berhitung 1 sampai 20 serta mengenal 8 warna ceria (Merah, Biru, Kuning, Hijau, Putih, Hitam, Oranye, Merah muda).",
    accentBg: "bg-sky-500",
    accentBorder: "border-sky-700",
    nodes: [
      {
        id: "kids-u2-n1",
        unitId: "kids-unit-2",
        title: "Angka 1–20 Ceria",
        subtitle: "Berhitung 1 sampai 20 + cara baca",
        kind: "lesson",
        xpReward: 30,
        scenarioTitle: "Petualangan Angka 1–20",
        scenarioContext:
          "Mengenal angka 1 sampai 20 beserta bunyi pelafalan penutur asli.",
        offset: "left",
      },
      {
        id: "kids-u2-n2",
        unitId: "kids-unit-2",
        title: "Warna Pelangi",
        subtitle: "Merah, Biru, Kuning, Hijau & lainnya",
        kind: "lesson",
        xpReward: 30,
        scenarioTitle: "Mengenal Warna Favorit",
        scenarioContext:
          "Menyebutkan 8 warna dasar dengan pengucapan sederhana dan pilihan ceria.",
        offset: "center",
      },
    ],
  },
  {
    id: "kids-unit-3",
    number: 3,
    title: "Unit 3 · Animals & Nature",
    description:
      "Kucing, Anjing, Burung, Ikan, Gajah, Matahari, Bulan, Bintang, Pohon, dan Bunga.",
    accentBg: "bg-emerald-500",
    accentBorder: "border-emerald-700",
    nodes: [
      {
        id: "kids-u3-n1",
        unitId: "kids-unit-3",
        title: "Hewan Sahabat Kita",
        subtitle: "Kucing, Anjing, Burung, Ikan, Gajah",
        kind: "lesson",
        xpReward: 30,
        scenarioTitle: "Mengenal Hewan Lucu",
        scenarioContext:
          "Belajar nama-nama hewan populer lengkap dengan arti dan audio pelafalan.",
        offset: "right",
      },
      {
        id: "kids-u3-n2",
        unitId: "kids-unit-3",
        title: "Matahari, Bulan & Alam",
        subtitle: "Matahari, Bulan, Bintang, Pohon, Bunga",
        kind: "speak",
        xpReward: 35,
        scenarioTitle: "Menjelajah Alam Sekitar",
        scenarioContext:
          "Mengenal benda langit dan tumbuhan sambil latihan mendengarkan dan menirukan suara.",
        offset: "center",
      },
    ],
  },
  {
    id: "kids-unit-4",
    number: 4,
    title: "Unit 4 · Family & Friends",
    description:
      "Ibu, Ayah, Kakak/Adik, Kakek, Nenek, Teman, dan Guru di rumah maupun sekolah.",
    accentBg: "bg-violet-500",
    accentBorder: "border-violet-700",
    nodes: [
      {
        id: "kids-u4-n1",
        unitId: "kids-unit-4",
        title: "Keluarga Tersayang",
        subtitle: "Ibu, Ayah, Kakak/Adik, Kakek, Nenek",
        kind: "lesson",
        xpReward: 30,
        scenarioTitle: "Mengenal Anggota Keluarga",
        scenarioContext:
          "Menyebutkan panggilan sayang untuk keluarga di rumah dengan pelafalan alami.",
        offset: "left",
      },
      {
        id: "kids-u4-n2",
        unitId: "kids-unit-4",
        title: "Teman & Guru Hebat",
        subtitle: "Teman, Guru & sapaan di kelas",
        kind: "speak",
        xpReward: 35,
        scenarioTitle: "Menyapa Teman & Guru",
        scenarioContext:
          "Berlatih mengucapkan kata Teman, Guru, dan sapaan hangat di sekolah.",
        offset: "center",
      },
    ],
  },
  {
    id: "kids-unit-5",
    number: 5,
    title: "Unit 5 · Food, Drinks & Daily Objects",
    description:
      "Apel, Pisang, Susu, Air, Roti, Nasi, serta Buku, Tas, Bola, dan Pensil.",
    accentBg: "bg-rose-500",
    accentBorder: "border-rose-700",
    nodes: [
      {
        id: "kids-u5-n1",
        unitId: "kids-unit-5",
        title: "Buah, Susu & Makanan",
        subtitle: "Apel, Pisang, Susu, Air, Roti, Nasi",
        kind: "lesson",
        xpReward: 30,
        scenarioTitle: "Sarapan & Camilan Sehat",
        scenarioContext:
          "Mengenal nama buah, minuman, dan makanan favorit sehari-hari.",
        offset: "right",
      },
      {
        id: "kids-u5-n2",
        unitId: "kids-unit-5",
        title: "Benda di Tas Sekolah",
        subtitle: "Buku, Tas, Bola, Pensil",
        kind: "lesson",
        xpReward: 35,
        scenarioTitle: "Perlengkapan Belajar & Bermain",
        scenarioContext:
          "Belajar menyebutkan barang-barang yang sering dibawa anak setiap hari.",
        offset: "center",
      },
    ],
  },
  {
    id: "kids-unit-6",
    number: 6,
    title: "Unit 6 · Simple Daily Expressions",
    description:
      "Kalimat sederhana anak: Saya suka..., Ini warna biru, Ayo bermain!, Saya lapar, Apa kabar?, Bagus sekali!",
    accentBg: "bg-teal-500",
    accentBorder: "border-teal-700",
    nodes: [
      {
        id: "kids-u6-n1",
        unitId: "kids-unit-6",
        title: "Kalimat Pendek Ceria",
        subtitle: "Saya suka..., Ini warna biru, Ayo bermain!",
        kind: "lesson",
        xpReward: 35,
        scenarioTitle: "Berbicara dengan Kalimat Sederhana",
        scenarioContext:
          "Menyusun kalimat pendek tentang hal favorit, warna, dan ajakan bermain.",
        offset: "left",
      },
      {
        id: "kids-u6-n2",
        unitId: "kids-unit-6",
        title: "Ekspresi Harian Anak",
        subtitle: "Saya lapar, Apa kabar?, Bagus sekali!",
        kind: "speak",
        xpReward: 40,
        scenarioTitle: "Praktik Ekspresi Sehari-hari",
        scenarioContext:
          "Mengucapkan perasaan lapar, menanyakan kabar, dan memberi pujian seru.",
        offset: "center",
      },
      {
        id: "kids-u6-chest",
        unitId: "kids-unit-6",
        title: "Peti Bintang For Kids",
        subtitle: "Hadiah kelulusan +50 XP",
        kind: "chest",
        xpReward: 50,
        scenarioTitle: "Perayaan Bintang Kecil",
        scenarioContext:
          "Hadiah spesial setelah menyelesaikan seluruh materi For Kids!",
        offset: "center",
      },
    ],
  },
];

export function getKidsVocabPack(languageCode: string): KidsLangVocabPack {
  try {
    const clean = (languageCode || "en").trim().toLowerCase();
    return KIDS_VOCAB_BY_LANG[clean] || KIDS_VOCAB_BY_LANG.en;
  } catch {
    return KIDS_VOCAB_BY_LANG.en;
  }
}

export function getKidsNumbersList(languageCode: string): KidsNumberEntry[] {
  try {
    const clean = (languageCode || "en").trim().toLowerCase();
    return KIDS_NUMBERS_1_TO_20[clean] || KIDS_NUMBERS_1_TO_20.en;
  } catch {
    return KIDS_NUMBERS_1_TO_20.en;
  }
}

function tokenizeSimpleSentence(sentence: string): string[] {
  try {
    const trimmed = sentence.trim();
    if (!trimmed) return [];
    const bySpace = trimmed.split(/\s+/).filter(Boolean);
    if (bySpace.length >= 2) return bySpace;
    const chars = Array.from(trimmed);
    if (chars.length <= 4) return chars;
    const chunkSize = Math.max(2, Math.ceil(chars.length / 3));
    const chunks: string[] = [];
    for (let i = 0; i < chars.length; i += chunkSize) {
      chunks.push(chars.slice(i, i + chunkSize).join(""));
    }
    return chunks;
  } catch {
    return [sentence];
  }
}

interface KidsConcept {
  key: string;
  emoji: string;
  meaningId: string;
  tuple: KidsTuple;
}

function makeMcExercise(params: {
  id: string;
  languageName: string;
  target: KidsConcept;
  distractors: KidsConcept[];
  note: string;
  extraBreakdown?: { token: string; reading: string; meaningId: string }[];
}): ExerciseItem {
  const pool = [params.target, ...params.distractors.slice(0, 3)];
  // Deterministic rotation so correct option isn't always index 0
  const shift =
    params.id
      .split("")
      .reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % pool.length;
  const rotated = [...pool.slice(shift), ...pool.slice(0, shift)];
  const correctChoiceIndex = rotated.findIndex((item) => item.key === params.target.key);

  return {
    id: params.id,
    type: "multiple-choice",
    indonesianPrompt: `Pilih kata ${params.languageName} yang artinya "${params.target.meaningId}" ${params.target.emoji}:`,
    targetSentence: params.target.tuple[0],
    romanization: params.target.tuple[1],
    words: [params.target.tuple[0]],
    distractors: params.distractors.slice(0, 3).map((d) => d.tuple[0]),
    choices: rotated.map((c) => ({
      text: c.tuple[0],
      reading: c.tuple[1],
      meaningId: c.meaningId,
      emoji: c.emoji,
    })),
    correctChoiceIndex: Math.max(0, correctChoiceIndex),
    wordBreakdown: params.extraBreakdown || [
      {
        token: params.target.tuple[0],
        reading: params.target.tuple[1],
        meaningId: params.target.meaningId,
      },
    ],
    nativeNote: params.note,
  };
}

function makeSpeakExercise(params: {
  id: string;
  meaningId: string;
  tuple: KidsTuple;
  note: string;
}): ExerciseItem {
  const tokens = tokenizeSimpleSentence(params.tuple[0]);
  return {
    id: params.id,
    type: "speak",
    indonesianPrompt: `Ucapkan atau ketik kalimat: "${params.meaningId}"`,
    targetSentence: params.tuple[0],
    romanization: params.tuple[1],
    words: tokens,
    distractors: [],
    wordBreakdown: [
      {
        token: params.tuple[0],
        reading: params.tuple[1],
        meaningId: params.meaningId,
      },
    ],
    nativeNote: params.note,
  };
}

function makeWordBankExercise(params: {
  id: string;
  meaningId: string;
  tuple: KidsTuple;
  distractors: string[];
  note: string;
}): ExerciseItem {
  const words = tokenizeSimpleSentence(params.tuple[0]);
  return {
    id: params.id,
    type: "word-bank",
    indonesianPrompt: `Susun kata untuk: "${params.meaningId}"`,
    targetSentence: params.tuple[0],
    romanization: params.tuple[1],
    words,
    distractors: params.distractors.filter((d) => !words.includes(d)).slice(0, 2),
    wordBreakdown: words.map((w) => ({
      token: w,
      reading: "",
      meaningId: "ketuk untuk dengar",
    })),
    nativeNote: params.note,
  };
}

export function getKidsExercisesForNode(
  language: LanguageItem,
  nodeId: string
): ExerciseItem[] {
  try {
    const pack = getKidsVocabPack(language.code);
    const nums = getKidsNumbersList(language.code);
    const langName = language.name;

    switch (nodeId) {
      // UNIT 1: Greetings & Polite Words
      case "kids-u1-n1": {
        const items: KidsConcept[] = [
          { key: "hello", emoji: "👋", meaningId: "Halo", tuple: pack.hello },
          { key: "goodMorning", emoji: "☀️", meaningId: "Selamat pagi", tuple: pack.goodMorning },
          { key: "thankYou", emoji: "🙏", meaningId: "Terima kasih", tuple: pack.thankYou },
          { key: "sorry", emoji: "💛", meaningId: "Maaf", tuple: pack.sorry },
          { key: "bye", emoji: "🙋", meaningId: "Sampai jumpa", tuple: pack.bye },
        ];
        return items.map((target, idx) =>
          makeMcExercise({
            id: `kids-${language.code}-u1n1-${idx}`,
            languageName: langName,
            target,
            distractors: items.filter((i) => i.key !== target.key),
            note: `Kata sapaan ramah ${langName}: "${target.tuple[0]}" dibaca "${target.tuple[1]}" artinya "${target.meaningId}".`,
          })
        );
      }
      case "kids-u1-n2": {
        return [
          makeSpeakExercise({
            id: `kids-${language.code}-u1n2-0`,
            meaningId: "Halo!",
            tuple: pack.hello,
            note: `Ucapkan "${pack.hello[0]}" (${pack.hello[1]}) dengan senyum ramah!`,
          }),
          makeSpeakExercise({
            id: `kids-${language.code}-u1n2-1`,
            meaningId: "Selamat pagi!",
            tuple: pack.goodMorning,
            note: `Sapaan pagi dalam ${langName}: "${pack.goodMorning[0]}" (${pack.goodMorning[1]}).`,
          }),
          makeSpeakExercise({
            id: `kids-${language.code}-u1n2-2`,
            meaningId: "Nama saya Budi.",
            tuple: pack.myNameIs,
            note: `Ganti "Budi" dengan namamu sendiri untuk memperkenalkan diri!`,
          }),
          makeSpeakExercise({
            id: `kids-${language.code}-u1n2-3`,
            meaningId: "Sampai jumpa!",
            tuple: pack.bye,
            note: `Ucapkan "${pack.bye[0]}" (${pack.bye[1]}) saat berpamitan dengan teman.`,
          }),
        ];
      }

      // UNIT 2: Numbers 1–20 & Colors
      case "kids-u2-n1": {
        const numberBreakdown1to10 = nums.slice(0, 10).map((n, i) => ({
          token: n[0],
          reading: n[1],
          meaningId: `Angka ${i + 1}`,
        }));
        const numberBreakdown11to20 = nums.slice(10, 20).map((n, i) => ({
          token: n[0],
          reading: n[1],
          meaningId: `Angka ${i + 11}`,
        }));

        const picks = [0, 2, 4, 9, 14, 19]; // 1, 3, 5, 10, 15, 20
        return picks.map((numIdx, qIdx) => {
          const targetNum = nums[numIdx] || ["one", "wan"];
          const distractorNums = [
            nums[(numIdx + 1) % nums.length],
            nums[(numIdx + 3) % nums.length],
            nums[(numIdx + 6) % nums.length],
          ];
          const targetConcept: KidsConcept = {
            key: `num-${numIdx + 1}`,
            emoji: "🔢",
            meaningId: `Angka ${numIdx + 1}`,
            tuple: targetNum,
          };
          const distractorConcepts: KidsConcept[] = distractorNums.map((d, dIdx) => ({
            key: `d-${numIdx}-${dIdx}`,
            emoji: "🔢",
            meaningId: "angka lain",
            tuple: d,
          }));
          return makeMcExercise({
            id: `kids-${language.code}-u2n1-${qIdx}`,
            languageName: langName,
            target: targetConcept,
            distractors: distractorConcepts,
            extraBreakdown: numIdx < 10 ? numberBreakdown1to10 : numberBreakdown11to20,
            note: `Ketuk chip angka di bawah untuk mendengarkan urutan angka ${
              numIdx < 10 ? "1–10" : "11–20"
            } dalam bahasa ${langName}!`,
          });
        });
      }
      case "kids-u2-n2": {
        const colors: KidsConcept[] = [
          { key: "red", emoji: "🔴", meaningId: "Merah", tuple: pack.red },
          { key: "blue", emoji: "🔵", meaningId: "Biru", tuple: pack.blue },
          { key: "yellow", emoji: "🟡", meaningId: "Kuning", tuple: pack.yellow },
          { key: "green", emoji: "🟢", meaningId: "Hijau", tuple: pack.green },
          { key: "white", emoji: "⚪", meaningId: "Putih", tuple: pack.white },
          { key: "black", emoji: "⚫", meaningId: "Hitam", tuple: pack.black },
          { key: "orange", emoji: "🟠", meaningId: "Oranye", tuple: pack.orange },
          { key: "pink", emoji: "🩷", meaningId: "Merah muda", tuple: pack.pink },
        ];
        return [colors[0], colors[1], colors[2], colors[3], colors[6], colors[7]].map(
          (target, idx) =>
            makeMcExercise({
              id: `kids-${language.code}-u2n2-${idx}`,
              languageName: langName,
              target,
              distractors: colors.filter((c) => c.key !== target.key),
              extraBreakdown: colors.map((c) => ({
                token: `${c.emoji} ${c.tuple[0]}`,
                reading: c.tuple[1],
                meaningId: c.meaningId,
              })),
              note: `Warna ${target.meaningId} dalam ${langName} adalah "${target.tuple[0]}" (${target.tuple[1]}). Lihat juga daftar 8 warna di rincian kata!`,
            })
        );
      }

      // UNIT 3: Animals & Nature
      case "kids-u3-n1": {
        const animals: KidsConcept[] = [
          { key: "cat", emoji: "🐱", meaningId: "Kucing", tuple: pack.cat },
          { key: "dog", emoji: "🐶", meaningId: "Anjing", tuple: pack.dog },
          { key: "bird", emoji: "🐦", meaningId: "Burung", tuple: pack.bird },
          { key: "fish", emoji: "🐟", meaningId: "Ikan", tuple: pack.fish },
          { key: "elephant", emoji: "🐘", meaningId: "Gajah", tuple: pack.elephant },
        ];
        return animals.map((target, idx) =>
          makeMcExercise({
            id: `kids-${language.code}-u3n1-${idx}`,
            languageName: langName,
            target,
            distractors: animals.filter((a) => a.key !== target.key),
            note: `${target.emoji} ${target.meaningId} dalam ${langName} disebut "${target.tuple[0]}" (${target.tuple[1]}).`,
          })
        );
      }
      case "kids-u3-n2": {
        const nature: KidsConcept[] = [
          { key: "sun", emoji: "🌞", meaningId: "Matahari", tuple: pack.sun },
          { key: "moon", emoji: "🌙", meaningId: "Bulan", tuple: pack.moon },
          { key: "star", emoji: "⭐", meaningId: "Bintang", tuple: pack.star },
          { key: "tree", emoji: "🌳", meaningId: "Pohon", tuple: pack.tree },
          { key: "flower", emoji: "🌸", meaningId: "Bunga", tuple: pack.flower },
        ];
        return [
          makeMcExercise({
            id: `kids-${language.code}-u3n2-0`,
            languageName: langName,
            target: nature[0],
            distractors: nature.slice(1, 4),
            note: `Matahari bersinar cerah: "${pack.sun[0]}" (${pack.sun[1]}).`,
          }),
          makeMcExercise({
            id: `kids-${language.code}-u3n2-1`,
            languageName: langName,
            target: nature[1],
            distractors: [nature[0], nature[2], nature[3]],
            note: `Bulan di malam hari: "${pack.moon[0]}" (${pack.moon[1]}).`,
          }),
          makeMcExercise({
            id: `kids-${language.code}-u3n2-2`,
            languageName: langName,
            target: nature[2],
            distractors: [nature[0], nature[3], nature[4]],
            note: `Bintang berkelip: "${pack.star[0]}" (${pack.star[1]}).`,
          }),
          makeMcExercise({
            id: `kids-${language.code}-u3n2-3`,
            languageName: langName,
            target: nature[4],
            distractors: [nature[0], nature[1], nature[3]],
            extraBreakdown: nature.map((n) => ({
              token: `${n.emoji} ${n.tuple[0]}`,
              reading: n.tuple[1],
              meaningId: n.meaningId,
            })),
            note: `Pohon = "${pack.tree[0]}" (${pack.tree[1]}), Bunga = "${pack.flower[0]}" (${pack.flower[1]}).`,
          }),
          makeSpeakExercise({
            id: `kids-${language.code}-u3n2-4`,
            meaningId: "Bintang",
            tuple: pack.star,
            note: `Ucapkan "${pack.star[0]}" (${pack.star[1]}) dengan suara lantang!`,
          }),
        ];
      }

      // UNIT 4: Family & Friends
      case "kids-u4-n1": {
        const family: KidsConcept[] = [
          { key: "mother", emoji: "👩", meaningId: "Ibu", tuple: pack.mother },
          { key: "father", emoji: "👨", meaningId: "Ayah", tuple: pack.father },
          { key: "sibling", emoji: "👧", meaningId: "Kakak / Adik", tuple: pack.sibling },
          { key: "grandpa", emoji: "👴", meaningId: "Kakek", tuple: pack.grandpa },
          { key: "grandma", emoji: "👵", meaningId: "Nenek", tuple: pack.grandma },
        ];
        return family.map((target, idx) =>
          makeMcExercise({
            id: `kids-${language.code}-u4n1-${idx}`,
            languageName: langName,
            target,
            distractors: family.filter((f) => f.key !== target.key),
            note: `Panggilan untuk ${target.meaningId} dalam ${langName}: "${target.tuple[0]}" (${target.tuple[1]}).`,
          })
        );
      }
      case "kids-u4-n2": {
        const school: KidsConcept[] = [
          { key: "friend", emoji: "🤝", meaningId: "Teman", tuple: pack.friend },
          { key: "teacher", emoji: "👩‍🏫", meaningId: "Guru", tuple: pack.teacher },
          { key: "hello", emoji: "👋", meaningId: "Halo", tuple: pack.hello },
          { key: "thankYou", emoji: "🙏", meaningId: "Terima kasih", tuple: pack.thankYou },
        ];
        return [
          makeMcExercise({
            id: `kids-${language.code}-u4n2-0`,
            languageName: langName,
            target: school[0],
            distractors: school.slice(1, 4),
            note: `Teman bermain dan belajar: "${pack.friend[0]}" (${pack.friend[1]}).`,
          }),
          makeMcExercise({
            id: `kids-${language.code}-u4n2-1`,
            languageName: langName,
            target: school[1],
            distractors: [school[0], school[2], school[3]],
            note: `Guru di sekolah: "${pack.teacher[0]}" (${pack.teacher[1]}).`,
          }),
          makeSpeakExercise({
            id: `kids-${language.code}-u4n2-2`,
            meaningId: "Terima kasih!",
            tuple: pack.thankYou,
            note: `Jangan lupa ucapkan "${pack.thankYou[0]}" (${pack.thankYou[1]}) kepada guru dan teman!`,
          }),
        ];
      }

      // UNIT 5: Food, Drinks & Daily Objects
      case "kids-u5-n1": {
        const foods: KidsConcept[] = [
          { key: "apple", emoji: "🍎", meaningId: "Apel", tuple: pack.apple },
          { key: "banana", emoji: "🍌", meaningId: "Pisang", tuple: pack.banana },
          { key: "milk", emoji: "🥛", meaningId: "Susu", tuple: pack.milk },
          { key: "water", emoji: "💧", meaningId: "Air", tuple: pack.water },
          { key: "bread", emoji: "🍞", meaningId: "Roti", tuple: pack.bread },
          { key: "rice", emoji: "🍚", meaningId: "Nasi", tuple: pack.rice },
        ];
        return foods.map((target, idx) =>
          makeMcExercise({
            id: `kids-${language.code}-u5n1-${idx}`,
            languageName: langName,
            target,
            distractors: foods.filter((f) => f.key !== target.key),
            note: `${target.emoji} ${target.meaningId} dalam ${langName} adalah "${target.tuple[0]}" (${target.tuple[1]}).`,
          })
        );
      }
      case "kids-u5-n2": {
        const objs: KidsConcept[] = [
          { key: "book", emoji: "📘", meaningId: "Buku", tuple: pack.book },
          { key: "bag", emoji: "🎒", meaningId: "Tas", tuple: pack.bag },
          { key: "ball", emoji: "⚽", meaningId: "Bola", tuple: pack.ball },
          { key: "pencil", emoji: "✏️", meaningId: "Pensil", tuple: pack.pencil },
        ];
        return objs.map((target, idx) =>
          makeMcExercise({
            id: `kids-${language.code}-u5n2-${idx}`,
            languageName: langName,
            target,
            distractors: objs.filter((o) => o.key !== target.key),
            note: `${target.emoji} ${target.meaningId} dalam ${langName}: "${target.tuple[0]}" (${target.tuple[1]}).`,
          })
        );
      }

      // UNIT 6: Simple Daily Expressions
      case "kids-u6-n1": {
        return [
          makeWordBankExercise({
            id: `kids-${language.code}-u6n1-0`,
            meaningId: "Saya suka apel.",
            tuple: pack.iLikeApple,
            distractors: [pack.banana[0], pack.blue[0]],
            note: `Kalimat kesukaan: "${pack.iLikeApple[0]}" (${pack.iLikeApple[1]}) = Saya suka apel.`,
          }),
          makeWordBankExercise({
            id: `kids-${language.code}-u6n1-1`,
            meaningId: "Ini warna biru.",
            tuple: pack.thisIsBlue,
            distractors: [pack.red[0], pack.cat[0]],
            note: `Menunjukkan warna: "${pack.thisIsBlue[0]}" (${pack.thisIsBlue[1]}) = Ini warna biru.`,
          }),
          makeWordBankExercise({
            id: `kids-${language.code}-u6n1-2`,
            meaningId: "Ayo bermain!",
            tuple: pack.letsPlay,
            distractors: [pack.book[0], pack.pencil[0]],
            note: `Ajak teman bermain dengan ceria: "${pack.letsPlay[0]}" (${pack.letsPlay[1]}).`,
          }),
        ];
      }
      case "kids-u6-n2": {
        return [
          makeSpeakExercise({
            id: `kids-${language.code}-u6n2-0`,
            meaningId: "Saya lapar.",
            tuple: pack.iAmHungry,
            note: `Bilang ke ibu/ayah saat lapar: "${pack.iAmHungry[0]}" (${pack.iAmHungry[1]}).`,
          }),
          makeSpeakExercise({
            id: `kids-${language.code}-u6n2-1`,
            meaningId: "Apa kabar?",
            tuple: pack.howAreYou,
            note: `Bertanya kabar teman: "${pack.howAreYou[0]}" (${pack.howAreYou[1]}).`,
          }),
          makeSpeakExercise({
            id: `kids-${language.code}-u6n2-2`,
            meaningId: "Bagus sekali!",
            tuple: pack.greatJob,
            note: `Beri semangat untuk dirimu dan temanmu: "${pack.greatJob[0]}" (${pack.greatJob[1]})!`,
          }),
        ];
      }
      default: {
        return getKidsExercisesForNode(language, "kids-u1-n1");
      }
    }
  } catch {
    const enPack = KIDS_VOCAB_BY_LANG.en;
    return [
      makeMcExercise({
        id: "kids-safe-fallback",
        languageName: language?.name || "English",
        target: { key: "hello", emoji: "👋", meaningId: "Halo", tuple: enPack.hello },
        distractors: [
          { key: "thankYou", emoji: "🙏", meaningId: "Terima kasih", tuple: enPack.thankYou },
          { key: "apple", emoji: "🍎", meaningId: "Apel", tuple: enPack.apple },
          { key: "cat", emoji: "🐱", meaningId: "Kucing", tuple: enPack.cat },
        ],
        note: "Ketuk tombol suara untuk mendengar pelafalan dengan jelas!",
      }),
    ];
  }
}

const packHelper = {
  sleepOrBookFallback(pack: KidsLangVocabPack): string {
    return pack.book[0];
  },
};

// Patch reference cleanly so TypeScript stays strict
function getExtraDistractorForU6(pack: KidsLangVocabPack): string {
  return packHelper.sleepOrBookFallback(pack);
}
void getExtraDistractorForU6;

export function buildKidsFunGameQuestions(
  language: LanguageItem,
  roundCount = 5
): KidsGameQuestion[] {
  try {
    const pack = getKidsVocabPack(language.code);
    const nums = getKidsNumbersList(language.code);

    const bank: Array<{
      id: string;
      categoryLabel: string;
      emoji: string;
      meaningId: string;
      tuple: KidsTuple;
      tipId: string;
    }> = [
      { id: "cat", categoryLabel: "Hewan", emoji: "🐱", meaningId: "Kucing", tuple: pack.cat, tipId: `Kucing dalam ${language.name} adalah "${pack.cat[0]}" (${pack.cat[1]}).` },
      { id: "dog", categoryLabel: "Hewan", emoji: "🐶", meaningId: "Anjing", tuple: pack.dog, tipId: `Anjing dalam ${language.name} adalah "${pack.dog[0]}" (${pack.dog[1]}).` },
      { id: "elephant", categoryLabel: "Hewan", emoji: "🐘", meaningId: "Gajah", tuple: pack.elephant, tipId: `Gajah dalam ${language.name} adalah "${pack.elephant[0]}" (${pack.elephant[1]}).` },
      { id: "sun", categoryLabel: "Alam", emoji: "🌞", meaningId: "Matahari", tuple: pack.sun, tipId: `Matahari bersinar cerah: "${pack.sun[0]}" (${pack.sun[1]}).` },
      { id: "star", categoryLabel: "Alam", emoji: "⭐", meaningId: "Bintang", tuple: pack.star, tipId: `Bintang di langit: "${pack.star[0]}" (${pack.star[1]}).` },
      { id: "red", categoryLabel: "Warna", emoji: "🔴", meaningId: "Merah", tuple: pack.red, tipId: `Warna merah: "${pack.red[0]}" (${pack.red[1]}).` },
      { id: "blue", categoryLabel: "Warna", emoji: "🔵", meaningId: "Biru", tuple: pack.blue, tipId: `Warna biru: "${pack.blue[0]}" (${pack.blue[1]}).` },
      { id: "apple", categoryLabel: "Buah", emoji: "🍎", meaningId: "Apel", tuple: pack.apple, tipId: `Buah apel: "${pack.apple[0]}" (${pack.apple[1]}).` },
      { id: "banana", categoryLabel: "Buah", emoji: "🍌", meaningId: "Pisang", tuple: pack.banana, tipId: `Buah pisang: "${pack.banana[0]}" (${pack.banana[1]}).` },
      { id: "milk", categoryLabel: "Minuman", emoji: "🥛", meaningId: "Susu", tuple: pack.milk, tipId: `Minum susu sehat: "${pack.milk[0]}" (${pack.milk[1]}).` },
      { id: "book", categoryLabel: "Sekolah", emoji: "📘", meaningId: "Buku", tuple: pack.book, tipId: `Buku belajar: "${pack.book[0]}" (${pack.book[1]}).` },
      { id: "ball", categoryLabel: "Mainan", emoji: "⚽", meaningId: "Bola", tuple: pack.ball, tipId: `Bermain bola: "${pack.ball[0]}" (${pack.ball[1]}).` },
      { id: "num5", categoryLabel: "Angka", emoji: "5️⃣", meaningId: "Angka Lima (5)", tuple: nums[4] || ["five", "faiv"], tipId: `Angka 5 dalam ${language.name} adalah "${(nums[4] || ["five"])[0]}".` },
    ];

    // Shuffle with timestamp/random entropy for fresh rounds
    const shuffled = [...bank];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    return shuffled.slice(0, roundCount).map((item, idx) => {
      const others = bank.filter((b) => b.id !== item.id);
      for (let i = others.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [others[i], others[j]] = [others[j], others[i]];
      }
      const rawChoices = [item, ...others.slice(0, 3)];
      for (let i = rawChoices.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [rawChoices[i], rawChoices[j]] = [rawChoices[j], rawChoices[i]];
      }
      const correctIndex = Math.max(
        0,
        rawChoices.findIndex((c) => c.id === item.id)
      );

      return {
        id: `kids-game-${language.code}-${idx}-${item.id}`,
        categoryLabel: item.categoryLabel,
        emoji: item.emoji,
        targetWord: item.tuple[0],
        reading: item.tuple[1],
        meaningId: item.meaningId,
        choices: rawChoices.map((c) => ({
          id: c.id,
          emoji: c.emoji,
          labelId: c.meaningId,
        })),
        correctIndex,
        tipId: item.tipId,
      };
    });
  } catch {
    return [];
  }
}

export function buildKidsSectionQuizQuestions(
  language: LanguageItem,
  sectionNumber: number
): KidsSectionQuizItem[] {
  try {
    const pack = getKidsVocabPack(language.code);
    const nums = getKidsNumbersList(language.code);

    const setsBySection: Record<
      number,
      Array<{ tuple: KidsTuple; meaningId: string; note: string }>
    > = {
      1: [
        { tuple: pack.hello, meaningId: "Halo!", note: `Sapaan Halo dalam ${language.name}: "${pack.hello[0]}".` },
        { tuple: pack.goodMorning, meaningId: "Selamat pagi!", note: `Selamat pagi: "${pack.goodMorning[0]}".` },
        { tuple: pack.thankYou, meaningId: "Terima kasih!", note: `Terima kasih: "${pack.thankYou[0]}".` },
        { tuple: pack.sorry, meaningId: "Maaf.", note: `Meminta maaf: "${pack.sorry[0]}".` },
        { tuple: pack.bye, meaningId: "Sampai jumpa!", note: `Berpamitan: "${pack.bye[0]}".` },
      ],
      2: [
        { tuple: nums[0], meaningId: "Angka 1 (Satu)", note: `1 = "${nums[0][0]}" (${nums[0][1]}).` },
        { tuple: nums[9], meaningId: "Angka 10 (Sepuluh)", note: `10 = "${nums[9][0]}" (${nums[9][1]}).` },
        { tuple: nums[19], meaningId: "Angka 20 (Dua puluh)", note: `20 = "${nums[19][0]}" (${nums[19][1]}).` },
        { tuple: pack.red, meaningId: "Warna Merah", note: `Merah = "${pack.red[0]}" (${pack.red[1]}).` },
        { tuple: pack.blue, meaningId: "Warna Biru", note: `Biru = "${pack.blue[0]}" (${pack.blue[1]}).` },
      ],
      3: [
        { tuple: pack.cat, meaningId: "Kucing", note: `Kucing = "${pack.cat[0]}" (${pack.cat[1]}).` },
        { tuple: pack.dog, meaningId: "Anjing", note: `Anjing = "${pack.dog[0]}" (${pack.dog[1]}).` },
        { tuple: pack.elephant, meaningId: "Gajah", note: `Gajah = "${pack.elephant[0]}" (${pack.elephant[1]}).` },
        { tuple: pack.sun, meaningId: "Matahari", note: `Matahari = "${pack.sun[0]}" (${pack.sun[1]}).` },
        { tuple: pack.flower, meaningId: "Bunga", note: `Bunga = "${pack.flower[0]}" (${pack.flower[1]}).` },
      ],
      4: [
        { tuple: pack.mother, meaningId: "Ibu", note: `Ibu = "${pack.mother[0]}" (${pack.mother[1]}).` },
        { tuple: pack.father, meaningId: "Ayah", note: `Ayah = "${pack.father[0]}" (${pack.father[1]}).` },
        { tuple: pack.grandpa, meaningId: "Kakek", note: `Kakek = "${pack.grandpa[0]}" (${pack.grandpa[1]}).` },
        { tuple: pack.friend, meaningId: "Teman", note: `Teman = "${pack.friend[0]}" (${pack.friend[1]}).` },
        { tuple: pack.teacher, meaningId: "Guru", note: `Guru = "${pack.teacher[0]}" (${pack.teacher[1]}).` },
      ],
      5: [
        { tuple: pack.apple, meaningId: "Apel", note: `Apel = "${pack.apple[0]}" (${pack.apple[1]}).` },
        { tuple: pack.milk, meaningId: "Susu", note: `Susu = "${pack.milk[0]}" (${pack.milk[1]}).` },
        { tuple: pack.bread, meaningId: "Roti", note: `Roti = "${pack.bread[0]}" (${pack.bread[1]}).` },
        { tuple: pack.book, meaningId: "Buku", note: `Buku = "${pack.book[0]}" (${pack.book[1]}).` },
        { tuple: pack.pencil, meaningId: "Pensil", note: `Pensil = "${pack.pencil[0]}" (${pack.pencil[1]}).` },
      ],
      6: [
        { tuple: pack.iLikeApple, meaningId: "Saya suka apel.", note: `Kalimat kesukaan: "${pack.iLikeApple[0]}".` },
        { tuple: pack.thisIsBlue, meaningId: "Ini warna biru.", note: `Menunjuk warna: "${pack.thisIsBlue[0]}".` },
        { tuple: pack.letsPlay, meaningId: "Ayo bermain!", note: `Mengajak teman: "${pack.letsPlay[0]}".` },
        { tuple: pack.iAmHungry, meaningId: "Saya lapar.", note: `Mengungkapkan lapar: "${pack.iAmHungry[0]}".` },
        { tuple: pack.greatJob, meaningId: "Bagus sekali!", note: `Memberi pujian: "${pack.greatJob[0]}".` },
      ],
    };

    const activeSet = setsBySection[sectionNumber] || setsBySection[1];
    return activeSet.map((item, idx) => {
      const distractors = activeSet
        .filter((_, oIdx) => oIdx !== idx)
        .map((o) => o.meaningId)
        .slice(0, 3);
      const correctPos = idx % 4;
      const options = [...distractors];
      options.splice(correctPos, 0, item.meaningId);

      return {
        id: `kids-quiz-${language.code}-s${sectionNumber}-${idx}`,
        promptId: `[For Kids] Apa arti ungkapan ${language.name} berikut: "${item.tuple[0]}"?`,
        targetPhrase: item.tuple[0],
        romanization: item.tuple[1],
        options,
        correctIndex: correctPos,
        explanationId: item.note,
      };
    });
  } catch {
    return [];
  }
}
