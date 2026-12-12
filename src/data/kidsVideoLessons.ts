import type { LanguageItem } from "../types";
import { getKidsNumbersList, getKidsVocabPack } from "./kidsLessons";
import type { VideoLessonItem } from "./videoLessons";

/**
 * Generates curated, lightweight, kid-friendly Video Lessons for ANY active language (all 44 languages).
 * Never autoplays; uses crisp lazy scene cards and native Web Speech / TTS pronunciation.
 */
export function buildKidsVideoLessonsForLanguage(
  language?: LanguageItem | null
): VideoLessonItem[] {
  const langCode = (language?.code || "en").trim().toLowerCase();
  const langName = language?.name || "English";
  const nativeName = language?.nativeName || langName;
  const speechLang = language?.speechLang || "en-US";

  try {
    const pack = getKidsVocabPack(langCode);
    const nums = getKidsNumbersList(langCode);

    return [
      {
        id: `kids-${langCode}-greetings`,
        title: `Halo & Sapaan Ramah Anak (${nativeName})`,
        category: "Social",
        subCategory: `For Kids · Greetings · ${nativeName}`,
        level: "For Kids",
        levelBadgeNumber: 0,
        duration: "00:36",
        durationSeconds: 16,
        sceneVariant: "kids-greetings",
        summaryId: `Belajar menyapa teman, mengucapkan selamat pagi, terima kasih, maaf, dan memperkenalkan nama dalam bahasa ${langName}.`,
        speechLang,
        youtubeSearchQuery: `${langName} greetings for kids`,
        isRecommended: true,
        isTrialFree: true,
        keyPhrases: [
          {
            phrase: `${pack.hello[0]} (${pack.hello[1]})`,
            meaningId: "Halo!",
          },
          {
            phrase: `${pack.goodMorning[0]} (${pack.goodMorning[1]})`,
            meaningId: "Selamat pagi!",
          },
          {
            phrase: `${pack.thankYou[0]} (${pack.thankYou[1]})`,
            meaningId: "Terima kasih!",
          },
        ],
        captions: [
          {
            startSec: 0,
            endSec: 4,
            speaker: "Lingo Kid",
            text: pack.hello[0],
            translationId: `Halo! (${pack.hello[1]})`,
          },
          {
            startSec: 4,
            endSec: 8,
            speaker: "Lingo Kid",
            text: pack.goodMorning[0],
            translationId: `Selamat pagi! (${pack.goodMorning[1]})`,
          },
          {
            startSec: 8,
            endSec: 12,
            speaker: "Budi",
            text: pack.myNameIs[0],
            translationId: `Nama saya Budi. (${pack.myNameIs[1]})`,
          },
          {
            startSec: 12,
            endSec: 16,
            speaker: "Lingo Kid",
            text: `${pack.thankYou[0]} ${pack.bye[0]}`,
            translationId: `Terima kasih! Sampai jumpa! (${pack.thankYou[1]} · ${pack.bye[1]})`,
          },
        ],
      },
      {
        id: `kids-${langCode}-numbers-colors`,
        title: `Berhitung 1–20 & Warna Pelangi (${nativeName})`,
        category: "Media",
        subCategory: `For Kids · Numbers & Colors · ${nativeName}`,
        level: "For Kids",
        levelBadgeNumber: 0,
        duration: "00:44",
        durationSeconds: 16,
        sceneVariant: "kids-colors",
        summaryId: `Mengenal angka 1 sampai 20 serta warna ceria (Merah, Biru, Kuning, Hijau, Oranye) dalam bahasa ${langName}.`,
        speechLang,
        youtubeSearchQuery: `${langName} numbers and colors for kids`,
        isRecommended: true,
        keyPhrases: [
          {
            phrase: `${nums[0]?.[0] || "1"}, ${nums[1]?.[0] || "2"}, ${nums[2]?.[0] || "3"}, ${nums[4]?.[0] || "5"}, ${nums[9]?.[0] || "10"}`,
            meaningId: "Angka 1, 2, 3, 5, 10",
          },
          {
            phrase: `${pack.red[0]} · ${pack.blue[0]} · ${pack.yellow[0]} · ${pack.green[0]}`,
            meaningId: "Merah · Biru · Kuning · Hijau",
          },
        ],
        captions: [
          {
            startSec: 0,
            endSec: 4,
            speaker: "Guru Ceria",
            text: `${nums[0]?.[0]}, ${nums[1]?.[0]}, ${nums[2]?.[0]}, ${nums[3]?.[0]}, ${nums[4]?.[0]}`,
            translationId: `Satu, dua, tiga, empat, lima (${nums[0]?.[1]}, ${nums[1]?.[1]}, ${nums[2]?.[1]}...)`,
          },
          {
            startSec: 4,
            endSec: 8,
            speaker: "Guru Ceria",
            text: `${nums[9]?.[0]}, ${nums[14]?.[0]}, ${nums[19]?.[0]}`,
            translationId: `Sepuluh (10), lima belas (15), dua puluh (20)`,
          },
          {
            startSec: 8,
            endSec: 12,
            speaker: "Mila",
            text: `${pack.red[0]}, ${pack.blue[0]}, ${pack.yellow[0]}, ${pack.green[0]}`,
            translationId: `Merah, biru, kuning, hijau`,
          },
          {
            startSec: 12,
            endSec: 16,
            speaker: "Budi",
            text: pack.thisIsBlue[0],
            translationId: `Ini warna biru. (${pack.thisIsBlue[1]})`,
          },
        ],
      },
      {
        id: `kids-${langCode}-animals-nature`,
        title: `Petualangan Hewan & Alam (${nativeName})`,
        category: "Media",
        subCategory: `For Kids · Animals & Nature · ${nativeName}`,
        level: "For Kids",
        levelBadgeNumber: 0,
        duration: "00:40",
        durationSeconds: 16,
        sceneVariant: "kids-animals",
        summaryId: `Mengenal kucing, anjing, burung, ikan, gajah serta matahari, bulan, bintang, pohon, dan bunga dalam bahasa ${langName}.`,
        speechLang,
        youtubeSearchQuery: `${langName} animals and nature for kids`,
        keyPhrases: [
          {
            phrase: `${pack.cat[0]} · ${pack.dog[0]} · ${pack.elephant[0]}`,
            meaningId: "Kucing · Anjing · Gajah",
          },
          {
            phrase: `${pack.sun[0]} · ${pack.moon[0]} · ${pack.star[0]}`,
            meaningId: "Matahari · Bulan · Bintang",
          },
        ],
        captions: [
          {
            startSec: 0,
            endSec: 4,
            speaker: "Ranger Kids",
            text: `${pack.cat[0]}, ${pack.dog[0]}, ${pack.bird[0]}`,
            translationId: `Kucing (${pack.cat[1]}), Anjing (${pack.dog[1]}), Burung (${pack.bird[1]})`,
          },
          {
            startSec: 4,
            endSec: 8,
            speaker: "Ranger Kids",
            text: `${pack.fish[0]}, ${pack.elephant[0]}`,
            translationId: `Ikan (${pack.fish[1]}), Gajah (${pack.elephant[1]})`,
          },
          {
            startSec: 8,
            endSec: 12,
            speaker: "Sora",
            text: `${pack.sun[0]}, ${pack.moon[0]}, ${pack.star[0]}`,
            translationId: `Matahari, Bulan, Bintang`,
          },
          {
            startSec: 12,
            endSec: 16,
            speaker: "Sora",
            text: `${pack.tree[0]}, ${pack.flower[0]}`,
            translationId: `Pohon (${pack.tree[1]}), Bunga (${pack.flower[1]})`,
          },
        ],
      },
      {
        id: `kids-${langCode}-family-food`,
        title: `Keluarga, Buah & Ayo Bermain! (${nativeName})`,
        category: "Social",
        subCategory: `For Kids · Family & Daily Fun · ${nativeName}`,
        level: "For Kids",
        levelBadgeNumber: 0,
        duration: "00:42",
        durationSeconds: 16,
        sceneVariant: "kids-family",
        summaryId: `Kosakata keluarga (Ibu, Ayah, Teman, Guru), makanan sehat (Apel, Susu, Roti), serta kalimat Ayo bermain! & Bagus sekali!`,
        speechLang,
        youtubeSearchQuery: `${langName} family food simple phrases for kids`,
        keyPhrases: [
          {
            phrase: `${pack.mother[0]} · ${pack.father[0]} · ${pack.friend[0]}`,
            meaningId: "Ibu · Ayah · Teman",
          },
          {
            phrase: `${pack.iLikeApple[0]} ${pack.letsPlay[0]}`,
            meaningId: "Saya suka apel. Ayo bermain!",
          },
        ],
        captions: [
          {
            startSec: 0,
            endSec: 4,
            speaker: "Budi",
            text: `${pack.mother[0]}, ${pack.father[0]}, ${pack.friend[0]}`,
            translationId: `Ibu, Ayah, Teman`,
          },
          {
            startSec: 4,
            endSec: 8,
            speaker: "Mila",
            text: `${pack.apple[0]}, ${pack.banana[0]}, ${pack.milk[0]}`,
            translationId: `Apel, Pisang, Susu`,
          },
          {
            startSec: 8,
            endSec: 12,
            speaker: "Budi",
            text: pack.iLikeApple[0],
            translationId: `Saya suka apel. (${pack.iLikeApple[1]})`,
          },
          {
            startSec: 12,
            endSec: 16,
            speaker: "Mila",
            text: `${pack.letsPlay[0]} ${pack.greatJob[0]}`,
            translationId: `Ayo bermain! Bagus sekali!`,
          },
        ],
      },
    ];
  } catch {
    return [];
  }
}
