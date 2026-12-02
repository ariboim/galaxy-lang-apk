import type { RoleplayLanguagePack } from "./types.ts";

export const ROLEPLAY_BATCH_3: Record<string, RoleplayLanguagePack> = {
  sw: {
    tutorName: "Amina",
    scenarios: {
      cafe: {
        steps: [
          {
            prompt: "Habari! Karibu kwenye mgahawa wetu. Ungependa kunywa nini leo?",
            translationId: "Halo! Selamat datang di kafe kami. Hari ini mau minum apa?",
            options: [
              {
                target: "Naomba kahawa ya baridi na maziwa, tafadhali.",
                indonesian: "Minta es kopi susu satu, tolong.",
                ack: "Sawa kabisa! Nakuandalia sasa hivi.",
                ackId: "Siap banget! Segera saya buatkan ya.",
              },
              {
                target: "Chai ya tangawizi moto, tafadhali.",
                indonesian: "Teh jahe hangat satu, tolong.",
                ack: "Chaguo zuri! Ina harufu nzuri sana.",
                ackId: "Pilihan mantap! Aromanya wangi banget.",
              },
              {
                target: "Je, mna juisi ya maembe?",
                indonesian: "Apakah ada jus mangga?",
                ack: "Ndiyo, ni mbichi na tamu sana!",
                ackId: "Ada, segar dan manis banget!",
              },
            ],
          },
          {
            prompt: "Utakunywa hapa au utabeba?",
            translationId: "Mau minum di sini atau dibawa pulang?",
            options: [
              {
                target: "Nitakunywa hapa, asante.",
                indonesian: "Minum di sini aja, terima kasih.",
                ack: "Karibu ukae karibu na dirisha.",
                ackId: "Silakan duduk dekat jendela.",
              },
              {
                target: "Nitabeba nyumbani, tafadhali.",
                indonesian: "Dibawa pulang aja, tolong.",
                ack: "Sawa, nitaweka kwenye kikombe cha kubeba.",
                ackId: "Oke, saya taruh di gelas bawa pulang ya.",
              },
              {
                target: "Hapa, na glasi ya maji pia.",
                indonesian: "Di sini, sama segelas air putih juga.",
                ack: "Bila shaka, naleta mara moja!",
                ackId: "Tentu, segera saya bawakan!",
              },
            ],
          },
          {
            prompt: "Tuna maandazi ya moto kutoka jikoni! Ungependa moja?",
            translationId: "Kami ada roti goreng maandazi hangat dari dapur! Mau satu?",
            options: [
              {
                target: "Ndiyo, naomba moja tafadhali!",
                indonesian: "Ya, minta satu tolong!",
                ack: "Ni laini na tamu sana!",
                ackId: "Empuk dan manis banget!",
              },
              {
                target: "Kinywaji tu leo, asante.",
                indonesian: "Minumannya aja hari ini, makasih.",
                ack: "Sawa kabisa!",
                ackId: "Sip nggak masalah!",
              },
              {
                target: "Mna keki ya ndizi?",
                indonesian: "Ada kue pisang?",
                ack: "Ndiyo, imeokwa leo asubuhi!",
                ackId: "Ada, baru dipanggang tadi pagi!",
              },
            ],
          },
          {
            prompt: "Hii hapa oda yako! Furahia siku yako!",
            translationId: "Ini pesananmu! Nikmati dan semoga harimu menyenangkan!",
            options: [],
          },
        ],
      },
      friends: {
        steps: [
          {
            prompt: "Mambo! Nimefurahi kukutana nawe. Je, unaishi hapa karibu?",
            translationId: "Hai! Senang ketemu kamu. Tinggal di dekat sini?",
            options: [
              {
                target: "Nimehamia hapa hivi karibuni.",
                indonesian: "Aku baru pindah ke sini belum lama.",
                ack: "Karibu sana! Mtaa huu una amani na furaha.",
                ackId: "Selamat datang! Daerah ini tenang dan asyik banget.",
              },
              {
                target: "Niko hapa kwa likizo ya wiki chache.",
                indonesian: "Aku lagi liburan beberapa minggu aja.",
                ack: "Vizuri sana! Umependa wapi zaidi?",
                ackId: "Keren! Tempat mana yang paling kamu suka?",
              },
              {
                target: "Nimeishi hapa karibu mwaka mmoja.",
                indonesian: "Sudah tinggal di sini hampir setahun.",
                ack: "Basi unajua sehemu zote nzuri!",
                ackId: "Berarti udah tahu semua tempat keren dong!",
              },
            ],
          },
          {
            prompt: "Unapenda kufanya nini wikendi?",
            translationId: "Akhir pekan suka ngapain?",
            options: [
              {
                target: "Napenda kwenda kwenye mikahawa na kusoma vitabu.",
                indonesian: "Suka ke kafe dan baca buku.",
                ack: "Mimi pia! Kuna mahali pazuri sana karibu na hapa.",
                ackId: "Aku juga! Ada kafe nyaman dekat sini.",
              },
              {
                target: "Napenda kutembea bustanini au ufukweni.",
                indonesian: "Suka jalan santai di taman atau pantai.",
                ack: "Hewa ya asubuhi ni safi sana!",
                ackId: "Udara paginya segar banget!",
              },
              {
                target: "Kupika nyumbani na kutazama filamu.",
                indonesian: "Masak di rumah dan nonton film.",
                ack: "Ni njia nzuri ya kupumzika!",
                ackId: "Cara bagus buat istirahat!",
              },
            ],
          },
          {
            prompt: "Jumamosi tutakula chakula cha jioni na marafiki. Utakuja?",
            translationId: "Sabtu nanti kami mau makan malam bareng teman-teman. Mau ikut?",
            options: [
              {
                target: "Ndiyo kabisa! Saa ngapi tutakutana?",
                indonesian: "Mau banget! Jam berapa ketemuan?",
                ack: "Saa moja jioni katika uwanja mkuu!",
                ackId: "Jam tujuh malam di alun-alun utama!",
              },
              {
                target: "Wazo zuri, nitakutumia ujumbe kesho.",
                indonesian: "Ide bagus, besok aku kabari lewat pesan ya.",
                ack: "Sawa, nasubiri ujumbe wako!",
                ackId: "Oke, kutunggu pesannya ya!",
              },
              {
                target: "Naweza kumleta rafiki yangu?",
                indonesian: "Boleh ajak satu teman juga?",
                ack: "Bila shaka, karibuni nyote!",
                ackId: "Tentu boleh, selamat datang berdua!",
              },
            ],
          },
          {
            prompt: "Nimefurahi kuzungumza nawe! Tutaonana hivi karibuni!",
            translationId: "Senang ngobrol sama kamu! Sampai ketemu lagi segera!",
            options: [],
          },
        ],
      },
      market: {
        steps: [
          {
            prompt: "Karibu! Chakula chote ni kipya na moto. Unataka kula nini?",
            translationId: "Selamat datang! Semua makanan segar dan hangat. Mau makan apa?",
            options: [
              {
                target: "Chakula gani ni maarufu zaidi hapa?",
                indonesian: "Menu paling terkenal di sini apa?",
                ack: "Mishkaki ya kuku na chipsi mayai!",
                ackId: "Sate daging panggang mishkaki dan telur dadar kentang!",
              },
              {
                target: "Naomba sambusa mbili za nyama.",
                indonesian: "Minta dua samosa isi daging.",
                ack: "Sawa, bado ni moto na za kukaanga!",
                ackId: "Siap, masih panas dan renyah!",
              },
              {
                target: "Mna chakula kisicho na nyama?",
                indonesian: "Ada makanan tanpa daging?",
                ack: "Ndiyo, tuna sambusa za mboga na mbaazi!",
                ackId: "Ada, samosa sayuran yang gurih!",
              },
            ],
          },
          {
            prompt: "Unataka pilipili kidogo au ndimu?",
            translationId: "Mau pakai sedikit sambal atau jeruk nipis?",
            options: [
              {
                target: "Ndimu kidogo, bila pilipili tafadhali.",
                indonesian: "Jeruk nipis sedikit, tanpa sambal ya.",
                ack: "Sawa kabisa!",
                ackId: "Siap banget!",
              },
              {
                target: "Pilipili kidogo itatosha.",
                indonesian: "Sambal sedikit aja udah pas.",
                ack: "Inaongeza ladha sana!",
                ackId: "Bikin rasanya makin nendang!",
              },
              {
                target: "Naomba karatasi za kufutia mikono.",
                indonesian: "Minta tisu lap tangan.",
                ack: "Hizi hapa!",
                ackId: "Ini dia!",
              },
            ],
          },
          {
            prompt: "Utachukua pia soda baridi au maji ya dafu?",
            translationId: "Mau sekalian minuman dingin atau air kelapa muda?",
            options: [
              {
                target: "Maji ya dafu baridi, tafadhali!",
                indonesian: "Air kelapa muda dingin satu, tolong!",
                ack: "Haya hapa, baridi kabisa!",
                ackId: "Ini dia, dingin segar banget!",
              },
              {
                target: "Hivyo tu vinatosha. Ni pesa ngapi?",
                indonesian: "Segitu cukup. Totalnya berapa?",
                ack: "Shilingi mia tatu pekee.",
                ackId: "Tiga ratus shilling saja.",
              },
              {
                target: "Naweza kulipa kwa simu?",
                indonesian: "Bisa bayar pakai dompet HP?",
                ack: "Ndiyo, tuma hapa!",
                ackId: "Bisa, kirim ke sini aja!",
              },
            ],
          },
          {
            prompt: "Chakula chema! Karibu tena!",
            translationId: "Selamat makan! Mampir lagi nanti ya!",
            options: [],
          },
        ],
      },
      transit: {
        steps: [
          {
            prompt: "Habari! Je, unahitaji msaada kupata gari au treni?",
            translationId: "Halo! Butuh bantuan cari bus atau kereta?",
            options: [
              {
                target: "Je, njia hii inaelekea katikati ya mji?",
                indonesian: "Jalur ini mengarah ke pusat kota?",
                ack: "Ndiyo kabisa! Inafika baada ya dakika chache.",
                ackId: "Iya betul! Datang beberapa menit lagi.",
              },
              {
                target: "Nitapanda gari lipi kwenda pwani?",
                indonesian: "Naik jalur mana kalau mau ke pantai?",
                ack: "Panda gari la kijani kwenye kituo cha pili.",
                ackId: "Naik jalur hijau di halte kedua.",
              },
              {
                target: "Treni inakuja kila baada ya dakika ngapi?",
                indonesian: "Keretanya lewat tiap berapa menit?",
                ack: "Kila baada ya dakika tano.",
                ackId: "Setiap lima menit sekali.",
              },
            ],
          },
          {
            prompt: "Je, tayari una tiketi?",
            translationId: "Sudah punya tiketnya?",
            options: [
              {
                target: "Ndiyo, ninayo tayari.",
                indonesian: "Ya, sudah punya.",
                ack: "Vizuri, pitia tu lango la mbele!",
                ackId: "Bagus, tinggal lewat gerbang depan aja!",
              },
              {
                target: "Wapi nitanunua tiketi?",
                indonesian: "Di mana saya bisa beli tiket?",
                ack: "Kwenye dirisha la tiketi karibu na mlango.",
                ackId: "Di loket tiket dekat pintu masuk.",
              },
              {
                target: "Naweza kulipa kwa kadi?",
                indonesian: "Bisa bayar pakai kartu?",
                ack: "Ndiyo, gusa kadi yako hapo!",
                ackId: "Bisa, tempelkan kartunya di situ!",
              },
            ],
          },
          {
            prompt: "Utashuka katika kituo kipi?",
            translationId: "Kamu turun di stasiun mana?",
            options: [
              {
                target: "Katika Kituo Kikuu.",
                indonesian: "Di Stasiun Utama.",
                ack: "Ni vituo vitatu tu kutoka hapa.",
                ackId: "Cuma tiga halte lagi dari sini.",
              },
              {
                target: "Nitabadilisha njia baadaye.",
                indonesian: "Aku akan pindah jalur nanti.",
                ack: "Fuata alama za njano ukishuka.",
                ackId: "Ikuti tanda warna kuning pas turun.",
              },
              {
                target: "Asante sana kwa msaada wako!",
                indonesian: "Terima kasih banyak atas bantuannya!",
                ack: "Karibu sana, safari njema!",
                ackId: "Sama-sama, selamat jalan!",
              },
            ],
          },
          {
            prompt: "Tazama, usafiri umefika! Safari njema!",
            translationId: "Lihat, keretanya sudah tiba! Selamat jalan!",
            options: [],
          },
        ],
      },
    },
  },
  bn: {
    tutorName: "Rafi",
    scenarios: {
      cafe: {
        steps: [
          {
            prompt: "হ্যালো! ক্যাফেতে স্বাগতম। আজ কী খেতে চান?",
            translationId: "Halo! Selamat datang di kafe. Hari ini mau pesan apa?",
            options: [
              {
                target: "একটা আইসড লাতে দিন, প্লিজ।",
                indonesian: "Tolong satu es latte.",
                ack: "অবশ্যই! এখনই ঠান্ডা লাতে বানাচ্ছি।",
                ackId: "Tentu! Segera saya buatkan es latte yang segar.",
              },
              {
                target: "এক কাপ দুধ চা দেবেন?",
                indonesian: "Boleh minta secangkir teh susu?",
                ack: "হ্যাঁ, এলাচ দেওয়া দারুণ দুধ চা আছে!",
                ackId: "Boleh, ada teh susu kapulaga yang harum!",
              },
              {
                target: "শুধু ব্ল্যাক কফি দিন।",
                indonesian: "Kopi hitam aja.",
                ack: "ঠিক আছে, তাজা কফি দিচ্ছি!",
                ackId: "Siap, langsung saya seduhkan kopi segar!",
              },
            ],
          },
          {
            prompt: "এখানে বসে খাবেন নাকি সাথে নিয়ে যাবেন?",
            translationId: "Mau minum di sini atau dibawa pulang?",
            options: [
              {
                target: "এখানেই বসে খাব।",
                indonesian: "Minum duduk di sini aja.",
                ack: "খুব ভালো, জানালার পাশে বসার জায়গা আছে।",
                ackId: "Bagus, dekat jendela ada kursi kosong.",
              },
              {
                target: "প্যাক করে দিন, ধন্যবাদ।",
                indonesian: "Tolong bungkus bawa pulang, makasih.",
                ack: "ঠিক আছে, টেকঅ্যাওয়ে কাপে দিচ্ছি।",
                ackId: "Baik, saya taruh di gelas bawa pulang ya.",
              },
              {
                target: "এখানে, সাথে এক গ্লাস জল দেবেন।",
                indonesian: "Di sini, sekalian segelas air putih ya.",
                ack: "নিশ্চয়ই, এক্ষুনি আনছি!",
                ackId: "Tentu, segera saya bawakan!",
              },
            ],
          },
          {
            prompt: "গরম কেক আর কুকিজ আছে। সাথে কিছু নেবেন?",
            translationId: "Ada kue hangat dan biskuit renyah. Mau tambah?",
            options: [
              {
                target: "হ্যাঁ, একটা চকলেট মাফিন দিন!",
                indonesian: "Ya, minta satu muffin cokelat!",
                ack: "দারুণ পছন্দ, খুব নরম আর মজার!",
                ackId: "Pilihan mantap, lembut dan enak banget!",
              },
              {
                target: "আজ শুধু পানীয়টাই থাক, ধন্যবাদ।",
                indonesian: "Hari ini minumannya aja, makasih.",
                ack: "কোনো সমস্যা নেই!",
                ackId: "Nggak masalah!",
              },
              {
                target: "একটা বাটার ক্রোয়াসঁ দেবেন।",
                indonesian: "Minta satu butter croissant.",
                ack: "একদম গরম আর মুচমুচে!",
                ackId: "Masih hangat dan renyah banget!",
              },
            ],
          },
          {
            prompt: "এই নিন আপনার অর্ডার! দিনটা খুব সুন্দর কাটুক!",
            translationId: "Ini pesanan Anda! Semoga harinya menyenangkan!",
            options: [],
          },
        ],
      },
      friends: {
        steps: [
          {
            prompt: "হ্যালো! পরিচিত হয়ে খুব ভালো লাগল। আপনি কি এই এলাকায় থাকেন?",
            translationId: "Halo! Senang kenalan. Kamu tinggal di daerah sini?",
            options: [
              {
                target: "হ্যাঁ, আমি সম্প্রতি এখানে এসেছি।",
                indonesian: "Ya, aku baru aja pindah ke sini belum lama.",
                ack: "স্বাগতম! এই পাড়াটা খুব সুন্দর আর শান্ত।",
                ackId: "Selamat datang! Daerah ini ramah dan nyaman banget.",
              },
              {
                target: "আমি কয়েক সপ্তাহের জন্য ঘুরতে এসেছি।",
                indonesian: "Aku cuma liburan beberapa minggu aja.",
                ack: "বাহ! এখানকার খাবার কেমন লাগল?",
                ackId: "Wah! Gimana rasanya makanan di sini?",
              },
              {
                target: "প্রায় এক বছর হলো এখানে আছি।",
                indonesian: "Sudah hampir satu tahun di sini.",
                ack: "তাহলে তো সব ভালো জায়গা চেনা হয়ে গেছে!",
                ackId: "Wah berarti udah hafal semua tempat keren dong!",
              },
            ],
          },
          {
            prompt: "সাপ্তাহিক ছুটির দিনে কী করতে ভালোবাসেন?",
            translationId: "Akhir pekan suka ngapain?",
            options: [
              {
                target: "নতুন ক্যাফেতে বসে বই পড়তে ভালো লাগে।",
                indonesian: "Suka nongkrong di kafe baru sambil baca buku.",
                ack: "আমারও! এখানে দারুণ একটা বুক ক্যাফে আছে।",
                ackId: "Aku juga! Di sini ada kafe buku yang nyaman banget.",
              },
              {
                target: "পার্কে হাঁটাহাঁটি করি।",
                indonesian: "Jalan santai di taman.",
                ack: "সকালের বাতাস খুব ভালো লাগে!",
                ackId: "Udara paginya segar banget!",
              },
              {
                target: "বাড়িতে রান্না করি আর সিনেমা দেখি।",
                indonesian: "Masak di rumah dan nonton film.",
                ack: "একদম আরামদায়ক সময়!",
                ackId: "Waktu santai yang paling nyaman!",
              },
            ],
          },
          {
            prompt: "শনিবার বন্ধুদের সাথে ডিনারে যাচ্ছি। আপনিও আসবেন নাকি?",
            translationId: "Sabtu ini kami mau makan malam bareng teman-teman. Mau ikut?",
            options: [
              {
                target: "অবশ্যই! কটায় দেখা হবে?",
                indonesian: "Tentu aja! Jam berapa ketemuan?",
                ack: "সন্ধ্যা সাতটায় মেইন স্কয়ারে!",
                ackId: "Jam tujuh malam di alun-alun utama!",
              },
              {
                target: "খুব ভালো আইডিয়া, কাল মেসেজ করে জানাব।",
                indonesian: "Ide bagus, besok aku kabari lewat pesan ya.",
                ack: "ঠিক আছে, মেসেজের অপেক্ষায় থাকব!",
                ackId: "Siap, kutunggu pesannya ya!",
              },
              {
                target: "একজন বন্ধুকে সাথে আনতে পারি?",
                indonesian: "Boleh ajak satu teman juga?",
                ack: "নিশ্চয়ই, দুজনেই আসুন!",
                ackId: "Tentu boleh, datang berdua ya!",
              },
            ],
          },
          {
            prompt: "কথা বলে খুব ভালো লাগল! খুব শিগগিরই আবার দেখা হবে!",
            translationId: "Senang banget ngobrol sama kamu! Sampai ketemu lagi!",
            options: [],
          },
        ],
      },
      market: {
        steps: [
          {
            prompt: "আসুন আসুন! সব গরম আর টাটকা। আজ কী খাবেন?",
            translationId: "Mari silakan! Semuanya hangat dan segar. Mau makan apa?",
            options: [
              {
                target: "এখানকার সবচেয়ে জনপ্রিয় খাবার কী?",
                indonesian: "Menu paling populer di sini apa?",
                ack: "আমাদের মুচমুচে ফুচকা আর গরম সিঙাড়া!",
                ackId: "Fuchka renyah dan samosa hangat buatan kami!",
              },
              {
                target: "এক প্লেট ফুচকা দিন, প্লিজ।",
                indonesian: "Tolong satu porsi fuchka ya.",
                ack: "এক্ষুনি টক-মিষ্টি জল দিয়ে দিচ্ছি!",
                ackId: "Segera saya siapkan dengan kuah asam manis!",
              },
              {
                target: "ঝাল ছাড়া কিছু আছে?",
                indonesian: "Ada menu yang nggak pedas?",
                ack: "হ্যাঁ, দই ফুচকা খুব মিষ্টি আর ঠান্ডা!",
                ackId: "Ada, fuchka yogurt yang manis dan segar!",
              },
            ],
          },
          {
            prompt: "ঝাল কেমন রাখব?",
            translationId: "Tingkat pedasnya mau seberapa?",
            options: [
              {
                target: "একদম কম ঝাল দিন।",
                indonesian: "Pedas sedikit aja ya.",
                ack: "ঠিক আছে, হালকা ঝাল দেব!",
                ackId: "Oke, saya kasih pedas ringan!",
              },
              {
                target: "মাঝারি ঝাল একদম ঠিক হবে।",
                indonesian: "Pedas sedang pas banget.",
                ack: "সেরা স্বাদ হবে!",
                ackId: "Rasanya pasti mantap!",
              },
              {
                target: "ধনেপাতা একটু বেশি দেবেন।",
                indonesian: "Kasih daun ketumbar agak banyak ya.",
                ack: "অবশ্যই!",
                ackId: "Tentu!",
              },
            ],
          },
          {
            prompt: "সাথে ঠান্ডা লেবুর শরবত নেবেন?",
            translationId: "Sekalian mau minum es limun segar?",
            options: [
              {
                target: "হ্যাঁ, এক গ্লাস ঠান্ডা লেবুর শরবত দিন!",
                indonesian: "Ya, minta satu es limun dingin!",
                ack: "এই নিন, দারুণ সতেজ!",
                ackId: "Ini dia, segar banget!",
              },
              {
                target: "থাক, এটাই যথেষ্ট। কত হলো?",
                indonesian: "Cukup segini. Totalnya berapa?",
                ack: "মোট একশো টাকা।",
                ackId: "Totalnya seratus taka ya.",
              },
              {
                target: "মোবাইলে পেমেন্ট করা যাবে?",
                indonesian: "Bisa bayar pakai QR / HP?",
                ack: "হ্যাঁ, এখানে স্ক্যান করুন!",
                ackId: "Bisa, scan di sini aja!",
              },
            ],
          },
          {
            prompt: "মজা করে খান! আবার আসবেন!",
            translationId: "Selamat menikmati! Mampir lagi nanti ya!",
            options: [],
          },
        ],
      },
      transit: {
        steps: [
          {
            prompt: "হ্যালো! ট্রেন বা মেট্রো খুঁজতে সাহায্য লাগবে?",
            translationId: "Halo! Butuh bantuan cari arah kereta?",
            options: [
              {
                target: "এই প্ল্যাটফর্ম কি সিটি সেন্টারে যায়?",
                indonesian: "Peron ini menuju ke pusat kota?",
                ack: "হ্যাঁ, একদম ঠিক! দুই মিনিটেই ট্রেন আসবে।",
                ackId: "Iya betul! Keretanya datang dua menit lagi.",
              },
              {
                target: "জাদুঘরে যেতে কোন লাইন ধরব?",
                indonesian: "Kalau ke museum naik jalur mana?",
                ack: "নীল লাইনে উঠে তিন স্টেশন পর নামুন।",
                ackId: "Naik jalur biru lalu turun setelah tiga stasiun.",
              },
              {
                target: "পরের ট্রেন কখন আসবে?",
                indonesian: "Kereta berikutnya datang kapan?",
                ack: "তিন-চার মিনিটের মধ্যেই আসবে।",
                ackId: "Sekitar tiga sampai empat menit lagi.",
              },
            ],
          },
          {
            prompt: "আপনার কাছে কি টিকিট বা কার্ড আছে?",
            translationId: "Sudah punya tiket atau kartu?",
            options: [
              {
                target: "হ্যাঁ, আমার স্মার্ট কার্ড আছে।",
                indonesian: "Ya, saya punya kartu pintar.",
                ack: "দারুণ, গেটে ট্যাপ করে ঢুকে পড়ুন!",
                ackId: "Mantap, tinggal tap di gerbang lalu masuk!",
              },
              {
                target: "টিকিট কাউন্টার কোথায়?",
                indonesian: "Loket tiketnya di mana?",
                ack: "সিঁড়ির ঠিক বাম পাশে।",
                ackId: "Tepat di sebelah kiri tangga.",
              },
              {
                target: "কিউআর টিকিট কাজ করে?",
                indonesian: "Tiket QR bisa dipakai di sini?",
                ack: "হ্যাঁ, সব গেটে স্ক্যানার আছে।",
                ackId: "Bisa, semua gerbang sudah ada pemindai QR.",
              },
            ],
          },
          {
            prompt: "আপনি কোন স্টেশনে নামবেন?",
            translationId: "Anda turun di stasiun mana?",
            options: [
              {
                target: "সেন্ট্রাল স্টেশনে।",
                indonesian: "Di Stasiun Pusat.",
                ack: "এখান থেকে মাত্র দুই স্টেশন দূরে।",
                ackId: "Cuma dua stasiun lagi dari sini.",
              },
              {
                target: "পরে লাইন বদলাতে হবে।",
                indonesian: "Nanti harus pindah jalur.",
                ack: "হলুদ চিহ্ন অনুসরণ করলেই পাবেন।",
                ackId: "Ikuti tanda warna kuning aja pasti ketemu.",
              },
              {
                target: "সাহায্যের জন্য অনেক ধন্যবাদ!",
                indonesian: "Terima kasih banyak atas bantuannya!",
                ack: "স্বাগতম, শুভ যাত্রা!",
                ackId: "Sama-sama, selamat jalan!",
              },
            ],
          },
          {
            prompt: "ওই দেখুন ট্রেন এসে গেছে! শুভ যাত্রা!",
            translationId: "Tuh keretanya datang! Selamat jalan!",
            options: [],
          },
        ],
      },
    },
  },
  ta: {
    tutorName: "Kavya",
    scenarios: {
      cafe: {
        steps: [
          {
            prompt: "வணக்கம்! கஃபேக்கு வரவேற்கிறோம். இன்று என்ன குடிக்க விரும்புகிறீர்கள்?",
            translationId: "Halo! Selamat datang di kafe. Hari ini mau minum apa?",
            options: [
              {
                target: "ஒரு ஐஸ் காபி கொடுங்க, ப்ளீஸ்.",
                indonesian: "Minta satu es kopi ya.",
                ack: "கண்டிப்பா! உடனே சூப்பரா போட்டுத் தரேன்.",
                ackId: "Siap! Segera saya buatkan yang enak ya.",
              },
              {
                target: "சூடான ஃபில்டர் காபி ஒன்று.",
                indonesian: "Satu kopi filter panas.",
                ack: "அருமையான தேர்வு! மணமா இருக்கு.",
                ackId: "Pilihan mantap! Aromanya wangi banget.",
              },
              {
                target: "இஞ்சி டீ இருக்கா?",
                indonesian: "Ada teh jahe?",
                ack: "ஆமா, ஃப்ரெஷ் இஞ்சி டீ இருக்கு!",
                ackId: "Ada, teh jahe segar!",
              },
            ],
          },
          {
            prompt: "இங்கேயே குடிக்கிறீங்களா இல்ல பார்சலா?",
            translationId: "Minum di sini atau dibungkus bawa pulang?",
            options: [
              {
                target: "இங்கேயே குடிக்கிறேன், நன்றி.",
                indonesian: "Minum di sini aja, makasih.",
                ack: "சரிங்க, ஜன்னல் பக்கத்துல இடம் இருக்கு.",
                ackId: "Baik, ada kursi dekat jendela.",
              },
              {
                target: "பார்சல் போடுங்க, ப்ளீஸ்.",
                indonesian: "Tolong bungkus bawa pulang.",
                ack: "உடனே பேக் பண்ணித் தரேன்.",
                ackId: "Segera saya siapkan kemasannya.",
              },
              {
                target: "இங்கே, கூட ஒரு கிளாஸ் தண்ணீர் கொடுங்க.",
                indonesian: "Di sini, plus segelas air putih juga.",
                ack: "கண்டிப்பா, கொண்டு வரேன்!",
                ackId: "Tentu, saya bawakan sekalian!",
              },
            ],
          },
          {
            prompt: "சூடான சமோசாவும் கேக்கும் இருக்கு. ஏதாவது வேண்டுமா?",
            translationId: "Ada samosa hangat dan kue. Mau tambah?",
            options: [
              {
                target: "ஆமா, ஒரு சூடான சமோசா கொடுங்க!",
                indonesian: "Ya, minta satu samosa hangat!",
                ack: "ரொம்ப மொறுமொறுன்னு இருக்கு!",
                ackId: "Renyah banget rasanya!",
              },
              {
                target: "இப்போ காபி மட்டும் போதும், நன்றி.",
                indonesian: "Sekarang kopinya aja cukup, makasih.",
                ack: "பரவாயில்லை, அடுத்த முறை பாருங்க!",
                ackId: "Nggak masalah, lain kali coba ya!",
              },
              {
                target: "சாக்லேட் மஃபின் இருக்கா?",
                indonesian: "Ada muffin cokelat?",
                ack: "இருக்கு, ரொம்ப சாஃப்டா இருக்கும்!",
                ackId: "Ada, lembut banget!",
              },
            ],
          },
          {
            prompt: "இதோ உங்க ஆர்டர்! நல்ல நாளாக அமையட்டும்!",
            translationId: "Ini pesananmu! Semoga harimu indah!",
            options: [],
          },
        ],
      },
      friends: {
        steps: [
          {
            prompt: "ஹாய்! உங்களை சந்தித்ததில் மகிழ்ச்சி. இந்த ஏரியால தான் இருக்கீங்களா?",
            translationId: "Hai! Senang ketemu kamu. Tinggal di daerah sini?",
            options: [
              {
                target: "ஆமா, சமீபத்தில் தான் இங்கே வந்தேன்.",
                indonesian: "Iya, baru pindah ke sini belum lama.",
                ack: "வரவேற்கிறோம்! இந்த இடம் ரொம்ப அமைதியா இருக்கும்.",
                ackId: "Selamat datang! Daerah ini tenang dan nyaman banget.",
              },
              {
                target: "சில வாரம் சுற்றுலா வந்திருக்கேன்.",
                indonesian: "Cuma liburan beberapa minggu aja.",
                ack: "சூப்பர்! இதுவரைக்கும் எந்த இடம் ரொம்ப பிடிச்சது?",
                ackId: "Keren! Tempat mana yang paling kamu suka?",
              },
              {
                target: "கிட்டத்தட்ட ஒரு வருஷமா இங்கே இருக்கேன்.",
                indonesian: "Udah hampir setahun di sini.",
                ack: "அப்போ எல்லா நல்ல இடமும் உங்களுக்குத் தெரியுமே!",
                ackId: "Berarti udah tahu semua tempat keren dong!",
              },
            ],
          },
          {
            prompt: "வீக்கெண்ட்ல சும்மா இருக்கும்போது என்ன பண்ணுவீங்க?",
            translationId: "Pas akhir pekan biasanya ngapain?",
            options: [
              {
                target: "புது கஃபேக்கு போய் புத்தகம் படிப்பேன்.",
                indonesian: "Pergi ke kafe baru sambil baca buku.",
                ack: "எனக்கும் ரொம்ப பிடிக்கும்!",
                ackId: "Aku juga suka banget!",
              },
              {
                target: "பீச் இல்லனா பார்க்ல நடப்பேன்.",
                indonesian: "Jalan santai di pantai atau taman.",
                ack: "சாயங்காலம் காத்து செமையா இருக்கும்!",
                ackId: "Angin sorenya sejuk banget!",
              },
              {
                target: "வீட்ல சமைச்சு படம் பார்ப்பேன்.",
                indonesian: "Masak di rumah dan nonton film.",
                ack: "ரொம்ப ரிலாக்ஸான பிளான்!",
                ackId: "Rencana yang santai banget!",
              },
            ],
          },
          {
            prompt: "சனிக்கிழமை நண்பர்களோடு டின்னர் போறோம். நீங்களும் வர்றீங்களா?",
            translationId: "Sabtu ini kami mau makan malam bareng teman-teman. Mau ikut?",
            options: [
              {
                target: "கண்டிப்பா வர்றேன்! எத்தனை மணிக்கு?",
                indonesian: "Pasti ikut! Jam berapa?",
                ack: "சாயங்காலம் 7 மணிக்கு மெயின் ஸ்கொயர்ல!",
                ackId: "Jam 7 malam di alun-alun utama!",
              },
              {
                target: "நல்ல ஐடியா, நாளைக்கு மெசேஜ் பண்றேன்.",
                indonesian: "Ide bagus, besok aku kabari lewat chat ya.",
                ack: "சரி, உங்க மெசேஜுக்காக வெயிட் பண்றேன்!",
                ackId: "Sip, kutunggu pesannya ya!",
              },
              {
                target: "என் ஃபிரண்டையும் கூட்டிக்கலாமா?",
                indonesian: "Boleh ajak satu teman juga?",
                ack: "தாராளமா, ரெண்டு பேரும் வாங்க!",
                ackId: "Boleh banget, datang berdua ya!",
              },
            ],
          },
          {
            prompt: "உங்ககிட்ட பேசினது ரொம்ப சந்தோஷம்! சீக்கிரம் பார்க்கலாம்!",
            translationId: "Senang banget ngobrol sama kamu! Sampai ketemu lagi!",
            options: [],
          },
        ],
      },
      market: {
        steps: [
          {
            prompt: "வாங்க வாங்க! எல்லாம் சுடச்சுட இருக்கு. என்ன சாப்பிடுறீங்க?",
            translationId: "Mari silakan! Semuanya masih hangat. Mau makan apa?",
            options: [
              {
                target: "இங்கே எது ரொம்ப ஃபேமஸ்?",
                indonesian: "Menu paling terkenal di sini apa?",
                ack: "மொறுமொறு மசாலா தோசையும் சுடச்சுட இட்லியும்!",
                ackId: "Masala dosa renyah dan idli hangat kami!",
              },
              {
                target: "ஒரு மசாலா தோசை போடுங்க.",
                indonesian: "Satu porsi masala dosa ya.",
                ack: "உடனே நெய் போட்டு சுடச்சுட தரேன்!",
                ackId: "Segera saya masak pakai mentega ghee hangat!",
              },
              {
                target: "காரம் இல்லாதது ஏதாவது இருக்கா?",
                indonesian: "Ada menu yang nggak pedas?",
                ack: "பனீர் பணியாரம் சாஃப்டா காரம் இல்லாம இருக்கும்!",
                ackId: "Paniyaram lembut gurih yang nggak pedas ada!",
              },
            ],
          },
          {
            prompt: "தேங்காய் சட்னியும் சாம்பாரும் நிறைய வைக்கட்டுமா?",
            translationId: "Mau dikasih banyak saus kelapa dan kuah sambar?",
            options: [
              {
                target: "ஆமா, தேங்காய் சட்னி கொஞ்சம் அதிகமா வைங்க.",
                indonesian: "Ya, saus kelapanya agak banyak ya.",
                ack: "கண்டிப்பா, அதுதான் செம டேஸ்ட்!",
                ackId: "Siap, itu memang paling enak!",
              },
              {
                target: "மிதமான காரம் போதும்.",
                indonesian: "Pedas sedang cukup.",
                ack: "சரிங்க!",
                ackId: "Baik!",
              },
              {
                target: "கொஞ்சம் டிஷ்யூ பேப்பர் கொடுங்க.",
                indonesian: "Minta tisu sedikit ya.",
                ack: "இதோ எடுத்துக்கோங்க!",
                ackId: "Ini silakan!",
              },
            ],
          },
          {
            prompt: "கூட குளிர்ந்த மாம்பழ ஜூஸ் குடிக்கிறீங்களா?",
            translationId: "Sekalian minum jus mangga dingin?",
            options: [
              {
                target: "ஆமா, ஒரு கூல் மாம்பழ ஜூஸ்!",
                indonesian: "Ya, satu jus mangga dingin!",
                ack: "இதோ, ரொம்ப ஃப்ரெஷ்ஷா இருக்கு!",
                ackId: "Ini dia, segar banget!",
              },
              {
                target: "போதும், மொத்தம் எவ்வளவு ஆச்சு?",
                indonesian: "Cukup, totalnya berapa?",
                ack: "மொத்தம் நூறு ரூபாய்.",
                ackId: "Totalnya seratus rupee ya.",
              },
              {
                target: "QR ஸ்கேன் பண்ணி பே பண்ணலாமா?",
                indonesian: "Bisa bayar scan QR?",
                ack: "பண்ணலாம், முன்னாடி இருக்கிற கோடை ஸ்கேன் பண்ணுங்க!",
                ackId: "Bisa, tinggal scan kode di depan ini!",
              },
            ],
          },
          {
            prompt: "நல்லா சாப்பிடுங்க! மறுபடியும் வாங்க!",
            translationId: "Selamat makan! Mampir lagi nanti ya!",
            options: [],
          },
        ],
      },
      transit: {
        steps: [
          {
            prompt: "ஹலோ! மெட்ரோ இல்ல ரயில் வழி பார்க்க உதவி வேண்டுமா?",
            translationId: "Halo! Butuh bantuan cari jalur metro atau kereta?",
            options: [
              {
                target: "இந்த பிளாட்ஃபார்ம் சிட்டி சென்டர் போகுமா?",
                indonesian: "Peron ini menuju pusat kota?",
                ack: "ஆமா, கரெக்ட்! ரெண்டு நிமிஷத்துல ரயில் வரும்.",
                ackId: "Iya betul! Keretanya datang dua menit lagi.",
              },
              {
                target: "பீச் ஸ்டேஷன் போக எந்த லைன்?",
                indonesian: "Ke stasiun pantai naik jalur mana?",
                ack: "ப்ளூ லைன்ல போய் மூணாவது ஸ்டாப்ல இறங்குங்க.",
                ackId: "Naik jalur biru terus turun di halte ketiga.",
              },
              {
                target: "அடுத்த மெட்ரோ எப்போ வரும்?",
                indonesian: "Metro berikutnya datang kapan?",
                ack: "மூணு நிமிஷத்துல வந்துடும்.",
                ackId: "Tiga menit lagi datang kok.",
              },
            ],
          },
          {
            prompt: "டிக்கெட் வாங்கிட்டீங்களா?",
            translationId: "Sudah beli tiketnya?",
            options: [
              {
                target: "ஆமா, மொபைல் QR டிக்கெட் இருக்கு.",
                indonesian: "Sudah, ada tiket QR di HP.",
                ack: "சூப்பர், கேட்ல ஸ்கேன் பண்ணி உள்ள போங்க!",
                ackId: "Mantap, tinggal scan di gerbang lalu masuk!",
              },
              {
                target: "டிக்கெட் கவுண்டர் எங்கே இருக்கு?",
                indonesian: "Loket tiketnya di mana?",
                ack: "படிக்கட்டுக்கு இடது பக்கத்துல.",
                ackId: "Di sebelah kiri tangga itu.",
              },
              {
                target: "கார்டு வச்சு டேப் பண்ணலாமா?",
                indonesian: "Bisa bayar pakai kartu tap?",
                ack: "ஆமா, மெஷின்ல வாங்கிக்கலாம்!",
                ackId: "Bisa, beli lewat mesin tiket aja!",
              },
            ],
          },
          {
            prompt: "எந்த ஸ்டேஷன்ல இறங்கணும்?",
            translationId: "Kamu mau turun di stasiun mana?",
            options: [
              {
                target: "சென்ட்ரல் ஸ்டேஷன்ல.",
                indonesian: "Di Stasiun Sentral.",
                ack: "இன்னும் ரெண்டே ஸ்டாப் தான்.",
                ackId: "Tinggal dua halte lagi kok.",
              },
              {
                target: "அடுத்த ஸ்டேஷன்ல லைன் மாறணும்.",
                indonesian: "Harus pindah jalur di stasiun depan.",
                ack: "மஞ்சள் போர்டை ஃபாலோ பண்ணுங்க.",
                ackId: "Ikuti papan tanda kuning nanti.",
              },
              {
                target: "உதவிக்கு ரொம்ப நன்றி!",
                indonesian: "Terima kasih banyak atas bantuannya!",
                ack: "பரவாயில்லை, பாதுகாப்பா போங்க!",
                ackId: "Sama-sama, hati-hati di jalan!",
              },
            ],
          },
          {
            prompt: "இதோ ரயில் வந்துருச்சு! இனிய பயணம்!",
            translationId: "Tuh keretanya datang! Selamat jalan!",
            options: [],
          },
        ],
      },
    },
  },
  ur: {
    tutorName: "Zain",
    scenarios: {
      cafe: {
        steps: [
          {
            prompt: "السلام علیکم! کیفے میں خوش آمدید۔ آج کیا پینا پسند کریں گے؟",
            translationId: "Halo! Selamat datang di kafe. Hari ini mau minum apa?",
            options: [
              {
                target: "ایک آئسڈ لاٹے دے دیں، پلیز۔",
                indonesian: "Tolong satu es latte ya.",
                ack: "جی بالکل! ابھی ٹھنڈا اور مزیدار لاٹے بناتا ہوں۔",
                ackId: "Tentu! Segera saya buatkan es latte yang segar.",
              },
              {
                target: "ایک کپ الائچی والی چائے۔",
                indonesian: "Secangkir teh kapulaga hangat.",
                ack: "واہ، خوشبودار چائے ابھی آتی ہے!",
                ackId: "Wah, teh wangi segera datang!",
              },
              {
                target: "سادہ بلیک کافی ملے گی؟",
                indonesian: "Ada kopi hitam biasa?",
                ack: "جی ہاں، تازہ کافی موجود ہے۔",
                ackId: "Ada, kopi segar tersedia.",
              },
            ],
          },
          {
            prompt: "یہاں بیٹھ کر پئیں گے یا ساتھ لے جائیں گے؟",
            translationId: "Minum di sini atau dibawa pulang?",
            options: [
              {
                target: "یہیں بیٹھ کر پئیں گے، شکریہ۔",
                indonesian: "Minum di sini aja, makasih.",
                ack: "بہت خوب، کھڑکی کے پاس میز خالی ہے۔",
                ackId: "Mantap, meja dekat jendela masih kosong.",
              },
              {
                target: "پیک کر دیں، مہربانی ہوگی۔",
                indonesian: "Tolong bungkus bawa pulang.",
                ack: "ٹھیک ہے، ٹیک اوے کپ میں دے دیتا ہوں۔",
                ackId: "Baik, saya taruh di gelas bawa pulang ya.",
              },
              {
                target: "یہاں، اور ایک گلاس پانی بھی۔",
                indonesian: "Di sini, plus segelas air putih juga.",
                ack: "جی ضرور، ابھی لاتا ہوں!",
                ackId: "Siap, segera saya bawakan!",
              },
            ],
          },
          {
            prompt: "تازہ گرم کیک اور بسکٹ بھی ہیں۔ کچھ لیں گے ساتھ؟",
            translationId: "Ada kue hangat dan biskuit segar juga. Mau sekalian?",
            options: [
              {
                target: "جی، ایک چاکلیٹ کیک کا پیس دے دیں!",
                indonesian: "Ya, minta satu potong kue cokelat!",
                ack: "کافی کے ساتھ بہت مزہ آئے گا!",
                ackId: "Cocok banget dimakan bareng kopi!",
              },
              {
                target: "آج صرف ڈرنک کافی ہے، شکریہ۔",
                indonesian: "Hari ini minumannya aja cukup, makasih.",
                ack: "کوئی بات نہیں، اگلی بار سہی!",
                ackId: "Nggak masalah, lain kali aja ya!",
              },
              {
                target: "کیا بادام والا کروسینٹ ہے؟",
                indonesian: "Ada croissant almond?",
                ack: "جی ہاں، بالکل خستہ اور تازہ!",
                ackId: "Ada, renyah dan masih segar!",
              },
            ],
          },
          {
            prompt: "لیجیے آپ کا آرڈر! مزے سے نوش فرمائیں!",
            translationId: "Ini pesanan Anda! Selamat menikmati!",
            options: [],
          },
        ],
      },
      friends: {
        steps: [
          {
            prompt: "ہیلو! آپ سے مل کر بہت خوشی ہوئی۔ کیا آپ اسی محلے میں رہتے ہیں؟",
            translationId: "Halo! Senang kenalan. Kamu tinggal di daerah sini?",
            options: [
              {
                target: "جی، میں ابھی حال ہی میں یہاں آیا ہوں۔",
                indonesian: "Iya, aku baru pindah ke sini belum lama.",
                ack: "خوش آمدید! یہاں کا ماحول بہت اچھا ہے۔",
                ackId: "Selamat datang! Suasana di sini nyaman banget.",
              },
              {
                target: "میں چند ہفتوں کے لیے گھومنے آیا ہوں۔",
                indonesian: "Aku cuma liburan beberapa minggu aja.",
                ack: "بہت زبردست! کون سی جگہ سب سے زیادہ پسند آئی؟",
                ackId: "Keren! Tempat mana yang paling kamu suka?",
              },
              {
                target: "تقریباً ایک سال ہو گیا ہے!",
                indonesian: "Sudah hampir satu tahun!",
                ack: "پھر تو آپ ساری اچھی جگہیں جانتے ہوں گے!",
                ackId: "Berarti udah tahu semua tempat keren dong!",
              },
            ],
          },
          {
            prompt: "ویک اینڈ پر آرام کے لیے کیا کرنا پسند کرتے ہیں؟",
            translationId: "Akhir pekan suka ngapain buat santai?",
            options: [
              {
                target: "کیفے میں بیٹھ کر کتاب پڑھنا پسند ہے۔",
                indonesian: "Suka duduk di kafe sambil baca buku.",
                ack: "مجھے بھی! پاس میں ایک پرسکون کیفے ہے۔",
                ackId: "Aku juga! Dekat sini ada kafe yang tenang.",
              },
              {
                target: "پارک میں چہل قدمی کرنا۔",
                indonesian: "Jalan santai di taman.",
                ack: "تازہ ہوا میں بہت سکون ملتا ہے!",
                ackId: "Udara segarnya bikin tenang banget!",
              },
              {
                target: "گھر پر کھانا بنانا اور فلم دیکھنا۔",
                indonesian: "Masak di rumah dan nonton film.",
                ack: "بہترین پلان ہے!",
                ackId: "Rencana yang mantap!",
              },
            ],
          },
          {
            prompt: "ہفتے کی شام دوستوں کے ساتھ ڈنر پر جا رہے ہیں۔ آپ بھی چلیں گے؟",
            translationId: "Sabtu malam kami mau makan malam bareng teman. Mau ikut?",
            options: [
              {
                target: "جی بالکل! کتنے بجے ملنا ہے؟",
                indonesian: "Mau banget! Jam berapa ketemuan?",
                ack: "شام سات بجے مین اسکوائر پر!",
                ackId: "Jam tujuh malam di alun-alun utama!",
              },
              {
                target: "بہت خوب، کل میسج کر کے بتاؤں گا۔",
                indonesian: "Ide bagus, besok aku kabari lewat chat ya.",
                ack: "ٹھیک ہے، انتظار رہے گا!",
                ackId: "Sip, kutunggu pesannya ya!",
              },
              {
                target: "کیا ایک دوست کو ساتھ لا سکتا ہوں؟",
                indonesian: "Boleh ajak satu teman juga?",
                ack: "ضرور، جتنے زیادہ لوگ اتنا مزہ!",
                ackId: "Tentu boleh, makin rame makin seru!",
              },
            ],
          },
          {
            prompt: "آپ سے بات کر کے بہت اچھا لگا! جلد ملاقات ہوگی!",
            translationId: "Senang ngobrol sama kamu! Sampai ketemu lagi!",
            options: [],
          },
        ],
      },
      market: {
        steps: [
          {
            prompt: "آئیے آئیے! سب کچھ تازہ اور گرما گرم ہے۔ کیا کھائیں گے؟",
            translationId: "Mari silakan! Semuanya segar dan hangat. Mau makan apa?",
            options: [
              {
                target: "یہاں کی سب سے مشہور چیز کیا ہے؟",
                indonesian: "Menu paling terkenal di sini apa?",
                ack: "ہمارے خستہ سموسے اور چکن تکا رول!",
                ackId: "Samosa renyah dan chicken tikka roll kami!",
              },
              {
                target: "ایک چکن رول پراٹھا دے دیں۔",
                indonesian: "Minta satu chicken paratha roll.",
                ack: "ابھی تازہ توے پر بنا کر دیتا ہوں!",
                ackId: "Segera saya buatkan hangat di panggangan!",
              },
              {
                target: "کم مرچوں والا کچھ ہے؟",
                indonesian: "Ada yang nggak terlalu pedas?",
                ack: "جی، چنے کی چاٹ ہلکی اور مزیدار ہے۔",
                ackId: "Ada, chaat kacang arab yang ringan dan gurih.",
              },
            ],
          },
          {
            prompt: "پودینے کی چٹنی اور پیاز ڈال دوں؟",
            translationId: "Mau pakai saus mint dan irisan bawang?",
            options: [
              {
                target: "جی، تھوڑی چٹنی اور پیاز ڈال دیں۔",
                indonesian: "Ya, kasih sedikit saus dan bawang.",
                ack: "ذائقہ دوگنا ہو جائے گا!",
                ackId: "Rasanya langsung makin mantap!",
              },
              {
                target: "بغیر مرچ کے سادہ رہنے دیں۔",
                indonesian: "Polosan tanpa cabai aja.",
                ack: "ٹھیک ہے، بالکل ہلکا!",
                ackId: "Siap, ringan dan aman!",
              },
              {
                target: "تھوڑے ٹشو پیپر مل سکتے ہیں؟",
                indonesian: "Boleh minta tisu?",
                ack: "یہ لیجیے!",
                ackId: "Ini silakan!",
              },
            ],
          },
          {
            prompt: "ساتھ میں ٹھنڈی میٹھی لسی لیں گے؟",
            translationId: "Sekalian pesan es lassi manis dingin?",
            options: [
              {
                target: "جی ہاں، ایک ٹھنڈی لسی دے دیں!",
                indonesian: "Ya, minta satu es lassi dingin!",
                ack: "یہ لیں، بہت فرحت بخش ہے!",
                ackId: "Ini dia, menyegarkan banget!",
              },
              {
                target: "بس کافی ہے۔ کل کتنے پیسے ہوئے؟",
                indonesian: "Cukup segini. Totalnya berapa?",
                ack: "کل تین سو روپے ہوئے۔",
                ackId: "Totalnya tiga ratus rupee ya.",
              },
              {
                target: "کیا کارڈ سے ادائیگی ہو سکتی ہے؟",
                indonesian: "Bisa bayar pakai kartu?",
                ack: "جی ہاں، یہاں ٹیپ کر دیں!",
                ackId: "Bisa, tinggal tap di sini!",
              },
            ],
          },
          {
            prompt: "مزے سے کھائیے! پھر تشریف لائیے گا!",
            translationId: "Selamat menikmati! Mampir lagi lain kali ya!",
            options: [],
          },
        ],
      },
      transit: {
        steps: [
          {
            prompt: "السلام علیکم! کیا آپ کو ٹرین یا بس کا راستہ دیکھنے میں مدد چاہیے؟",
            translationId: "Halo! Butuh bantuan cari jalur kereta atau bus?",
            options: [
              {
                target: "کیا یہ پلیٹ فارم سٹی سینٹر جاتا ہے؟",
                indonesian: "Apakah peron ini menuju pusat kota?",
                ack: "جی بالکل! اگلی ٹرین دو منٹ میں آ رہی ہے۔",
                ackId: "Betul sekali! Kereta berikutnya datang dua menit lagi.",
              },
              {
                target: "میوزیم کے لیے کون سی لائن لوں؟",
                indonesian: "Untuk ke museum naik jalur mana?",
                ack: "سبز لائن لیں اور تین اسٹاپ بعد اتر جائیں۔",
                ackId: "Naik jalur hijau dan turun setelah tiga halte.",
              },
              {
                target: "اگلی میٹرو کتنی دیر میں آئے گی؟",
                indonesian: "Metro berikutnya datang berapa lama lagi?",
                ack: "تقریباً چار منٹ میں۔",
                ackId: "Sekitar empat menit lagi.",
              },
            ],
          },
          {
            prompt: "کیا آپ کے پاس ٹکٹ یا میٹرو کارڈ ہے؟",
            translationId: "Sudah punya tiket atau kartu metro?",
            options: [
              {
                target: "جی، میرے پاس میٹرو کارڈ ہے۔",
                indonesian: "Sudah, saya punya kartu metro.",
                ack: "بہت اچھا، بس گیٹ پر ٹیپ کریں!",
                ackId: "Bagus, tinggal tap di gerbang masuk aja!",
              },
              {
                target: "ٹکٹ مشین کہاں ہے؟",
                indonesian: "Mesin tiketnya di mana?",
                ack: "سیڑھیوں کے بالکل بائیں طرف۔",
                ackId: "Tepat di sebelah kiri tangga.",
              },
              {
                target: "کیا موبائل سے ٹکٹ مل سکتا ہے؟",
                indonesian: "Bisa beli tiket lewat HP?",
                ack: "جی ہاں، QR اسکینر ہر گیٹ پر ہے۔",
                ackId: "Bisa, pemindai QR ada di setiap gerbang.",
              },
            ],
          },
          {
            prompt: "آپ کس اسٹیشن پر اتریں گے؟",
            translationId: "Anda turun di stasiun mana?",
            options: [
              {
                target: "سینٹرل اسٹیشن پر۔",
                indonesian: "Di Stasiun Pusat.",
                ack: "یہاں سے صرف دو اسٹاپ دور ہے۔",
                ackId: "Cuma dua halte lagi dari sini.",
              },
              {
                target: "مجھے اگلے اسٹیشن پر تبدیلی کرنی ہے۔",
                indonesian: "Saya harus pindah jalur di stasiun depan.",
                ack: "پیلے بورڈ کے نشان پر چلتے جائیں۔",
                ackId: "Ikuti aja papan petunjuk kuning.",
              },
              {
                target: "مدد کے لیے بہت بہت شکریہ!",
                indonesian: "Terima kasih banyak atas bantuannya!",
                ack: "کوئی بات نہیں، سفر بخیر!",
                ackId: "Sama-sama, selamat jalan!",
              },
            ],
          },
          {
            prompt: "لیجیے ٹرین آ گئی! محفوظ سفر!",
            translationId: "Tuh keretanya datang! Selamat menikmati perjalanan!",
            options: [],
          },
        ],
      },
    },
  },
  fa: {
    tutorName: "Sara",
    scenarios: {
      cafe: {
        steps: [
          {
            prompt: "سلام! به کافه خوش آمدید. امروز چی میل دارید براتون بیارم؟",
            translationId: "Halo! Selamat datang di kafe. Hari ini mau pesan apa?",
            options: [
              {
                target: "یک آیس لاته لطفاً.",
                indonesian: "Satu es latte, tolong.",
                ack: "حتماً! همین الان براتون آماده می‌کنم.",
                ackId: "Tentu! Segera saya buatkan untuk Anda.",
              },
              {
                target: "چای تازه با هل و زعفران دارید؟",
                indonesian: "Ada teh segar pakai kapulaga dan saffron?",
                ack: "بله، خیلی معطر و خوش‌طعمه!",
                ackId: "Ada, wangi dan nikmat banget!",
              },
              {
                target: "یک اسپرسو دبل لطفا.",
                indonesian: "Satu espresso double, tolong.",
                ack: "عالیه، با دانه‌های تازه رست شده!",
                ackId: "Mantap, pakai biji kopi yang baru disangrai!",
              },
            ],
          },
          {
            prompt: "اینجا میل می‌کنید یا بیرون می‌برید؟",
            translationId: "Minum di sini atau dibawa pulang?",
            options: [
              {
                target: "اینجا می‌نشینم، ممنون.",
                indonesian: "Minum di sini aja, makasih.",
                ack: "عالیه، کنار پنجره میز خالی داریم.",
                ackId: "Bagus, dekat jendela ada meja kosong.",
              },
              {
                target: "بیرون‌بر لطفا.",
                indonesian: "Dibawa pulang ya, tolong.",
                ack: "چشم، در لیوان مخصوص بیرون می‌گذارم.",
                ackId: "Siap, saya taruh di gelas bawa pulang.",
              },
              {
                target: "اینجا، و یک لیوان آب هم لطفاً.",
                indonesian: "Di sini, plus segelas air putih juga tolong.",
                ack: "بفرمایید، الان می‌آورم!",
                ackId: "Baik, segera saya bawakan!",
              },
            ],
          },
          {
            prompt: "کیک زعفرانی و کروسان تازه داریم. چیزی کنارش میل دارید؟",
            translationId: "Ada kue saffron dan croissant segar. Mau tambah satu?",
            options: [
              {
                target: "بله، یک برش کیک زعفرانی لطفا!",
                indonesian: "Ya, sepotong kue saffron tolong!",
                ack: "بهترین انتخاب! خیلی نرم و خوش‌عطره.",
                ackId: "Pilihan terbaik! Lembut dan wangi banget.",
              },
              {
                target: "امروز فقط نوشیدنی کافیه، مرسی.",
                indonesian: "Hari ini minumannya aja cukup, makasih.",
                ack: "باشه، دفعه بعدی حتماً امتحان کنید!",
                ackId: "Oke, lain kali wajib coba ya!",
              },
              {
                target: "یک کروسان گرم می‌خوام.",
                indonesian: "Mau satu croissant hangat.",
                ack: "همین الان از فر درآمده!",
                ackId: "Baru aja keluar dari oven!",
              },
            ],
          },
          {
            prompt: "بفرمایید سفارشتون! نوش جان و روز خوبی داشته باشید!",
            translationId: "Ini pesanan Anda! Selamat menikmati dan semoga harinya indah!",
            options: [],
          },
        ],
      },
      friends: {
        steps: [
          {
            prompt: "سلام! از آشنایی باهات خوشحالم. همین محله زندگی می‌کنی؟",
            translationId: "Hai! Senang kenalan sama kamu. Tinggal di daerah sini?",
            options: [
              {
                target: "تازه به این محله نقل مکان کردم.",
                indonesian: "Baru aja pindah ke daerah ini.",
                ack: "خوش اومدی! اینجا خیلی دنج و قشنگه.",
                ackId: "Selamat datang! Daerah ini nyaman dan asri banget.",
              },
              {
                target: "فقط چند هفته برای سفر اینجا هستم.",
                indonesian: "Cuma liburan beberapa minggu di sini.",
                ack: "چه خوب! تا الان کجاها رو دیدی؟",
                ackId: "Serunya! Udah lihat tempat mana aja sejauh ini?",
              },
              {
                target: "تقریباً یک ساله اینجام.",
                indonesian: "Udah hampir setahun di sini.",
                ack: "پس حتماً بهترین جاها رو بلدی!",
                ackId: "Berarti udah tahu semua tempat keren dong!",
              },
            ],
          },
          {
            prompt: "آخر هفته‌ها معمولاً چیکار می‌کنی؟",
            translationId: "Akhir pekan biasanya ngapain?",
            options: [
              {
                target: "میرم کافه و کتاب می‌خونم.",
                indonesian: "Pergi ke kafe dan baca buku.",
                ack: "منم همینطور! یه کافه کتاب دنج همین نزدیکی هست.",
                ackId: "Aku juga! Ada kafe buku nyaman dekat sini.",
              },
              {
                target: "توی پارک پیاده‌روی می‌کنم.",
                indonesian: "Jalan santai di taman.",
                ack: "هوای صبح توی پارک فوق‌العاده‌ست!",
                ackId: "Udara pagi di taman enak banget!",
              },
              {
                target: "خونه آشپزی می‌کنم و فیلم می‌بینم.",
                indonesian: "Masak di rumah dan nonton film.",
                ack: "بهترین راه برای استراحت!",
                ackId: "Cara paling enak buat santai!",
              },
            ],
          },
          {
            prompt: "شنبه شب با بچه‌ها میریم شام بیرون. تو هم میای؟",
            translationId: "Sabtu malam kami mau makan malam bareng teman-teman. Mau ikut?",
            options: [
              {
                target: "حتماً! ساعت چند کجا همو ببینیم؟",
                indonesian: "Mau dong! Jam berapa dan ketemu di mana?",
                ack: "ساعت هفت شب میدان اصلی!",
                ackId: "Jam tujuh malam di alun-alun utama!",
              },
              {
                target: "عالیه، فردا بهت پیام میدم.",
                indonesian: "Seru nih, besok aku kabari lewat pesan ya.",
                ack: "باشه، منتظر پیامتم!",
                ackId: "Oke, kutunggu pesannya ya!",
              },
              {
                target: "می‌تونم یک دوستم رو هم بیارم؟",
                indonesian: "Boleh ajak satu teman juga?",
                ack: "معلومه، هر چی جمع بزرگ‌تر باشه بهتره!",
                ackId: "Tentu boleh, makin rame makin seru!",
              },
            ],
          },
          {
            prompt: "خیلی خوش گذشت باهات صحبت کردم! به زودی می‌بینمت!",
            translationId: "Senang banget ngobrol sama kamu! Sampai ketemu lagi segera!",
            options: [],
          },
        ],
      },
      market: {
        steps: [
          {
            prompt: "سلام! همه‌چیز داغ و تازه‌ست. چی دوست دارید امتحان کنید؟",
            translationId: "Halo! Semuanya hangat dan segar. Mau coba apa?",
            options: [
              {
                target: "محبوب‌ترین غذای اینجا چیه؟",
                indonesian: "Menu paling populer di sini apa?",
                ack: "سمبوسه تند و فلافل تردمون خیلی معروفه!",
                ackId: "Samosa gurih dan falafel renyah kami terkenal banget!",
              },
              {
                target: "یک ساندویچ فلافل لطفاً.",
                indonesian: "Satu roti isi falafel, tolong.",
                ack: "الان با نون تازه براتون می‌پیچم!",
                ackId: "Segera saya buatkan dengan roti hangat!",
              },
              {
                target: "غذای بدون گوشت دارید؟",
                indonesian: "Ada makanan tanpa daging?",
                ack: "بله، آش رشته داغ خیلی خوشمزه‌ست!",
                ackId: "Ada, sup mi herbal hangat yang gurih!",
              },
            ],
          },
          {
            prompt: "سس تند یا ترشی روش بریزم؟",
            translationId: "Mau dikasih saus pedas atau acar di atasnya?",
            options: [
              {
                target: "فقط کمی ترشی، بدون تندی لطفاً.",
                indonesian: "Acar sedikit aja, tanpa pedas ya.",
                ack: "چشم، خیلی خوش‌طعم میشه!",
                ackId: "Siap, rasanya pasti mantap!",
              },
              {
                target: "یکم سس تند عالی میشه.",
                indonesian: "Sedikit saus pedas mantap tuh.",
                ack: "الان اضافه می‌کنم!",
                ackId: "Segera saya tambahkan!",
              },
              {
                target: "میشه چند تا دستمال کاغذی بدید؟",
                indonesian: "Boleh minta beberapa tisu?",
                ack: "بفرمایید!",
                ackId: "Ini silakan!",
              },
            ],
          },
          {
            prompt: "یک شربت آبلیمو و نعنای خنک هم میارم براتون؟",
            translationId: "Sekalian pesan sirup lemon mint dingin?",
            options: [
              {
                target: "بله، توی این هوا خیلی می‌چسبه!",
                indonesian: "Ya, pas banget buat cuaca gini!",
                ack: "بفرمایید، خنک و گوارا!",
                ackId: "Ini dia, dingin menyegarkan!",
              },
              {
                target: "ممنون، همین کافیه. چقدر شد؟",
                indonesian: "Makasih, segini cukup. Totalnya berapa?",
                ack: "جمعاً صد هزار تومان.",
                ackId: "Totalnya segitu sesuai tagihan ya.",
              },
              {
                target: "کارت‌خوان دارید؟",
                indonesian: "Bisa bayar pakai kartu?",
                ack: "بله، بفرمایید اینجا!",
                ackId: "Bisa, silakan di sini!",
              },
            ],
          },
          {
            prompt: "نوش جان! باز هم سر بزنید!",
            translationId: "Selamat makan! Mampir lagi nanti ya!",
            options: [],
          },
        ],
      },
      transit: {
        steps: [
          {
            prompt: "سلام! کمکی برای پیدا کردن خط مترو لازم دارید؟",
            translationId: "Halo! Butuh bantuan cari jalur kereta metro?",
            options: [
              {
                target: "این سکو به سمت مرکز شهر می‌ره؟",
                indonesian: "Peron ini mengarah ke pusat kota?",
                ack: "بله دقیقاً! قطار دو دقیقه دیگه می‌رسه.",
                ackId: "Iya betul! Keretanya datang dua menit lagi.",
              },
              {
                target: "برای موزه باید کدوم خط رو سوار شم؟",
                indonesian: "Untuk ke museum harus naik jalur mana?",
                ack: "خط آبی رو سوار شید و سه ایستگاه بعد پیاده شید.",
                ackId: "Naik jalur biru lalu turun setelah tiga stasiun.",
              },
              {
                target: "قطار بعدی کی میاد؟",
                indonesian: "Kereta berikutnya datang kapan?",
                ack: "هر چهار دقیقه یک قطار میاد.",
                ackId: "Setiap empat menit ada satu kereta.",
              },
            ],
          },
          {
            prompt: "کارت مترو یا بلیط دارید؟",
            translationId: "Sudah punya kartu metro atau tiket?",
            options: [
              {
                target: "بله، کارت مترو دارم.",
                indonesian: "Sudah, saya punya kartu metro.",
                ack: "عالیه، فقط روی گیت بزنید!",
                ackId: "Mantap, tinggal tap di gerbang masuk!",
              },
              {
                target: "دستگاه بلیط کجاست؟",
                indonesian: "Mesin tiketnya di mana?",
                ack: "همونجا کنار پله‌های ورودی.",
                ackId: "Di sana dekat tangga pintu masuk.",
              },
              {
                target: "با کارت بانکی هم میشه زد؟",
                indonesian: "Bisa bayar pakai kartu bank?",
                ack: "بله، از دستگاه خودپرداز کنار گیت بلیط بگیرید.",
                ackId: "Bisa, ambil tiket di mesin sebelah gerbang.",
              },
            ],
          },
          {
            prompt: "کدوم ایستگاه پیاده می‌شید؟",
            translationId: "Anda turun di stasiun mana?",
            options: [
              {
                target: "ایستگاه مرکزی.",
                indonesian: "Di Stasiun Pusat.",
                ack: "فقط دو ایستگاه دیگه مونده.",
                ackId: "Tinggal dua stasiun lagi kok.",
              },
              {
                target: "باید خط عوض کنم.",
                indonesian: "Aku harus pindah jalur.",
                ack: "تابلوهای زرد رنگ رو دنبال کنید.",
                ackId: "Ikuti aja papan tanda kuning ya.",
              },
              {
                target: "خیلی ممنون از کمکتون!",
                indonesian: "Terima kasih banyak atas bantuannya!",
                ack: "خواهش می‌کنم، سفر خوبی داشته باشید!",
                ackId: "Sama-sama, selamat jalan!",
              },
            ],
          },
          {
            prompt: "قطار رسید! به سلامت!",
            translationId: "Keretanya sudah tiba! Selamat jalan!",
            options: [],
          },
        ],
      },
    },
  },
  ca: {
    tutorName: "Marc",
    scenarios: {
      cafe: {
        steps: [
          {
            prompt: "Hola! Benvingut a la cafeteria. Què et poso avui?",
            translationId: "Halo! Selamat datang di kafe. Mau pesan apa hari ini?",
            options: [
              {
                target: "Un cafè amb llet amb gel, si us plau.",
                indonesian: "Satu es kopi susu, tolong.",
                ack: "Genial! Ara mateix te'l preparo.",
                ackId: "Sip! Segera saya buatkan.",
              },
              {
                target: "Un tallat ben calent, gràcies.",
                indonesian: "Satu espresso susu hangat, makasih.",
                ack: "Molt bona elecció!",
                ackId: "Pilihan mantap!",
              },
              {
                target: "Teniu te verd amb menta?",
                indonesian: "Ada teh hijau pakai mint?",
                ack: "Sí, ben fresc i aromàtic!",
                ackId: "Ada, segar dan wangi banget!",
              },
            ],
          },
          {
            prompt: "Per prendre aquí o per emportar?",
            translationId: "Minum di sini atau dibawa pulang?",
            options: [
              {
                target: "Per prendre aquí, gràcies.",
                indonesian: "Minum di sini aja, makasih.",
                ack: "Perfecte, tens taula lliure a la terrassa.",
                ackId: "Sip, ada meja kosong di teras.",
              },
              {
                target: "Per emportar, si us plau.",
                indonesian: "Bawa pulang, tolong.",
                ack: "Cap problema, te'l poso amb tapa.",
                ackId: "Nggak masalah, saya kasih tutup ya.",
              },
              {
                target: "Aquí, i un got d'aigua també.",
                indonesian: "Di sini, sama segelas air putih juga.",
                ack: "I tant, ara te'l porto!",
                ackId: "Tentu, segera saya bawakan!",
              },
            ],
          },
          {
            prompt: "Acabem de fer croissants i ensaïmades! En vols una?",
            translationId: "Kami baru panggang croissant dan roti ensaimada! Mau satu?",
            options: [
              {
                target: "Sí, una ensaïmada té molt bona pinta!",
                indonesian: "Ya, ensaimada kelihatannya enak banget!",
                ack: "Encara és tèbia i ben esponjosa!",
                ackId: "Masih hangat dan empuk banget!",
              },
              {
                target: "Avui només el cafè, gràcies.",
                indonesian: "Hari ini kopinya aja, makasih.",
                ack: "Cap problema, un altre dia!",
                ackId: "Nggak masalah, lain kali aja!",
              },
              {
                target: "Un croissant de mantega, si us plau.",
                indonesian: "Satu croissant mentega, tolong.",
                ack: "Cruixent i deliciós!",
                ackId: "Renyah dan enak banget!",
              },
            ],
          },
          {
            prompt: "Aquí tens la teva comanda! Que vagi molt bé el dia!",
            translationId: "Ini pesananmu! Semoga harimu menyenangkan!",
            options: [],
          },
        ],
      },
      friends: {
        steps: [
          {
            prompt: "Hola! Encantat de conèixer-te. Vius per aquest barri?",
            translationId: "Halo! Senang kenalan. Tinggal di daerah sini?",
            options: [
              {
                target: "Vaig arribar fa poc, estic coneixent la zona.",
                indonesian: "Baru pindah belum lama, lagi keliling lihat daerah ini.",
                ack: "Benvingut! El barri té molt ambient.",
                ackId: "Selamat datang! Daerah ini suasananya asyik banget.",
              },
              {
                target: "Només estic de visita unes setmanes.",
                indonesian: "Aku cuma berkunjung beberapa minggu aja.",
                ack: "Què bé! Què t'ha agradat més de Barcelona?",
                ackId: "Serunya! Apa yang paling kamu suka sejauh ini?",
              },
              {
                target: "Ja fa gairebé un any!",
                indonesian: "Udah hampir setahun!",
                ack: "Llavors ja coneixes tots els racons!",
                ackId: "Berarti udah tahu semua spot keren dong!",
              },
            ],
          },
          {
            prompt: "Què t'agrada fer els caps de setmana?",
            translationId: "Akhir pekan suka ngapain?",
            options: [
              {
                target: "M'agrada anar a cafeteries i llegir.",
                indonesian: "Suka nongkrong di kafe dan baca buku.",
                ack: "A mi també! Hi ha una llibreria-cafè genial a prop.",
                ackId: "Aku juga! Ada kafe toko buku keren dekat sini.",
              },
              {
                target: "Passejo pel parc o vaig a la platja.",
                indonesian: "Jalan santai di taman atau ke pantai.",
                ack: "Amb bon temps la platja és espectacular!",
                ackId: "Kalau cuaca cerah pantainya cakep banget!",
              },
              {
                target: "Cuino a casa i miro pel·lícules.",
                indonesian: "Masak di rumah dan nonton film.",
                ack: "Un pla perfecte per descansar!",
                ackId: "Rencana pas banget buat istirahat!",
              },
            ],
          },
          {
            prompt: "Dissabte anem a sopar tapes amb els amics. T'animes?",
            translationId: "Sabtu ini kami mau makan tapas bareng teman. Mau ikut?",
            options: [
              {
                target: "I tant! A quina hora quedem?",
                indonesian: "Mau dong! Jam berapa ketemuan?",
                ack: "A les vuit del vespre a la plaça!",
                ackId: "Jam delapan malam di alun-alun ya!",
              },
              {
                target: "Sona genial, t'envio un missatge demà.",
                indonesian: "Kedengarannya seru, besok aku chat ya.",
                ack: "Perfecte, espero notícies teves!",
                ackId: "Sip, kutunggu kabarnya!",
              },
              {
                target: "Puc portar un amic?",
                indonesian: "Boleh ajak satu teman juga?",
                ack: "Sí clar, com més serem més riurem!",
                ackId: "Tentu, makin rame makin seru!",
              },
            ],
          },
          {
            prompt: "Molt de gust parlar amb tu! Fins aviat!",
            translationId: "Senang ngobrol sama kamu! Sampai ketemu lagi!",
            options: [],
          },
        ],
      },
      market: {
        steps: [
          {
            prompt: "Bon dia! Tot és acabat de fer. Què et ve de gust?",
            translationId: "Selamat pagi! Semuanya baru matang. Mau coba apa?",
            options: [
              {
                target: "Què és el més típic d'aquí?",
                indonesian: "Menu paling khas di sini apa?",
                ack: "Les nostres coques de recapte i les braves!",
                ackId: "Roti panggang sayur khas dan kentang saus pedas kami!",
              },
              {
                target: "Vull una ració de patates braves.",
                indonesian: "Saya mau satu porsi kentang bravas.",
                ack: "Ara mateix, ben cruixents!",
                ackId: "Segera siap, renyah banget!",
              },
              {
                target: "Teniu alguna opció vegetariana?",
                indonesian: "Ada pilihan vegetarian?",
                ack: "Sí, escalivada deliciosa amb pa amb tomàquet!",
                ackId: "Ada, sayuran panggang lezat dengan roti tomat!",
              },
            ],
          },
          {
            prompt: "Vols una mica d'allioli o salsa suau?",
            translationId: "Mau sedikit saus bawang putih atau saus lembut?",
            options: [
              {
                target: "Sí, amb salsa suau si us plau.",
                indonesian: "Ya, pakai saus lembut tolong.",
                ack: "Molt bé, queda boníssim!",
                ackId: "Siap, rasanya enak banget!",
              },
              {
                target: "Una mica d'allioli, gràcies.",
                indonesian: "Sedikit saus bawang putih, makasih.",
                ack: "Clàssic i autèntic!",
                ackId: "Klasik dan autentik!",
              },
              {
                target: "Em dones un tovalló més?",
                indonesian: "Boleh minta tisu tambahan?",
                ack: "Aquí tens!",
                ackId: "Ini silakan!",
              },
            ],
          },
          {
            prompt: "Vols una orxata ben freda per acompanyar?",
            translationId: "Mau sekalian minuman horchata dingin?",
            options: [
              {
                target: "Sí, una orxata freda m'encantaria!",
                indonesian: "Ya, satu horchata dingin pasti enak!",
                ack: "Ben refrescant, aquí la tens!",
                ackId: "Segar banget, ini dia!",
              },
              {
                target: "Amb això ja estic. Quant és?",
                indonesian: "Segitu cukup. Totalnya berapa?",
                ack: "Són set euros en total.",
                ackId: "Totalnya tujuh euro ya.",
              },
              {
                target: "Accepteu targeta?",
                indonesian: "Bisa bayar pakai kartu?",
                ack: "Sí, apropa-la aquí!",
                ackId: "Bisa, tempelkan di sini!",
              },
            ],
          },
          {
            prompt: "Bon profit! Que passis un bon dia!",
            translationId: "Selamat makan! Semoga harimu menyenangkan!",
            options: [],
          },
        ],
      },
      transit: {
        steps: [
          {
            prompt: "Hola! Necessites ajuda per trobar el metro?",
            translationId: "Halo! Butuh bantuan cari jalur kereta metro?",
            options: [
              {
                target: "Aquesta andana va cap al centre?",
                indonesian: "Peron ini menuju ke pusat kota?",
                ack: "Sí, exacte! El tren arriba en dos minuts.",
                ackId: "Iya betul! Keretanya datang dua menit lagi.",
              },
              {
                target: "Quina línia va a la Sagrada Família?",
                indonesian: "Jalur mana yang ke Sagrada Familia?",
                ack: "Agafa la línia blava L5, tres parades.",
                ackId: "Naik jalur biru L5, tiga pemberhentian.",
              },
              {
                target: "Cada quant passa el metro?",
                indonesian: "Metronya lewat tiap berapa menit?",
                ack: "Cada quatre minuts aproximadament.",
                ackId: "Sekitar empat menit sekali.",
              },
            ],
          },
          {
            prompt: "Ja tens el bitllet?",
            translationId: "Sudah punya tiketnya?",
            options: [
              {
                target: "Sí, tinc la targeta T-casual.",
                indonesian: "Sudah, ada kartu T-casual.",
                ack: "Perfecte, només passa-la pel torn!",
                ackId: "Sip, tinggal masukkan di gerbang tiket!",
              },
              {
                target: "On són les màquines de bitllets?",
                indonesian: "Di mana mesin tiketnya?",
                ack: "Just al costat de les escales.",
                ackId: "Tepat di sebelah tangga.",
              },
              {
                target: "Puc fer transbordament amb el mateix bitllet?",
                indonesian: "Bisa pindah jalur pakai tiket yang sama?",
                ack: "Sí, fins a 75 minuts!",
                ackId: "Bisa, berlaku sampai 75 menit!",
              },
            ],
          },
          {
            prompt: "A quina estació baixes?",
            translationId: "Kamu turun di stasiun mana?",
            options: [
              {
                target: "A Plaça Catalunya.",
                indonesian: "Di Plaça Catalunya.",
                ack: "És només a dues parades d'aquí.",
                ackId: "Cuma dua halte lagi dari sini.",
              },
              {
                target: "He de canviar de línia.",
                indonesian: "Aku harus pindah jalur.",
                ack: "Segueix els cartells grocs en baixar.",
                ackId: "Ikuti papan kuning pas turun nanti.",
              },
              {
                target: "Moltes gràcies per la teva ajuda!",
                indonesian: "Terima kasih banyak atas bantuannya!",
                ack: "De res, bon viatge!",
                ackId: "Sama-sama, selamat jalan!",
              },
            ],
          },
          {
            prompt: "Ja arriba el metro! Bon trajecte!",
            translationId: "Keretanya sudah datang! Selamat menikmati perjalanan!",
            options: [],
          },
        ],
      },
    },
  },
  hr: {
    tutorName: "Luka",
    scenarios: {
      cafe: {
        steps: [
          {
            prompt: "Bok! Dobrodošli u kafić. Što mogu pripremiti za vas danas?",
            translationId: "Hai! Selamat datang di kafe. Hari ini mau dibuatkan apa?",
            options: [
              {
                target: "Jednu ledenu kavu s mlijekom, molim.",
                indonesian: "Satu es kopi susu, tolong.",
                ack: "Naravno! Odmah pripremam.",
                ackId: "Tentu! Segera saya buatkan.",
              },
              {
                target: "Veliki macchiato, molim.",
                indonesian: "Satu macchiato besar, tolong.",
                ack: "Odličan izbor, s bogatom pjenom!",
                ackId: "Pilihan mantap, pakai busa susu yang lembut!",
              },
              {
                target: "Imate li zeleni čaj s medom?",
                indonesian: "Ada teh hijau pakai madu?",
                ack: "Da, svježe skuhan s domaćim medom!",
                ackId: "Ada, baru diseduh pakai madu alami!",
              },
            ],
          },
          {
            prompt: "Hoćete li popiti ovdje ili za van?",
            translationId: "Mau diminum di sini atau dibawa pulang?",
            options: [
              {
                target: "Ovdje na terasi, hvala.",
                indonesian: "Di sini di teras aja, makasih.",
                ack: "Super, ima slobodan stol u hladu.",
                ackId: "Mantap, ada meja kosong yang teduh.",
              },
              {
                target: "Za van, molim.",
                indonesian: "Dibawa pulang, tolong.",
                ack: "U redu, stavljam u čašu s poklopcem.",
                ackId: "Baik, saya taruh di gelas bertutup.",
              },
              {
                target: "Ovdje i čašu vode, molim.",
                indonesian: "Di sini dan segelas air putih juga.",
                ack: "Stiže odmah s kavom!",
                ackId: "Segera datang bareng kopinya!",
              },
            ],
          },
          {
            prompt: "Imamo svježe kroasane i štrudlu od jabuka! Želite li nešto?",
            translationId: "Kami ada croissant segar dan strudel apel! Mau tambah?",
            options: [
              {
                target: "Da, jedan topli kroasan!",
                indonesian: "Ya, satu croissant hangat!",
                ack: "Hrskav je i još topao!",
                ackId: "Renyah dan masih hangat banget!",
              },
              {
                target: "Danas samo kavu, hvala.",
                indonesian: "Hari ini kopinya aja, makasih.",
                ack: "Nema problema!",
                ackId: "Nggak masalah!",
              },
              {
                target: "Komad štrudle od jabuka, molim.",
                indonesian: "Sepotong strudel apel, tolong.",
                ack: "Odlično ide uz kavu!",
                ackId: "Cocok banget sama kopi!",
              },
            ],
          },
          {
            prompt: "Izvolite narudžbu! Ugodan dan!",
            translationId: "Ini pesanan Anda! Semoga harinya menyenangkan!",
            options: [],
          },
        ],
      },
      friends: {
        steps: [
          {
            prompt: "Bok! Drago mi je. Živiš li ovdje u kvartu?",
            translationId: "Hai! Senang kenalan. Tinggal di daerah sini?",
            options: [
              {
                target: "Nedavno sam se doselio ovamo.",
                indonesian: "Aku baru pindah ke sini belum lama.",
                ack: "Dobrodošao! Kvart je stvarno super.",
                ackId: "Selamat datang! Daerah ini seru banget.",
              },
              {
                target: "Samo sam na odmoru par tjedana.",
                indonesian: "Aku cuma liburan beberapa minggu aja.",
                ack: "Odlično! Što ti se najviše svidjelo?",
                ackId: "Keren! Apa yang paling kamu suka di sini?",
              },
              {
                target: "Već skoro godinu dana!",
                indonesian: "Sudah hampir setahun!",
                ack: "Onda već znaš sva najbolja mjesta!",
                ackId: "Berarti udah tahu semua tempat keren dong!",
              },
            ],
          },
          {
            prompt: "Što voliš raditi vikendom?",
            translationId: "Akhir pekan suka ngapain?",
            options: [
              {
                target: "Volim popiti kavu s prijateljima.",
                indonesian: "Suka ngopi santai bareng teman.",
                ack: "To je ovdje omiljena tradicija!",
                ackId: "Itu tradisi favorit di sini!",
              },
              {
                target: "Šetam parkom ili uz more.",
                indonesian: "Jalan santai di taman atau tepi laut.",
                ack: "Savršeno za opuštanje!",
                ackId: "Pas banget buat santai!",
              },
              {
                target: "Kuham kod kuće i gledam filmove.",
                indonesian: "Masak di rumah dan nonton film.",
                ack: "Lijep i miran vikend!",
                ackId: "Akhir pekan yang tenang dan nyaman!",
              },
            ],
          },
          {
            prompt: "U subotu idemo na večeru s ekipom. Ideš s nama?",
            translationId: "Sabtu ini kami mau makan malam bareng teman-teman. Mau ikut?",
            options: [
              {
                target: "Naravno! U koliko sati se nalazimo?",
                indonesian: "Tentu! Jam berapa ketemuan?",
                ack: "U sedam navečer na glavnom trgu!",
                ackId: "Jam tujuh malam di alun-alun utama!",
              },
              {
                target: "Zvuči super, javim ti se sutra.",
                indonesian: "Kedengarannya seru, besok aku kabari ya.",
                ack: "Dogovoreno, čekam poruku!",
                ackId: "Oke, kutunggu pesannya!",
              },
              {
                target: "Mogu li povesti prijatelja?",
                indonesian: "Boleh ajak satu teman juga?",
                ack: "Svakako, što nas je više to bolje!",
                ackId: "Tentu boleh, makin rame makin seru!",
              },
            ],
          },
          {
            prompt: "Bilo mi je super pričati s tobom! Vidimo se uskoro!",
            translationId: "Senang ngobrol sama kamu! Sampai ketemu lagi!",
            options: [],
          },
        ],
      },
      market: {
        steps: [
          {
            prompt: "Dobar dan! Sve je svježe i toplo. Što biste probali?",
            translationId: "Selamat siang! Semuanya segar dan hangat. Mau coba apa?",
            options: [
              {
                target: "Što je danas najukusnije?",
                indonesian: "Hari ini yang paling enak apa?",
                ack: "Naši topli burek sa sirom i fritule!",
                ackId: "Pastri burek keju hangat dan donat mini fritule kami!",
              },
              {
                target: "Jedan burek sa sirom, molim.",
                indonesian: "Satu porsi burek keju, tolong.",
                ack: "Odmah, hrskav i vruć!",
                ackId: "Segera, renyah dan masih panas!",
              },
              {
                target: "Imate li nešto slatko?",
                indonesian: "Ada yang manis?",
                ack: "Da, svježe fritule s čokoladom!",
                ackId: "Ada, donat mini hangat pakai cokelat!",
              },
            ],
          },
          {
            prompt: "Želite li malo jogurta uz to?",
            translationId: "Mau sekalian yogurt segar buat pendamping?",
            options: [
              {
                target: "Da, jedan tekući jogurt molim!",
                indonesian: "Ya, satu yogurt minum tolong!",
                ack: "To najbolje paše uz burek!",
                ackId: "Itu pasangan paling cocok sama burek!",
              },
              {
                target: "Ne treba, hvala.",
                indonesian: "Nggak usah, makasih.",
                ack: "U redu!",
                ackId: "Sip!",
              },
              {
                target: "Mogu li dobiti salvete?",
                indonesian: "Boleh minta tisu?",
                ack: "Izvolite!",
                ackId: "Ini silakan!",
              },
            ],
          },
          {
            prompt: "Hoćete li i hladnu limunadu?",
            translationId: "Mau sekalian es limun dingin?",
            options: [
              {
                target: "Da, jednu hladnu limunadu!",
                indonesian: "Ya, satu limun dingin!",
                ack: "Evo, jako osvježava!",
                ackId: "Ini dia, segar banget!",
              },
              {
                target: "Samo hrana. Koliko košta?",
                indonesian: "Makanannya aja. Totalnya berapa?",
                ack: "Pet eura ukupno.",
                ackId: "Lima euro semuanya.",
              },
              {
                target: "Primate li kartice?",
                indonesian: "Bisa bayar pakai kartu?",
                ack: "Da, prislonite karticu ovdje!",
                ackId: "Bisa, tempelkan kartunya di sini!",
              },
            ],
          },
          {
            prompt: "Dobar tek i ugodan dan!",
            translationId: "Selamat makan dan semoga harimu menyenangkan!",
            options: [],
          },
        ],
      },
      transit: {
        steps: [
          {
            prompt: "Bok! Trebate li pomoć oko tramvaja ili vlaka?",
            translationId: "Hai! Butuh bantuan cari arah trem atau kereta?",
            options: [
              {
                target: "Ide li ovaj peron prema centru?",
                indonesian: "Peron ini mengarah ke pusat kota?",
                ack: "Da, točno! Dolazi za dvije minute.",
                ackId: "Iya betul! Datang dua menit lagi.",
              },
              {
                target: "Koji tramvaj ide do glavnog trga?",
                indonesian: "Trem mana yang ke alun-alun utama?",
                ack: "Uzmite broj 6 ili 11, tri stanice.",
                ackId: "Naik nomor 6 atau 11, tiga halte aja.",
              },
              {
                target: "Koliko često voze tramvaji?",
                indonesian: "Tremnya lewat tiap berapa menit?",
                ack: "Svakih pet minuta.",
                ackId: "Setiap lima menit sekali.",
              },
            ],
          },
          {
            prompt: "Imate li već kartu za vožnju?",
            translationId: "Sudah punya tiket perjalanan?",
            options: [
              {
                target: "Da, imam kartu u mobitelu.",
                indonesian: "Sudah, ada tiket di HP.",
                ack: "Odlično, samo uđite na prva vrata!",
                ackId: "Mantap, tinggal naik lewat pintu depan!",
              },
              {
                target: "Gdje mogu kupiti kartu?",
                indonesian: "Di mana bisa beli tiketnya?",
                ack: "Na kiosku odmah uz stanicu.",
                ackId: "Di kios tepat di sebelah halte.",
              },
              {
                target: "Koliko dugo vrijedi karta?",
                indonesian: "Tiketnya berlaku berapa lama?",
                ack: "Polusatna karta vrijedi 30 minuta.",
                ackId: "Tiket standar berlaku 30 menit.",
              },
            ],
          },
          {
            prompt: "Na kojoj stanici silazite?",
            translationId: "Anda turun di halte mana?",
            options: [
              {
                target: "Na Glavnom kolodvoru.",
                indonesian: "Di Stasiun Utama.",
                ack: "To je samo dvije stanice odavde.",
                ackId: "Cuma dua halte lagi dari sini.",
              },
              {
                target: "Moram presjesti na autobus.",
                indonesian: "Aku harus pindah ke bus.",
                ack: "Autobusni terminal je odmah iza ugla.",
                ackId: "Terminal busnya persis di balik pojok.",
              },
              {
                target: "Puno hvala na pomoći!",
                indonesian: "Terima kasih banyak atas bantuannya!",
                ack: "Nema na čemu, sretan put!",
                ackId: "Sama-sama, selamat jalan!",
              },
            ],
          },
          {
            prompt: "Evo stiže! Ugodna vožnja!",
            translationId: "Tuh datang! Selamat menikmati perjalanan!",
            options: [],
          },
        ],
      },
    },
  },
  sk: {
    tutorName: "Nina",
    scenarios: {
      cafe: {
        steps: [
          {
            prompt: "Ahoj! Vitaj v kaviarni. Čo si dnes dáš na pitie?",
            translationId: "Hai! Selamat datang di kafe. Hari ini mau minum apa?",
            options: [
              {
                target: "Poprosím ľadové latté.",
                indonesian: "Tolong satu es latte.",
                ack: "Jasné! Hneď ho pripravím.",
                ackId: "Siap! Segera saya buatkan.",
              },
              {
                target: "Jedno espresso s mliekom, prosím.",
                indonesian: "Satu espresso pakai susu, tolong.",
                ack: "Výborná voľba, čerstvo pomleté!",
                ackId: "Pilihan mantap, baru digiling segar!",
              },
              {
                target: "Máte bylinkový čaj?",
                indonesian: "Ada teh herbal?",
                ack: "Áno, mätový aj harmančekový!",
                ackId: "Ada, teh mint dan kamomil!",
              },
            ],
          },
          {
            prompt: "Tu alebo so sebou?",
            translationId: "Minum di sini atau dibawa pulang?",
            options: [
              {
                target: "Tu v kaviarni, ďakujem.",
                indonesian: "Di sini aja, makasih.",
                ack: "Super, pri okne je voľný stôl.",
                ackId: "Sip, dekat jendela ada meja kosong.",
              },
              {
                target: "So sebou, prosím.",
                indonesian: "Dibawa pulang, tolong.",
                ack: "Dobre, dám to do pohára s viečkom.",
                ackId: "Oke, saya taruh di gelas bertutup ya.",
              },
              {
                target: "Tu a pohár čistej vody k tomu.",
                indonesian: "Di sini dan segelas air putih juga.",
                ack: "Samozrejme, hneď prinesiem!",
                ackId: "Tentu, segera saya bawakan!",
              },
            ],
          },
          {
            prompt: "Máme čerstvú makovú štrúdľu! Chceš kúsok?",
            translationId: "Kami ada kue strudel hangat! Mau sepotong?",
            options: [
              {
                target: "Áno, jeden kúsok prosím!",
                indonesian: "Ya, sepotong tolong!",
                ack: "Ešte je teplá a veľmi chutná!",
                ackId: "Masih hangat dan enak banget!",
              },
              {
                target: "Dnes len kávu, ďakujem.",
                indonesian: "Hari ini kopinya aja, makasih.",
                ack: "V poriadku, nabudúce!",
                ackId: "Oke, lain kali ya!",
              },
              {
                target: "Máte aj croissant?",
                indonesian: "Ada croissant juga?",
                ack: "Áno, čerstvý maslový!",
                ackId: "Ada, croissant mentega segar!",
              },
            ],
          },
          {
            prompt: "Nech sa páči! Pekný deň!",
            translationId: "Ini silakan! Semoga harimu indah!",
            options: [],
          },
        ],
      },
      friends: {
        steps: [
          {
            prompt: "Ahoj! Rád ťa spoznávam. Bývaš tu v okolí?",
            translationId: "Hai! Senang kenalan. Tinggal di sekitar sini?",
            options: [
              {
                target: "Presťahoval som sa sem nedávno.",
                indonesian: "Aku baru pindah ke sini belum lama.",
                ack: "Vitaj! Je tu veľmi príjemne.",
                ackId: "Selamat datang! Daerah ini nyaman banget.",
              },
              {
                target: "Som tu len na návšteve pár týždňov.",
                indonesian: "Aku cuma berkunjung beberapa minggu aja.",
                ack: "Skvelé! Čo sa ti tu najviac páči?",
                ackId: "Keren! Apa yang paling kamu suka di sini?",
              },
              {
                target: "Už takmer rok!",
                indonesian: "Udah hampir setahun!",
                ack: "Tak to už poznáš všetky dobré podniky!",
                ackId: "Berarti udah tahu semua tempat keren dong!",
              },
            ],
          },
          {
            prompt: "Čo rád robíš cez víkend?",
            translationId: "Akhir pekan suka ngapain?",
            options: [
              {
                target: "Chodím do kaviarní a čítam knihy.",
                indonesian: "Pergi ke kafe dan baca buku.",
                ack: "Aj ja! Je tu jedna veľmi útulná kaviareň.",
                ackId: "Aku juga! Ada kafe nyaman banget dekat sini.",
              },
              {
                target: "Prechádzam sa pri Dunaji alebo v parku.",
                indonesian: "Jalan santai di tepi sungai atau taman.",
                ack: "Pri rieke je krásne počasie!",
                ackId: "Di tepi sungai udaranya segar banget!",
              },
              {
                target: "Varím doma a pozerám filmy.",
                indonesian: "Masak di rumah dan nonton film.",
                ack: "Pohodový plán!",
                ackId: "Rencana yang santai banget!",
              },
            ],
          },
          {
            prompt: "V sobotu ideme s kamarátmi na večeru. Pridáš sa?",
            translationId: "Sabtu ini kami mau makan malam bareng teman. Mau ikut?",
            options: [
              {
                target: "Určite! O koľkej sa stretneme?",
                indonesian: "Pasti ikut! Jam berapa ketemuan?",
                ack: "O siedmej večer na hlavnom námestí!",
                ackId: "Jam tujuh malam di alun-alun utama!",
              },
              {
                target: "Znie to super, zajtra ti napíšem.",
                indonesian: "Kedengarannya seru, besok aku kabari ya.",
                ack: "Dobre, budem čakať správu!",
                ackId: "Sip, kutunggu pesannya ya!",
              },
              {
                target: "Môžem vziať aj kamaráta?",
                indonesian: "Boleh ajak satu teman juga?",
                ack: "Jasné, veľmi radi ho spoznáme!",
                ackId: "Tentu boleh, senang kenalan juga!",
              },
            ],
          },
          {
            prompt: "Bolo skvelé sa porozprávať! Vidíme sa čoskoro!",
            translationId: "Senang ngobrol sama kamu! Sampai ketemu lagi!",
            options: [],
          },
        ],
      },
      market: {
        steps: [
          {
            prompt: "Dobrý deň! Všetko je čerstvé a teplé. Čo si dáte?",
            translationId: "Selamat siang! Semuanya segar dan hangat. Mau pesan apa?",
            options: [
              {
                target: "Čo je tu najobľúbenejšie?",
                indonesian: "Menu paling populer di sini apa?",
                ack: "Naše teplé lokše a zemiakové placky!",
                ackId: "Panekuk kentang renyah dan roti panggang tradisional kami!",
              },
              {
                target: "Jednu porciu bryndzových halušiek, prosím.",
                indonesian: "Satu porsi halušky keju khas, tolong.",
                ack: "Výborne, hneď naservírujem!",
                ackId: "Sip, segera saya sajikan hangat!",
              },
              {
                target: "Máte niečo bez mäsa?",
                indonesian: "Ada menu tanpa daging?",
                ack: "Áno, kapustové placky sú výborné!",
                ackId: "Ada, panekuk kol gurih yang enak banget!",
              },
            ],
          },
          {
            prompt: "Chcete na to trochu byliniek alebo smotany?",
            translationId: "Mau tambah sedikit rempah atau krim asam?",
            options: [
              {
                target: "Áno, trochu kyslej smotany prosím.",
                indonesian: "Ya, sedikit krim asam tolong.",
                ack: "Výborne to dopĺňa chuť!",
                ackId: "Makin melengkapi rasanya!",
              },
              {
                target: "Bez príloh, ďakujem.",
                indonesian: "Polosan aja, makasih.",
                ack: "Jasné!",
                ackId: "Siap!",
              },
              {
                target: "Môžem poprosiť servítky?",
                indonesian: "Boleh minta tisu?",
                ack: "Nech sa páči!",
                ackId: "Ini silakan!",
              },
            ],
          },
          {
            prompt: "Dáte si aj studenú kofolu alebo limonádu?",
            translationId: "Mau sekalian minuman dingin kofola atau limun?",
            options: [
              {
                target: "Jednu čapovanú kofolu, prosím!",
                indonesian: "Satu kofola dingin, tolong!",
                ack: "Super osvieženie!",
                ackId: "Menyegarkan banget!",
              },
              {
                target: "Stačí jedlo. Koľko platím?",
                indonesian: "Makanannya aja. Totalnya berapa?",
                ack: "Šesť eur dokopy.",
                ackId: "Enam euro semuanya.",
              },
              {
                target: "Dá sa platiť kartou?",
                indonesian: "Bisa bayar pakai kartu?",
                ack: "Áno, priložte sem!",
                ackId: "Bisa, tempelkan di sini!",
              },
            ],
          },
          {
            prompt: "Dobrú chuť a pekný deň!",
            translationId: "Selamat makan dan semoga harimu indah!",
            options: [],
          },
        ],
      },
      transit: {
        steps: [
          {
            prompt: "Ahoj! Potrebuješ pomôcť s električkou alebo vlakom?",
            translationId: "Hai! Butuh bantuan cari trem atau kereta?",
            options: [
              {
                target: "Ide toto nástupište do centra?",
                indonesian: "Peron ini menuju pusat kota?",
                ack: "Áno, presne! Spoj ide o dve minúty.",
                ackId: "Iya betul! Datang dua menit lagi.",
              },
              {
                target: "Ktorou električkou sa dostanem na hrad?",
                indonesian: "Trem mana yang ke arah kastil?",
                ack: "Nastúp na číslo 4, tri zastávky.",
                ackId: "Naik nomor 4, turun setelah tiga halte.",
              },
              {
                target: "Ako často chodia spoje?",
                indonesian: "Lewat tiap berapa menit?",
                ack: "Každých päť minút.",
                ackId: "Setiap lima menit sekali.",
              },
            ],
          },
          {
            prompt: "Máš už kúpený lístok?",
            translationId: "Sudah beli tiketnya?",
            options: [
              {
                target: "Áno, mám ho v mobile.",
                indonesian: "Sudah, ada di HP.",
                ack: "Výborne, len nastúp!",
                ackId: "Mantap, tinggal langsung naik!",
              },
              {
                target: "Kde je automat na lístky?",
                indonesian: "Di mana mesin tiketnya?",
                ack: "Hneď vedľa zastávky.",
                ackId: "Persis di sebelah halte.",
              },
              {
                target: "Treba papierový lístok označiť?",
                indonesian: "Tiket kertas harus dicap dulu?",
                ack: "Áno, hneď pri nástupe dnu.",
                ackId: "Iya, tepat setelah naik ke dalam.",
              },
            ],
          },
          {
            prompt: "Na ktorej zastávke vystupuješ?",
            translationId: "Kamu turun di halte mana?",
            options: [
              {
                target: "Na Hlavnej stanici.",
                indonesian: "Di Stasiun Utama.",
                ack: "Sú to len dve zastávky.",
                ackId: "Cuma dua halte lagi kok.",
              },
              {
                target: "Musím prestúpiť na autobus.",
                indonesian: "Aku harus pindah ke bus.",
                ack: "Zastávka je hneď oproti.",
                ackId: "Haltenya persis di seberang.",
              },
              {
                target: "Ďakujem veľmi pekne za pomoc!",
                indonesian: "Terima kasih banyak atas bantuannya!",
                ack: "Niet za čo, šťastnú cestu!",
                ackId: "Sama-sama, selamat jalan!",
              },
            ],
          },
          {
            prompt: "Už prichádza! Peknú cestu!",
            translationId: "Sudah datang tuh! Selamat jalan!",
            options: [],
          },
        ],
      },
    },
  },
  bg: {
    tutorName: "Elena",
    scenarios: {
      cafe: {
        steps: [
          {
            prompt: "Здравей! Добре дошъл в кафенето. Какво да ти приготвя днес?",
            translationId: "Hai! Selamat datang di kafe. Hari ini mau dibuatkan apa?",
            options: [
              {
                target: "Едно айс лате, моля.",
                indonesian: "Satu es latte, tolong.",
                ack: "Веднага! Ще стане супер освежаващо.",
                ackId: "Segera! Bakal segar banget.",
              },
              {
                target: "Едно късо еспресо с мляко.",
                indonesian: "Satu espresso pakai susu.",
                ack: "Чудесен избор, прясно смляно кафе!",
                ackId: "Pilihan mantap, kopi yang baru digiling!",
              },
              {
                target: "Имате ли билков чай с мед?",
                indonesian: "Ada teh herbal pakai madu?",
                ack: "Да, планински мурсалски чай!",
                ackId: "Ada, teh herbal pegunungan yang harum!",
              },
            ],
          },
          {
            prompt: "Тук или за вкъщи?",
            translationId: "Minum di sini atau dibawa pulang?",
            options: [
              {
                target: "Тук, благодаря.",
                indonesian: "Di sini aja, makasih.",
                ack: "Заповядай, до прозореца има свободна маса.",
                ackId: "Silakan, dekat jendela ada meja kosong.",
              },
              {
                target: "За вкъщи, моля.",
                indonesian: "Dibawa pulang, tolong.",
                ack: "Добре, слагам го в картонена чаша.",
                ackId: "Oke, saya taruh di gelas bawa pulang ya.",
              },
              {
                target: "Тук, и чаша вода също.",
                indonesian: "Di sini, plus segelas air putih juga.",
                ack: "Разбира се, веднага!",
                ackId: "Tentu, segera!",
              },
            ],
          },
          {
            prompt: "Имаме топла баница и кроасани! Искаш ли нещо?",
            translationId: "Kami ada pai banitsa hangat dan croissant! Mau tambah?",
            options: [
              {
                target: "Да, едно парче баница!",
                indonesian: "Ya, sepotong banitsa hangat!",
                ack: "Хрупкава и току-що изпечена!",
                ackId: "Renyah dan baru keluar dari oven!",
              },
              {
                target: "Днес само кафе, благодаря.",
                indonesian: "Hari ini kopinya aja, makasih.",
                ack: "Няма проблем!",
                ackId: "Nggak masalah!",
              },
              {
                target: "Един кроасан с масло.",
                indonesian: "Satu croissant mentega.",
                ack: "Заповядай, много е вкусен!",
                ackId: "Silakan, enak banget!",
              },
            ],
          },
          {
            prompt: "Ето поръчката ти! Приятен ден!",
            translationId: "Ini pesananmu! Semoga harimu menyenangkan!",
            options: [],
          },
        ],
      },
      friends: {
        steps: [
          {
            prompt: "Здрасти! Приятно ми е. Отдавна ли живееш в квартала?",
            translationId: "Hai! Senang kenalan. Udah lama tinggal di daerah sini?",
            options: [
              {
                target: "Преместих се наскоро.",
                indonesian: "Aku baru pindah ke sini belum lama.",
                ack: "Добре дошъл! Кварталът е много спокоен.",
                ackId: "Selamat datang! Daerah ini tenang banget.",
              },
              {
                target: "Само на почивка съм за няколко седмици.",
                indonesian: "Aku cuma liburan beberapa minggu aja.",
                ack: "Супер! Какво ти хареса най-много?",
                ackId: "Keren! Apa yang paling kamu suka di sini?",
              },
              {
                target: "Вече почти година!",
                indonesian: "Sudah hampir setahun!",
                ack: "Значи вече познаваш всички хубави места!",
                ackId: "Berarti udah tahu semua tempat keren dong!",
              },
            ],
          },
          {
            prompt: "Какво обичаш да правиш през уикенда?",
            translationId: "Akhir pekan suka ngapain?",
            options: [
              {
                target: "Обичам да ходя по кафенета и да чета.",
                indonesian: "Suka nongkrong di kafe dan baca buku.",
                ack: "И аз! Наблизо има страхотно кафене.",
                ackId: "Aku juga! Dekat sini ada kafe keren.",
              },
              {
                target: "Разхождам се в парка.",
                indonesian: "Jalan santai di taman.",
                ack: "Паркът е прекрасен сутрин!",
                ackId: "Tamannya indah banget pas pagi!",
              },
              {
                target: "Готвя вкъщи и гледам филми.",
                indonesian: "Masak di rumah dan nonton film.",
                ack: "Чудесен начин за почивка!",
                ackId: "Cara istirahat yang pas!",
              },
            ],
          },
          {
            prompt: "В събота излизаме с приятели на вечеря. Ще дойдеш ли с нас?",
            translationId: "Sabtu ini kami mau makan malam bareng teman. Mau ikut?",
            options: [
              {
                target: "Разбира се! В колко часа се виждаме?",
                indonesian: "Tentu! Jam berapa ketemuan?",
                ack: "В седем вечерта на главния площад!",
                ackId: "Jam tujuh malam di alun-alun utama!",
              },
              {
                target: "Звучи чудесно, ще ти пиша утре.",
                indonesian: "Kedengarannya seru, besok aku kabari ya.",
                ack: "Добре, чакам да пишеш!",
                ackId: "Oke, kutunggu pesannya!",
              },
              {
                target: "Може ли да доведа и приятел?",
                indonesian: "Boleh ajak satu teman juga?",
                ack: "Да, разбира се!",
                ackId: "Tentu boleh!",
              },
            ],
          },
          {
            prompt: "Беше много приятно да си поговорим! До скоро!",
            translationId: "Senang banget ngobrol sama kamu! Sampai ketemu lagi!",
            options: [],
          },
        ],
      },
      market: {
        steps: [
          {
            prompt: "Добре дошли! Всичко е топло и прясно. Какво ще опитате?",
            translationId: "Selamat datang! Semuanya hangat dan segar. Mau coba apa?",
            options: [
              {
                target: "Какво е най-вкусното тук?",
                indonesian: "Menu paling enak di sini apa?",
                ack: "Домашната ни баница и топлите мекици!",
                ackId: "Pai keju banitsa rumahan dan roti goreng hangat kami!",
              },
              {
                target: "Една порция топли мекици с пудра захар.",
                indonesian: "Satu porsi roti goreng hangat pakai gula halus.",
                ack: "Веднага, хрупкави и вкусни!",
                ackId: "Segera, renyah dan enak banget!",
              },
              {
                target: "Имате ли нещо със сирене?",
                indonesian: "Ada yang pakai keju?",
                ack: "Да, баница със сирене!",
                ackId: "Ada, banitsa isi keju gurih!",
              },
            ],
          },
          {
            prompt: "Искате ли и студен айрян?",
            translationId: "Mau sekalian yogurt dingin ayran?",
            options: [
              {
                target: "Да, един айрян моля!",
                indonesian: "Ya, satu ayran tolong!",
                ack: "Много освежаващо!",
                ackId: "Segar banget!",
              },
              {
                target: "Само храната, благодаря.",
                indonesian: "Makanannya aja, makasih.",
                ack: "Добре!",
                ackId: "Oke!",
              },
              {
                target: "Може ли салфетки?",
                indonesian: "Boleh minta tisu?",
                ack: "Заповядайте!",
                ackId: "Ini silakan!",
              },
            ],
          },
          {
            prompt: "Всичко готово. Как ще платите?",
            translationId: "Semuanya sudah siap. Mau bayar pakai apa?",
            options: [
              {
                target: "В брой, колко струва?",
                indonesian: "Tunai, totalnya berapa?",
                ack: "Шест лева общо.",
                ackId: "Enam lev semuanya.",
              },
              {
                target: "С карта, моля.",
                indonesian: "Pakai kartu, tolong.",
                ack: "Допрете картата тук!",
                ackId: "Tempelkan kartunya di sini!",
              },
              {
                target: "Благодаря, изглежда страхотно!",
                indonesian: "Makasih, kelihatannya mantap banget!",
                ack: "Добър апетит!",
                ackId: "Selamat makan!",
              },
            ],
          },
          {
            prompt: "Приятен апетит и хубав ден!",
            translationId: "Selamat makan dan semoga harimu indah!",
            options: [],
          },
        ],
      },
      transit: {
        steps: [
          {
            prompt: "Здравей! Трябва ли ти помощ за метрото?",
            translationId: "Hai! Butuh bantuan cari arah kereta metro?",
            options: [
              {
                target: "Този перон за центъра ли е?",
                indonesian: "Peron ini menuju pusat kota?",
                ack: "Да, точно така! Идва след две минути.",
                ackId: "Iya betul! Datang dua menit lagi.",
              },
              {
                target: "Коя линия отива до музея?",
                indonesian: "Jalur mana yang ke museum?",
                ack: "Вземи синята линия, две спирки.",
                ackId: "Naik jalur biru, dua halte.",
              },
              {
                target: "На колко минути минава метрото?",
                indonesian: "Metronya lewat tiap berapa menit?",
                ack: "На всеки пет минути.",
                ackId: "Setiap lima menit sekali.",
              },
            ],
          },
          {
            prompt: "Имаш ли вече билет?",
            translationId: "Sudah punya tiketnya?",
            options: [
              {
                target: "Да, плащам с банкова карта на входа.",
                indonesian: "Sudah, aku tap kartu bank langsung di gerbang.",
                ack: "Много удобно, просто допри картата!",
                ackId: "Praktis banget, tinggal tempel kartunya!",
              },
              {
                target: "Къде е автоматът за билети?",
                indonesian: "Di mana mesin tiketnya?",
                ack: "Точно до стълбите.",
                ackId: "Tepat di sebelah tangga.",
              },
              {
                target: "Важи ли за прекачване?",
                indonesian: "Berlaku buat pindah jalur?",
                ack: "Да, вътре в метрото!",
                ackId: "Iya, selama di dalam area metro!",
              },
            ],
          },
          {
            prompt: "На коя спирка слизаш?",
            translationId: "Kamu turun di stasiun mana?",
            options: [
              {
                target: "На Сердика.",
                indonesian: "Di Stasiun Serdika.",
                ack: "Само две спирки оттук.",
                ackId: "Cuma dua halte lagi dari sini.",
              },
              {
                target: "Трябва да сменя линията.",
                indonesian: "Aku harus pindah jalur.",
                ack: "Следвай жълтите табели.",
                ackId: "Ikuti papan petunjuk kuning ya.",
              },
              {
                target: "Благодаря много за помощта!",
                indonesian: "Terima kasih banyak atas bantuannya!",
                ack: "Моля, приятно пътуване!",
                ackId: "Sama-sama, selamat jalan!",
              },
            ],
          },
          {
            prompt: "Ето го метрото! Лек път!",
            translationId: "Tuh keretanya datang! Selamat jalan!",
            options: [],
          },
        ],
      },
    },
  },
  sr: {
    tutorName: "Milica",
    scenarios: {
      cafe: {
        steps: [
          {
            prompt: "Ćao! Dobrodošli u kafić. Šta želite da popijete danas?",
            translationId: "Hai! Selamat datang di kafe. Hari ini mau minum apa?",
            options: [
              {
                target: "Jednu ledenu kafu sa mlekom, molim.",
                indonesian: "Satu es kopi susu, tolong.",
                ack: "Naravno! Stiže za minut.",
                ackId: "Tentu! Segera datang sebentar lagi.",
              },
              {
                target: "Domaću kafu bez šećera, hvala.",
                indonesian: "Satu kopi tradisional tanpa gula, makasih.",
                ack: "Odličan izbor, sveže kuvana!",
                ackId: "Pilihan mantap, baru saja diseduh!",
              },
              {
                target: "Imate li čaj od nane?",
                indonesian: "Ada teh daun mint?",
                ack: "Imamo, sa medom i limunom!",
                ackId: "Ada, pakai madu dan lemon!",
              },
            ],
          },
          {
            prompt: "Ovde ili za poneti?",
            translationId: "Minum di sini atau dibawa pulang?",
            options: [
              {
                target: "Ovde u bašti, hvala.",
                indonesian: "Di sini di taman, makasih.",
                ack: "Super, ima slobodan sto kod prozora.",
                ackId: "Sip, ada meja kosong dekat jendela.",
              },
              {
                target: "Za poneti, molim.",
                indonesian: "Dibawa pulang, tolong.",
                ack: "Važi, pakujem u čašu sa poklopcem.",
                ackId: "Siap, saya taruh di gelas bertutup.",
              },
              {
                target: "Ovde, i čašu vode molim.",
                indonesian: "Di sini, plus segelas air putih tolong.",
                ack: "Odmah donosim!",
                ackId: "Segera saya bawakan!",
              },
            ],
          },
          {
            prompt: "Imamo sveže kroasane i pitu s jabukama! Želite li nešto?",
            translationId: "Kami ada croissant segar dan pai apel! Mau sekalian?",
            options: [
              {
                target: "Da, jedan topli kroasan!",
                indonesian: "Ya, satu croissant hangat!",
                ack: "Hrskav i još vruć!",
                ackId: "Renyah dan masih hangat!",
              },
              {
                target: "Samo kafu danas, hvala.",
                indonesian: "Hari ini kopinya aja, makasih.",
                ack: "U redu, možda sledeći put!",
                ackId: "Oke, mungkin lain kali ya!",
              },
              {
                target: "Parče pite s jabukama, molim.",
                indonesian: "Sepotong pai apel, tolong.",
                ack: "Savršeno uz kafu!",
                ackId: "Cocok banget sama kopi!",
              },
            ],
          },
          {
            prompt: "Izvolite! Prijatan dan!",
            translationId: "Ini silakan! Semoga harimu menyenangkan!",
            options: [],
          },
        ],
      },
      friends: {
        steps: [
          {
            prompt: "Ćao! Drago mi je. Živiš li ovde u kraju?",
            translationId: "Hai! Senang kenalan. Tinggal di daerah sini?",
            options: [
              {
                target: "Doselio sam se nedavno.",
                indonesian: "Aku baru pindah ke sini belum lama.",
                ack: "Dobrodošao! Kraj je stvarno super.",
                ackId: "Selamat datang! Daerah ini seru banget.",
              },
              {
                target: "Samo sam u poseti par nedelja.",
                indonesian: "Aku cuma berkunjung beberapa minggu aja.",
                ack: "Lepo! Šta ti se najviše dopalo?",
                ackId: "Asyik! Apa yang paling kamu suka di sini?",
              },
              {
                target: "Skoro godinu dana već!",
                indonesian: "Sudah hampir setahun!",
                ack: "Onda već znaš sva dobra mesta!",
                ackId: "Berarti udah tahu semua tempat keren dong!",
              },
            ],
          },
          {
            prompt: "Šta voliš da radiš vikendom?",
            translationId: "Akhir pekan suka ngapain?",
            options: [
              {
                target: "Volim da sedim u kafiću i čitam.",
                indonesian: "Suka duduk di kafe sambil baca buku.",
                ack: "I ja isto! Imamo super kafić iza ugla.",
                ackId: "Aku juga! Ada kafe keren di balik pojok.",
              },
              {
                target: "Šetam pored reke ili u parku.",
                indonesian: "Jalan santai di tepi sungai atau taman.",
                ack: "Kalemegdan je prelep u zalazak sunca!",
                ackId: "Tamannya cakep banget pas matahari terbenam!",
              },
              {
                target: "Kuvam kod kuće i gledam filmove.",
                indonesian: "Masak di rumah dan nonton film.",
                ack: "Pravo opuštanje!",
                ackId: "Santai maksimal!",
              },
            ],
          },
          {
            prompt: "U subotu idemo na večeru s društvom. Ideš s nama?",
            translationId: "Sabtu ini kami mau makan malam bareng teman-teman. Mau ikut?",
            options: [
              {
                target: "Naravno! U koliko sati se nalazimo?",
                indonesian: "Tentu! Jam berapa ketemuan?",
                ack: "U sedam uveče na glavnom trgu!",
                ackId: "Jam tujuh malam di alun-alun utama!",
              },
              {
                target: "Zvuči super, javiću ti se sutra.",
                indonesian: "Kedengarannya seru, besok aku kabari ya.",
                ack: "Važi, čekam poruku!",
                ackId: "Oke, kutunggu pesannya!",
              },
              {
                target: "Mogu li da povedem druga?",
                indonesian: "Boleh ajak satu teman juga?",
                ack: "Naravno, što nas je više to bolje!",
                ackId: "Tentu boleh, makin rame makin seru!",
              },
            ],
          },
          {
            prompt: "Baš mi je drago što smo pričali! Vidimo se uskoro!",
            translationId: "Senang banget ngobrol sama kamu! Sampai ketemu lagi!",
            options: [],
          },
        ],
      },
      market: {
        steps: [
          {
            prompt: "Dobar dan! Sve je sveže i vruće. Šta biste probali?",
            translationId: "Selamat siang! Semuanya segar dan hangat. Mau coba apa?",
            options: [
              {
                target: "Šta je ovde najpopularnije?",
                indonesian: "Menu paling populer di sini apa?",
                ack: "Naši ćevapi u somunu i svež burek!",
                ackId: "Daging panggang cevapi dalam roti dan burek hangat!",
              },
              {
                target: "Jednu pljeskavicu u lepinji, molim.",
                indonesian: "Satu burger panggang pljeskavica, tolong.",
                ack: "Stiže odmah sa roštilja!",
                ackId: "Segera siap langsung dari panggangan!",
              },
              {
                target: "Imate li nešto bez mesa?",
                indonesian: "Ada menu tanpa daging?",
                ack: "Imamo toplu pitu sa sirom i spanaćem!",
                ackId: "Ada, pai hangat isi keju dan bayam!",
              },
            ],
          },
          {
            prompt: "Šta od priloga da stavim?",
            translationId: "Mau pakai saus atau pelengkap apa?",
            options: [
              {
                target: "Malo kajmaka i luka, molim.",
                indonesian: "Sedikit krim keju kajmak dan bawang, tolong.",
                ack: "Najbolja kombinacija!",
                ackId: "Kombinasi paling mantap!",
              },
              {
                target: "Samo kečap, bez ljutog.",
                indonesian: "Cuma saus tomat, nggak pedas.",
                ack: "Važi!",
                ackId: "Siap!",
              },
              {
                target: "Mogu li da dobijem salvete?",
                indonesian: "Boleh minta tisu?",
                ack: "Izvolite!",
                ackId: "Ini silakan!",
              },
            ],
          },
          {
            prompt: "Želite li i hladnu limunadu?",
            translationId: "Mau sekalian es limun dingin?",
            options: [
              {
                target: "Da, jednu limunadu molim!",
                indonesian: "Ya, satu limun tolong!",
                ack: "Evo, lepo rashlađena!",
                ackId: "Ini dia, dingin segar!",
              },
              {
                target: "Samo ovo. Koliko košta?",
                indonesian: "Ini aja. Totalnya berapa?",
                ack: "Pet stotina dinara ukupno.",
                ackId: "Lima ratus dinar semuanya.",
              },
              {
                target: "Da li primate kartice?",
                indonesian: "Bisa bayar pakai kartu?",
                ack: "Da, prislonite ovde!",
                ackId: "Bisa, tempelkan di sini!",
              },
            ],
          },
          {
            prompt: "Prijatno! Dođite nam opet!",
            translationId: "Selamat makan! Mampir lagi nanti ya!",
            options: [],
          },
        ],
      },
      transit: {
        steps: [
          {
            prompt: "Ćao! Treba li vam pomoć oko tramvaja ili autobusa?",
            translationId: "Hai! Butuh bantuan cari arah trem atau bus?",
            options: [
              {
                target: "Ide li ovo stajalište ka centru?",
                indonesian: "Halte ini menuju ke pusat kota?",
                ack: "Da, tačno! Stiže za dva minuta.",
                ackId: "Iya betul! Datang dua menit lagi.",
              },
              {
                target: "Koji broj ide do Kalemegdana?",
                indonesian: "Nomor berapa yang ke Kalemegdan?",
                ack: "Uzmite tramvaj broj 2.",
                ackId: "Naik trem nomor 2.",
              },
              {
                target: "Koliko često idu tramvaji?",
                indonesian: "Tremnya lewat tiap berapa menit?",
                ack: "Na svakih pet minuta.",
                ackId: "Setiap lima menit sekali.",
              },
            ],
          },
          {
            prompt: "Imate li već kartu?",
            translationId: "Sudah punya tiketnya?",
            options: [
              {
                target: "Da, plaćam karticom u vozilu.",
                indonesian: "Sudah, bayar tap kartu langsung di dalam.",
                ack: "Super lako, samo prislonite na aparat!",
                ackId: "Gampang banget, tinggal tap di mesinnya!",
              },
              {
                target: "Gde mogu da kupim papirnu kartu?",
                indonesian: "Di mana bisa beli tiket kertas?",
                ack: "Na trafici odmah pored stanice.",
                ackId: "Di kios persis sebelah halte.",
              },
              {
                target: "Koliko traje karta?",
                indonesian: "Tiketnya berlaku berapa lama?",
                ack: "Devedeset minuta za sva presedanja.",
                ackId: "Sembilan puluh menit untuk semua pindah jalur.",
              },
            ],
          },
          {
            prompt: "Gde silazite?",
            translationId: "Anda turun di mana?",
            options: [
              {
                target: "Na Trgu Republike.",
                indonesian: "Di Trg Republike.",
                ack: "To su samo tri stanice odavde.",
                ackId: "Cuma tiga halte lagi dari sini.",
              },
              {
                target: "Moram da presednem na autobus.",
                indonesian: "Aku harus pindah ke bus.",
                ack: "Stanica je odmah prekoputa.",
                ackId: "Haltenya persis di seberang.",
              },
              {
                target: "Hvala puno na pomoći!",
                indonesian: "Terima kasih banyak atas bantuannya!",
                ack: "Nema na čemu, srećan put!",
                ackId: "Sama-sama, selamat jalan!",
              },
            ],
          },
          {
            prompt: "Evo stiže prevoz! Prijatna vožnja!",
            translationId: "Tuh datang kendaraannya! Selamat jalan!",
            options: [],
          },
        ],
      },
    },
  },
  lt: {
    tutorName: "Ieva",
    scenarios: {
      cafe: {
        steps: [
          {
            prompt: "Labas! Sveiki atvykę į kavinę. Ką šiandien paruošti?",
            translationId: "Halo! Selamat datang di kafe. Hari ini mau dibuatkan apa?",
            options: [
              {
                target: "Šaltos latės, prašau.",
                indonesian: "Satu es latte, tolong.",
                ack: "Žinoma! Tuoj pat paruošiu.",
                ackId: "Tentu! Segera saya buatkan.",
              },
              {
                target: "Juodos kavos puodelį, ačiū.",
                indonesian: "Secangkir kopi hitam, makasih.",
                ack: "Puikus pasirinkimas, šviežiai malta!",
                ackId: "Pilihan mantap, baru digiling segar!",
              },
              {
                target: "Ar turite mėtų arbatos?",
                indonesian: "Ada teh daun mint?",
                ack: "Taip, su šviežiomis mėtomis ir medumi!",
                ackId: "Ada, pakai daun mint segar dan madu!",
              },
            ],
          },
          {
            prompt: "Gersite čia ar išsinešimui?",
            translationId: "Minum di sini atau dibawa pulang?",
            options: [
              {
                target: "Gersiu čia, ačiū.",
                indonesian: "Minum di sini, makasih.",
                ack: "Puiku, prie lango yra laisvas staliukas.",
                ackId: "Bagus, dekat jendela ada meja kosong.",
              },
              {
                target: "Išsinešimui, prašau.",
                indonesian: "Dibawa pulang, tolong.",
                ack: "Gerai, supilsiu į puodelį su dangteliu.",
                ackId: "Baik, saya tuang di gelas bertutup ya.",
              },
              {
                target: "Čia, ir stiklinę vandens taip pat.",
                indonesian: "Di sini, plus segelas air putih juga.",
                ack: "Žinoma, tuoj atnešiu!",
                ackId: "Tentu, segera saya bawakan!",
              },
            ],
          },
          {
            prompt: "Turime šiltų bandelių su cinamonu! Ar norėtumėte?",
            translationId: "Kami ada roti kayu manis hangat! Mau tambah satu?",
            options: [
              {
                target: "Taip, vieną šiltą bandelę!",
                indonesian: "Ya, satu roti hangatnya!",
                ack: "Ji labai minkšta ir kvapni!",
                ackId: "Empuk dan wangi banget!",
              },
              {
                target: "Šiandien tik kavos, ačiū.",
                indonesian: "Hari ini kopinya aja, makasih.",
                ack: "Gerai, gal kitą kartą!",
                ackId: "Oke, mungkin lain kali ya!",
              },
              {
                target: "Gal turite kruasaną?",
                indonesian: "Ada croissant?",
                ack: "Taip, traškus ir šviežias!",
                ackId: "Ada, renyah dan segar!",
              },
            ],
          },
          {
            prompt: "Štai jūsų užsakymas! Gražios dienos!",
            translationId: "Ini pesanan Anda! Semoga harinya indah!",
            options: [],
          },
        ],
      },
      friends: {
        steps: [
          {
            prompt: "Labas! Malonu susipažinti. Ar seniai čia gyveni?",
            translationId: "Hai! Senang kenalan. Udah lama tinggal di sini?",
            options: [
              {
                target: "Atsikrausčiau visai neseniai.",
                indonesian: "Aku baru pindah ke sini belum lama.",
                ack: "Sveikas atvykęs! Šis rajonas labai jaukus.",
                ackId: "Selamat datang! Daerah ini nyaman banget.",
              },
              {
                target: "Esu čia tik atostogų kelioms savaitėms.",
                indonesian: "Aku cuma liburan beberapa minggu aja.",
                ack: "Šaunu! Kas labiausiai patiko mieste?",
                ackId: "Keren! Apa yang paling kamu suka di kota ini?",
              },
              {
                target: "Jau beveik metus!",
                indonesian: "Udah hampir setahun!",
                ack: "Tai jau tikrai žinai geriausias vietas!",
                ackId: "Berarti udah tahu semua tempat keren dong!",
              },
            ],
          },
          {
            prompt: "Ką mėgsti veikti savaitgaliais?",
            translationId: "Akhir pekan suka ngapain?",
            options: [
              {
                target: "Mėgstu eiti į kavines ir skaityti.",
                indonesian: "Suka ke kafe dan baca buku.",
                ack: "Aš irgi! Netoliese yra puiki kavinė.",
                ackId: "Aku juga! Dekat sini ada kafe keren.",
              },
              {
                target: "Vaikštau parke arba senamiestyje.",
                indonesian: "Jalan santai di taman atau kota tua.",
                ack: "Senamiestis rytais labai gražus!",
                ackId: "Kota tuanya cakep banget pas pagi!",
              },
              {
                target: "Gaminu namie ir žiūriu filmus.",
                indonesian: "Masak di rumah dan nonton film.",
                ack: "Labai jaukus planas!",
                ackId: "Rencana yang nyaman banget!",
              },
            ],
          },
          {
            prompt: "Šeštadienį einame su draugais vakarieniauti. Prisijungsi?",
            translationId: "Sabtu ini kami mau makan malam bareng teman. Mau ikut?",
            options: [
              {
                target: "Žinoma! Kelintą susitinkame?",
                indonesian: "Tentu! Jam berapa ketemuan?",
                ack: "Septintą valandą pagrindinėje aikštėje!",
                ackId: "Jam tujuh malam di alun-alun utama!",
              },
              {
                target: "Skamba puikiai, parašysiu rytoj.",
                indonesian: "Kedengarannya seru, besok aku kabari ya.",
                ack: "Gerai, lauksiu žinutės!",
                ackId: "Sip, kutunggu pesannya!",
              },
              {
                target: "Ar galiu atsivesti draugą?",
                indonesian: "Boleh ajak satu teman juga?",
                ack: "Taip, žinoma!",
                ackId: "Tentu boleh!",
              },
            ],
          },
          {
            prompt: "Buvo labai smagu pasikalbėti! Iki greito!",
            translationId: "Senang ngobrol sama kamu! Sampai ketemu lagi!",
            options: [],
          },
        ],
      },
      market: {
        steps: [
          {
            prompt: "Sveiki! Viskas šilta ir šviežia. Ką norėtumėte paragauti?",
            translationId: "Halo! Semuanya hangat dan segar. Mau cicipi apa?",
            options: [
              {
                target: "Koks čia populiariausias patiekalas?",
                indonesian: "Menu paling populer di sini apa?",
                ack: "Mūsų traškūs kibinai ir bulviniai blynai!",
                ackId: "Pastri isi hangat kibinai dan panekuk kentang renyah kami!",
              },
              {
                target: "Vieną šiltą kibiną su sūriu, prašau.",
                indonesian: "Satu kibinai hangat isi keju, tolong.",
                ack: "Tuojau pat, dar garuoja!",
                ackId: "Segera, masih mengepul hangat!",
              },
              {
                target: "Ar turite kažko saldaus?",
                indonesian: "Ada camilan manis?",
                ack: "Taip, šviežios spurgos su uogiene!",
                ackId: "Ada, donat segar isi selai beri!",
              },
            ],
          },
          {
            prompt: "Ar norite šiek tiek grietinės šalia?",
            translationId: "Mau tambah sedikit krim asam di sampingnya?",
            options: [
              {
                target: "Taip, šiek tiek grietinės prašau.",
                indonesian: "Ya, sedikit krim asam tolong.",
                ack: "Puikiai dera!",
                ackId: "Cocok banget!",
              },
              {
                target: "Be priedų, ačiū.",
                indonesian: "Tanpa tambahan, makasih.",
                ack: "Gerai!",
                ackId: "Siap!",
              },
              {
                target: "Gal galima servetėlių?",
                indonesian: "Boleh minta tisu?",
                ack: "Prašau!",
                ackId: "Ini silakan!",
              },
            ],
          },
          {
            prompt: "Gal šalto obuolių sulčių gėrimo?",
            translationId: "Mau sekalian minuman jus apel dingin?",
            options: [
              {
                target: "Taip, vieną šaltą gėrimą!",
                indonesian: "Ya, satu minuman dingin!",
                ack: "Štai, labai gaivus!",
                ackId: "Ini dia, segar banget!",
              },
              {
                target: "Tik maistas. Kiek kainuoja?",
                indonesian: "Makanannya aja. Totalnya berapa?",
                ack: "Iš viso šeši eurai.",
                ackId: "Totalnya enam euro ya.",
              },
              {
                target: "Ar galima mokėti kortele?",
                indonesian: "Bisa bayar pakai kartu?",
                ack: "Taip, priglauskite čia!",
                ackId: "Bisa, tempelkan di sini!",
              },
            ],
          },
          {
            prompt: "Skanaus ir geros dienos!",
            translationId: "Selamat makan dan semoga harimu menyenangkan!",
            options: [],
          },
        ],
      },
      transit: {
        steps: [
          {
            prompt: "Labas! Ar padėti rasti tinkamą autobusą ar traukinį?",
            translationId: "Hai! Perlu kubantu cari bus atau kereta yang tepat?",
            options: [
              {
                target: "Ar ši stotelė važiuoja į centrą?",
                indonesian: "Halte ini menuju pusat kota?",
                ack: "Taip, teisingai! Atvyks už dviejų minučių.",
                ackId: "Iya betul! Datang dua menit lagi.",
              },
              {
                target: "Kuriuo autobusu nuvykti į senamiestį?",
                indonesian: "Naik bus mana ke kota tua?",
                ack: "Sėskite į 1G arba 2 troleibusą.",
                ackId: "Naik bus 1G atau troli nomor 2.",
              },
              {
                target: "Kas kiek laiko važiuoja?",
                indonesian: "Lewat tiap berapa menit?",
                ack: "Kas penkias minutes.",
                ackId: "Setiap lima menit sekali.",
              },
            ],
          },
          {
            prompt: "Ar jau turite bilietą?",
            translationId: "Sudah punya tiketnya?",
            options: [
              {
                target: "Taip, turiu bilietą telefone.",
                indonesian: "Sudah, punya tiket di HP.",
                ack: "Puiku, tiesiog nuskenuokite įlipus!",
                ackId: "Mantap, tinggal scan pas naik!",
              },
              {
                target: "Kur galima nusipirkti bilietą?",
                indonesian: "Di mana bisa beli tiket?",
                ack: "Kioske šalia stotelės.",
                ackId: "Di kios dekat halte.",
              },
              {
                target: "Ar galima atsiskaityti kortele viduje?",
                indonesian: "Bisa bayar pakai kartu di dalam?",
                ack: "Taip, prie priekinių durų!",
                ackId: "Bisa, di dekat pintu depan!",
              },
            ],
          },
          {
            prompt: "Kurioje stotelėje išlipsite?",
            translationId: "Anda turun di halte mana?",
            options: [
              {
                target: "Centrinėje stotelėje.",
                indonesian: "Di Halte Pusat.",
                ack: "Tik trys stotelės nuo čia.",
                ackId: "Cuma tiga halte lagi dari sini.",
              },
              {
                target: "Reikės persėsti vėliau.",
                indonesian: "Harus pindah jalur nanti.",
                ack: "Stotyje labai aiškios nuorodos.",
                ackId: "Di stasiun petunjuknya jelas banget kok.",
              },
              {
                target: "Labai ačiū už pagalbą!",
                indonesian: "Terima kasih banyak atas bantuannya!",
                ack: "Nėra už ką, geros kelionės!",
                ackId: "Sama-sama, selamat jalan!",
              },
            ],
          },
          {
            prompt: "Štai atvažiuoja! Geros kelionės!",
            translationId: "Tuh datang kendaraannya! Selamat jalan!",
            options: [],
          },
        ],
      },
    },
  },
  lv: {
    tutorName: "Laura",
    scenarios: {
      cafe: {
        steps: [
          {
            prompt: "Čau! Laipni lūgti kafejnīcā. Ko jums šodien pagatavot?",
            translationId: "Hai! Selamat datang di kafe. Hari ini mau dibuatkan apa?",
            options: [
              {
                target: "Vienu ledus kafiju ar pienu, lūdzu.",
                indonesian: "Satu es kopi susu, tolong.",
                ack: "Protams! Tūlīt pagatavošu.",
                ackId: "Tentu! Segera saya buatkan.",
              },
              {
                target: "Melnu kafiju, lūdzu.",
                indonesian: "Satu kopi hitam, tolong.",
                ack: "Lieliska izvēle, tikko malta!",
                ackId: "Pilihan mantap, baru digiling segar!",
              },
              {
                target: "Vai jums ir piparmētru tēja?",
                indonesian: "Ada teh daun mint?",
                ack: "Jā, ar svaigām piparmētrām!",
                ackId: "Ada, pakai daun mint segar!",
              },
            ],
          },
          {
            prompt: "Dzersiet šeit vai ņemsiet līdzi?",
            translationId: "Minum di sini atau dibawa pulang?",
            options: [
              {
                target: "Šeit pat, paldies.",
                indonesian: "Di sini aja, makasih.",
                ack: "Lieliski, pie loga ir brīvs galdiņš.",
                ackId: "Mantap, dekat jendela ada meja kosong.",
              },
              {
                target: "Līdzi, lūdzu.",
                indonesian: "Dibawa pulang, tolong.",
                ack: "Labi, ieliešu glāzītē ar vāciņu.",
                ackId: "Baik, saya taruh di gelas bertutup ya.",
              },
              {
                target: "Šeit, un glāzi ūdens arī.",
                indonesian: "Di sini, plus segelas air putih juga.",
                ack: "Protams, tūlīt atnesīšu!",
                ackId: "Tentu, segera saya bawakan!",
              },
            ],
          },
          {
            prompt: "Mums ir siltas kanēļmaizītes! Vai vēlaties vienu?",
            translationId: "Kami ada roti kayu manis hangat! Mau satu?",
            options: [
              {
                target: "Jā, vienu siltu maizīti lūdzu!",
                indonesian: "Ya, satu roti hangat tolong!",
                ack: "Tā tikko izņemta no krāsns!",
                ackId: "Baru aja keluar dari oven!",
              },
              {
                target: "Šodien tikai kafiju, paldies.",
                indonesian: "Hari ini kopinya aja, makasih.",
                ack: "Nekādu problēmu!",
                ackId: "Nggak masalah!",
              },
              {
                target: "Vai ir kruasāns?",
                indonesian: "Ada croissant?",
                ack: "Jā, kraukšķīgs un svaigs!",
                ackId: "Ada, renyah dan segar!",
              },
            ],
          },
          {
            prompt: "Lūdzu, jūsu pasūtījums! Jauku dienu!",
            translationId: "Ini silakan pesananmu! Semoga harimu indah!",
            options: [],
          },
        ],
      },
      friends: {
        steps: [
          {
            prompt: "Čau! Prieks iepazīties. Vai tu dzīvo šajā rajonā?",
            translationId: "Hai! Senang kenalan. Kamu tinggal di daerah sini?",
            options: [
              {
                target: "Es tikko pārcēlos uz šejieni.",
                indonesian: "Aku baru pindah ke sini belum lama.",
                ack: "Laipni lūgts! Šeit ir ļoti mājīgi.",
                ackId: "Selamat datang! Daerah ini nyaman banget.",
              },
              {
                target: "Esmu šeit tikai atvaļinājumā uz pāris nedēļām.",
                indonesian: "Aku cuma liburan beberapa minggu aja.",
                ack: "Forši! Kas tev te patīk vislabāk?",
                ackId: "Keren! Apa yang paling kamu suka di sini?",
              },
              {
                target: "Jau gandrīz gadu!",
                indonesian: "Udah hampir setahun!",
                ack: "Tad jau noteikti zini labākās vietas!",
                ackId: "Berarti udah tahu semua tempat keren dong!",
              },
            ],
          },
          {
            prompt: "Ko tu parasti dari brīvdienās?",
            translationId: "Akhir pekan biasanya ngapain?",
            options: [
              {
                target: "Man patīk iet uz kafejnīcām un lasīt.",
                indonesian: "Aku suka ke kafe dan baca buku.",
                ack: "Man arī! Te stūrī ir jauka kafejnīca.",
                ackId: "Aku juga! Di pojok ada kafe yang asyik.",
              },
              {
                target: "Pastaigājos pa parku vai Vecrīgu.",
                indonesian: "Jalan santai di taman atau kota tua.",
                ack: "Rīta pastaigas parkā ir brīnišķīgas!",
                ackId: "Jalan pagi di taman enak banget!",
              },
              {
                target: "Gatavoju mājās un skatos filmas.",
                indonesian: "Masak di rumah dan nonton film.",
                ack: "Ļoti jauks plāns!",
                ackId: "Rencana yang nyaman banget!",
              },
            ],
          },
          {
            prompt: "Sestdien ar draugiem ejam vakariņās. Nāksi līdzi?",
            translationId: "Sabtu ini kami mau makan malam bareng teman. Mau ikut?",
            options: [
              {
                target: "Labprāt! Cikos tiekamies?",
                indonesian: "Mau dong! Jam berapa ketemuan?",
                ack: "Septiņos vakarā galvenajā laukumā!",
                ackId: "Jam tujuh malam di alun-alun utama!",
              },
              {
                target: "Izklausās labi, rīt uzrakstīšu.",
                indonesian: "Kedengarannya seru, besok aku kabari ya.",
                ack: "Sarunāts, gaidīšu ziņu!",
                ackId: "Sip, kutunggu pesannya!",
              },
              {
                target: "Vai drīkstu paņemt līdzi draugu?",
                indonesian: "Boleh ajak satu teman juga?",
                ack: "Protams, nāciet abi!",
                ackId: "Tentu boleh, datang berdua ya!",
              },
            ],
          },
          {
            prompt: "Bija prieks parunāties! Uz drīzu tikšanos!",
            translationId: "Senang ngobrol sama kamu! Sampai ketemu lagi!",
            options: [],
          },
        ],
      },
      market: {
        steps: [
          {
            prompt: "Sveiki! Viss šodien svaigs un silts. Ko vēlētos nogaršot?",
            translationId: "Halo! Semuanya segar dan hangat hari ini. Mau cicipi apa?",
            options: [
              {
                target: "Kas šeit ir visgaršīgākais?",
                indonesian: "Menu paling enak di sini apa?",
                ack: "Mūsu siltie speķa pīrādziņi un kartupeļu pankūkas!",
                ackId: "Pastri hangat piragi dan panekuk kentang renyah kami!",
              },
              {
                target: "Vienu porciju kartupeļu pankūku, lūdzu.",
                indonesian: "Satu porsi panekuk kentang, tolong.",
                ack: "Tūlīt, kraukšķīgas un karstas!",
                ackId: "Segera, renyah dan masih panas!",
              },
              {
                target: "Vai ir kaut kas salds?",
                indonesian: "Ada yang manis?",
                ack: "Jā, biezpiena plācenīši ar ievārījumu!",
                ackId: "Ada, kue keju lembut pakai selai beri!",
              },
            ],
          },
          {
            prompt: "Vai vēlaties klāt nedaudz krējuma?",
            translationId: "Mau tambah sedikit krim asam?",
            options: [
              {
                target: "Jā, mazliet krējuma lūdzu.",
                indonesian: "Ya, sedikit krim asam tolong.",
                ack: "Tas lieliski papildina garšu!",
                ackId: "Pas banget melengkapi rasanya!",
              },
              {
                target: "Bez piedevām, paldies.",
                indonesian: "Tanpa tambahan, makasih.",
                ack: "Labi!",
                ackId: "Oke!",
              },
              {
                target: "Vai varu dabūt salvetes?",
                indonesian: "Boleh minta tisu?",
                ack: "Lūdzu!",
                ackId: "Ini silakan!",
              },
            ],
          },
          {
            prompt: "Vai paņemsiet arī aukstu ābolu sulu?",
            translationId: "Mau sekalian jus apel dingin?",
            options: [
              {
                target: "Jā, vienu aukstu sulu!",
                indonesian: "Ya, satu jus dingin!",
                ack: "Lūdzu, ļoti atspirdzinoša!",
                ackId: "Ini dia, segar banget!",
              },
              {
                target: "Tikai ēdienu. Cik jāmaksā?",
                indonesian: "Makanannya aja. Totalnya berapa?",
                ack: "Kopā pieci eiro.",
                ackId: "Lima euro semuanya.",
              },
              {
                target: "Vai var maksāt ar karti?",
                indonesian: "Bisa bayar pakai kartu?",
                ack: "Jā, nopīkstiniet šeit!",
                ackId: "Bisa, tempelkan di sini!",
              },
            ],
          },
          {
            prompt: "Labu apetīti un jauku dienu!",
            translationId: "Selamat makan dan semoga harimu indah!",
            options: [],
          },
        ],
      },
      transit: {
        steps: [
          {
            prompt: "Čau! Vai palīdzēt atrast pareizo tramvaju vai vilcienu?",
            translationId: "Hai! Perlu kubantu cari trem atau kereta yang tepat?",
            options: [
              {
                target: "Vai šī pietura ved uz centru?",
                indonesian: "Halte ini menuju ke pusat kota?",
                ack: "Jā, tieši tā! Būs pēc divām minūtēm.",
                ackId: "Iya betul! Datang dua menit lagi.",
              },
              {
                target: "Kurš tramvajs brauc uz Vecrīgu?",
                indonesian: "Trem mana yang ke Kota Tua?",
                ack: "Brauciet ar 1. tramvaju trīs pieturas.",
                ackId: "Naik trem nomor 1, tiga halte aja.",
              },
              {
                target: "Cik bieži kursē transports?",
                indonesian: "Lewat tiap berapa menit?",
                ack: "Apmēram ik pēc piecām minūtēm.",
                ackId: "Sekitar lima menit sekali.",
              },
            ],
          },
          {
            prompt: "Vai jums jau ir biļete?",
            translationId: "Sudah punya tiketnya?",
            options: [
              {
                target: "Jā, man ir biļete telefonā.",
                indonesian: "Sudah, punya tiket di HP.",
                ack: "Ērti, vienkārši noskenējiet iekāpjot!",
                ackId: "Praktis, tinggal scan pas naik!",
              },
              {
                target: "Kur var nopirkt biļeti?",
                indonesian: "Di mana bisa beli tiket?",
                ack: "Kioskā tieši pie pieturas.",
                ackId: "Di kios tepat dekat halte.",
              },
              {
                target: "Cik ilgi derīga biļete?",
                indonesian: "Tiketnya berlaku berapa lama?",
                ack: "Deviņdesmit minūtes!",
                ackId: "Sembilan puluh menit!",
              },
            ],
          },
          {
            prompt: "Kurā pieturā kāpsiet ārā?",
            translationId: "Anda turun di halte mana?",
            options: [
              {
                target: "Centrālajā stacijā.",
                indonesian: "Di Stasiun Pusat.",
                ack: "Tikai divas pieturas no šejienes.",
                ackId: "Cuma dua halte lagi dari sini.",
              },
              {
                target: "Man būs jāpārsēžas.",
                indonesian: "Aku harus pindah jalur.",
                ack: "Sekojiet zilajām norādēm.",
                ackId: "Ikuti aja papan petunjuk biru ya.",
              },
              {
                target: "Liels paldies par palīdzību!",
                indonesian: "Terima kasih banyak atas bantuannya!",
                ack: "Lūdzu, laimīgu ceļu!",
                ackId: "Sama-sama, selamat jalan!",
              },
            ],
          },
          {
            prompt: "Rekur brauc! Jauku braucienu!",
            translationId: "Tuh datang kendaraannya! Selamat jalan!",
            options: [],
          },
        ],
      },
    },
  },
  et: {
    tutorName: "Kadi",
    scenarios: {
      cafe: {
        steps: [
          {
            prompt: "Tere! Tere tulemast kohvikusse. Mida ma sulle täna pakkuda saan?",
            translationId: "Halo! Selamat datang di kafe. Hari ini mau pesan apa?",
            options: [
              {
                target: "Ühe jääkohvi piimaga, palun.",
                indonesian: "Satu es kopi susu, tolong.",
                ack: "Muidugi! Teen kohe valmis.",
                ackId: "Tentu! Segera saya buatkan.",
              },
              {
                target: "Ühe musta kohvi, palun.",
                indonesian: "Satu kopi hitam, tolong.",
                ack: "Hea valik, värskelt röstitud!",
                ackId: "Pilihan mantap, baru disangrai segar!",
              },
              {
                target: "Kas teil on piparmünditeed?",
                indonesian: "Ada teh daun mint?",
                ack: "Jah, värsketest lehtedest!",
                ackId: "Ada, dari daun mint segar!",
              },
            ],
          },
          {
            prompt: "Kas jood siin või võtad kaasa?",
            translationId: "Minum di sini atau dibawa pulang?",
            options: [
              {
                target: "Joon siin, aitäh.",
                indonesian: "Minum di sini, makasih.",
                ack: "Tore, akna all on vaba laud.",
                ackId: "Asyik, dekat jendela ada meja kosong.",
              },
              {
                target: "Võtan kaasa, palun.",
                indonesian: "Dibawa pulang, tolong.",
                ack: "Hästi, panen kaane peale.",
                ackId: "Sip, saya pasang tutupnya ya.",
              },
              {
                target: "Siin, ja klaasi vett ka.",
                indonesian: "Di sini, sama segelas air putih juga.",
                ack: "Ikka, toon kohe!",
                ackId: "Tentu, segera saya bawakan!",
              },
            ],
          },
          {
            prompt: "Meil on värsked kaneelisaiad! Kas soovid ühte?",
            translationId: "Kami ada roti kayu manis hangat! Mau satu?",
            options: [
              {
                target: "Jah, üks soe kaneelisai palun!",
                indonesian: "Ya, satu roti kayu manis hangat tolong!",
                ack: "See on veel mõnusalt soe!",
                ackId: "Masih hangat dan enak banget!",
              },
              {
                target: "Täna ainult kohv, aitäh.",
                indonesian: "Hari ini kopinya aja, makasih.",
                ack: "Sobib hästi!",
                ackId: "Oke banget!",
              },
              {
                target: "Kas teil on šokolaadikooki?",
                indonesian: "Ada kue cokelat?",
                ack: "Jah, väga pehme ja maitsev!",
                ackId: "Ada, lembut dan enak banget!",
              },
            ],
          },
          {
            prompt: "Palun, siin on su tellimus! Ilusat päeva!",
            translationId: "Ini silakan pesananmu! Semoga harimu indah!",
            options: [],
          },
        ],
      },
      friends: {
        steps: [
          {
            prompt: "Tere! Meeldiv tutvuda. Kas sa elad siin lähedal?",
            translationId: "Hai! Senang kenalan. Tinggal di dekat sini?",
            options: [
              {
                target: "Kolisin siia alles hiljuti.",
                indonesian: "Aku baru pindah ke sini belum lama.",
                ack: "Tere tulemast! See kant on väga hubane.",
                ackId: "Selamat datang! Daerah ini nyaman banget.",
              },
              {
                target: "Olen siin vaid paar nädalat puhkusel.",
                indonesian: "Aku cuma liburan beberapa minggu aja.",
                ack: "Lahe! Mis sulle siin kõige rohkem meeldib?",
                ackId: "Keren! Apa yang paling kamu suka di sini?",
              },
              {
                target: "Juba peaaegu aasta!",
                indonesian: "Sudah hampir setahun!",
                ack: "Siis sa tead juba kõiki häid kohti!",
                ackId: "Berarti udah tahu semua tempat keren dong!",
              },
            ],
          },
          {
            prompt: "Mida sulle nädalavahetusel teha meeldib?",
            translationId: "Akhir pekan suka ngapain?",
            options: [
              {
                target: "Käin kohvikus ja loen raamatut.",
                indonesian: "Pergi ke kafe dan baca buku.",
                ack: "Mina ka! Vanalinnas on nii armsad kohvikud.",
                ackId: "Aku juga! Di kota tua banyak kafe lucu banget.",
              },
              {
                target: "Jalutan pargis või mere ääres.",
                indonesian: "Jalan santai di taman atau tepi laut.",
                ack: "Mereõhk on nii värskendav!",
                ackId: "Udara lautnya segar banget!",
              },
              {
                target: "Teen kodus süüa ja vaatan filme.",
                indonesian: "Masak di rumah dan nonton film.",
                ack: "Väga mõnus plaan!",
                ackId: "Rencana yang santai banget!",
              },
            ],
          },
          {
            prompt: "Laupäeval läheme sõpradega õhtust sööma. Kas tuled kaasa?",
            translationId: "Sabtu ini kami mau makan malam bareng teman. Mau ikut?",
            options: [
              {
                target: "Jaa, muidugi! Mis kell kohtume?",
                indonesian: "Mau dong! Jam berapa ketemuan?",
                ack: "Kell seitse õhtul Raekoja platsil!",
                ackId: "Jam tujuh malam di alun-alun utama!",
              },
              {
                target: "Kõlab hästi, kirjutan sulle homme.",
                indonesian: "Kedengarannya seru, besok aku kabari ya.",
                ack: "Selge, ootan su sõnumit!",
                ackId: "Sip, kutunggu pesannya!",
              },
              {
                target: "Kas võin sõbra kaasa võtta?",
                indonesian: "Boleh ajak satu teman juga?",
                ack: "Loomulikult, tulge koos!",
                ackId: "Tentu boleh, datang bareng ya!",
              },
            ],
          },
          {
            prompt: "Väga tore oli rääkida! Näeme varsti!",
            translationId: "Senang ngobrol sama kamu! Sampai ketemu lagi!",
            options: [],
          },
        ],
      },
      market: {
        steps: [
          {
            prompt: "Tere! Kõik on värske ja soe. Mida sa proovida tahaksid?",
            translationId: "Halo! Semuanya segar dan hangat. Mau coba apa?",
            options: [
              {
                target: "Mis on siin kõige populaarsem?",
                indonesian: "Menu paling populer di sini apa?",
                ack: "Meie soojad lihapirukad ja krõbe leib!",
                ackId: "Roti isi hangat pirukad dan roti garing kami!",
              },
              {
                target: "Üks soe juustupirukas, palun.",
                indonesian: "Satu pastri keju hangat, tolong.",
                ack: "Palun, otse ahjust!",
                ackId: "Ini dia, baru keluar dari oven!",
              },
              {
                target: "Kas midagi magusat on?",
                indonesian: "Ada camilan manis?",
                ack: "Jah, kohupiimakook marjadega!",
                ackId: "Ada, kue keju lembut dengan buah beri!",
              },
            ],
          },
          {
            prompt: "Kas soovid kõrvale sooja suppi või salatit?",
            translationId: "Mau sekalian sup hangat atau salad?",
            options: [
              {
                target: "Värske salat oleks tore.",
                indonesian: "Salad segar enak kayaknya.",
                ack: "Väga tervislik valik!",
                ackId: "Pilihan yang sehat banget!",
              },
              {
                target: "Aitäh, ainult pirukas.",
                indonesian: "Makasih, rotinya aja.",
                ack: "Hästi!",
                ackId: "Oke!",
              },
              {
                target: "Kas saaksin salvrätikuid?",
                indonesian: "Boleh minta tisu?",
                ack: "Palun!",
                ackId: "Ini silakan!",
              },
            ],
          },
          {
            prompt: "Kas võtad ka külma õunamahla?",
            translationId: "Mau sekalian jus apel dingin?",
            options: [
              {
                target: "Jah, ühe õunamahla palun!",
                indonesian: "Ya, satu jus apel tolong!",
                ack: "Siin on, mõnusalt jahe!",
                ackId: "Ini dia, dingin segar!",
              },
              {
                target: "Ainult toit. Kui palju see maksab?",
                indonesian: "Makanannya aja. Totalnya berapa?",
                ack: "Kokku viis eurot.",
                ackId: "Totalnya lima euro ya.",
              },
              {
                target: "Kas kaardiga saab maksta?",
                indonesian: "Bisa bayar pakai kartu?",
                ack: "Jah, viipa siin!",
                ackId: "Bisa, tap di sini aja!",
              },
            ],
          },
          {
            prompt: "Head isu ja ilusat päeva!",
            translationId: "Selamat makan dan semoga harimu indah!",
            options: [],
          },
        ],
      },
      transit: {
        steps: [
          {
            prompt: "Tere! Kas vajad abi õige trammi või rongi leidmisel?",
            translationId: "Hai! Butuh bantuan cari trem atau kereta yang tepat?",
            options: [
              {
                target: "Kas see peatus läheb kesklinna?",
                indonesian: "Halte ini menuju ke pusat kota?",
                ack: "Jah, täpselt! Tramm tuleb kahe minuti pärast.",
                ackId: "Iya betul! Tremnya datang dua menit lagi.",
              },
              {
                target: "Milline tramm viib vanalinna?",
                indonesian: "Trem mana yang ke kota tua?",
                ack: "Võta tramm number 1 või 2.",
                ackId: "Naik trem nomor 1 atau 2.",
              },
              {
                target: "Kui tihti trammid käivad?",
                indonesian: "Tremnya lewat tiap berapa menit?",
                ack: "Umbes iga viie minuti järel.",
                ackId: "Sekitar lima menit sekali.",
              },
            ],
          },
          {
            prompt: "Kas sul on pilet juba olemas?",
            translationId: "Sudah punya tiketnya?",
            options: [
              {
                target: "Jah, maksan kaardiga sisse astudes.",
                indonesian: "Sudah, aku tap kartu bank pas masuk.",
                ack: "Väga mugav, pane lihtsalt oranži seadme vastu!",
                ackId: "Praktis banget, tinggal tempel di mesin oranye!",
              },
              {
                target: "Kust saab piletit osta?",
                indonesian: "Di mana bisa beli tiketnya?",
                ack: "Kioskist kohe peatuse kõrval.",
                ackId: "Di kios tepat di sebelah halte.",
              },
              {
                target: "Kui kaua pilet kehtib?",
                indonesian: "Tiketnya berlaku berapa lama?",
                ack: "Ühe tunni jooksul!",
                ackId: "Selama satu jam!",
              },
            ],
          },
          {
            prompt: "Mis peatuses sa maha lähed?",
            translationId: "Kamu turun di halte mana?",
            options: [
              {
                target: "Viru peatuses.",
                indonesian: "Di Halte Viru.",
                ack: "See on ainult kaks peatust edasi.",
                ackId: "Cuma dua halte lagi kok.",
              },
              {
                target: "Pean varsti bussi peale ümber istuma.",
                indonesian: "Aku harus pindah ke bus sebentar lagi.",
                ack: "Peatus on kohe üle tee.",
                ackId: "Haltenya persis di seberang jalan.",
              },
              {
                target: "Suur aitäh abi eest!",
                indonesian: "Terima kasih banyak atas bantuannya!",
                ack: "Pole tänu väärt, head reisi!",
                ackId: "Sama-sama, selamat jalan!",
              },
            ],
          },
          {
            prompt: "Ongi kohal! Head sõitu!",
            translationId: "Sudah datang tuh! Selamat jalan!",
            options: [],
          },
        ],
      },
    },
  },
  is: {
    tutorName: "Katla",
    scenarios: {
      cafe: {
        steps: [
          {
            prompt: "Hæ! Velkomin á kaffihúsið. Hvað má bjóða þér í dag?",
            translationId: "Hai! Selamat datang di kafe. Hari ini mau pesan apa?",
            options: [
              {
                target: "Einn ískaffi með haframjólk, takk.",
                indonesian: "Satu es kopi susu oat, makasih.",
                ack: "Sjálfsagt mál! Ég laga hann strax.",
                ackId: "Tentu! Langsung saya buatkan ya.",
              },
              {
                target: "Bara venjulegt svart kaffi, takk.",
                indonesian: "Kopi hitam biasa aja, makasih.",
                ack: "Frábært, nýlagað og heitt!",
                ackId: "Mantap, baru diseduh hangat!",
              },
              {
                target: "Eruð þið með grænt te?",
                indonesian: "Ada teh hijau?",
                ack: "Já, mjög gott og ilmandi!",
                ackId: "Ada, enak dan wangi banget!",
              },
            ],
          },
          {
            prompt: "Ætlarðu að drekka hér eða taka með?",
            translationId: "Mau minum di sini atau dibawa pulang?",
            options: [
              {
                target: "Ég sit hér inni, takk.",
                indonesian: "Aku duduk di sini aja, makasih.",
                ack: "Frábært, það er laust borð við gluggann.",
                ackId: "Sip, ada meja kosong dekat jendela.",
              },
              {
                target: "Til að taka með, takk.",
                indonesian: "Dibawa pulang aja, makasih.",
                ack: "Ekkert mál, set í ferðamál.",
                ackId: "Beres, saya taruh di gelas bawa pulang.",
              },
              {
                target: "Hér, og glas af íslensku vatni líka.",
                indonesian: "Di sini, plus segelas air putih segar juga.",
                ack: "Sjálfsagt, kem með það strax!",
                ackId: "Tentu, segera saya bawakan!",
              },
            ],
          },
          {
            prompt: "Við erum með nýbakaða kanilsnúða! Viltu einn með?",
            translationId: "Kami ada roti kayu manis hangat! Mau sekalian satu?",
            options: [
              {
                target: "Já takk, einn snúð!",
                indonesian: "Mau dong, satu roti manisnya!",
                ack: "Hann er ennþá heitur úr ofninum!",
                ackId: "Masih hangat baru keluar dari oven!",
              },
              {
                target: "Bara kaffið í dag, takk.",
                indonesian: "Hari ini kopinya aja, makasih.",
                ack: "Allt í lagi!",
                ackId: "Oke banget!",
              },
              {
                target: "Eigið þið kleinuhring?",
                indonesian: "Ada roti goreng kleina?",
                ack: "Já, ferskar kleinur frá morgninum!",
                ackId: "Ada, kleina segar baru digoreng pagi ini!",
              },
            ],
          },
          {
            prompt: "Gjörðu svo vel! Eigðu góðan dag!",
            translationId: "Ini silakan! Semoga harimu menyenangkan!",
            options: [],
          },
        ],
      },
      friends: {
        steps: [
          {
            prompt: "Hæ! Gaman að hitta þig. Býrðu hér í hverfinu?",
            translationId: "Hai! Senang ketemu kamu. Tinggal di daerah sini?",
            options: [
              {
                target: "Já, ég flutti hingað nýlega.",
                indonesian: "Iya, aku baru pindah ke sini belum lama.",
                ack: "Velkomin! Þetta er svo kósý hverfi.",
                ackId: "Selamat datang! Daerah ini nyaman banget.",
              },
              {
                target: "Ég er bara í heimsókn í nokkrar vikur.",
                indonesian: "Aku cuma berkunjung beberapa minggu aja.",
                ack: "Æðislegt! Hvernig líst þér á Ísland?",
                ackId: "Keren! Gimana kesanmu sama Islandia?",
              },
              {
                target: "Ég hef búið hér í næstum ár.",
                indonesian: "Aku udah tinggal di sini hampir setahun.",
                ack: "Þá þekkirðu örugglega bestu kaffihúsin!",
                ackId: "Berarti udah tahu semua kafe terbaik dong!",
              },
            ],
          },
          {
            prompt: "Hvað finnst þér gaman að gera um helgar?",
            translationId: "Akhir pekan suka ngapain?",
            options: [
              {
                target: "Fara í sund og svo á kaffihús.",
                indonesian: "Pergi berenang air hangat lalu ke kafe.",
                ack: "Það er ekta íslensk helgi!",
                ackId: "Itu akhir pekan khas Islandia banget!",
              },
              {
                target: "Ganga úti í náttúrunni.",
                indonesian: "Jalan-jalan di alam terbuka.",
                ack: "Loftið hér er svo hreint!",
                ackId: "Udaranya di sini bersih banget!",
              },
              {
                target: "Elda góðan mat og horfa á bíómynd.",
                indonesian: "Masak makanan enak dan nonton film.",
                ack: "Svo kósý!",
                ackId: "Nyaman banget!",
              },
            ],
          },
          {
            prompt: "Við ætlum út að borða á laugardaginn. Viltu koma með?",
            translationId: "Hari Sabtu kami mau makan di luar. Mau ikut?",
            options: [
              {
                target: "Já gjarnan! Klukkan hvað hittumst við?",
                indonesian: "Mau banget! Jam berapa ketemuan?",
                ack: "Klukkan sjö á aðaltorginu!",
                ackId: "Jam tujuh malam di alun-alun utama!",
              },
              {
                target: "Hljómar vel, ég sendi þér skilaboð á morgun.",
                indonesian: "Kedengarannya seru, besok aku kabari ya.",
                ack: "Frábært, heyrumst þá!",
                ackId: "Sip, kabari ya nanti!",
              },
              {
                target: "Má ég taka vin með?",
                indonesian: "Boleh ajak satu teman juga?",
                ack: "Já auðvitað, allir velkomnir!",
                ackId: "Tentu boleh, ajak aja!",
              },
            ],
          },
          {
            prompt: "Gaman að spjalla við þig! Sjáumst fljótlega!",
            translationId: "Seru ngobrol sama kamu! Sampai ketemu lagi!",
            options: [],
          },
        ],
      },
      market: {
        steps: [
          {
            prompt: "Halló! Allt nýlagað og heitt. Hvað má bjóða þér?",
            translationId: "Halo! Semuanya baru matang dan hangat. Mau pesan apa?",
            options: [
              {
                target: "Hvað er vinsælast hérna?",
                indonesian: "Menu paling populer di sini apa?",
                ack: "Okkar klassísku pylsur og heit fiskisúpa!",
                ackId: "Hotdog klasik Islandia dan sup ikan hangat kami!",
              },
              {
                target: "Eina pylsu með öllu, takk.",
                indonesian: "Satu hotdog pakai semua sausnya, makasih.",
                ack: "Kemur strax, með steiktum lauk!",
                ackId: "Segera datang, pakai bawang goreng renyah!",
              },
              {
                target: "Eigið þið grænmetisrétt?",
                indonesian: "Ada menu vegetarian?",
                ack: "Já, heita tómat- og linsubaunasúpu!",
                ackId: "Ada, sup tomat dan lentil hangat!",
              },
            ],
          },
          {
            prompt: "Viltu sinnep eða remúlaði á?",
            translationId: "Mau pakai saus mustard atau remoulade?",
            options: [
              {
                target: "Bæði, takk!",
                indonesian: "Dua-duanya, makasih!",
                ack: "Þannig gera heimamenn það!",
                ackId: "Begitu cara warga lokal makannya!",
              },
              {
                target: "Bara tómatsósu, takk.",
                indonesian: "Saus tomat aja, makasih.",
                ack: "Allt í lagi!",
                ackId: "Siap!",
              },
              {
                target: "Má ég fá servíettur?",
                indonesian: "Boleh minta tisu?",
                ack: "Gjörðu svo vel!",
                ackId: "Ini silakan!",
              },
            ],
          },
          {
            prompt: "Viltu kaldan ávaxtasafa með?",
            translationId: "Mau sekalian jus buah dingin?",
            options: [
              {
                target: "Já, einn eplasafa takk!",
                indonesian: "Ya, satu jus apel makasih!",
                ack: "Hér er hann, ískaldur!",
                ackId: "Ini dia, dingin segar!",
              },
              {
                target: "Bara matinn. Hvað kostar þetta?",
                indonesian: "Makanannya aja. Totalnya berapa?",
                ack: "Eitt þúsund krónur samtals.",
                ackId: "Seribu krona semuanya.",
              },
              {
                target: "Tekurðu við kortum?",
                indonesian: "Bisa bayar pakai kartu?",
                ack: "Já já, bara skanna hér!",
                ackId: "Bisa, tinggal tap di sini!",
              },
            ],
          },
          {
            prompt: "Verði þér að góðu og góðan dag!",
            translationId: "Selamat makan dan semoga harimu indah!",
            options: [],
          },
        ],
      },
      transit: {
        steps: [
          {
            prompt: "Hæ! Þarftu hjálp við að finna rétta strætóinn?",
            translationId: "Hai! Butuh bantuan cari bus yang tepat?",
            options: [
              {
                target: "Fer þessi vagn niður í miðbæ?",
                indonesian: "Bus ini menuju ke pusat kota?",
                ack: "Já, akkúrat! Hann kemur eftir tvær mínútur.",
                ackId: "Iya betul! Datang dua menit lagi.",
              },
              {
                target: "Hvaða leið fer að Hallgrímskirkju?",
                indonesian: "Jalur mana yang ke Hallgrímskirkja?",
                ack: "Taktu leið 1 eða 3, þrjár stöðvar.",
                ackId: "Naik rute 1 atau 3, tiga halte aja.",
              },
              {
                target: "Hversu oft kemur strætó?",
                indonesian: "Busnya lewat tiap berapa menit?",
                ack: "Á fimmtán mínútna fresti.",
                ackId: "Setiap lima belas menit sekali.",
              },
            ],
          },
          {
            prompt: "Ertu búin að kaupa miða?",
            translationId: "Sudah beli tiketnya?",
            options: [
              {
                target: "Já, ég er með Klapp-appið í símanum.",
                indonesian: "Sudah, punya aplikasi Klapp di HP.",
                ack: "Frábært, bara skanna QR-kóðann!",
                ackId: "Mantap, tinggal scan kode QR aja!",
              },
              {
                target: "Hvar get ég keypt miða?",
                indonesian: "Di mana bisa beli tiketnya?",
                ack: "Í sjálfsalanum hér rétt hjá.",
                ackId: "Di mesin otomatis dekat sini.",
              },
              {
                target: "Hversu lengi gildir miðinn?",
                indonesian: "Tiketnya berlaku berapa lama?",
                ack: "Í 75 mínútur!",
                ackId: "Selama 75 menit!",
              },
            ],
          },
          {
            prompt: "Hvar ætlarðu að fara út?",
            translationId: "Kamu mau turun di mana?",
            options: [
              {
                target: "Á Lækjartorgi.",
                indonesian: "Di Lækjartorg.",
                ack: "Það er bara rétt hjá miðbænum.",
                ackId: "Persis di pusat kota kok.",
              },
              {
                target: "Ég þarf að skipta um vagn.",
                indonesian: "Aku harus pindah bus.",
                ack: "Það er auðvelt á Hlemmur-stöðinni.",
                ackId: "Gampang banget pindah di Halte Hlemmur.",
              },
              {
                target: "Takk kærlega fyrir hjálpina!",
                indonesian: "Terima kasih banyak atas bantuannya!",
                ack: "Ekkert mál, góða ferð!",
                ackId: "Sama-sama, selamat jalan!",
              },
            ],
          },
          {
            prompt: "Þarna kemur vagninn! Góða ferð!",
            translationId: "Tuh busnya datang! Selamat menikmati perjalanan!",
            options: [],
          },
        ],
      },
    },
  },
};
