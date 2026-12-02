import type { RoleplayLanguagePack } from "./types.ts";

export const ROLEPLAY_BATCH_2: Record<string, RoleplayLanguagePack> = {
  en: {
    tutorName: "Alex",
    scenarios: {
      cafe: {
        steps: [
          {
            prompt: "Hey there! Welcome in. What can I get started for you today?",
            translationId: "Hai! Selamat datang. Mau mulai pesan apa hari ini?",
            options: [
              {
                target: "Can I get an iced oat latte, please?",
                indonesian: "Boleh pesan satu es latte susu oat, tolong?",
                ack: "You got it! One iced oat latte coming right up.",
                ackId: "Siap! Satu es latte susu oat segera dibuat.",
              },
              {
                target: "Just a regular black coffee for me.",
                indonesian: "Kopi hitam biasa aja buat saya.",
                ack: "Classic choice! Our morning roast is super smooth.",
                ackId: "Pilihan klasik! Seduhan pagi kami lembut banget.",
              },
              {
                target: "Do you have iced matcha or green tea?",
                indonesian: "Ada es matcha atau teh hijau?",
                ack: "Yep, our ceremonial iced matcha is super popular!",
                ackId: "Ada dong, es matcha kami laris banget!",
              },
            ],
          },
          {
            prompt: "Is that for here or to go?",
            translationId: "Mau diminum di sini atau dibawa pulang?",
            options: [
              {
                target: "For here, thanks!",
                indonesian: "Di sini aja, makasih!",
                ack: "Awesome, feel free to grab a seat by the window.",
                ackId: "Asyik, silakan duduk di dekat jendela ya.",
              },
              {
                target: "To go, please.",
                indonesian: "Bawa pulang aja, tolong.",
                ack: "No problem, I'll put a lid on it for you.",
                ackId: "Beres, saya kasih tutup gelas buat dibawa pulang.",
              },
              {
                target: "For here, and could I get a glass of water too?",
                indonesian: "Di sini, sama boleh minta segelas air putih juga?",
                ack: "Of course! I'll grab a cup of ice water right away.",
                ackId: "Tentu! Segera saya ambilkan air dinginnya.",
              },
            ],
          },
          {
            prompt: "We just pulled warm blueberry muffins out of the oven. Want to add one?",
            translationId: "Kami baru angkat muffin blueberry hangat dari oven. Mau tambah satu?",
            options: [
              {
                target: "Yes please, that sounds delicious!",
                indonesian: "Mau dong, kedengarannya enak banget!",
                ack: "Good call, it pairs amazingly with your drink!",
                ackId: "Pilihan mantap, cocok banget sama minumanmu!",
              },
              {
                target: "Just the drink today, thank you.",
                indonesian: "Hari ini minumannya saja, terima kasih.",
                ack: "All good! Maybe next time you stop by.",
                ackId: "Sip! Mungkin lain kali pas mampir lagi ya.",
              },
              {
                target: "Do you happen to have a butter croissant?",
                indonesian: "Kebetulan ada butter croissant nggak?",
                ack: "Yes! Still warm and flaky.",
                ackId: "Ada! Masih hangat dan renyah berlapis.",
              },
            ],
          },
          {
            prompt: "Here's your order! Enjoy and have an awesome day ahead!",
            translationId: "Ini pesananmu! Selamat menikmati dan semoga harimu luar biasa!",
            options: [],
          },
        ],
      },
      friends: {
        steps: [
          {
            prompt: "Hey! Nice to meet you. Have you lived in this neighborhood long?",
            translationId: "Hai! Senang kenalan. Udah lama tinggal di lingkungan sini?",
            options: [
              {
                target: "I actually just moved here pretty recently.",
                indonesian: "Sebenarnya aku baru pindah ke sini belum lama ini.",
                ack: "Oh nice, welcome! There are so many cool spots around here.",
                ackId: "Wah asyik, selamat datang! Banyak spot keren di sekitar sini.",
              },
              {
                target: "I'm just visiting for a few weeks.",
                indonesian: "Aku cuma berkunjung beberapa minggu aja.",
                ack: "That's awesome! What's been your favorite part so far?",
                ackId: "Seru banget! Sejauh ini bagian mana yang paling kamu suka?",
              },
              {
                target: "About a year now, time flies!",
                indonesian: "Sekitar setahun sekarang, cepat banget rasanya!",
                ack: "Right? Then you probably know the best food spots already!",
                ackId: "Bener kan? Berarti udah tahu tempat makan paling enak dong!",
              },
            ],
          },
          {
            prompt: "What do you usually like doing on weekends to unwind?",
            translationId: "Akhir pekan biasanya suka ngapain buat santai?",
            options: [
              {
                target: "I love checking out cozy cafés and reading.",
                indonesian: "Aku suka mampir ke kafe cozy sambil baca buku.",
                ack: "Same here! There's a great little bookshop café down the street.",
                ackId: "Aku juga! Ada kafe toko buku kecil yang asyik di ujung jalan.",
              },
              {
                target: "I usually go for a jog or hang out at the park.",
                indonesian: "Biasanya lari santai atau nongkrong di taman.",
                ack: "Nice! Saturday mornings at the park have the best vibe.",
                ackId: "Mantap! Sabtu pagi di taman suasananya paling asyik.",
              },
              {
                target: "Cooking something simple and watching a good show.",
                indonesian: "Masak makanan simpel terus nonton serial seru.",
                ack: "Honestly, nothing beats a chill weekend at home.",
                ackId: "Jujur, nggak ada yang ngalahin akhir pekan santai di rumah.",
              },
            ],
          },
          {
            prompt: "A few of us are grabbing tacos this Saturday evening. Wanna join?",
            translationId: "Sabtu sore nanti beberapa dari kami mau makan taco bareng. Mau ikut?",
            options: [
              {
                target: "Count me in! What time are you meeting?",
                indonesian: "Ikut dong! Kalian ketemuan jam berapa?",
                ack: "Sweet! Let's meet at 6:30 PM near the main square.",
                ackId: "Asyik! Kita ketemu jam 6.30 sore dekat alun-alun utama ya.",
              },
              {
                target: "Sounds fun, I'll check my schedule and text you.",
                indonesian: "Kedengarannya seru, aku cek jadwal dulu lalu kabari ya.",
                ack: "Sounds good, just let me know whenever!",
                ackId: "Siap, kabari aja kapan sempat!",
              },
              {
                target: "Mind if I bring a friend along?",
                indonesian: "Boleh ajak satu teman juga nggak?",
                ack: "Not at all! The more the merrier.",
                ackId: "Boleh banget! Makin rame makin seru.",
              },
            ],
          },
          {
            prompt: "Great chatting with you! Catch you really soon!",
            translationId: "Senang banget ngobrol sama kamu! Sampai ketemu lagi segera!",
            options: [],
          },
        ],
      },
      market: {
        steps: [
          {
            prompt: "Hey! Everything's sizzling fresh right off the grill. What looks good to you?",
            translationId: "Hai! Semuanya masih panas baru matang. Kelihatan mana yang menggoda?",
            options: [
              {
                target: "What's your best-selling dish here?",
                indonesian: "Menu paling laris di kedai ini apa?",
                ack: "Hands down our crispy garlic chicken skewers!",
                ackId: "Pastinya sate ayam bawang renyah buatan kami!",
              },
              {
                target: "I'll try one loaded street taco, please.",
                indonesian: "Saya mau coba satu street taco komplit, tolong.",
                ack: "Coming right up, hot off the flat-top!",
                ackId: "Segera siap, langsung dari panggangan panas!",
              },
              {
                target: "Do you have anything mild and vegetarian?",
                indonesian: "Ada menu yang nggak pedas dan vegetarian?",
                ack: "Yes! Our grilled corn and avocado bowl is a huge hit.",
                ackId: "Ada! Mangkuk jagung bakar dan alpukat kami favorit banyak orang.",
              },
            ],
          },
          {
            prompt: "Would you like spicy sauce or extra lime on top?",
            translationId: "Mau pakai saus pedas atau perasan jeruk nipis ekstra?",
            options: [
              {
                target: "Just a squeeze of lime, mild sauce please.",
                indonesian: "Kasih perasan jeruk nipis sama saus yang nggak pedas ya.",
                ack: "Got it, bright and fresh without too much heat!",
                ackId: "Siap, segar dan gurih tanpa terlalu pedas!",
              },
              {
                target: "Give me medium spice with everything on it.",
                indonesian: "Pedas sedang aja pakai semua topping.",
                ack: "That's the true street-food style!",
                ackId: "Itu baru gaya jajanan kaki lima sejati!",
              },
              {
                target: "Could I get the sauce on the side?",
                indonesian: "Boleh sausnya dipisah aja?",
                ack: "Sure thing, I'll pack a little cup for you.",
                ackId: "Tentu, saya taruh di wadah kecil terpisah ya.",
              },
            ],
          },
          {
            prompt: "Want an ice-cold lemonade or sparkling water to wash it down?",
            translationId: "Mau sekalian es limun segar atau air soda dingin?",
            options: [
              {
                target: "An ice-cold lemonade sounds perfect!",
                indonesian: "Satu es limun dingin pas banget tuh!",
                ack: "Here you go, super refreshing!",
                ackId: "Ini dia, segar banget!",
              },
              {
                target: "I'm good with just the food. How much is it?",
                indonesian: "Makanannya aja cukup. Totalnya berapa?",
                ack: "That comes to nine dollars even.",
                ackId: "Totalnya sembilan dolar pas ya.",
              },
              {
                target: "Do you take card or tap-to-pay?",
                indonesian: "Bisa bayar pakai kartu atau tap HP?",
                ack: "Yep, just tap right on the screen here.",
                ackId: "Bisa, tinggal tap di layar ini aja.",
              },
            ],
          },
          {
            prompt: "Enjoy every bite! Thanks for stopping by!",
            translationId: "Selamat menikmati setiap gigitannya! Makasih sudah mampir!",
            options: [],
          },
        ],
      },
      transit: {
        steps: [
          {
            prompt: "Hi there! Looking for a specific line? Happy to help you find your way.",
            translationId: "Halo! Lagi cari jalur kereta tertentu? Aku bantu tunjukkan ya.",
            options: [
              {
                target: "Does this platform head toward downtown?",
                indonesian: "Apakah peron ini menuju ke pusat kota?",
                ack: "Yep, you're in the right spot! Next train goes straight downtown.",
                ackId: "Betul, kamu udah di tempat yang tepat! Kereta berikutnya langsung ke pusat kota.",
              },
              {
                target: "Which train should I take for the art museum?",
                indonesian: "Saya harus naik kereta mana untuk ke museum seni?",
                ack: "Hop on the Blue Line across the hall—only three stops.",
                ackId: "Naik Jalur Biru di seberang—cuma tiga pemberhentian aja.",
              },
              {
                target: "How often do trains run right now?",
                indonesian: "Jam segini keretanya lewat tiap berapa menit?",
                ack: "Every four minutes or so, super frequent!",
                ackId: "Sekitar empat menit sekali, sering banget kok!",
              },
            ],
          },
          {
            prompt: "Do you already have a transit card or ticket?",
            translationId: "Sudah punya kartu transportasi atau tiket belum?",
            options: [
              {
                target: "Yes, I can just tap my phone at the gate.",
                indonesian: "Sudah, aku bisa tap pakai HP di gerbang.",
                ack: "Love how easy that is! Just tap at the green reader.",
                ackId: "Praktis banget kan! Tinggal tap di mesin hijau.",
              },
              {
                target: "Where can I grab a single-ride ticket?",
                indonesian: "Di mana saya bisa beli tiket sekali jalan?",
                ack: "Right over by the blue kiosks near the stairs.",
                ackId: "Di mesin biru dekat tangga sebelah sana.",
              },
              {
                target: "Do I need to tap out when I exit?",
                indonesian: "Pas keluar stasiun tujuan perlu tap lagi nggak?",
                ack: "On the subway just tap on the way in, super simple.",
                ackId: "Untuk jalur ini cukup tap pas masuk aja, simpel banget.",
              },
            ],
          },
          {
            prompt: "Which station are you getting off at?",
            translationId: "Kamu mau turun di stasiun mana?",
            options: [
              {
                target: "Central Station, please.",
                indonesian: "Di Stasiun Pusat.",
                ack: "Only two stops away—watch for the main plaza exit.",
                ackId: "Cuma dua halte lagi—perhatikan pintu keluar alun-alun utama ya.",
              },
              {
                target: "I need to transfer at Union Square.",
                indonesian: "Aku perlu pindah jalur di Union Square.",
                ack: "Follow the overhead yellow signs when you step off.",
                ackId: "Ikuti papan kuning di atas kepala pas turun nanti.",
              },
              {
                target: "Thank you so much for your help!",
                indonesian: "Terima kasih banyak sudah membantu!",
                ack: "Anytime! Have a smooth ride!",
                ackId: "Sama-sama! Semoga perjalanannya lancar!",
              },
            ],
          },
          {
            prompt: "There's your train pulling in! Safe travels!",
            translationId: "Tuh keretanya masuk stasiun! Hati-hati di jalan!",
            options: [],
          },
        ],
      },
    },
  },
  id: {
    tutorName: "Raka",
    scenarios: {
      cafe: {
        steps: [
          {
            prompt: "Halo, selamat datang! Hari ini mau pesan kopi atau minuman segar apa?",
            translationId: "Sapaan hangat barista Indonesia saat membuka obrolan di kafe.",
            options: [
              {
                target: "Saya pesan es kopi susu gula aren satu, ya.",
                indonesian: "Memesan es kopi susu gula aren.",
                ack: "Siap! Es kopi susu gula aren jadi favorit banyak pelanggan di sini.",
                ackId: "Respons ramah barista: pesanan populer disiapkan.",
              },
              {
                target: "Ada minuman non-kopi yang segar nggak?",
                indonesian: "Bertanya pilihan minuman segar non-kopi.",
                ack: "Ada dong, es matcha latte sama lemon tea mint lagi seger banget!",
                ackId: "Barista merekomendasikan es matcha dan lemon tea.",
              },
              {
                target: "Kopi hitam Americano dingin satu, tolong.",
                indonesian: "Memesan es Americano.",
                ack: "Oke, langsung saya seduhkan pakai biji kopi arabika lokal ya!",
                ackId: "Barista menyiapkan es Americano dari kopi arabika lokal.",
              },
            ],
          },
          {
            prompt: "Mau minum di sini atau dibungkus bawa pulang?",
            translationId: "Pertanyaan standar kasir kafe di Indonesia.",
            options: [
              {
                target: "Minum di sini aja, kak.",
                indonesian: "Memilih minum di tempat.",
                ack: "Boleh, kursi dekat jendela adem dan ada colokan juga lho.",
                ackId: "Barista mempersilakan duduk di area nyaman.",
              },
              {
                target: "Dibungkus bawa pulang aja, ya.",
                indonesian: "Memilih take away.",
                ack: "Siap, saya siapkan gelas tertutup plus sedotan ramah lingkungan.",
                ackId: "Barista menyiapkan kemasan bawa pulang.",
              },
              {
                target: "Minum di sini, boleh minta air putih sekalian?",
                indonesian: "Minum di tempat dan minta air mineral tambahan.",
                ack: "Tentu boleh, air mineralnya langsung saya bawakan ya.",
                ackId: "Barista dengan ramah menambahkan air putih.",
              },
            ],
          },
          {
            prompt: "Roti bakar cokelat keju sama croissant kami baru matang, mau tambah satu?",
            translationId: "Penawaran camilan pendamping kopi.",
            options: [
              {
                target: "Boleh deh, croissant satu yang masih hangat ya!",
                indonesian: "Menambah pesanan croissant hangat.",
                ack: "Pas banget, renyah di luar dan lembut di dalam!",
                ackId: "Barista memuji pilihan camilanmu.",
              },
              {
                target: "Hari ini minumannya aja dulu, makasih.",
                indonesian: "Cukup minuman saja hari ini.",
                ack: "Sip, nggak masalah! Lain kali cobain ya.",
                ackId: "Barista merespons dengan santai.",
              },
              {
                target: "Total semuanya jadi berapa, kak?",
                indonesian: "Menanyakan total harga pesanan.",
                ack: "Totalnya tiga puluh lima ribu rupiah aja.",
                ackId: "Kasir menyebutkan total pembayaran.",
              },
            ],
          },
          {
            prompt: "Ini pesanannya! Selamat menikmati dan semoga harimu produktif ya!",
            translationId: "Penutup ramah dari barista setelah pesanan selesai.",
            options: [],
          },
        ],
      },
      friends: {
        steps: [
          {
            prompt: "Hai! Kenalin aku Raka. Baru pindah ke daerah sini atau memang udah lama tinggal di kota ini?",
            translationId: "Sapaan santai saat berkenalan dengan teman lokal.",
            options: [
              {
                target: "Baru pindah belum lama ini, masih adaptasi.",
                indonesian: "Menjelaskan bahwa baru saja pindah.",
                ack: "Wah selamat datang ya! Di sini kulinernya lengkap banget.",
                ackId: "Teman barumu menyambut dengan hangat.",
              },
              {
                target: "Lagi main aja beberapa minggu ke kota ini.",
                indonesian: "Sedang berkunjung sementara.",
                ack: "Asyik! Udah sempat mampir ke tempat hits mana aja?",
                ackId: "Teman barumu penasaran dengan tempat yang sudah dikunjungi.",
              },
              {
                target: "Udah hampir setahun tinggal di sekitar sini.",
                indonesian: "Sudah hampir setahun tinggal di area tersebut.",
                ack: "Wah senior dong, pasti udah tahu tempat nongkrong paling enak!",
                ackId: "Teman barumu bercanda akrab.",
              },
            ],
          },
          {
            prompt: "Kalau akhir pekan biasanya paling suka ngapain buat santai?",
            translationId: "Bertanya soal hobi atau aktivitas akhir pekan.",
            options: [
              {
                target: "Suka keliling kafe baru sambil baca buku atau kerja santai.",
                indonesian: "Menyebutkan hobi eksplor kafe dan membaca.",
                ack: "Sama banget! Kapan-kapan kita kerja bareng di kafe yuk.",
                ackId: "Menemukan hobi yang sama.",
              },
              {
                target: "Biasanya lari pagi di taman atau olahraga bareng.",
                indonesian: "Olahraga pagi di taman.",
                ack: "Mantap, sehat banget! Minggu pagi di taman rame seru lho.",
                ackId: "Teman barumu mengapresiasi gaya hidup sehat.",
              },
              {
                target: "Lebih sering masak di rumah dan maraton film.",
                indonesian: "Masak dan nonton film di rumah.",
                ack: "Wah santai maksimal, enak banget buat recharge tenaga!",
                ackId: "Obrolan terasa makin akrab.",
              },
            ],
          },
          {
            prompt: "Eh, Sabtu malam nanti kami mau kulineran bareng teman-teman. Mau ikut gabung?",
            translationId: "Ajakan nongkrong bareng akhir pekan.",
            options: [
              {
                target: "Mau banget! Jam berapa dan ketemu di mana?",
                indonesian: "Menerima ajakan dengan antusias.",
                ack: "Sip, kita kumpul jam 7 malam di depan taman kota ya!",
                ackId: "Menyepakati waktu dan lokasi ketemuan.",
              },
              {
                target: "Kedengarannya seru, besok aku kabari pastinya ya.",
                indonesian: "Akan mengonfirmasi besok.",
                ack: "Oke banget, tinggal chat aja kalau udah pasti.",
                ackId: "Respons santai dan fleksibel.",
              },
              {
                target: "Boleh ajak satu teman lagi nggak?",
                indonesian: "Menanyakan boleh mengajak teman tambahan.",
                ack: "Boleh dong! Makin rame makin asyik obrolannya.",
                ackId: "Teman barumu menyambut baik.",
              },
            ],
          },
          {
            prompt: "Seru banget ngobrol sama kamu hari ini! Sampai ketemu Sabtu nanti ya!",
            translationId: "Penutup perbincangan yang hangat.",
            options: [],
          },
        ],
      },
      market: {
        steps: [
          {
            prompt: "Mari kak, mampir dulu! Semuanya baru matang dan masih hangat. Mau coba apa?",
            translationId: "Sapaan penjual jajanan kaki lima.",
            options: [
              {
                target: "Menu yang paling laris di sini apa, pak?",
                indonesian: "Menanyakan menu favorit pembeli.",
                ack: "Sate ayam bumbu kacang sama nasi goreng spesial kami paling dicari!",
                ackId: "Penjual menyebutkan menu andalannya.",
              },
              {
                target: "Pesan satu porsi nasi goreng spesial, ya.",
                indonesian: "Langsung memesan nasi goreng spesial.",
                ack: "Siap! Langsung dimasak pakai telur ceplok dan kerupuk ya.",
                ackId: "Penjual langsung memproses pesanan.",
              },
              {
                target: "Ada pilihan makanan yang nggak terlalu pedas?",
                indonesian: "Mencari opsi yang ramah di perut.",
                ack: "Ada mie tek-tek kuah gurih tanpa cabai, enak banget!",
                ackId: "Penjual menawarkan opsi tidak pedas.",
              },
            ],
          },
          {
            prompt: "Mau level pedas seberapa dan pakai acar nggak?",
            translationId: "Menanyakan preferensi sambal dan pelengkap.",
            options: [
              {
                target: "Pedas sedang aja, pakai acar sekalian ya.",
                indonesian: "Memilih pedas sedang dengan acar.",
                ack: "Siap, takaran bumbu paling pas nih!",
                ackId: "Penjual mencatat selera pesananmu.",
              },
              {
                target: "Nggak usah pedas sama sekali, pak.",
                indonesian: "Memesan tanpa cabai.",
                ack: "Beres, gurih manis aja tanpa cabai.",
                ackId: "Pesanan bebas pedas dikonfirmasi.",
              },
              {
                target: "Boleh sambalnya dipisah aja?",
                indonesian: "Meminta sambal disajikan terpisah.",
                ack: "Boleh banget, saya taruh di plastik kecil terpisah ya.",
                ackId: "Penjual menyanggupi permintaan.",
              },
            ],
          },
          {
            prompt: "Mau sekalian es teh manis atau es jeruk peras segar?",
            translationId: "Menawarkan minuman pendamping.",
            options: [
              {
                target: "Es jeruk peras satu, segar kayaknya!",
                indonesian: "Memesan es jeruk peras.",
                ack: "Ini dia, jeruk asli diperas langsung!",
                ackId: "Minuman segar disiapkan.",
              },
              {
                target: "Makanannya aja cukup, totalnya jadi berapa?",
                indonesian: "Menanyakan total harga.",
                ack: "Semuanya dua puluh lima ribu rupiah aja kak.",
                ackId: "Penjual menyebutkan harga total.",
              },
              {
                target: "Bisa bayar pakai QRIS nggak, pak?",
                indonesian: "Menanyakan metode pembayaran QRIS.",
                ack: "Bisa banget, tinggal scan stiker QRIS di depan gerobak.",
                ackId: "Penjual mengarahkan ke kode QRIS.",
              },
            ],
          },
          {
            prompt: "Ini pesanannya kak, selamat menikmati! Mampir lagi kapan-kapan ya!",
            translationId: "Penutup ramah dari penjual makanan.",
            options: [],
          },
        ],
      },
      transit: {
        steps: [
          {
            prompt: "Permisi kak, lagi lihat peta rute ya? Mau menuju stasiun mana?",
            translationId: "Penumpang lokal menawarkan bantuan di stasiun.",
            options: [
              {
                target: "Jalur peron ini bener ke arah pusat kota nggak ya?",
                indonesian: "Memastikan arah jalur kereta.",
                ack: "Betul banget kak! Kereta berikutnya langsung ke pusat kota.",
                ackId: "Konfirmasi bahwa peron sudah tepat.",
              },
              {
                target: "Kalau mau ke stasiun utama transit di mana?",
                indonesian: "Bertanya stasiun transit.",
                ack: "Naik dari sini lalu transit di stasiun ketiga nanti ya.",
                ackId: "Penumpang menjelaskan titik transit.",
              },
              {
                target: "Kereta berikutnya datang berapa menit lagi ya?",
                indonesian: "Menanyakan jadwal kedatangan kereta.",
                ack: "Lihat di layar itu, sekitar 3 menit lagi masuk peron.",
                ackId: "Memberi tahu estimasi waktu tiba.",
              },
            ],
          },
          {
            prompt: "Sudah punya kartu uang elektronik buat tap masuk gerbang?",
            translationId: "Memastikan kesiapan kartu tiket.",
            options: [
              {
                target: "Sudah punya kartu e-money, saldonya juga cukup.",
                indonesian: "Sudah siap dengan kartu uang elektronik.",
                ack: "Mantap, tinggal tap pas masuk dan keluar aja.",
                ackId: "Praktis dan siap naik kereta.",
              },
              {
                target: "Di mana ya loket beli kartu atau isi saldonya?",
                indonesian: "Bertanya lokasi loket tiket.",
                ack: "Ada di sebelah eskalator dekat pintu masuk utama.",
                ackId: "Menunjukkan arah loket.",
              },
              {
                target: "Bisa pakai tiket QR dari aplikasi HP nggak?",
                indonesian: "Bertanya soal tiket QR digital.",
                ack: "Bisa kak, gerbang khusus QR ada di sisi paling kanan.",
                ackId: "Menjelaskan gerbang pemindai QR.",
              },
            ],
          },
          {
            prompt: "Nanti rencana mau turun di stasiun mana?",
            translationId: "Obrolan ringan sebelum kereta tiba.",
            options: [
              {
                target: "Turun di Stasiun Pusat, cuma tiga halte dari sini.",
                indonesian: "Menyebutkan stasiun tujuan.",
                ack: "Sip, cepat kok paling sekitar sepuluh menit.",
                ackId: "Memberi gambaran durasi perjalanan.",
              },
              {
                target: "Masih harus sambung bus lagi setelah turun.",
                indonesian: "Menjelaskan lanjut naik bus.",
                ack: "Ikuti papan petunjuk halte bus begitu keluar gerbang ya.",
                ackId: "Tips navigasi lanjutan.",
              },
              {
                target: "Makasih banyak ya kak udah bantu jelasin!",
                indonesian: "Mengucapkan terima kasih.",
                ack: "Sama-sama kak, hati-hati di jalan ya!",
                ackId: "Balasan hangat sesama penumpang.",
              },
            ],
          },
          {
            prompt: "Tuh keretanya sudah masuk stasiun! Selamat sampai tujuan ya!",
            translationId: "Penutup ramah saat kereta tiba.",
            options: [],
          },
        ],
      },
    },
  },
  sv: {
    tutorName: "Freja",
    scenarios: {
      cafe: {
        steps: [
          {
            prompt: "Hej! Välkommen hit. Vad får det lov att vara idag?",
            translationId: "Hai! Selamat datang. Mau pesan apa hari ini?",
            options: [
              {
                target: "Kan jag få en iskaffe med havremjölk, tack?",
                indonesian: "Boleh pesan satu es kopi susu oat, makasih?",
                ack: "Självklart! En iskaffe kommer direkt.",
                ackId: "Tentu! Satu es kopi segera datang.",
              },
              {
                target: "En vanlig bryggkaffe, tack.",
                indonesian: "Satu kopi seduh biasa aja, makasih.",
                ack: "Perfekt, nybryggt och gott!",
                ackId: "Sip, baru diseduh dan wangi banget!",
              },
              {
                target: "Har ni grönt te?",
                indonesian: "Ada teh hijau?",
                ack: "Ja visst, ekologiskt grönt te!",
                ackId: "Ada dong, teh hijau organik!",
              },
            ],
          },
          {
            prompt: "Vill du dricka här eller ta med?",
            translationId: "Mau minum di sini atau dibawa pulang?",
            options: [
              {
                target: "Jag sitter gärna här, tack.",
                indonesian: "Aku duduk minum di sini aja, makasih.",
                ack: "Härligt, slå dig ner vid fönstret!",
                ackId: "Asyik, silakan duduk dekat jendela!",
              },
              {
                target: "Att ta med, tack.",
                indonesian: "Dibawa pulang aja, makasih.",
                ack: "Okej, jag fixar en mugg med lock.",
                ackId: "Oke, saya siapkan gelas pakai tutup ya.",
              },
              {
                target: "Här, och ett glas vatten också.",
                indonesian: "Di sini, plus segelas air putih juga.",
                ack: "Absolut, vatten ingår alltid!",
                ackId: "Tentu, air putih selalu gratis!",
              },
            ],
          },
          {
            prompt: "Vi har nybakade kanelbullar! Vill du ha en till fikat?",
            translationId: "Kami ada roti kayu manis hangat! Mau sekalian buat teman ngopi?",
            options: [
              {
                target: "Ja gärna, en kanelbulle tack!",
                indonesian: "Mau banget, satu roti kayu manis makasih!",
                ack: "Bra val, svensk fika när den är som bäst!",
                ackId: "Pilihan mantap, fika ala Swedia paling nikmat!",
              },
              {
                target: "Bara kaffet idag, tack.",
                indonesian: "Hari ini kopinya saja, makasih.",
                ack: "Inga problem alls!",
                ackId: "Nggak masalah sama sekali!",
              },
              {
                target: "Har ni kardemummabulle istället?",
                indonesian: "Ada roti kapulaga aja?",
                ack: "Ja, de är fortfarande varma!",
                ackId: "Ada, masih hangat banget!",
              },
            ],
          },
          {
            prompt: "Varsågod! Hoppas det smakar och ha en fin dag!",
            translationId: "Ini silakan! Semoga enak dan semoga harimu indah!",
            options: [],
          },
        ],
      },
      friends: {
        steps: [
          {
            prompt: "Hej! Kul att träffas. Bor du här i området?",
            translationId: "Hai! Senang ketemu kamu. Tinggal di daerah sini?",
            options: [
              {
                target: "Ja, jag flyttade hit nyligen.",
                indonesian: "Iya, aku baru pindah ke sini belum lama.",
                ack: "Välkommen! Hur trivs du hittills?",
                ackId: "Selamat datang! Gimana rasanya sejauh ini?",
              },
              {
                target: "Jag är bara här på semester några veckor.",
                indonesian: "Aku cuma liburan beberapa minggu aja.",
                ack: "Vad kul! Vad gillar du bäst med staden?",
                ackId: "Seru! Paling suka apa dari kota ini?",
              },
              {
                target: "Jag har bott här i nästan ett år.",
                indonesian: "Sudah tinggal di sini hampir satu tahun.",
                ack: "Åh, då känner du till alla bra ställen!",
                ackId: "Wah, berarti udah tahu semua tempat keren!",
              },
            ],
          },
          {
            prompt: "Vad brukar du göra på helgerna?",
            translationId: "Akhir pekan biasanya ngapain?",
            options: [
              {
                target: "Jag gillar att fika på mysiga kaféer.",
                indonesian: "Aku suka ngopi santai di kafe nyaman.",
                ack: "Jag älskar också att fika på helgen!",
                ackId: "Aku juga suka banget ngopi santai pas akhir pekan!",
              },
              {
                target: "Jag promenerar i parken eller vid vattnet.",
                indonesian: "Aku jalan santai di taman atau pinggir danau.",
                ack: "Så skönt när solen skiner!",
                ackId: "Enak banget apalagi pas matahari cerah!",
              },
              {
                target: "Jag lagar mat hemma och ser på film.",
                indonesian: "Masak di rumah terus nonton film.",
                ack: "Alltid lika mysigt!",
                ackId: "Selalu nyaman banget!",
              },
            ],
          },
          {
            prompt: "Några kompisar ska äta middag på lördag. Vill du hänga med?",
            translationId: "Beberapa teman mau makan malam hari Sabtu. Mau ikut gabung?",
            options: [
              {
                target: "Gärna! Vilken tid ses ni?",
                indonesian: "Mau dong! Jam berapa ketemuannya?",
                ack: "Klockan sju på torget!",
                ackId: "Jam tujuh malam di alun-alun ya!",
              },
              {
                target: "Låter toppen, jag hör av mig imorgon.",
                indonesian: "Kedengarannya seru, besok aku kabari ya.",
                ack: "Toppen, skicka ett sms bara!",
                ackId: "Sip, kirim pesan aja nanti!",
              },
              {
                target: "Får jag ta med en vän?",
                indonesian: "Boleh ajak satu teman juga?",
                ack: "Självklart, ju fler desto roligare!",
                ackId: "Tentu boleh, makin rame makin seru!",
              },
            ],
          },
          {
            prompt: "Jättekul att prata med dig! Vi ses snart!",
            translationId: "Seru banget ngobrol sama kamu! Sampai ketemu lagi!",
            options: [],
          },
        ],
      },
      market: {
        steps: [
          {
            prompt: "Hej! Allt är nylagat idag. Vad är du sugen på?",
            translationId: "Hai! Semuanya baru matang hari ini. Lagi pengen makan apa?",
            options: [
              {
                target: "Vad är populärast här?",
                indonesian: "Menu paling populer di sini apa?",
                ack: "Våra frasiga våfflor och grillade korvar!",
                ackId: "Wafel renyah dan sosis panggang kami paling laris!",
              },
              {
                target: "En portion köttbullar med potatismos, tack.",
                indonesian: "Satu porsi bakso Swedia pakai kentang tumbuk, makasih.",
                ack: "Självklart, med lingonsylt till!",
                ackId: "Siap, pakai saus beri merah khasnya!",
              },
              {
                target: "Har ni något vegetariskt?",
                indonesian: "Ada menu vegetarian?",
                ack: "Ja, goda grönsaksbiffar!",
                ackId: "Ada, perkedel sayur yang gurih!",
              },
            ],
          },
          {
            prompt: "Vill du ha lite rostad lök eller extra sås?",
            translationId: "Mau tambah bawang goreng atau saus tambahan?",
            options: [
              {
                target: "Ja tack, lite rostad lök!",
                indonesian: "Iya makasih, pakai bawang goreng sedikit!",
                ack: "Det gör allt extra krispigt!",
                ackId: "Langsung bikin tambah renyah!",
              },
              {
                target: "Utan något extra, tack.",
                indonesian: "Nggak usah tambahan, makasih.",
                ack: "Absolut, enkelt och gott.",
                ackId: "Siap, simpel dan enak.",
              },
              {
                target: "Kan jag få servetter?",
                indonesian: "Boleh minta tisu?",
                ack: "Varsågod, här är några!",
                ackId: "Ini silakan!",
              },
            ],
          },
          {
            prompt: "Vill du ha en kall äppelmust till maten?",
            translationId: "Mau sekalian pesan jus apel dingin?",
            options: [
              {
                target: "Ja, en kall äppelmust tack!",
                indonesian: "Iya, satu jus apel dingin makasih!",
                ack: "Varsågod, iskall och frisk!",
                ackId: "Ini dia, dingin segar banget!",
              },
              {
                target: "Nej tack, vad blir det totalt?",
                indonesian: "Nggak usah makasih, totalnya berapa?",
                ack: "Det blir åttio kronor.",
                ackId: "Totalnya delapan puluh krona ya.",
              },
              {
                target: "Kan jag betala med kort?",
                indonesian: "Bisa bayar pakai kartu?",
                ack: "Ja visst, blippa bara här!",
                ackId: "Bisa, tinggal tap di sini aja!",
              },
            ],
          },
          {
            prompt: "Smaklig måltid och trevlig helg!",
            translationId: "Selamat makan dan selamat menikmati hari!",
            options: [],
          },
        ],
      },
      transit: {
        steps: [
          {
            prompt: "Hej! Behöver du hjälp att hitta rätt tåg?",
            translationId: "Hai! Butuh bantuan cari kereta yang tepat?",
            options: [
              {
                target: "Går det här spåret mot centrum?",
                indonesian: "Jalur ini arahnya ke pusat kota?",
                ack: "Ja precis! Nästa tåg går om två minuter.",
                ackId: "Betul sekali! Kereta berikutnya datang dua menit lagi.",
              },
              {
                target: "Vilken linje tar jag till museet?",
                indonesian: "Naik jalur mana kalau mau ke museum?",
                ack: "Ta röda linjen från spår 3.",
                ackId: "Naik jalur merah dari peron 3.",
              },
              {
                target: "Hur ofta går tunnelbanan?",
                indonesian: "Kereta bawah tanahnya lewat tiap berapa lama?",
                ack: "Var femte minut ungefär.",
                ackId: "Sekitar lima menit sekali.",
              },
            ],
          },
          {
            prompt: "Har du redan en biljett?",
            translationId: "Sudah punya tiketnya?",
            options: [
              {
                target: "Ja, jag har biljetten i mobilen.",
                indonesian: "Sudah, tiketnya ada di HP.",
                ack: "Perfekt, skanna bara QR-koden vid spärren!",
                ackId: "Mantap, tinggal scan kode QR di gerbang masuk!",
              },
              {
                target: "Var kan man köpa biljett?",
                indonesian: "Di mana bisa beli tiketnya?",
                ack: "I automaten precis bredvid entrén.",
                ackId: "Di mesin otomatis persis sebelah pintu masuk.",
              },
              {
                target: "Funkar vanligt bankkort vid spärren?",
                indonesian: "Kartu bank biasa bisa dipakai tap di gerbang?",
                ack: "Ja, det fungerar superenkelt!",
                ackId: "Bisa, gampang banget pakainya!",
              },
            ],
          },
          {
            prompt: "Vilken station ska du kliva av på?",
            translationId: "Kamu mau turun di stasiun mana?",
            options: [
              {
                target: "På T-Centralen.",
                indonesian: "Di T-Centralen.",
                ack: "Det är bara tre stationer bort.",
                ackId: "Cuma tiga stasiun lagi kok.",
              },
              {
                target: "Jag måste byta tåg snart.",
                indonesian: "Aku harus pindah kereta sebentar lagi.",
                ack: "Följ de blå skyltarna på perrongen.",
                ackId: "Ikuti aja papan tanda biru di peron nanti.",
              },
              {
                target: "Tusen tack för hjälpen!",
                indonesian: "Terima kasih banyak atas bantuannya!",
                ack: "Ingen orsak, trevlig resa!",
                ackId: "Sama-sama, selamat jalan!",
              },
            ],
          },
          {
            prompt: "Där kommer tåget! Ha en skön resa!",
            translationId: "Tuh keretanya datang! Selamat menikmati perjalanan!",
            options: [],
          },
        ],
      },
    },
  },
  no: {
    tutorName: "Ingrid",
    scenarios: {
      cafe: {
        steps: [
          {
            prompt: "Hei! Velkommen til oss. Hva kan jeg lage til deg i dag?",
            translationId: "Hai! Selamat datang. Mau dibuatkan apa hari ini?",
            options: [
              {
                target: "En iskaffe med havremelk, takk.",
                indonesian: "Satu es kopi susu oat, makasih.",
                ack: "Selvfølgelig! Lager den med en gang.",
                ackId: "Tentu! Langsung saya buatkan ya.",
              },
              {
                target: "Bare en svart filterkaffe, takk.",
                indonesian: "Kopi hitam biasa aja, makasih.",
                ack: "Flott valg, den er helt nytraktet!",
                ackId: "Pilihan mantap, baru saja diseduh!",
              },
              {
                target: "Har dere varm te med sitron?",
                indonesian: "Ada teh hangat pakai lemon?",
                ack: "Ja da, med fersk sitron og honning!",
                ackId: "Ada dong, pakai lemon segar dan madu!",
              },
            ],
          },
          {
            prompt: "Skal du nyte den her eller ta den med?",
            translationId: "Mau diminum di sini atau dibawa pulang?",
            options: [
              {
                target: "Her i kafeen, takk.",
                indonesian: "Di sini aja di kafe, makasih.",
                ack: "Koselig! Det er ledig bord ved vinduet.",
                ackId: "Asyik! Ada meja kosong dekat jendela.",
              },
              {
                target: "Jeg tar den med, takk.",
                indonesian: "Saya bawa pulang aja, makasih.",
                ack: "Den er grei, setter på lokk med en gang.",
                ackId: "Sip, langsung saya pasang tutup gelasnya.",
              },
              {
                target: "Her, og et glass vann også.",
                indonesian: "Di sini, plus segelas air putih juga.",
                ack: "Klart det, vannet kommer med!",
                ackId: "Tentu, airnya sekalian ya!",
              },
            ],
          },
          {
            prompt: "Vi har ferske skillingsboller! Har du lyst på en?",
            translationId: "Kami ada roti kayu manis hangat! Mau sekalian satu?",
            options: [
              {
                target: "Ja takk, det ser kjempegodt ut!",
                indonesian: "Mau dong, kelihatannya enak banget!",
                ack: "Du kommer til å elske den!",
                ackId: "Kamu pasti suka banget!",
              },
              {
                target: "Bare kaffe i dag, ellers takk.",
                indonesian: "Hari ini kopinya aja, makasih.",
                ack: "Helt i orden, neste gang kanskje!",
                ackId: "Nggak masalah, mungkin lain kali ya!",
              },
              {
                target: "Har dere noe med sjokolade?",
                indonesian: "Ada yang rasa cokelat?",
                ack: "Ja, vi har deilige brownies!",
                ackId: "Ada, brownies cokelat yang lembut!",
              },
            ],
          },
          {
            prompt: "Vær så god! Kos deg masse i dag!",
            translationId: "Ini silakan! Selamat menikmati harimu!",
            options: [],
          },
        ],
      },
      friends: {
        steps: [
          {
            prompt: "Hei! Hyggelig å møte deg. Bor du her i nabolaget?",
            translationId: "Hai! Senang ketemu kamu. Tinggal di sekitar sini?",
            options: [
              {
                target: "Jeg flyttet hit for ikke så lenge siden.",
                indonesian: "Aku baru pindah ke sini belum lama ini.",
                ack: "Velkommen hit! Hvordan liker du byen?",
                ackId: "Selamat datang! Suka sama kota ini?",
              },
              {
                target: "Jeg er bare på ferie i noen uker.",
                indonesian: "Aku cuma lagi liburan beberapa minggu.",
                ack: "Så gøy! Hva har du sett så langt?",
                ackId: "Seru! Udah lihat tempat mana aja sejauh ini?",
              },
              {
                target: "Jeg har bodd her i snart et år.",
                indonesian: "Aku udah tinggal di sini hampir setahun.",
                ack: "Så bra, da kjenner du nok mange fine steder!",
                ackId: "Mantap, berarti udah tahu banyak tempat bagus dong!",
              },
            ],
          },
          {
            prompt: "Hva liker du å gjøre i helgene?",
            translationId: "Pas akhir pekan suka ngapain?",
            options: [
              {
                target: "Jeg liker å gå tur i skogen eller parken.",
                indonesian: "Aku suka jalan santai di taman atau alam terbuka.",
                ack: "Typisk norsk helg! Det er så friskt ute.",
                ackId: "Khas akhir pekan di Norwegia banget! Udaranya segar.",
              },
              {
                target: "Å sitte på kafé med en god bok.",
                indonesian: "Nongkrong di kafe sambil baca buku.",
                ack: "Kjempekoselig på regnværsdager!",
                ackId: "Nyaman banget apalagi pas hari mendung!",
              },
              {
                target: "Lage middag og se en film hjemme.",
                indonesian: "Masak makan malam terus nonton film di rumah.",
                ack: "Alltid deilig å slappe av hjemme.",
                ackId: "Selalu enak buat santai di rumah.",
              },
            ],
          },
          {
            prompt: "Vi skal spise ute på lørdag med noen venner. Blir du med?",
            translationId: "Sabtu ini kami mau makan bareng teman-teman. Mau ikut?",
            options: [
              {
                target: "Ja gjerne! Når og hvor møtes vi?",
                indonesian: "Mau banget! Jam berapa dan ketemu di mana?",
                ack: "Klokken sju ved hovedtorget!",
                ackId: "Jam tujuh malam di alun-alun utama ya!",
              },
              {
                target: "Høres gøy ut, jeg sender deg en melding i morgen.",
                indonesian: "Kedengarannya seru, besok aku chat ya.",
                ack: "Supert, bare gi meg beskjed!",
                ackId: "Sip, kabari aja nanti!",
              },
              {
                target: "Kan jeg ta med en venn?",
                indonesian: "Boleh ajak satu teman juga?",
                ack: "Selvsagt, bare hyggelig!",
                ackId: "Tentu boleh, makin seru!",
              },
            ],
          },
          {
            prompt: "Veldig hyggelig å prate med deg! Vi sees snart!",
            translationId: "Senang banget ngobrol sama kamu! Sampai ketemu lagi!",
            options: [],
          },
        ],
      },
      market: {
        steps: [
          {
            prompt: "Hei! Alt er ferskt i dag. Hva frister mest?",
            translationId: "Hai! Semuanya masih segar hari ini. Paling kepengen makan apa?",
            options: [
              {
                target: "Hva anbefaler du i dag?",
                indonesian: "Hari ini rekomendasinya apa?",
                ack: "Våre ferske vafler med brunost er kjempepopulære!",
                ackId: "Wafel hangat pakai keju cokelat khas kami populer banget!",
              },
              {
                target: "En porsjon fiskekaker, takk.",
                indonesian: "Satu porsi perkedel ikan hangat, makasih.",
                ack: "Kjempegodt valg, helt nystekte!",
                ackId: "Pilihan enak banget, baru selesai digoreng!",
              },
              {
                target: "Har dere noe vegetarisk?",
                indonesian: "Ada menu vegetarian?",
                ack: "Ja, varm grønnsakssuppe med brød!",
                ackId: "Ada, sup sayuran hangat dengan roti!",
              },
            ],
          },
          {
            prompt: "Vil du ha syltetøy eller rømme på?",
            translationId: "Mau ditambah selai beri atau krim?",
            options: [
              {
                target: "Litt jordbærsyltetøy, takk.",
                indonesian: "Sedikit selai stroberi, makasih.",
                ack: "Perfekt kombinasjon!",
                ackId: "Kombinasi sempurna!",
              },
              {
                target: "Bare naturell, takk.",
                indonesian: "Polosan aja, makasih.",
                ack: "Den er grei!",
                ackId: "Siap!",
              },
              {
                target: "Kan jeg få litt ekstra servietter?",
                indonesian: "Boleh minta tisu tambahan?",
                ack: "Vær så god!",
                ackId: "Ini silakan!",
              },
            ],
          },
          {
            prompt: "Vil du ha en kald eplejuice til?",
            translationId: "Mau sekalian jus apel dingin?",
            options: [
              {
                target: "Ja, det tar jeg gjerne!",
                indonesian: "Iya, mau banget!",
                ack: "Her er den, god og kald!",
                ackId: "Ini dia, dingin segar!",
              },
              {
                target: "Nei takk, hvor mye blir det?",
                indonesian: "Nggak usah makasih, totalnya berapa?",
                ack: "Det blir nitti kroner.",
                ackId: "Totalnya sembilan puluh krone ya.",
              },
              {
                target: "Kan jeg betale med kort?",
                indonesian: "Bisa bayar pakai kartu?",
                ack: "Ja, bare tæpp kortet her!",
                ackId: "Bisa, tinggal tap kartunya di sini!",
              },
            ],
          },
          {
            prompt: "Vel bekomme og ha en fin dag videre!",
            translationId: "Selamat makan dan semoga harimu menyenangkan!",
            options: [],
          },
        ],
      },
      transit: {
        steps: [
          {
            prompt: "Hei! Trenger du hjelp med å finne riktig tog?",
            translationId: "Hai! Butuh bantuan cari kereta yang tepat?",
            options: [
              {
                target: "Går dette sporet til sentrum?",
                indonesian: "Jalur ini menuju ke pusat kota?",
                ack: "Ja, helt riktig! Toget kommer om to minutter.",
                ackId: "Iya betul! Keretanya datang dua menit lagi.",
              },
              {
                target: "Hvilken bane går til operaen?",
                indonesian: "Jalur mana yang ke gedung opera?",
                ack: "Ta T-banen til Jernbanetorget, to stopp herfra.",
                ackId: "Naik metro ke Jernbanetorget, dua halte dari sini.",
              },
              {
                target: "Hvor ofte går toget?",
                indonesian: "Keretanya lewat tiap berapa menit?",
                ack: "Hvert femte minutt nå på dagen.",
                ackId: "Setiap lima menit di jam segini.",
              },
            ],
          },
          {
            prompt: "Har du kjøpt billett ennå?",
            translationId: "Sudah beli tiketnya belum?",
            options: [
              {
                target: "Ja, jeg har billett i appen.",
                indonesian: "Sudah, ada tiket di aplikasi HP.",
                ack: "Kjempeenkelt, da er det bare å gå rett om bord!",
                ackId: "Praktis banget, tinggal langsung naik aja!",
              },
              {
                target: "Hvor er billettautomaten?",
                indonesian: "Di mana mesin tiketnya?",
                ack: "Rett bortenfor kiosken.",
                ackId: "Persis di sebelah kios itu.",
              },
              {
                target: "Gjelder billetten på buss også?",
                indonesian: "Tiketnya berlaku juga untuk bus?",
                ack: "Ja, i én hel time over hele byen!",
                ackId: "Berlaku, selama satu jam penuh di seluruh kota!",
              },
            ],
          },
          {
            prompt: "Hvor skal du gå av?",
            translationId: "Kamu mau turun di stasiun mana?",
            options: [
              {
                target: "På Nationaltheatret.",
                indonesian: "Di Nationaltheatret.",
                ack: "Det er bare ett stopp etter sentrum.",
                ackId: "Cuma satu halte setelah pusat kota.",
              },
              {
                target: "Jeg må bytte til trikk der.",
                indonesian: "Aku harus pindah naik trem di situ.",
                ack: "Følg skiltene opp trappen til høyre.",
                ackId: "Ikuti papan tanda naik tangga ke sebelah kanan.",
              },
              {
                target: "Tusen takk for hjelpen!",
                indonesian: "Terima kasih banyak atas bantuannya!",
                ack: "Bare hyggelig, god tur!",
                ackId: "Sama-sama, selamat jalan!",
              },
            ],
          },
          {
            prompt: "Der kommer toget! God reise!",
            translationId: "Tuh keretanya datang! Selamat jalan!",
            options: [],
          },
        ],
      },
    },
  },
  da: {
    tutorName: "Mikkel",
    scenarios: {
      cafe: {
        steps: [
          {
            prompt: "Hej! Velkommen til caféen. Hvad må jeg lave til dig i dag?",
            translationId: "Hai! Selamat datang di kafe. Mau dibuatkan apa hari ini?",
            options: [
              {
                target: "Må jeg få en iskaffe, tak?",
                indonesian: "Boleh pesan satu es kopi, makasih?",
                ack: "Selvfølgelig! Den laver jeg med det samme.",
                ackId: "Tentu! Langsung saya buatkan ya.",
              },
              {
                target: "En cappuccino med havremælk, tak.",
                indonesian: "Satu cappuccino pakai susu oat, makasih.",
                ack: "Klart! Med dejligt blødt skum.",
                ackId: "Siap! Pakai busa susu yang lembut banget.",
              },
              {
                target: "Har I urtete?",
                indonesian: "Ada teh herbal?",
                ack: "Ja, vi har en lækker kamillete og myntete.",
                ackId: "Ada, kami punya teh kamomil dan mint yang wangi.",
              },
            ],
          },
          {
            prompt: "Er det til at nyde her eller tage med?",
            translationId: "Mau diminum di sini atau dibawa pulang?",
            options: [
              {
                target: "Her i caféen, tak.",
                indonesian: "Di sini aja, makasih.",
                ack: "Dejligt! Sæt dig endelig ned.",
                ackId: "Asyik! Silakan pilih tempat duduk.",
              },
              {
                target: "Til at tage med, tak.",
                indonesian: "Dibawa pulang aja, makasih.",
                ack: "Helt fint, så får du den i en to-go kop.",
                ackId: "Sip, saya taruh di gelas bawa pulang ya.",
              },
              {
                target: "Her, og et glas vand også.",
                indonesian: "Di sini, sama segelas air putih juga.",
                ack: "Selvfølgelig, det kommer med!",
                ackId: "Tentu, sekalian saya bawakan!",
              },
            ],
          },
          {
            prompt: "Vi har friskbagte kanelsnegle! Skal du have en med?",
            translationId: "Kami ada roti kayu manis hangat! Mau tambah satu?",
            options: [
              {
                target: "Ja tak, den ser super lækker ud!",
                indonesian: "Mau dong, kelihatannya enak banget!",
                ack: "Den er stadig lun fra ovnen!",
                ackId: "Masih hangat baru keluar dari oven lho!",
              },
              {
                target: "Kun kaffen i dag, tak.",
                indonesian: "Hari ini kopinya aja, makasih.",
                ack: "Helt i orden, måske næste gang!",
                ackId: "Nggak masalah, mungkin lain kali ya!",
              },
              {
                target: "Har I også en croissant?",
                indonesian: "Ada croissant juga?",
                ack: "Ja, sprøde og lækre!",
                ackId: "Ada, renyah dan enak banget!",
              },
            ],
          },
          {
            prompt: "Værsgo! Rigtig god dag!",
            translationId: "Ini silakan! Semoga harimu menyenangkan!",
            options: [],
          },
        ],
      },
      friends: {
        steps: [
          {
            prompt: "Hej! Dejligt at møde dig. Bor du her i byen?",
            translationId: "Hai! Senang ketemu kamu. Tinggal di kota ini?",
            options: [
              {
                target: "Ja, jeg er lige flyttet hertil.",
                indonesian: "Iya, aku baru aja pindah ke sini.",
                ack: "Velkommen! Du kommer til at elske stemningen her.",
                ackId: "Selamat datang! Kamu pasti suka suasananya.",
              },
              {
                target: "Jeg er kun på besøg i et par uger.",
                indonesian: "Aku cuma berkunjung beberapa minggu aja.",
                ack: "Fedt! Har du prøvet at cykle rundt i byen?",
                ackId: "Keren! Udah coba sepedaan keliling kota belum?",
              },
              {
                target: "Jeg har boet her i næsten et år.",
                indonesian: "Sudah tinggal di sini hampir setahun.",
                ack: "Super, så kender du jo allerede alle de gode steder!",
                ackId: "Mantap, berarti udah tahu banyak tempat seru!",
              },
            ],
          },
          {
            prompt: "Hvad laver du typisk i weekenden?",
            translationId: "Pas akhir pekan biasanya ngapain?",
            options: [
              {
                target: "Jeg kan godt lide at hygge på en café.",
                indonesian: "Aku suka santai sambil ngopi di kafe.",
                ack: "Rigtig dansk hygge! Det elsker jeg også.",
                ackId: "Santai ala Denmark banget! Aku juga suka.",
              },
              {
                target: "Jeg cykler en tur langs havnen.",
                indonesian: "Aku sepedaan santai di pinggir pelabuhan.",
                ack: "Så skønt når solen skinner!",
                ackId: "Enak banget apalagi pas cuaca cerah!",
              },
              {
                target: "Laver mad og ser en god film derhjemme.",
                indonesian: "Masak terus nonton film bagus di rumah.",
                ack: "Perfekt måde at lade op på.",
                ackId: "Cara pas buat isi ulang tenaga.",
              },
            ],
          },
          {
            prompt: "Vi er nogle stykker, der spiser sammen på lørdag. Vil du med?",
            translationId: "Hari Sabtu kami mau makan bareng beberapa teman. Mau ikut?",
            options: [
              {
                target: "Ja da! Hvornår mødes I?",
                indonesian: "Mau dong! Jam berapa ketemuannya?",
                ack: "Klokken syv ved hovedtorvet!",
                ackId: "Jam tujuh malam di alun-alun utama!",
              },
              {
                target: "Lyder hyggeligt, jeg skriver i morgen.",
                indonesian: "Kedengarannya seru, besok aku kabari ya.",
                ack: "Super, bare send en besked!",
                ackId: "Sip, kirim pesan aja nanti!",
              },
              {
                target: "Må jeg tage en ven med?",
                indonesian: "Boleh ajak satu teman juga?",
                ack: "Ja selvfølgelig, bare kom!",
                ackId: "Tentu boleh, ajak aja!",
              },
            ],
          },
          {
            prompt: "Dejligt at snakke med dig! Vi ses snart!",
            translationId: "Asyik ngobrol sama kamu! Sampai ketemu lagi!",
            options: [],
          },
        ],
      },
      market: {
        steps: [
          {
            prompt: "Hej! Alt er frisklavet i dag. Hvad har du lyst til?",
            translationId: "Hai! Semuanya baru dibuat hari ini. Mau makan apa?",
            options: [
              {
                target: "Hvad er jeres mest populære ret?",
                indonesian: "Menu paling populer di sini apa?",
                ack: "Vores klassiske smørrebrød og sprøde fiskefilet!",
                ackId: "Roti lapis khas dan fillet ikan renyah kami!",
              },
              {
                target: "En gang pommes frites med remoulade, tak.",
                indonesian: "Satu porsi kentang goreng pakai saus remoulade, makasih.",
                ack: "Kommer straks, dejlig sprøde!",
                ackId: "Segera siap, renyah banget!",
              },
              {
                target: "Har I noget vegetarisk?",
                indonesian: "Ada menu vegetarian?",
                ack: "Ja, lækre falafel-ruller med frisk salat!",
                ackId: "Ada, wrap falafel hangat dengan salad segar!",
              },
            ],
          },
          {
            prompt: "Vil du have ristede løg eller ekstra dressing på?",
            translationId: "Mau tambah bawang goreng atau saus tambahan?",
            options: [
              {
                target: "Ja tak, lidt ristede løg!",
                indonesian: "Iya makasih, pakai bawang goreng sedikit!",
                ack: "Sådan skal det være!",
                ackId: "Begitu baru mantap!",
              },
              {
                target: "Bare almindelig, tak.",
                indonesian: "Biasa aja, makasih.",
                ack: "Helt fint!",
                ackId: "Sip!",
              },
              {
                target: "Må jeg få et par servietter?",
                indonesian: "Boleh minta beberapa tisu?",
                ack: "Værsgo!",
                ackId: "Ini silakan!",
              },
            ],
          },
          {
            prompt: "Skal du have en kold hyldeblomstsaft med?",
            translationId: "Mau sekalian minuman bunga elder dingin?",
            options: [
              {
                target: "Ja tak, det lyder forfriskende!",
                indonesian: "Mau dong, kedengarannya segar banget!",
                ack: "Her er den, iskold!",
                ackId: "Ini dia, dingin segar!",
              },
              {
                target: "Nej tak, hvad koster det i alt?",
                indonesian: "Nggak usah makasih, totalnya berapa?",
                ack: "Det bliver tres kroner.",
                ackId: "Totalnya enam puluh krone ya.",
              },
              {
                target: "Kan man betale med kort?",
                indonesian: "Bisa bayar pakai kartu?",
                ack: "Ja da, bare scan kortet her!",
                ackId: "Bisa, tinggal tap di sini!",
              },
            ],
          },
          {
            prompt: "Velbekomme og hav en dejlig dag!",
            translationId: "Selamat makan dan semoga harimu indah!",
            options: [],
          },
        ],
      },
      transit: {
        steps: [
          {
            prompt: "Hej! Skal jeg hjælpe dig med at finde det rigtige tog?",
            translationId: "Hai! Perlu kubantu cari kereta yang tepat?",
            options: [
              {
                target: "Kører denne perron mod centrum?",
                indonesian: "Peron ini menuju ke pusat kota?",
                ack: "Ja, lige præcis! Toget kommer om to minutter.",
                ackId: "Betul sekali! Keretanya datang dua menit lagi.",
              },
              {
                target: "Hvilken linje går til Nyhavn?",
                indonesian: "Jalur mana yang ke Nyhavn?",
                ack: "Tag metroen til Kongens Nytorv.",
                ackId: "Naik metro ke Kongens Nytorv.",
              },
              {
                target: "Hvor tit kører metroen?",
                indonesian: "Metronya jalan tiap berapa menit?",
                ack: "Hvert tredje eller fjerde minut!",
                ackId: "Tiap tiga sampai empat menit sekali!",
              },
            ],
          },
          {
            prompt: "Har du allerede en billet eller Rejsekort?",
            translationId: "Sudah punya tiket atau kartu Rejsekort?",
            options: [
              {
                target: "Ja, jeg har billet på mobilen.",
                indonesian: "Sudah, punya tiket di HP.",
                ack: "Super nemt, så kan du bare gå ind!",
                ackId: "Praktis banget, tinggal masuk aja!",
              },
              {
                target: "Hvor køber man billet?",
                indonesian: "Di mana beli tiketnya?",
                ack: "Ved billetautomaten lige ved trappen.",
                ackId: "Di mesin tiket tepat di sebelah tangga.",
              },
              {
                target: "Skal jeg tjekke ud igen?",
                indonesian: "Nanti harus tap keluar lagi nggak?",
                ack: "Ja, hvis du bruger Rejsekort!",
                ackId: "Iya, kalau pakai kartu Rejsekort harus tap keluar!",
              },
            ],
          },
          {
            prompt: "Hvor skal du stå af?",
            translationId: "Kamu mau turun di mana?",
            options: [
              {
                target: "Ved Hovedbanegården.",
                indonesian: "Di Stasiun Utama.",
                ack: "Det er kun to stop herfra.",
                ackId: "Cuma dua halte lagi dari sini.",
              },
              {
                target: "Jeg skal skifte til S-toget.",
                indonesian: "Aku harus pindah ke kereta S-tog.",
                ack: "Følg bare de røde skilte på perronen.",
                ackId: "Ikuti aja papan tanda merah di peron.",
              },
              {
                target: "Mange tak for hjælpen!",
                indonesian: "Terima kasih banyak atas bantuannya!",
                ack: "Det var så lidt, god tur!",
                ackId: "Sama-sama, selamat jalan!",
              },
            ],
          },
          {
            prompt: "Der kommer toget! Rigtig god rejse!",
            translationId: "Tuh keretanya datang! Selamat menikmati perjalanan!",
            options: [],
          },
        ],
      },
    },
  },
  fi: {
    tutorName: "Aino",
    scenarios: {
      cafe: {
        steps: [
          {
            prompt: "Moi! Tervetuloa kahvilaan. Mitä saisi olla tänään?",
            translationId: "Hai! Selamat datang di kafe. Mau pesan apa hari ini?",
            options: [
              {
                target: "Saisinko jääkahvin kauramaidolla, kiitos?",
                indonesian: "Boleh pesan satu es kopi susu oat, makasih?",
                ack: "Totta kai! Teen sen heti valmiiksi.",
                ackId: "Tentu! Langsung saya buatkan ya.",
              },
              {
                target: "Tavallinen suodatinkahvi, kiitos.",
                indonesian: "Satu kopi hitam biasa, makasih.",
                ack: "Selvä, meillä on juuri keitettyä kahvia!",
                ackId: "Siap, kopinya baru saja diseduh!",
              },
              {
                target: "Onko teillä vihreää teetä?",
                indonesian: "Apakah ada teh hijau?",
                ack: "Kyllä, tuoretta vihreää teetä löytyy!",
                ackId: "Ada, teh hijau segar tersedia!",
              },
            ],
          },
          {
            prompt: "Juotko täällä vai otatko mukaan?",
            translationId: "Mau diminum di sini atau dibawa pulang?",
            options: [
              {
                target: "Juon täällä, kiitos.",
                indonesian: "Minum di sini, makasih.",
                ack: "Kiva! Ikkunan vieressä on vapaa pöytä.",
                ackId: "Asyik! Dekat jendela ada meja kosong.",
              },
              {
                target: "Otan mukaan, kiitos.",
                indonesian: "Dibawa pulang aja, makasih.",
                ack: "Selvä, laitan kannen päälle!",
                ackId: "Oke, saya tutup gelasnya rapat ya!",
              },
              {
                target: "Täällä, ja lasillisen vettä myös.",
                indonesian: "Di sini, plus segelas air putih juga.",
                ack: "Totta kai, vesi kuuluu aina hintaan!",
                ackId: "Tentu, air putih gratis kok!",
              },
            ],
          },
          {
            prompt: "Meillä on tuoreita korvapuusteja! Maistuisiko yksi?",
            translationId: "Kami ada roti kayu manis hangat! Mau coba satu?",
            options: [
              {
                target: "Joo kiitos, se näyttää herkulliselta!",
                indonesian: "Mau makasih, kelihatannya enak banget!",
                ack: "Ihana valinta, se on vielä lämmin!",
                ackId: "Pilihan mantap, masih hangat banget lho!",
              },
              {
                target: "Tänään vain kahvi, kiitos.",
                indonesian: "Hari ini kopinya saja, makasih.",
                ack: "Sopii hyvin, ehkä ensi kerralla!",
                ackId: "Oke banget, mungkin lain kali ya!",
              },
              {
                target: "Onko teillä mustikkapiirakkaa?",
                indonesian: "Ada pai blueberry?",
                ack: "Kyllä on, itse leivottua!",
                ackId: "Ada dong, buatan rumahan sendiri!",
              },
            ],
          },
          {
            prompt: "Ole hyvä! Mukavaa päivää sinulle!",
            translationId: "Ini silakan! Semoga harimu menyenangkan!",
            options: [],
          },
        ],
      },
      friends: {
        steps: [
          {
            prompt: "Moi! Hauska tutustua. Asutko täällä päin?",
            translationId: "Hai! Senang kenalan. Tinggal di daerah sini?",
            options: [
              {
                target: "Muutin tänne vasta hiljattain.",
                indonesian: "Aku baru aja pindah ke sini.",
                ack: "Tervetuloa! Tämä kaupunginosa on todella viihtyisä.",
                ackId: "Selamat datang! Daerah ini nyaman banget lho.",
              },
              {
                target: "Olen täällä vain lomalla pari viikkoa.",
                indonesian: "Aku cuma liburan beberapa minggu aja.",
                ack: "Mahtavaa! Mistä olet pitänyt eniten?",
                ackId: "Keren! Apa yang paling kamu suka di sini?",
              },
              {
                target: "Olen asunut täällä melkein vuoden.",
                indonesian: "Aku udah tinggal di sini hampir setahun.",
                ack: "Hienoa, sitten tunnet jo parhaat kahvilat!",
                ackId: "Mantap, berarti udah tahu kafe-kafe terbaik!",
              },
            ],
          },
          {
            prompt: "Mitä tykkäät tehdä viikonloppuisin?",
            translationId: "Akhir pekan suka ngapain?",
            options: [
              {
                target: "Käyn mielelläni kahvilassa ja luen kirjaa.",
                indonesian: "Suka ke kafe dan baca buku.",
                ack: "Minä myös! Se on parasta rentoutumista.",
                ackId: "Aku juga! Itu cara paling enak buat santai.",
              },
              {
                target: "Kävelen puistossa tai järven rannalla.",
                indonesian: "Jalan santai di taman atau tepi danau.",
                ack: "Suomen luonto on niin rauhallinen!",
                ackId: "Alam Finlandia tenang dan sejuk banget!",
              },
              {
                target: "Laitan ruokaa ja katson elokuvia kotona.",
                indonesian: "Masak dan nonton film di rumah.",
                ack: "Kuulostaa täydelliseltä viikonlopulta.",
                ackId: "Kedengarannya akhir pekan yang sempurna.",
              },
            ],
          },
          {
            prompt: "Mennään kavereiden kanssa syömään lauantaina. Tuletko mukaan?",
            translationId: "Hari Sabtu kami mau makan bareng teman-teman. Mau ikut?",
            options: [
              {
                target: "Totta kai! Moneltako nähdään?",
                indonesian: "Tentu aja! Jam berapa ketemuan?",
                ack: "Kello seitsemän torilla!",
                ackId: "Jam tujuh malam di alun-alun!",
              },
              {
                target: "Kiva idea, laitan viestiä huomenna.",
                indonesian: "Ide bagus, besok aku kabari lewat pesan ya.",
                ack: "Selvä, odottelen viestiäsi!",
                ackId: "Sip, kutunggu pesannya ya!",
              },
              {
                target: "Voinko tuoda ystävän mukaan?",
                indonesian: "Boleh ajak satu teman juga?",
                ack: "Ilman muuta, tervetuloa molemmille!",
                ackId: "Boleh banget, datang berdua ya!",
              },
            ],
          },
          {
            prompt: "Oli tosi kiva jutella! Nähdään pian!",
            translationId: "Seru banget ngobrol sama kamu! Sampai ketemu lagi!",
            options: [],
          },
        ],
      },
      market: {
        steps: [
          {
            prompt: "Hei! Kaikki on tuoretta tänään. Mitä haluaisit maistaa?",
            translationId: "Hai! Semuanya segar hari ini. Mau cicipi apa?",
            options: [
              {
                target: "Mikä on suosituin annos?",
                indonesian: "Menu paling populer di sini apa?",
                ack: "Paistetut muikut ja tuoreet karjalanpiirakat!",
                ackId: "Ikan goreng renyah dan pai khas Karelia hangat!",
              },
              {
                target: "Saisinko yhden karjalanpiirakan munavoilla?",
                indonesian: "Boleh pesan satu pai Karelia dengan mentega telur?",
                ack: "Totta kai, vielä ihan lämmin!",
                ackId: "Tentu, masih hangat banget!",
              },
              {
                target: "Onko teillä kasvisruokaa?",
                indonesian: "Ada menu vegetarian?",
                ack: "Kyllä, lämmin sienikeitto tuoreella leivällä!",
                ackId: "Ada, sup jamur hangat dengan roti segar!",
              },
            ],
          },
          {
            prompt: "Haluatko päälle tuoreita yrttejä tai sipulia?",
            translationId: "Mau ditambah rempah segar atau bawang?",
            options: [
              {
                target: "Kyllä kiitos, vähän tilliä päälle.",
                indonesian: "Iya makasih, sedikit daun adas di atasnya.",
                ack: "Loistava valinta!",
                ackId: "Pilihan mantap!",
              },
              {
                target: "Ihan sellaisenaan, kiitos.",
                indonesian: "Polosan aja, makasih.",
                ack: "Selvä juttu!",
                ackId: "Siap!",
              },
              {
                target: "Saisinko muutaman lautasliinan?",
                indonesian: "Boleh minta beberapa tisu?",
                ack: "Ole hyvä!",
                ackId: "Ini silakan!",
              },
            ],
          },
          {
            prompt: "Otatko kylmän marjamehun lisäksi?",
            translationId: "Mau sekalian jus beri dingin?",
            options: [
              {
                target: "Joo, yksi mustikkamehu kiitos!",
                indonesian: "Iya, satu jus blueberry makasih!",
                ack: "Tässä ole hyvä, tosi raikas!",
                ackId: "Ini dia, segar banget!",
              },
              {
                target: "Kiitos, tämä riittää. Paljonko se maksaa?",
                indonesian: "Makasih, segini cukup. Totalnya berapa?",
                ack: "Yhteensä kahdeksan euroa.",
                ackId: "Totalnya delapan euro ya.",
              },
              {
                target: "Voiko maksaa kortilla?",
                indonesian: "Bisa bayar pakai kartu?",
                ack: "Kyllä voi, näytä korttia tässä!",
                ackId: "Bisa, tinggal tap kartunya di sini!",
              },
            ],
          },
          {
            prompt: "Hyvää ruokahalua ja mukavaa päivää!",
            translationId: "Selamat makan dan semoga harimu menyenangkan!",
            options: [],
          },
        ],
      },
      transit: {
        steps: [
          {
            prompt: "Hei! Tarvitsetko apua oikean junan löytämisessä?",
            translationId: "Hai! Butuh bantuan cari kereta yang tepat?",
            options: [
              {
                target: "Meneekö tämä laituri keskustaan?",
                indonesian: "Peron ini menuju ke pusat kota?",
                ack: "Kyllä menee! Seuraava metro tulee kahden minuutin päästä.",
                ackId: "Betul! Kereta berikutnya datang dua menit lagi.",
              },
              {
                target: "Millä linjalla pääsee puistoon?",
                indonesian: "Jalur mana yang menuju taman?",
                ack: "Ota raitiovaunu numero 3 aseman edestä.",
                ackId: "Naik trem nomor 3 di depan stasiun.",
              },
              {
                target: "Kuinka usein metro kulkee?",
                indonesian: "Metronya lewat tiap berapa menit?",
                ack: "Noin viiden minuutin välein.",
                ackId: "Sekitar lima menit sekali.",
              },
            ],
          },
          {
            prompt: "Onko sinulla jo matkalippu?",
            translationId: "Sudah punya tiket perjalanan?",
            options: [
              {
                target: "Joo, minulla on lippu puhelimessa.",
                indonesian: "Sudah, punya tiket di HP.",
                ack: "Hienoa, se on tosi kätevää!",
                ackId: "Mantap, praktis banget itu!",
              },
              {
                target: "Missä lippuautomaatti on?",
                indonesian: "Di mana mesin tiketnya?",
                ack: "Tuossa pääoven vieressä.",
                ackId: "Di sebelah pintu masuk utama itu.",
              },
              {
                target: "Voiko sillä vaihtaa raitiovaunuun?",
                indonesian: "Tiketnya bisa dipakai pindah ke trem?",
                ack: "Kyllä, lippu on voimassa 80 minuuttia!",
                ackId: "Bisa, tiket berlaku 80 menit!",
              },
            ],
          },
          {
            prompt: "Millä pysäkillä jäät pois?",
            translationId: "Kamu turun di halte mana?",
            options: [
              {
                target: "Rautatientorilla.",
                indonesian: "Di Rautatientori (Alun-alun Stasiun).",
                ack: "Sinne on vain kolme pysäkkiä.",
                ackId: "Cuma tiga halte lagi kok.",
              },
              {
                target: "Minun täytyy vaihtaa linjaa pian.",
                indonesian: "Aku harus pindah jalur sebentar lagi.",
                ack: "Seuraa sinisiä opasteita laiturilla.",
                ackId: "Ikuti papan petunjuk biru di peron ya.",
              },
              {
                target: "Kiitos paljon avusta!",
                indonesian: "Terima kasih banyak atas bantuannya!",
                ack: "Eipä kestä, hyvää matkaa!",
                ackId: "Sama-sama, selamat jalan!",
              },
            ],
          },
          {
            prompt: "Tuolta juna tulee! Mukavaa matkaa!",
            translationId: "Tuh keretanya datang! Selamat menikmati perjalanan!",
            options: [],
          },
        ],
      },
    },
  },
  pl: {
    tutorName: "Zofia",
    scenarios: {
      cafe: {
        steps: [
          {
            prompt: "Cześć! Witamy w kawiarni. Co mogę dziś dla Ciebie przygotować?",
            translationId: "Hai! Selamat datang di kafe. Hari ini mau dibuatkan apa?",
            options: [
              {
                target: "Poproszę mrożoną latte.",
                indonesian: "Tolong satu es latte.",
                ack: "Oczywiście! Zaraz będzie pyszna mrożona latte.",
                ackId: "Tentu! Segera saya buatkan es latte yang enak.",
              },
              {
                target: "Czarna kawa z ekspresu, proszę.",
                indonesian: "Kopi hitam espresso biasa, tolong.",
                ack: "Świetny wybór, świeżo mielona!",
                ackId: "Pilihan mantap, baru digiling langsung!",
              },
              {
                target: "Czy macie herbatę z cytryną i miodem?",
                indonesian: "Ada teh pakai lemon dan madu?",
                ack: "Tak, bardzo aromatyczna i rozgrzewająca!",
                ackId: "Ada, harum dan menghangatkan banget!",
              },
            ],
          },
          {
            prompt: "Na miejscu czy na wynos?",
            translationId: "Minum di sini atau dibawa pulang?",
            options: [
              {
                target: "Na miejscu, dziękuję.",
                indonesian: "Minum di sini, terima kasih.",
                ack: "Super, przy oknie jest wolny stolik.",
                ackId: "Mantap, dekat jendela ada meja kosong.",
              },
              {
                target: "Na wynos, proszę.",
                indonesian: "Dibawa pulang, tolong.",
                ack: "Jasne, naleję do kubeczka z wieczkiem.",
                ackId: "Siap, saya tuang ke gelas pakai tutup ya.",
              },
              {
                target: "Na miejscu i poproszę szklankę wody.",
                indonesian: "Di sini dan minta segelas air putih juga.",
                ack: "Proszę bardzo, już podaję!",
                ackId: "Silakan, segera saya antarkan!",
              },
            ],
          },
          {
            prompt: "Mamy świeży sernik i pączki! Masz ochotę na coś słodkiego?",
            translationId: "Kami ada cheesecake segar dan donat! Mau sesuatu yang manis?",
            options: [
              {
                target: "Tak, poproszę kawałek sernika!",
                indonesian: "Ya, tolong sepotong cheesecake!",
                ack: "Najlepszy sernik w okolicy!",
                ackId: "Cheesecake paling enak di daerah sini!",
              },
              {
                target: "Dziękuję, dzisiaj tylko kawa.",
                indonesian: "Makasih, hari ini kopinya saja.",
                ack: "Nie ma sprawy, zapraszam następnym razem!",
                ackId: "Nggak masalah, lain kali silakan coba ya!",
              },
              {
                target: "Czy są ciepłe rogaliki?",
                indonesian: "Ada croissant hangat?",
                ack: "Tak, prosto z pieca!",
                ackId: "Ada, baru keluar dari oven!",
              },
            ],
          },
          {
            prompt: "Proszę bardzo! Smacznego i miłego dnia!",
            translationId: "Ini silakan! Selamat menikmati dan semoga harimu indah!",
            options: [],
          },
        ],
      },
      friends: {
        steps: [
          {
            prompt: "Cześć! Miło Cię poznać. Mieszkasz tu od dawna?",
            translationId: "Hai! Senang kenalan. Udah lama tinggal di sini?",
            options: [
              {
                target: "Przeprowadziłem się całkiem niedawno.",
                indonesian: "Aku baru aja pindah belum lama ini.",
                ack: "Witamy! Jak Ci się podoba ta okolica?",
                ackId: "Selamat datang! Suka sama daerah ini?",
              },
              {
                target: "Jestem tu tylko na wakacjach przez dwa tygodnie.",
                indonesian: "Aku cuma liburan dua minggu di sini.",
                ack: "Super! Co już udało Ci się zwiedzić?",
                ackId: "Keren! Udah sempat keliling ke mana aja?",
              },
              {
                target: "Mieszkam tu już prawie rok.",
                indonesian: "Sudah tinggal di sini hampir setahun.",
                ack: "O, to na pewno znasz już najlepsze miejsca!",
                ackId: "Wah, berarti udah tahu tempat-tempat keren dong!",
              },
            ],
          },
          {
            prompt: "Co lubisz robić w weekendy?",
            translationId: "Pas akhir pekan suka ngapain?",
            options: [
              {
                target: "Lubię chodzić do kawiarni i czytać książki.",
                indonesian: "Aku suka ke kafe dan baca buku.",
                ack: "Ja też! Znam świetną kawiarnię na starówce.",
                ackId: "Aku juga! Aku tahu kafe kece di kota tua.",
              },
              {
                target: "Spaceruję po parku albo jeżdżę na rowerze.",
                indonesian: "Jalan santai di taman atau sepedaan.",
                ack: "Świetny pomysł na słoneczny dzień!",
                ackId: "Ide mantap buat hari yang cerah!",
              },
              {
                target: "Gotuję w domu i oglądam filmy.",
                indonesian: "Masak di rumah dan nonton film.",
                ack: "Idealny plan na relaks!",
                ackId: "Rencana pas banget buat santai!",
              },
            ],
          },
          {
            prompt: "W sobotę idziemy ze znajomymi na pierogi. Pójdziesz z nami?",
            translationId: "Sabtu ini kami mau makan pangsit pierogi bareng teman. Mau ikut?",
            options: [
              {
                target: "Chętnie! O której się spotykamy?",
                indonesian: "Mau dong! Jam berapa ketemuan?",
                ack: "O osiemnastej na rynku!",
                ackId: "Jam enam sore di alun-alun kota!",
              },
              {
                target: "Brzmi super, dam Ci znać jutro.",
                indonesian: "Kedengarannya seru, besok aku kabari ya.",
                ack: "Jasne, czekam na wiadomość!",
                ackId: "Oke, kutunggu kabarnya ya!",
              },
              {
                target: "Mogę zabrać znajomego?",
                indonesian: "Boleh ajak satu teman juga?",
                ack: "Pewnie, im więcej osób, tym lepiej!",
                ackId: "Tentu boleh, makin rame makin seru!",
              },
            ],
          },
          {
            prompt: "Miło było pogadać! Do zobaczenia wkrótce!",
            translationId: "Senang banget ngobrol sama kamu! Sampai ketemu lagi!",
            options: [],
          },
        ],
      },
      market: {
        steps: [
          {
            prompt: "Dzień dobry! Wszystko gorące i świeże. Na co masz ochotę?",
            translationId: "Selamat siang! Semuanya panas dan segar. Mau makan apa?",
            options: [
              {
                target: "Co polecacie dzisiaj najbardziej?",
                indonesian: "Hari ini rekomendasinya apa?",
                ack: "Nasze chrupiące zapiekanki i pierogi ruskie!",
                ackId: "Roti panggang keju jamur renyah dan pangsit pierogi kami!",
              },
              {
                target: "Poproszę porcję pierogów z serem.",
                indonesian: "Minta satu porsi pierogi isi keju.",
                ack: "Świetnie, zaraz podgrzeję z cebulką!",
                ackId: "Sip, segera saya siapkan hangat dengan bawang!",
              },
              {
                target: "Czy jest coś bez mięsa?",
                indonesian: "Ada menu tanpa daging?",
                ack: "Tak, placki ziemniaczane ze śmietaną!",
                ackId: "Ada, panekuk kentang renyah pakai krim!",
              },
            ],
          },
          {
            prompt: "Dodać trochę koperku albo sosu czosnkowego?",
            translationId: "Mau tambah daun dill atau saus bawang putih?",
            options: [
              {
                target: "Tak, trochę sosu czosnkowego poproszę.",
                indonesian: "Ya, minta sedikit saus bawang putih.",
                ack: "Od razu lepiej smakuje!",
                ackId: "Langsung makin mantap rasanya!",
              },
              {
                target: "Bez dodatków, dziękuję.",
                indonesian: "Tanpa tambahan, makasih.",
                ack: "Dobrze, klasycznie!",
                ackId: "Oke, rasa klasik!",
              },
              {
                target: "Czy mogę prosić o serwetki?",
                indonesian: "Boleh minta tisu?",
                ack: "Proszę bardzo!",
                ackId: "Ini silakan!",
              },
            ],
          },
          {
            prompt: "Do tego zimny kompot owocowy czy woda?",
            translationId: "Sekalian minuman jus buah dingin atau air?",
            options: [
              {
                target: "Zimny kompot truskawkowy, proszę!",
                indonesian: "Satu jus stroberi dingin, tolong!",
                ack: "Proszę, bardzo orzeźwiający!",
                ackId: "Ini dia, segar banget!",
              },
              {
                target: "Tylko jedzenie. Ile płacę?",
                indonesian: "Makanannya aja. Totalnya berapa?",
                ack: "Dwadzieścia pięć złotych.",
                ackId: "Dua puluh lima zloty ya.",
              },
              {
                target: "Można płacić kartą?",
                indonesian: "Bisa bayar pakai kartu?",
                ack: "Tak, przyłóż kartę tutaj!",
                ackId: "Bisa, tempelkan kartunya di sini!",
              },
            ],
          },
          {
            prompt: "Smacznego! Zapraszamy ponownie!",
            translationId: "Selamat makan! Silakan mampir lagi nanti!",
            options: [],
          },
        ],
      },
      transit: {
        steps: [
          {
            prompt: "Cześć! Pomóc Ci znaleźć właściwy peron?",
            translationId: "Hai! Bisa kubantu cari peron yang tepat?",
            options: [
              {
                target: "Czy ten peron jedzie do centrum?",
                indonesian: "Peron ini mengarah ke pusat kota?",
                ack: "Tak, dokładnie! Metro będzie za dwie minuty.",
                ackId: "Iya benar! Keretanya datang dua menit lagi.",
              },
              {
                target: "Którą linią dojadę na Stare Miasto?",
                indonesian: "Jalur mana yang ke Kota Tua?",
                ack: "Wsiądź w tramwaj numer 4 na górze.",
                ackId: "Naik trem nomor 4 di atas ya.",
              },
              {
                target: "Co ile minut kursują pociągi?",
                indonesian: "Keretanya lewat tiap berapa menit?",
                ack: "Co cztery minuty w ciągu dnia.",
                ackId: "Setiap empat menit di siang hari.",
              },
            ],
          },
          {
            prompt: "Masz już bilet komunikacji miejskiej?",
            translationId: "Sudah punya tiket transportasi kota?",
            options: [
              {
                target: "Tak, mam bilet w aplikacji.",
                indonesian: "Sudah, ada tiket di aplikasi HP.",
                ack: "Świetnie, zeskanuj kod przy bramce!",
                ackId: "Mantap, tinggal scan kode di gerbang!",
              },
              {
                target: "Gdzie jest automat biletowy?",
                indonesian: "Di mana mesin tiketnya?",
                ack: "Zaraz obok głównych schodów.",
                ackId: "Persis di sebelah tangga utama.",
              },
              {
                target: "Czy muszę skasować papierowy bilet?",
                indonesian: "Tiket kertas harus dicap dulu?",
                ack: "Tak, w żółtym kasowniku przy wejściu.",
                ackId: "Iya, masukkan ke mesin kuning di pintu masuk.",
              },
            ],
          },
          {
            prompt: "Na której stacji wysiadasz?",
            translationId: "Kamu mau turun di stasiun mana?",
            options: [
              {
                target: "Na stacji Centrum.",
                indonesian: "Di Stasiun Centrum.",
                ack: "To tylko dwie stacje stąd.",
                ackId: "Cuma dua stasiun lagi dari sini.",
              },
              {
                target: "Muszę się przesiąść na następną linię.",
                indonesian: "Aku harus pindah ke jalur berikutnya.",
                ack: "Kieruj się według niebieskich tabliczek.",
                ackId: "Ikuti aja papan tanda warna biru.",
              },
              {
                target: "Bardzo dziękuję za pomoc!",
                indonesian: "Terima kasih banyak atas bantuannya!",
                ack: "Nie ma za co, spokojnej podróży!",
                ackId: "Sama-sama, selamat jalan!",
              },
            ],
          },
          {
            prompt: "Oto nadjeżdża pociąg! Miłej podróży!",
            translationId: "Tuh keretanya datang! Selamat menikmati perjalanan!",
            options: [],
          },
        ],
      },
    },
  },
  cs: {
    tutorName: "Tereza",
    scenarios: {
      cafe: {
        steps: [
          {
            prompt: "Ahoj! Vítej v naší kavárně. Co si dnes dáš k pití?",
            translationId: "Hai! Selamat datang di kafe kami. Hari ini mau minum apa?",
            options: [
              {
                target: "Dal bych si ledové latté, prosím.",
                indonesian: "Saya mau satu es latte, tolong.",
                ack: "Skvělá volba! Hned ho připravím.",
                ackId: "Pilihan mantap! Segera saya buatkan.",
              },
              {
                target: "Jedno espresso s mlékem, prosím.",
                indonesian: "Satu espresso pakai susu, tolong.",
                ack: "Jasně, čerstvě namletá káva!",
                ackId: "Siap, biji kopinya baru digiling!",
              },
              {
                target: "Máte mátový čaj?",
                indonesian: "Ada teh daun mint?",
                ack: "Ano, z čerstvé máty!",
                ackId: "Ada, dari daun mint segar!",
              },
            ],
          },
          {
            prompt: "Tady v kavárně, nebo s sebou?",
            translationId: "Minum di sini atau dibawa pulang?",
            options: [
              {
                target: "Tady, děkuji.",
                indonesian: "Di sini aja, makasih.",
                ack: "Super, u okna je volný stůl.",
                ackId: "Sip, dekat jendela ada meja kosong.",
              },
              {
                target: "S sebou, prosím.",
                indonesian: "Dibawa pulang, tolong.",
                ack: "Dobře, dám to do kelímku s víčkem.",
                ackId: "Baik, saya taruh di gelas bertutup ya.",
              },
              {
                target: "Tady a sklenici vody k tomu.",
                indonesian: "Di sini dan segelas air putih juga.",
                ack: "Samozřejmě, hned přinesu!",
                ackId: "Tentu, segera saya bawakan!",
              },
            ],
          },
          {
            prompt: "Máme čerstvý jablečný závin. Dáš si kousek?",
            translationId: "Kami ada kue apel hangat. Mau tambah sepotong?",
            options: [
              {
                target: "Ano, vypadá výborně!",
                indonesian: "Mau, kelihatannya enak banget!",
                ack: "Ještě teplý, bude ti chutnat!",
                ackId: "Masih hangat, kamu pasti suka!",
              },
              {
                target: "Dnes jen kávu, děkuji.",
                indonesian: "Hari ini kopinya aja, makasih.",
                ack: "V pořádku, třeba příště!",
                ackId: "Oke, lain kali aja ya!",
              },
              {
                target: "Máte raději medovník?",
                indonesian: "Ada kue madu medovnik?",
                ack: "Ano, krémový domácí medovník!",
                ackId: "Ada, kue madu lembut buatan rumahan!",
              },
            ],
          },
          {
            prompt: "Tady je tvá objednávka! Dobrou chuť a krásný den!",
            translationId: "Ini pesananmu! Selamat menikmati dan semoga harimu indah!",
            options: [],
          },
        ],
      },
      friends: {
        steps: [
          {
            prompt: "Ahoj! Rád tě poznávám. Bydlíš tady poblíž?",
            translationId: "Hai! Senang kenalan. Tinggal di dekat sini?",
            options: [
              {
                target: "Přistěhoval jsem se nedávno.",
                indonesian: "Aku baru pindah belum lama ini.",
                ack: "Vítej! Tahle čtvrť je moc příjemná.",
                ackId: "Selamat datang! Daerah ini nyaman banget lho.",
              },
              {
                target: "Jsem tu jen na dovolené pár týdnů.",
                indonesian: "Aku cuma lagi liburan beberapa minggu.",
                ack: "Skvělé! Jak se ti tu zatím líbí?",
                ackId: "Keren! Sejauh ini suka sama kotanya?",
              },
              {
                target: "Už skoro rok!",
                indonesian: "Udah hampir setahun!",
                ack: "Tak to už znáš všechna dobrá místa!",
                ackId: "Wah berarti udah hafal semua tempat bagus!",
              },
            ],
          },
          {
            prompt: "Co rád děláš o víkendu?",
            translationId: "Kalau akhir pekan suka ngapain?",
            options: [
              {
                target: "Chodím do kaváren a čtu knihy.",
                indonesian: "Aku suka ke kafe dan baca buku.",
                ack: "Já taky! Kousek odtud je skvělá kavárna.",
                ackId: "Aku juga! Dekat sini ada kafe keren.",
              },
              {
                target: "Procházím se v parku nebo sportuji.",
                indonesian: "Jalan santai di taman atau olahraga.",
                ack: "Na Letné je krásný výhled na město!",
                ackId: "Di taman Letná pemandangannya bagus banget!",
              },
              {
                target: "Vařím doma a dívám se na filmy.",
                indonesian: "Masak di rumah dan nonton film.",
                ack: "Pohodový plán!",
                ackId: "Rencana yang santai banget!",
              },
            ],
          },
          {
            prompt: "V sobotu jdeme s přáteli na večeři. Přidáš se k nám?",
            translationId: "Sabtu ini kami mau makan malam bareng teman-teman. Mau ikut?",
            options: [
              {
                target: "Určitě! V kolik se potkáme?",
                indonesian: "Pasti ikut! Jam berapa kita ketemu?",
                ack: "V sedm hodin na náměstí!",
                ackId: "Jam tujuh malam di alun-alun!",
              },
              {
                target: "Zní to fajn, zítra ti napíšu.",
                indonesian: "Kedengarannya seru, besok aku chat ya.",
                ack: "Super, budu se těšit!",
                ackId: "Sip, kutunggu kabarnya ya!",
              },
              {
                target: "Můžu vzít i kamaráda?",
                indonesian: "Boleh ajak satu teman juga?",
                ack: "Jasně, rádi ho poznáme!",
                ackId: "Tentu boleh, senang kenalan juga!",
              },
            ],
          },
          {
            prompt: "Bylo skvělé si popovídat! Brzy na viděnou!",
            translationId: "Seru banget ngobrol sama kamu! Sampai ketemu lagi!",
            options: [],
          },
        ],
      },
      market: {
        steps: [
          {
            prompt: "Dobrý den! Všechno je čerstvé a teplé. Co si dáte?",
            translationId: "Selamat siang! Semuanya segar dan hangat. Mau pesan apa?",
            options: [
              {
                target: "Co je tu nejlepší?",
                indonesian: "Menu paling enak di sini apa?",
                ack: "Čerstvý trdelník se skořicí a bramboráky!",
                ackId: "Roti panggang kayu manis hangat dan panekuk kentang!",
              },
              {
                target: "Jeden teplý trdelník, prosím.",
                indonesian: "Satu roti trdelnik hangat, tolong.",
                ack: "Hned vyndám z pece!",
                ackId: "Segera saya ambilkan dari panggangan!",
              },
              {
                target: "Máte něco bez masa?",
                indonesian: "Ada menu tanpa daging?",
                ack: "Ano, smažený sýr v housce!",
                ackId: "Ada, keju goreng renyah dalam roti!",
              },
            ],
          },
          {
            prompt: "Chcete navrch trochu cukru nebo tatarskou omáčku?",
            translationId: "Mau tambah sedikit gula kayu manis atau saus?",
            options: [
              {
                target: "Ano, se skořicovým cukrem!",
                indonesian: "Iya, pakai gula kayu manis!",
                ack: "Krásně to voní!",
                ackId: "Aromanya langsung wangi banget!",
              },
              {
                target: "Jen tak bez ničeho, děkuji.",
                indonesian: "Polosan aja, makasih.",
                ack: "Dobře, i tak je výborný.",
                ackId: "Oke, polos juga udah enak banget.",
              },
              {
                target: "Mohu poprosit o ubrousek?",
                indonesian: "Boleh minta tisu?",
                ack: "Tady máte!",
                ackId: "Ini silakan!",
              },
            ],
          },
          {
            prompt: "Dáte si k tomu studenou limonádu?",
            translationId: "Sekalian mau minum limun dingin?",
            options: [
              {
                target: "Ano, jednu malinovou limonádu!",
                indonesian: "Ya, satu limun rasberi dingin!",
                ack: "Tady je, krásně vychlazená!",
                ackId: "Ini dia, dingin segar banget!",
              },
              {
                target: "Stačí tohle. Kolik platím?",
                indonesian: "Segini cukup. Totalnya berapa?",
                ack: "Sto dvacet korun.",
                ackId: "Seratus dua puluh koruna ya.",
              },
              {
                target: "Berete platební karty?",
                indonesian: "Bisa bayar pakai kartu?",
                ack: "Ano, přiložte kartu sem!",
                ackId: "Bisa, tempelkan kartunya di sini!",
              },
            ],
          },
          {
            prompt: "Dobrou chuť a hezký den!",
            translationId: "Selamat makan dan semoga harimu indah!",
            options: [],
          },
        ],
      },
      transit: {
        steps: [
          {
            prompt: "Ahoj! Potřebuješ poradit s metrem nebo tramvají?",
            translationId: "Hai! Butuh bantuan cari metro atau trem?",
            options: [
              {
                target: "Jede toto nástupiště do centra?",
                indonesian: "Peron ini mengarah ke pusat kota?",
                ack: "Ano, správně! Metro přijede za dvě minuty.",
                ackId: "Betul! Metronya datang dua menit lagi.",
              },
              {
                target: "Jak se dostanu na Karlův most?",
                indonesian: "Bagaimana cara ke Jembatan Charles?",
                ack: "Jeď zelenou linkou na stanici Staroměstská.",
                ackId: "Naik jalur hijau sampai stasiun Staroměstská.",
              },
              {
                target: "Jak často jezdí metro?",
                indonesian: "Metronya lewat tiap berapa menit?",
                ack: "Každé tři minuty.",
                ackId: "Setiap tiga menit sekali.",
              },
            ],
          },
          {
            prompt: "Už máš jízdenku?",
            translationId: "Sudah punya tiketnya?",
            options: [
              {
                target: "Ano, mám jízdenku v mobilu.",
                indonesian: "Sudah, tiketnya di aplikasi HP.",
                ack: "Výborně, jen nezapomeň ji mít aktivní!",
                ackId: "Sip, pastikan tiketnya sudah aktif ya!",
              },
              {
                target: "Kde koupím lístek?",
                indonesian: "Di mana beli tiketnya?",
                ack: "V žlutém automatu u vchodu.",
                ackId: "Di mesin kuning dekat pintu masuk.",
              },
              {
                target: "Musím jízdenku označit?",
                indonesian: "Tiketnya harus dicap di mesin?",
                ack: "Ano, hned u vstupu na nástupiště.",
                ackId: "Iya, di kotak mesin tepat sebelum masuk peron.",
              },
            ],
          },
          {
            prompt: "Na které stanici vystupuješ?",
            translationId: "Kamu mau turun di stasiun mana?",
            options: [
              {
                target: "Na Můstku.",
                indonesian: "Di Můstek.",
                ack: "To jsou jen dvě zastávky.",
                ackId: "Cuma dua halte lagi kok.",
              },
              {
                target: "Musím přestoupit na tramvaj.",
                indonesian: "Aku harus pindah ke trem.",
                ack: "Výstup je přímo na náměstí.",
                ackId: "Pintu keluarnya langsung ke alun-alun.",
              },
              {
                target: "Moc děkuji za pomoc!",
                indonesian: "Terima kasih banyak atas bantuannya!",
                ack: "Není zač, šťastnou cestu!",
                ackId: "Sama-sama, selamat jalan!",
              },
            ],
          },
          {
            prompt: "Už jede metro! Hezkou cestu!",
            translationId: "Tuh keretanya datang! Selamat jalan!",
            options: [],
          },
        ],
      },
    },
  },
  el: {
    tutorName: "Nikos",
    scenarios: {
      cafe: {
        steps: [
          {
            prompt: "Γεια σου! Καλώς ήρθες στο καφέ. Τι θα ήθελες σήμερα;",
            translationId: "Halo! Selamat datang di kafe. Hari ini mau pesan apa?",
            options: [
              {
                target: "Έναν freddo cappuccino, παρακαλώ.",
                indonesian: "Satu es freddo cappuccino, tolong.",
                ack: "Αμέσως! Με ωραίο κρύο αφρόγαλα.",
                ackId: "Siap! Dengan busa susu dingin yang lembut.",
              },
              {
                target: "Έναν μέτριο ελληνικό καφέ.",
                indonesian: "Satu kopi Yunani manis sedang.",
                ack: "Τέλεια επιλογή! Μερακλίδικος καφές.",
                ackId: "Pilihan mantap! Kopi tradisional yang harum.",
              },
              {
                target: "Έχετε κρύο τσάι βουνού;",
                indonesian: "Ada es teh herbal pegunungan?",
                ack: "Ναι, με μέλι και λεμόνι!",
                ackId: "Ada, pakai madu dan lemon!",
              },
            ],
          },
          {
            prompt: "Θα καθίσετε εδώ ή να τον ετοιμάσω για έξω;",
            translationId: "Mau duduk di sini atau dibawa pergi?",
            options: [
              {
                target: "Εδώ, ευχαριστώ.",
                indonesian: "Di sini aja, terima kasih.",
                ack: "Περάστε, έχει τραπεζάκι στη σκιά.",
                ackId: "Silakan, ada meja kosong yang teduh.",
              },
              {
                target: "Για έξω, παρακαλώ.",
                indonesian: "Dibawa pulang aja, tolong.",
                ack: "Έγινε, το βάζω σε ποτήρι για τον δρόμο.",
                ackId: "Siap, saya taruh di gelas bawa pulang ya.",
              },
              {
                target: "Εδώ, και ένα ποτήρι νερό.",
                indonesian: "Di sini, sama segelas air putih.",
                ack: "Βεβαίως, το νερό έρχεται μαζί!",
                ackId: "Tentu, airnya dibawakan sekalian!",
              },
            ],
          },
          {
            prompt: "Έχουμε ζεστή σπανακόπιτα και μπουγάτσα. Θέλετε κάτι;",
            translationId: "Kami ada pai bayam hangat dan kue bougatsa. Mau sekalian?",
            options: [
              {
                target: "Ναι, ένα κομμάτι μπουγάτσα!",
                indonesian: "Ya, satu potong kue krim bougatsa!",
                ack: "Με κανέλα και ζάχαρη άχνη, φανταστική!",
                ackId: "Pakai kayu manis dan gula halus, enak banget!",
              },
              {
                target: "Μόνο τον καφέ σήμερα, ευχαριστώ.",
                indonesian: "Hari ini kopinya aja, terima kasih.",
                ack: "Κανένα πρόβλημα!",
                ackId: "Nggak masalah!",
              },
              {
                target: "Ένα κουλούρι Θεσσαλονίκης, παρακαλώ.",
                indonesian: "Satu roti wijen koulouri, tolong.",
                ack: "Τραγανό και φρέσκο!",
                ackId: "Renyah dan segar banget!",
              },
            ],
          },
          {
            prompt: "Ορίστε η παραγγελία σας! Καλή απόλαυση!",
            translationId: "Ini pesanan Anda! Selamat menikmati!",
            options: [],
          },
        ],
      },
      friends: {
        steps: [
          {
            prompt: "Γεια! Χάρηκα πολύ. Μένεις εδώ στη γειτονιά;",
            translationId: "Hai! Senang kenalan. Tinggal di lingkungan sini?",
            options: [
              {
                target: "Μετακόμισα εδώ πρόσφατα.",
                indonesian: "Aku baru pindah ke sini belum lama.",
                ack: "Καλώς ήρθες! Είναι πολύ φιλόξενη περιοχή.",
                ackId: "Selamat datang! Daerah ini ramah banget.",
              },
              {
                target: "Ήρθα διακοπές για λίγες εβδομάδες.",
                indonesian: "Aku lagi liburan beberapa minggu.",
                ack: "Τέλεια! Πώς σου φαίνεται η πόλη;",
                ackId: "Keren! Gimana kesanmu sama kota ini?",
              },
              {
                target: "Μένω εδώ σχεδόν έναν χρόνο.",
                indonesian: "Udah tinggal di sini hampir setahun.",
                ack: "Ωραία, άρα ξέρεις τα καλύτερα μέρη!",
                ackId: "Mantap, berarti udah tahu spot terbaik di sini!",
              },
            ],
          },
          {
            prompt: "Τι σου αρέσει να κάνεις τα Σαββατοκύριακα;",
            translationId: "Akhir pekan suka ngapain?",
            options: [
              {
                target: "Μου αρέσει να πίνω καφέ με φίλους.",
                indonesian: "Suka ngopi santai bareng teman.",
                ack: "Κλασική ελληνική συνήθεια!",
                ackId: "Kebiasaan santai khas Yunani banget!",
              },
              {
                target: "Περπατάω δίπλα στη θάλασσα.",
                indonesian: "Jalan santai di tepi laut.",
                ack: "Δεν υπάρχει τίποτα πιο χαλαρωτικό.",
                ackId: "Nggak ada yang lebih menenangkan dari itu.",
              },
              {
                target: "Μαγειρεύω και βλέπω ταινίες σπίτι.",
                indonesian: "Masak dan nonton film di rumah.",
                ack: "Πολύ όμορφο και ήρεμο πρόγραμμα!",
                ackId: "Rencana yang tenang dan nyaman!",
              },
            ],
          },
          {
            prompt: "Το Σάββατο πάμε σε ταβέρνα με την παρέα. Θα έρθεις;",
            translationId: "Sabtu ini kami mau makan di kedai taverna bareng teman-teman. Mau ikut?",
            options: [
              {
                target: "Ναι, με χαρά! Τι ώρα;",
                indonesian: "Mau dong! Jam berapa?",
                ack: "Στις οκτώ το βράδυ στην πλατεία!",
                ackId: "Jam delapan malam di alun-alun!",
              },
              {
                target: "Θα σου στείλω μήνυμα αύριο.",
                indonesian: "Besok aku kabari lewat pesan ya.",
                ack: "Τέλεια, θα περιμένω!",
                ackId: "Sip, kutunggu ya!",
              },
              {
                target: "Μπορώ να φέρω κι έναν φίλο;",
                indonesian: "Boleh ajak satu teman juga?",
                ack: "Εννοείται, όλοι ευπρόσδεκτοι!",
                ackId: "Tentu boleh, makin rame makin asyik!",
              },
            ],
          },
          {
            prompt: "Χάρηκα πολύ που τα είπαμε! Τα λέμε σύντομα!",
            translationId: "Senang banget ngobrol sama kamu! Sampai ketemu lagi!",
            options: [],
          },
        ],
      },
      market: {
        steps: [
          {
            prompt: "Καλημέρα! Όλα φρέσκα σήμερα. Τι θα πάρετε;",
            translationId: "Selamat pagi! Semuanya segar hari ini. Mau pesan apa?",
            options: [
              {
                target: "Τι είναι πιο νόστιμο σήμερα;",
                indonesian: "Hari ini yang paling enak apa?",
                ack: "Το σουβλάκι κοτόπουλο με φρέσκια πίτα!",
                ackId: "Sate panggang souvlaki ayam dengan roti pita segar!",
              },
              {
                target: "Ένα πιτόγυρο, παρακαλώ.",
                indonesian: "Satu roti pita isi daging panggang, tolong.",
                ack: "Αμέσως, ζεστό και λαχταριστό!",
                ackId: "Segera siap, hangat dan gurih banget!",
              },
              {
                target: "Έχετε κάτι χορτοφαγικό;",
                indonesian: "Ada menu vegetarian?",
                ack: "Ναι, πίτα με χαλούμι και ντομάτα!",
                ackId: "Ada, roti pita dengan keju panggang halloumi dan tomat!",
              },
            ],
          },
          {
            prompt: "Να βάλω τζατζίκι και κρεμμύδι;",
            translationId: "Mau dikasih saus yogurt tzatziki dan bawang?",
            options: [
              {
                target: "Τζατζίκι ναι, χωρίς κρεμμύδι.",
                indonesian: "Pakai tzatziki iya, tanpa bawang.",
                ack: "Έγινε, όπως το προτιμάτε!",
                ackId: "Siap, sesuai selera kamu!",
              },
              {
                target: "Απ' όλα, παρακαλώ!",
                indonesian: "Pakai semuanya aja, tolong!",
                ack: "Έτσι τρώγεται καλύτερα!",
                ackId: "Begitu cara makan paling mantap!",
              },
              {
                target: "Λίγη ρίγανη παραπάνω, ευχαριστώ.",
                indonesian: "Tambah sedikit oregano lagi, makasih.",
                ack: "Μυρίζει υπέροχα!",
                ackId: "Aromanya langsung wangi banget!",
              },
            ],
          },
          {
            prompt: "Θέλετε και μια κρύα λεμονάδα;",
            translationId: "Sekalian pesan es limun dingin?",
            options: [
              {
                target: "Ναι, μια σπιτική λεμονάδα!",
                indonesian: "Ya, satu limun buatan rumah!",
                ack: "Ορίστε, παγωμένη!",
                ackId: "Ini dia, dingin segar!",
              },
              {
                target: "Ευχαριστώ, μόνο αυτά. Πόσο κάνει;",
                indonesian: "Makasih, segitu cukup. Totalnya berapa?",
                ack: "Πέντε ευρώ όλα μαζί.",
                ackId: "Semuanya lima euro ya.",
              },
              {
                target: "Δέχεστε κάρτα;",
                indonesian: "Bisa bayar pakai kartu?",
                ack: "Ναι, βεβαίως, εδώ!",
                ackId: "Bisa tentu, di sini ya!",
              },
            ],
          },
          {
            prompt: "Καλή όρεξη! Καλή συνέχεια!",
            translationId: "Selamat makan! Semoga harimu menyenangkan!",
            options: [],
          },
        ],
      },
      transit: {
        steps: [
          {
            prompt: "Γεια σου! Χρειάζεσαι βοήθεια με το μετρό;",
            translationId: "Hai! Butuh bantuan cari arah kereta metro?",
            options: [
              {
                target: "Αυτή η αποβάθρα πάει στο κέντρο;",
                indonesian: "Peron ini mengarah ke pusat kota?",
                ack: "Ναι, σωστά! Το τρένο έρχεται σε δύο λεπτά.",
                ackId: "Iya betul! Keretanya datang dua menit lagi.",
              },
              {
                target: "Πώς πάω στην Ακρόπολη;",
                indonesian: "Bagaimana cara ke Acropolis?",
                ack: "Πάρε την κόκκινη γραμμή, δύο στάσεις.",
                ackId: "Naik jalur merah, turun setelah dua stasiun.",
              },
              {
                target: "Κάθε πότε περνάει το τρένο;",
                indonesian: "Keretanya lewat tiap berapa menit?",
                ack: "Κάθε πέντε λεπτά περίπου.",
                ackId: "Sekitar lima menit sekali.",
              },
            ],
          },
          {
            prompt: "Έχεις ήδη εισιτήριο;",
            translationId: "Sudah punya tiketnya?",
            options: [
              {
                target: "Ναι, έχω κάρτα Ath.ena.",
                indonesian: "Sudah, ada kartu transportasi.",
                ack: "Τέλεια, απλώς σκάναρέ τη στην πύλη!",
                ackId: "Sip, tinggal tap di gerbang masuk aja!",
              },
              {
                target: "Πού είναι το εκδοτήριο;",
                indonesian: "Di mana loket tiketnya?",
                ack: "Ακριβώς δίπλα στις κυλιόμενες σκάλες.",
                ackId: "Tepat di sebelah eskalator itu.",
              },
              {
                target: "Μπορώ να πληρώσω με κάρτα;",
                indonesian: "Bisa bayar pakai kartu langsung?",
                ack: "Ναι, στα αυτόματα μηχανήματα!",
                ackId: "Bisa, di mesin tiket otomatis!",
              },
            ],
          },
          {
            prompt: "Σε ποια στάση κατεβαίνεις;",
            translationId: "Kamu turun di stasiun mana?",
            options: [
              {
                target: "Στο Σύνταγμα.",
                indonesian: "Di Syntagma.",
                ack: "Είναι η επόμενη μεγάλη στάση!",
                ackId: "Itu stasiun besar berikutnya!",
              },
              {
                target: "Πρέπει να αλλάξω γραμμή.",
                indonesian: "Aku harus pindah jalur.",
                ack: "Ακολούθησε τις πινακίδες για την μπλε γραμμή.",
                ackId: "Ikuti papan tanda ke jalur biru ya.",
              },
              {
                target: "Ευχαριστώ πολύ για τη βοήθεια!",
                indonesian: "Terima kasih banyak atas bantuannya!",
                ack: "Παρακαλώ, καλό δρόμο!",
                ackId: "Sama-sama, selamat jalan!",
              },
            ],
          },
          {
            prompt: "Να το μετρό! Καλό ταξίδι!",
            translationId: "Tuh keretanya datang! Selamat jalan!",
            options: [],
          },
        ],
      },
    },
  },
  he: {
    tutorName: "Noa",
    scenarios: {
      cafe: {
        steps: [
          {
            prompt: "היי! ברוך הבא לבית הקפה. מה תרצה להזמין היום?",
            translationId: "Hai! Selamat datang di kafe. Hari ini mau pesan apa?",
            options: [
              {
                target: "אפשר אייס קפה בבקשה?",
                indonesian: "Boleh pesan satu es kopi, tolong?",
                ack: "בטח! מכין לך אייס קפה מרענן.",
                ackId: "Siap! Saya buatkan es kopi yang segar.",
              },
              {
                target: "הפוך קטן עם חלב שיבולת שועל.",
                indonesian: "Satu latte kecil pakai susu oat.",
                ack: "מעולה, מיד מגיע!",
                ackId: "Mantap, segera datang!",
              },
              {
                target: "יש לכם תה עם נענע?",
                indonesian: "Ada teh daun mint?",
                ack: "כן, עם המון נענע טרייה!",
                ackId: "Ada, pakai banyak daun mint segar!",
              },
            ],
          },
          {
            prompt: "לשבת כאן או לקחת לדרך?",
            translationId: "Diminum di sini atau dibawa pergi?",
            options: [
              {
                target: "לשבת כאן, תודה.",
                indonesian: "Duduk di sini aja, makasih.",
                ack: "יופי, יש מקום נחמד בחוץ.",
                ackId: "Asyik, ada tempat duduk nyaman di luar.",
              },
              {
                target: "לקחת, בבקשה.",
                indonesian: "Bawa pulang, tolong.",
                ack: "אין בעיה, שם בכוס לדרך.",
                ackId: "Beres, saya taruh di gelas bawa pulang.",
              },
              {
                target: "כאן, ואפשר גם כוס מים?",
                indonesian: "Di sini, boleh minta segelas air putih juga?",
                ack: "בטח, מיד מביא!",
                ackId: "Tentu, segera dibawakan!",
              },
            ],
          },
          {
            prompt: "יצאו עכשיו רוגלך חמים מהתנור! רוצה אחד?",
            translationId: "Roti cokelat hangat baru keluar dari oven! Mau satu?",
            options: [
              {
                target: "כן, נראה מעולה!",
                indonesian: "Mau, kelihatannya enak banget!",
                ack: "הכי טעים עם קפה!",
                ackId: "Paling enak dimakan bareng kopi!",
              },
              {
                target: "היום רק שתייה, תודה.",
                indonesian: "Hari ini minumannya aja, makasih.",
                ack: "בסדר גמור!",
                ackId: "Oke banget!",
              },
              {
                target: "יש קרואסון שקדים?",
                indonesian: "Ada croissant almond?",
                ack: "כן, פריך וטרי!",
                ackId: "Ada, renyah dan masih segar!",
              },
            ],
          },
          {
            prompt: "בבקשה ההזמנה שלך! שיהיה יום נפלא!",
            translationId: "Ini pesananmu! Semoga harimu luar biasa!",
            options: [],
          },
        ],
      },
      friends: {
        steps: [
          {
            prompt: "היי! נעים מאוד. אתה גר כאן בשכונה?",
            translationId: "Hai! Senang kenalan. Kamu tinggal di sekitar sini?",
            options: [
              {
                target: "עברתי לכאן ממש לא מזמן.",
                indonesian: "Aku baru aja pindah ke sini belum lama.",
                ack: "ברוך הבא! השכונה הזאת ממש כיפית.",
                ackId: "Selamat datang! Daerah ini asyik banget.",
              },
              {
                target: "אני רק בביקור לכמה שבועות.",
                indonesian: "Aku cuma berkunjung beberapa minggu.",
                ack: "איזה כיף! מה הכי אהבת בעיר?",
                ackId: "Serunya! Apa yang paling kamu suka di kota ini?",
              },
              {
                target: "כבר כמעט שנה!",
                indonesian: "Sudah hampir setahun!",
                ack: "וואו, אז אתה כבר מקומי לגמרי!",
                ackId: "Wah, berarti udah kayak warga lokal dong!",
              },
            ],
          },
          {
            prompt: "מה אתה אוהב לעשות בסוף השבוע?",
            translationId: "Pas akhir pekan suka ngapain?",
            options: [
              {
                target: "לשבת בבית קפה ולקרוא ספר.",
                indonesian: "Duduk di kafe sambil baca buku.",
                ack: "גם אני! יש פה מקום שקט בפינה.",
                ackId: "Aku juga! Ada tempat tenang di pojok jalan.",
              },
              {
                target: "ללכת לטייל בים או בפארק.",
                indonesian: "Jalan santai di pantai atau taman.",
                ack: "הים כאן מדהים בשקיעה!",
                ackId: "Pantainya cakep banget pas matahari terbenam!",
              },
              {
                target: "לבשל ולראות סרט בבית.",
                indonesian: "Masak dan nonton film di rumah.",
                ack: "תוכנית רגועה ומעולה!",
                ackId: "Rencana santai yang mantap!",
              },
            ],
          },
          {
            prompt: "ביום שבת אנחנו נפגשים לארוחת ערב. בא לך להצטרף?",
            translationId: "Hari Sabtu kami mau makan malam bareng. Mau ikut gabung?",
            options: [
              {
                target: "בטח! באיזו שעה נפגשים?",
                indonesian: "Mau dong! Jam berapa ketemuan?",
                ack: "בשבע בערב בכיכר המרכזית!",
                ackId: "Jam tujuh malam di alun-alun utama!",
              },
              {
                target: "נשמע אחלה, אכתוב לך מחר.",
                indonesian: "Kedengarannya seru, besok aku kabari ya.",
                ack: "מעולה, מחכה להודעה!",
                ackId: "Sip, kutunggu pesannya!",
              },
              {
                target: "אפשר להביא חבר?",
                indonesian: "Boleh ajak satu teman juga?",
                ack: "ברור, בשמחה!",
                ackId: "Tentu boleh, dengan senang hati!",
              },
            ],
          },
          {
            prompt: "היה ממש כיף לדבר! נתראה בקרוב!",
            translationId: "Seru banget ngobrol sama kamu! Sampai ketemu lagi!",
            options: [],
          },
        ],
      },
      market: {
        steps: [
          {
            prompt: "שלום! הכול חם וטרי היום. מה בא לך לאכול?",
            translationId: "Halo! Semuanya hangat dan segar hari ini. Mau makan apa?",
            options: [
              {
                target: "מה המנה הכי מומלצת פה?",
                indonesian: "Menu paling direkomendasikan di sini apa?",
                ack: "הפלאפל הפריך שלנו והשקשוקה!",
                ackId: "Falafel renyah dan shakshuka hangat kami!",
              },
              {
                target: "מנת פלאפל בפיתה, בבקשה.",
                indonesian: "Satu porsi falafel dalam roti pita, tolong.",
                ack: "הכול טרי, מיד מכין לך!",
                ackId: "Semuanya segar, langsung saya buatkan!",
              },
              {
                target: "יש משהו לא חריף?",
                indonesian: "Ada yang nggak pedas?",
                ack: "בטח, חומוס עם פיתה חמה!",
                ackId: "Ada, hummus lembut dengan roti pita hangat!",
              },
            ],
          },
          {
            prompt: "לשים טחינה וקצת סלט בפנים?",
            translationId: "Mau dikasih saus tahini dan sedikit salad di dalamnya?",
            options: [
              {
                target: "כן, עם הכול ולא חריף.",
                indonesian: "Ya, pakai semuanya tapi nggak pedas.",
                ack: "מעולה, זה יוצא מושלם!",
                ackId: "Sip, rasanya pasti pas banget!",
              },
              {
                target: "רק טחינה וחמוצים, תודה.",
                indonesian: "Cuma tahini dan acar, makasih.",
                ack: "בחירה קלאסית!",
                ackId: "Pilihan klasik!",
              },
              {
                target: "אפשר עוד קצת מפיות?",
                indonesian: "Boleh minta tisu tambahan?",
                ack: "בבקשה!",
                ackId: "Ini silakan!",
              },
            ],
          },
          {
            prompt: "רוצה גם לימונענע קרה ליד?",
            translationId: "Mau sekalian es limun mint dingin?",
            options: [
              {
                target: "כן, לימונענע זה בול מתאים!",
                indonesian: "Iya, es limun mint pas banget!",
                ack: "הנה, קר ומרענן!",
                ackId: "Ini dia, dingin menyegarkan!",
              },
              {
                target: "תודה, זה הכול. כמה יצא?",
                indonesian: "Makasih, segitu cukup. Jadi berapa?",
                ack: "שלושים שקלים בבקשה.",
                ackId: "Tiga puluh shekel ya.",
              },
              {
                target: "אפשר לשלם באשראי?",
                indonesian: "Bisa bayar pakai kartu?",
                ack: "כן, פשוט תצמיד פה!",
                ackId: "Bisa, tinggal tap di sini!",
              },
            ],
          },
          {
            prompt: "בתיאבון! שיהיה המשך יום טוב!",
            translationId: "Selamat makan! Semoga harimu menyenangkan!",
            options: [],
          },
        ],
      },
      transit: {
        steps: [
          {
            prompt: "היי! צריך עזרה למצוא את הרכבת הנכונה?",
            translationId: "Hai! Butuh bantuan cari kereta yang tepat?",
            options: [
              {
                target: "הרציף הזה נוסע למרכז העיר?",
                indonesian: "Peron ini mengarah ke pusat kota?",
                ack: "כן, בדיוק! הרכבת מגיעה בעוד שתי דקות.",
                ackId: "Iya betul! Keretanya datang dua menit lagi.",
              },
              {
                target: "איזה קו מגיע לחוף הים?",
                indonesian: "Jalur mana yang ke pantai?",
                ack: "קח את הרכבת הקלה תחנה אחת מזרחה.",
                ackId: "Naik kereta ringan satu stasiun ke arah sana.",
              },
              {
                target: "כל כמה זמן יש רכבת?",
                indonesian: "Keretanya lewat tiap berapa menit?",
                ack: "כל חמש דקות בערך.",
                ackId: "Sekitar lima menit sekali.",
              },
            ],
          },
          {
            prompt: "כבר יש לך כרטיס רב-קו?",
            translationId: "Sudah punya kartu transportasi Rav-Kav?",
            options: [
              {
                target: "כן, יש לי אפליקציה בטלפון.",
                indonesian: "Sudah, aku pakai aplikasi di HP.",
                ack: "מעולה, פשוט סרוק את הקוד בכניסה!",
                ackId: "Mantap, tinggal scan kode di gerbang!",
              },
              {
                target: "איפה קונים כרטיס?",
                indonesian: "Di mana beli tiketnya?",
                ack: "במכונה הכחולה ליד המדרגות.",
                ackId: "Di mesin warna biru dekat tangga.",
              },
              {
                target: "אפשר לשלם עם כרטיס אשראי?",
                indonesian: "Bisa bayar langsung pakai kartu?",
                ack: "כן, אפשר ישר בשער!",
                ackId: "Bisa, langsung aja di gerbang masuk!",
              },
            ],
          },
          {
            prompt: "באיזו תחנה אתה יורד?",
            translationId: "Kamu turun di stasiun mana?",
            options: [
              {
                target: "בתחנת השלום.",
                indonesian: "Di Stasiun HaShalom.",
                ack: "זה רק שתי תחנות מכאן.",
                ackId: "Cuma dua stasiun lagi dari sini.",
              },
              {
                target: "אני צריך להחליף לקו אוטובוס.",
                indonesian: "Aku harus pindah ke bus.",
                ack: "התחנה ממש מחוץ ליציאה הראשית.",
                ackId: "Haltenya persis di luar pintu keluar utama.",
              },
              {
                target: "תודה רבה על העזרה!",
                indonesian: "Terima kasih banyak atas bantuannya!",
                ack: "בכיף, נסיעה טובה!",
                ackId: "Sama-sama, selamat jalan!",
              },
            ],
          },
          {
            prompt: "הנה הרכבת מגיעה! נסיעה טובה!",
            translationId: "Tuh keretanya datang! Selamat menikmati perjalanan!",
            options: [],
          },
        ],
      },
    },
  },
  uk: {
    tutorName: "Olena",
    scenarios: {
      cafe: {
        steps: [
          {
            prompt: "Привіт! Ласкаво просимо до кав'ярні. Що приготувати для вас сьогодні?",
            translationId: "Hai! Selamat datang di kafe. Hari ini mau dibuatkan apa?",
            options: [
              {
                target: "Айс-лате на вівсяному молоці, будь ласка.",
                indonesian: "Satu es latte susu oat, tolong.",
                ack: "Чудово! Зараз зроблю прохолодний айс-лате.",
                ackId: "Mantap! Segera saya buatkan es latte yang segar.",
              },
              {
                target: "Звичайне американо, будь ласка.",
                indonesian: "Satu kopi Americano biasa, tolong.",
                ack: "Звісно, свіжозварена кава!",
                ackId: "Tentu, kopi yang baru diseduh!",
              },
              {
                target: "Чи є у вас зелений чай з м'ятою?",
                indonesian: "Ada teh hijau pakai daun mint?",
                ack: "Так, дуже запашний!",
                ackId: "Ada, harum banget!",
              },
            ],
          },
          {
            prompt: "Будете пити тут чи з собою?",
            translationId: "Minum di sini atau dibawa pulang?",
            options: [
              {
                target: "Тут, дякую.",
                indonesian: "Di sini aja, makasih.",
                ack: "Прекрасно, біля вікна є вільний столик.",
                ackId: "Bagus, dekat jendela ada meja kosong.",
              },
              {
                target: "З собою, будь ласка.",
                indonesian: "Dibawa pulang, tolong.",
                ack: "Добре, зроблю в стаканчику з кришкою.",
                ackId: "Siap, saya taruh di gelas bertutup ya.",
              },
              {
                target: "Тут, і склянку води, будь ласка.",
                indonesian: "Di sini, sama segelas air putih tolong.",
                ack: "Звичайно, зараз принесу!",
                ackId: "Tentu, segera saya bawakan!",
              },
            ],
          },
          {
            prompt: "Маємо свіжі круасани та сирники! Бажаєте щось до кави?",
            translationId: "Kami ada croissant segar dan kue keju syrniki! Mau sekalian?",
            options: [
              {
                target: "Так, один теплий круасан!",
                indonesian: "Ya, satu croissant hangat!",
                ack: "Дуже хрусткий і смачний!",
                ackId: "Renyah dan enak banget!",
              },
              {
                target: "Сьогодні лише каву, дякую.",
                indonesian: "Hari ini kopinya aja, makasih.",
                ack: "Гаразд, спробуєте наступного разу!",
                ackId: "Oke, lain kali dicoba ya!",
              },
              {
                target: "Візьму порцію сирників.",
                indonesian: "Saya ambil satu porsi kue keju syrniki.",
                ack: "З ягідним соусом — ідеально!",
                ackId: "Pakai saus beri — cocok banget!",
              },
            ],
          },
          {
            prompt: "Ось ваше замовлення! Гарного дня!",
            translationId: "Ini pesanan Anda! Semoga harimu indah!",
            options: [],
          },
        ],
      },
      friends: {
        steps: [
          {
            prompt: "Привіт! Дуже приємно познайомитися. Ти давно живеш у цьому районі?",
            translationId: "Hai! Senang banget kenalan. Udah lama tinggal di daerah sini?",
            options: [
              {
                target: "Я переїхав сюди зовсім недавно.",
                indonesian: "Aku baru pindah ke sini belum lama ini.",
                ack: "Ласкаво просимо! Тут дуже затишно.",
                ackId: "Selamat datang! Daerah ini nyaman banget.",
              },
              {
                target: "Я тут у відпустці на пару тижнів.",
                indonesian: "Aku lagi liburan beberapa minggu aja.",
                ack: "Класно! Які місця вже встиг побачити?",
                ackId: "Keren! Udah sempat lihat tempat mana aja?",
              },
              {
                target: "Вже майже рік!",
                indonesian: "Sudah hampir setahun!",
                ack: "О, то ти вже знаєш усі гарні кав'ярні!",
                ackId: "Wah, berarti udah tahu semua kafe keren!",
              },
            ],
          },
          {
            prompt: "Чим любиш займатися на вихідних?",
            translationId: "Akhir pekan suka ngapain?",
            options: [
              {
                target: "Люблю гуляти парком і пити каву.",
                indonesian: "Suka jalan di taman sambil minum kopi.",
                ack: "Я теж! Це найкращий відпочинок.",
                ackId: "Aku juga! Itu cara istirahat paling enak.",
              },
              {
                target: "Читаю книги або дивлюся фільми.",
                indonesian: "Baca buku atau nonton film.",
                ack: "Чудовий спосіб розслабитися!",
                ackId: "Cara bagus buat relaksasi!",
              },
              {
                target: "Готую смачні страви вдома.",
                indonesian: "Masak makanan enak di rumah.",
                ack: "Супер, домашня їжа завжди найкраща!",
                ackId: "Mantap, masakan rumah selalu paling enak!",
              },
            ],
          },
          {
            prompt: "У суботу ми з друзями йдемо вечеряти. Приєднаєшся до нас?",
            translationId: "Sabtu ini kami mau makan malam bareng teman-teman. Mau ikut?",
            options: [
              {
                target: "Із задоволенням! О котрій зустріч?",
                indonesian: "Dengan senang hati! Jam berapa ketemuan?",
                ack: "О сьомій вечора біля площі!",
                ackId: "Jam tujuh malam di dekat alun-alun!",
              },
              {
                target: "Звучить чудово, напишу тобі завтра.",
                indonesian: "Kedengarannya seru, besok aku kabari ya.",
                ack: "Добре, чекатиму на повідомлення!",
                ackId: "Oke, kutunggu pesannya ya!",
              },
              {
                target: "Чи можна взяти друга?",
                indonesian: "Boleh ajak satu teman juga?",
                ack: "Звісно, буде ще веселіше!",
                ackId: "Tentu boleh, bakal makin seru!",
              },
            ],
          },
          {
            prompt: "Було дуже приємно поспілкуватися! До зустрічі!",
            translationId: "Senang banget ngobrol sama kamu! Sampai ketemu lagi!",
            options: [],
          },
        ],
      },
      market: {
        steps: [
          {
            prompt: "Вітаю! Усе свіже й гаряче. Що бажаєте скуштувати?",
            translationId: "Halo! Semuanya segar dan hangat. Mau coba apa?",
            options: [
              {
                target: "Що у вас найсмачніше сьогодні?",
                indonesian: "Hari ini yang paling enak apa?",
                ack: "Наші домашні вареники та пиріжки!",
                ackId: "Pangsit vareniki rumahan dan roti isi hangat kami!",
              },
              {
                target: "Порцію вареників з картоплею, будь ласка.",
                indonesian: "Satu porsi vareniki isi kentang, tolong.",
                ack: "Зараз подам зі сметаною!",
                ackId: "Segera saya sajikan pakai krim lembut!",
              },
              {
                target: "Чи є щось солодке?",
                indonesian: "Ada camilan manis?",
                ack: "Так, млинці з сиром та медом!",
                ackId: "Ada, panekuk isi keju manis dan madu!",
              },
            ],
          },
          {
            prompt: "Додати трохи зелені чи смаженої цибулі?",
            translationId: "Mau tambah daun segar atau bawang goreng?",
            options: [
              {
                target: "Так, зі смаженою цибулькою!",
                indonesian: "Ya, pakai bawang gorengnya!",
                ack: "Так найсмачніше!",
                ackId: "Memang paling enak gitu!",
              },
              {
                target: "Без добавок, дякую.",
                indonesian: "Tanpa tambahan, makasih.",
                ack: "Гаразд!",
                ackId: "Siap!",
              },
              {
                target: "Можна серветки, будь ласка?",
                indonesian: "Boleh minta tisu, tolong?",
                ack: "Ось, будь ласка!",
                ackId: "Ini silakan!",
              },
            ],
          },
          {
            prompt: "Візьмете також теплий узвар або лимонад?",
            translationId: "Sekalian mau minuman buah atau limun?",
            options: [
              {
                target: "Один прохолодний лимонад, будь ласка!",
                indonesian: "Satu limun dingin, tolong!",
                ack: "Ось, дуже освіжає!",
                ackId: "Ini dia, menyegarkan banget!",
              },
              {
                target: "Лише їжу. Скільки з мене?",
                indonesian: "Makanannya aja. Totalnya berapa?",
                ack: "Сто п'ятдесят гривень.",
                ackId: "Seratus lima puluh hryvnia ya.",
              },
              {
                target: "Можна оплатити карткою?",
                indonesian: "Bisa bayar pakai kartu?",
                ack: "Так, прикладайте сюди!",
                ackId: "Bisa, tempelkan di sini!",
              },
            ],
          },
          {
            prompt: "Смачного! Заходьте ще!",
            translationId: "Selamat makan! Mampir lagi ya!",
            options: [],
          },
        ],
      },
      transit: {
        steps: [
          {
            prompt: "Добрий день! Підказати, куди прямує цей поїзд?",
            translationId: "Selamat siang! Perlu kubantu cek arah kereta ini?",
            options: [
              {
                target: "Ця платформа веде до центру?",
                indonesian: "Peron ini mengarah ke pusat kota?",
                ack: "Так, усе вірно! Поїзд буде за дві хвилини.",
                ackId: "Iya benar! Keretanya datang dua menit lagi.",
              },
              {
                target: "Як доїхати до головного вокзалу?",
                indonesian: "Bagaimana cara ke stasiun utama?",
                ack: "Сідайте на червону гілку, три зупинки.",
                ackId: "Naik jalur merah, turun setelah tiga stasiun.",
              },
              {
                target: "Як часто ходять поїзди?",
                indonesian: "Keretanya lewat tiap berapa menit?",
                ack: "Кожні чотири хвилини.",
                ackId: "Setiap empat menit sekali.",
              },
            ],
          },
          {
            prompt: "У вас вже є квиток?",
            translationId: "Sudah punya tiketnya?",
            options: [
              {
                target: "Так, оплачу карткою на турнікеті.",
                indonesian: "Sudah, aku tap kartu bank langsung di gerbang.",
                ack: "Дуже зручно, просто прикладіть до жовтого сканера!",
                ackId: "Praktis banget, tinggal tempel di pemindai kuning!",
              },
              {
                target: "Де можна купити квиток?",
                indonesian: "Di mana bisa beli tiketnya?",
                ack: "У касі або автоматі біля входу.",
                ackId: "Di loket atau mesin dekat pintu masuk.",
              },
              {
                target: "Чи діє квиток на пересадку?",
                indonesian: "Tiketnya berlaku untuk pindah jalur?",
                ack: "Так, поки ви всередині метро!",
                ackId: "Berlaku, selama masih di dalam area stasiun!",
              },
            ],
          },
          {
            prompt: "На якій станції виходите?",
            translationId: "Anda turun di stasiun mana?",
            options: [
              {
                target: "На станції Хрещатик.",
                indonesian: "Di Stasiun Khreshchatyk.",
                ack: "Це зовсім близько, дві зупинки.",
                ackId: "Dekat banget, cuma dua stasiun.",
              },
              {
                target: "Мені потрібна пересадка на синю гілку.",
                indonesian: "Aku perlu pindah ke jalur biru.",
                ack: "Слідуйте за стрілками на платформі.",
                ackId: "Ikuti panah penunjuk di peron ya.",
              },
              {
                target: "Щиро дякую за допомогу!",
                indonesian: "Terima kasih banyak atas bantuannya!",
                ack: "Будь ласка! Щасливої дороги!",
                ackId: "Sama-sama! Selamat jalan!",
              },
            ],
          },
          {
            prompt: "Ось і поїзд прибуває! Гарної поїздки!",
            translationId: "Tuh keretanya datang! Selamat jalan!",
            options: [],
          },
        ],
      },
    },
  },
  ro: {
    tutorName: "Andrei",
    scenarios: {
      cafe: {
        steps: [
          {
            prompt: "Salut! Bine ai venit la cafenea. Ce îți pregătesc astăzi?",
            translationId: "Hai! Selamat datang di kafe. Hari ini mau dibuatkan apa?",
            options: [
              {
                target: "Aș dori un latte cu gheață, te rog.",
                indonesian: "Saya mau satu es latte, tolong.",
                ack: "Sigur! Îl pregătesc imediat.",
                ackId: "Tentu! Segera saya buatkan.",
              },
              {
                target: "Un espresso simplu, te rog.",
                indonesian: "Satu espresso biasa, tolong.",
                ack: "Perfect, cafea proaspăt măcinată!",
                ackId: "Sip, biji kopi yang baru digiling!",
              },
              {
                target: "Aveți ceai verde cu lămâie?",
                indonesian: "Ada teh hijau pakai lemon?",
                ack: "Da, foarte aromat!",
                ackId: "Ada, harum banget!",
              },
            ],
          },
          {
            prompt: "Aici sau la pachet?",
            translationId: "Minum di sini atau dibawa pulang?",
            options: [
              {
                target: "Aici, mulțumesc.",
                indonesian: "Di sini aja, makasih.",
                ack: "Super, avem o masă liberă la fereastră.",
                ackId: "Mantap, ada meja kosong dekat jendela.",
              },
              {
                target: "La pachet, te rog.",
                indonesian: "Dibawa pulang, tolong.",
                ack: "Bineînțeles, pun capac imediat.",
                ackId: "Tentu, saya pasang tutupnya sekarang.",
              },
              {
                target: "Aici, și un pahar cu apă.",
                indonesian: "Di sini, plus segelas air putih.",
                ack: "Cu plăcere, aduc imediat!",
                ackId: "Dengan senang hati, segera saya bawakan!",
              },
            ],
          },
          {
            prompt: "Avem croissante calde și plăcintă cu mere. Vrei ceva dulce?",
            translationId: "Kami ada croissant hangat dan pai apel. Mau yang manis?",
            options: [
              {
                target: "Da, o felie de plăcintă cu mere!",
                indonesian: "Ya, sepotong pai apel!",
                ack: "E încă caldă și cu scorțișoară!",
                ackId: "Masih hangat dengan kayu manis!",
              },
              {
                target: "Doar cafeaua azi, mulțumesc.",
                indonesian: "Hari ini kopinya aja, makasih.",
                ack: "Nicio problemă!",
                ackId: "Nggak masalah!",
              },
              {
                target: "Un croissant simplu, te rog.",
                indonesian: "Satu croissant biasa, tolong.",
                ack: "Croissant crocant, poftim!",
                ackId: "Croissant renyah, ini silakan!",
              },
            ],
          },
          {
            prompt: "Poftim comanda! O zi minunată!",
            translationId: "Ini pesananmu! Semoga harimu indah!",
            options: [],
          },
        ],
      },
      friends: {
        steps: [
          {
            prompt: "Salut! Încântat de cunoștință. Locuiești în cartier?",
            translationId: "Hai! Senang kenalan. Tinggal di daerah sini?",
            options: [
              {
                target: "M-am mutat aici recent.",
                indonesian: "Aku baru pindah ke sini belum lama.",
                ack: "Bine ai venit! Zona asta e foarte faină.",
                ackId: "Selamat datang! Daerah ini asyik banget.",
              },
              {
                target: "Sunt doar în vacanță câteva săptămâni.",
                indonesian: "Aku cuma liburan beberapa minggu.",
                ack: "Super! Ce ți-a plăcut cel mai mult?",
                ackId: "Keren! Apa yang paling kamu suka di sini?",
              },
              {
                target: "De aproape un an!",
                indonesian: "Sudah hampir setahun!",
                ack: "Atunci știi deja cele mai bune locuri!",
                ackId: "Berarti udah tahu semua tempat terbaik dong!",
              },
            ],
          },
          {
            prompt: "Ce îți place să faci în weekend?",
            translationId: "Pas akhir pekan suka ngapain?",
            options: [
              {
                target: "Ies la o cafenea și citesc.",
                indonesian: "Keluar ngopi di kafe sambil baca buku.",
                ack: "Și mie! E așa relaxant.",
                ackId: "Aku juga! Santai banget rasanya.",
              },
              {
                target: "Mă plimb prin parc.",
                indonesian: "Jalan santai di taman.",
                ack: "Parcul e superb dimineața!",
                ackId: "Tamannya cakep banget pas pagi!",
              },
              {
                target: "Gătesc acasă și mă uit la filme.",
                indonesian: "Masak di rumah dan nonton film.",
                ack: "Plan perfect de weekend!",
                ackId: "Rencana akhir pekan yang pas!",
              },
            ],
          },
          {
            prompt: "Sâmbătă ieșim cu prietenii la cină. Vii și tu?",
            translationId: "Sabtu ini kami mau makan malam bareng teman. Kamu ikut?",
            options: [
              {
                target: "Da, cu drag! La ce oră?",
                indonesian: "Mau banget! Jam berapa?",
                ack: "La șapte seara în piața centrală!",
                ackId: "Jam tujuh malam di alun-alun utama!",
              },
              {
                target: "Sună bine, îți scriu mâine.",
                indonesian: "Kedengarannya seru, besok aku kabari ya.",
                ack: "Perfect, aștept mesajul tău!",
                ackId: "Sip, kutunggu pesannya!",
              },
              {
                target: "Pot aduce un prieten?",
                indonesian: "Boleh ajak satu teman juga?",
                ack: "Sigur, cu cât mai mulți, cu atât mai bine!",
                ackId: "Tentu, makin rame makin seru!",
              },
            ],
          },
          {
            prompt: "Mi-a părut bine să vorbim! Ne vedem curând!",
            translationId: "Senang ngobrol sama kamu! Sampai ketemu lagi!",
            options: [],
          },
        ],
      },
      market: {
        steps: [
          {
            prompt: "Bună! Totul e proaspăt azi. Ce ai dori să guști?",
            translationId: "Halo! Semuanya segar hari ini. Mau cicipi apa?",
            options: [
              {
                target: "Care e specialitatea casei?",
                indonesian: "Menu andalan di sini apa?",
                ack: "Covrigii calzi și sarmalele tradiționale!",
                ackId: "Roti pretzel hangat dan gulungan kubis isi tradisional!",
              },
              {
                target: "Vreau doi covrigi cu susan, te rog.",
                indonesian: "Saya mau dua roti wijen hangat, tolong.",
                ack: "Imediat, abia scoși din cuptor!",
                ackId: "Segera, baru keluar dari oven!",
              },
              {
                target: "Aveți ceva vegetarian?",
                indonesian: "Ada menu vegetarian?",
                ack: "Da, plăcintă caldă cu brânză și verdeață!",
                ackId: "Ada, pai hangat isi keju dan rempah!",
              },
            ],
          },
          {
            prompt: "Vrei puțin muștar sau sos alături?",
            translationId: "Mau ditambah sedikit saus di sampingnya?",
            options: [
              {
                target: "Da, puțin sos dulce, te rog.",
                indonesian: "Ya, sedikit saus manis tolong.",
                ack: "Imediat!",
                ackId: "Segera!",
              },
              {
                target: "Simplu, fără sos, mulțumesc.",
                indonesian: "Polosan aja tanpa saus, makasih.",
                ack: "Bine, e delicios și așa.",
                ackId: "Oke, polos juga udah enak.",
              },
              {
                target: "Pot primi câteva șervețele?",
                indonesian: "Boleh minta beberapa tisu?",
                ack: "Poftim!",
                ackId: "Ini silakan!",
              },
            ],
          },
          {
            prompt: "Dorești și o limonadă rece?",
            translationId: "Mau sekalian limun dingin?",
            options: [
              {
                target: "Da, o limonadă cu mentă!",
                indonesian: "Ya, satu limun pakai daun mint!",
                ack: "Super răcoritoare, poftim!",
                ackId: "Segar banget, ini dia!",
              },
              {
                target: "Doar mâncarea. Cât costă?",
                indonesian: "Makanannya aja. Totalnya berapa?",
                ack: "Douăzeci de lei în total.",
                ackId: "Totalnya dua puluh leu ya.",
              },
              {
                target: "Pot plăti cu cardul?",
                indonesian: "Bisa bayar pakai kartu?",
                ack: "Da, atinge cardul aici!",
                ackId: "Bisa, tempel kartunya di sini!",
              },
            ],
          },
          {
            prompt: "Poftă bună și o zi frumoasă!",
            translationId: "Selamat makan dan semoga harimu indah!",
            options: [],
          },
        ],
      },
      transit: {
        steps: [
          {
            prompt: "Salut! Ai nevoie de ajutor să găsești metroul?",
            translationId: "Hai! Butuh bantuan cari arah kereta metro?",
            options: [
              {
                target: "Acest peron merge spre centru?",
                indonesian: "Peron ini mengarah ke pusat kota?",
                ack: "Da, exact! Trenul vine în două minute.",
                ackId: "Iya betul! Keretanya datang dua menit lagi.",
              },
              {
                target: "Ce linie merge la Piața Unirii?",
                indonesian: "Jalur mana yang ke Piața Unirii?",
                ack: "Ia linia M2 albastră.",
                ackId: "Naik jalur M2 warna biru.",
              },
              {
                target: "Cât de des circulă metroul?",
                indonesian: "Metronya lewat tiap berapa menit?",
                ack: "La fiecare patru-cinci minute.",
                ackId: "Setiap empat sampai lima menit.",
              },
            ],
          },
          {
            prompt: "Ai deja cartelă de metrou?",
            translationId: "Sudah punya kartu metro?",
            options: [
              {
                target: "Da, pot plăti cu cardul la turnichet.",
                indonesian: "Sudah, bisa tap kartu bank langsung di gerbang.",
                ack: "Super simplu, doar apropii cardul!",
                ackId: "Praktis banget, tinggal tempel kartunya!",
              },
              {
                target: "Unde este casa de bilete?",
                indonesian: "Di mana loket tiketnya?",
                ack: "Chiar lângă scările rulante.",
                ackId: "Persis di sebelah eskalator.",
              },
              {
                target: "Cartela e valabilă pe toate liniile?",
                indonesian: "Kartunya berlaku untuk semua jalur?",
                ack: "Da, pe toată rețeaua de metrou!",
                ackId: "Berlaku untuk seluruh jaringan metro!",
              },
            ],
          },
          {
            prompt: "La ce stație cobori?",
            translationId: "Kamu turun di stasiun mana?",
            options: [
              {
                target: "La Piața Victoriei.",
                indonesian: "Di Piața Victoriei.",
                ack: "Sunt doar trei stații de aici.",
                ackId: "Cuma tiga stasiun lagi dari sini.",
              },
              {
                target: "Trebuie să schimb linia acolo.",
                indonesian: "Aku harus pindah jalur di sana.",
                ack: "Urmărește indicatoarele galbene.",
                ackId: "Ikuti papan tanda warna kuning ya.",
              },
              {
                target: "Mulțumesc mult pentru ajutor!",
                indonesian: "Terima kasih banyak atas bantuannya!",
                ack: "Cu mare drag, drum bun!",
                ackId: "Sama-sama, selamat jalan!",
              },
            ],
          },
          {
            prompt: "A sosit metroul! Călătorie plăcută!",
            translationId: "Keretanya sudah datang! Selamat jalan!",
            options: [],
          },
        ],
      },
    },
  },
  hu: {
    tutorName: "Bence",
    scenarios: {
      cafe: {
        steps: [
          {
            prompt: "Szia! Üdv a kávézóban. Mit készíthetek ma neked?",
            translationId: "Hai! Selamat datang di kafe. Hari ini mau dibuatkan apa?",
            options: [
              {
                target: "Egy jegeskávét kérek szépen.",
                indonesian: "Satu es kopi, tolong.",
                ack: "Máris készítem a finom jegeskávét!",
                ackId: "Segera saya buatkan es kopi yang enak!",
              },
              {
                target: "Egy cappuccinót zabtejjel, köszönöm.",
                indonesian: "Satu cappuccino pakai susu oat, makasih.",
                ack: "Nagyszerű választás, máris habosítom!",
                ackId: "Pilihan mantap, segera saya buatkan busanya!",
              },
              {
                target: "Van zöld teájuk?",
                indonesian: "Ada teh hijau?",
                ack: "Igen, friss jázminos zöld tea!",
                ackId: "Ada, teh hijau melati yang segar!",
              },
            ],
          },
          {
            prompt: "Itt fogyasztod vagy elvitelre lesz?",
            translationId: "Minum di sini atau dibawa pulang?",
            options: [
              {
                target: "Itt fogyasztom, köszönöm.",
                indonesian: "Minum di sini, makasih.",
                ack: "Szuper, az ablaknál van szabad asztal.",
                ackId: "Mantap, dekat jendela ada meja kosong.",
              },
              {
                target: "Elvitelre kérem.",
                indonesian: "Dibawa pulang ya.",
                ack: "Rendben, fedeles pohárba teszem.",
                ackId: "Baik, saya taruh di gelas bertutup ya.",
              },
              {
                target: "Itt, és egy pohár vizet is kérek.",
                indonesian: "Di sini, plus segelas air putih juga.",
                ack: "Természetesen, máris hozom!",
                ackId: "Tentu, segera saya bawakan!",
              },
            ],
          },
          {
            prompt: "Van friss kakaós csiga és rétes! Kérsz hozzá egyet?",
            translationId: "Ada roti gulung cokelat hangat dan strudel! Mau sekalian?",
            options: [
              {
                target: "Igen, egy meleg kakaós csigát kérek!",
                indonesian: "Ya, satu roti cokelat hangat!",
                ack: "Még langyos, isteni finom!",
                ackId: "Masih hangat, enak banget!",
              },
              {
                target: "Ma csak a kávét kérem, köszi.",
                indonesian: "Hari ini kopinya aja, makasih.",
                ack: "Semmi gond!",
                ackId: "Nggak masalah!",
              },
              {
                target: "Meggyes rétes van még?",
                indonesian: "Strudel cerinya masih ada?",
                ack: "Igen, frissen sült!",
                ackId: "Ada, baru matang!",
              },
            ],
          },
          {
            prompt: "Parancsolj! Jó étvágyat és szép napot!",
            translationId: "Ini silakan! Selamat menikmati dan semoga harimu indah!",
            options: [],
          },
        ],
      },
      friends: {
        steps: [
          {
            prompt: "Szia! Örülök, hogy megismerlek. Régóta laksz errefelé?",
            translationId: "Hai! Senang kenalan. Udah lama tinggal di sekitar sini?",
            options: [
              {
                target: "Nemrég költöztem ide.",
                indonesian: "Aku baru pindah ke sini belum lama.",
                ack: "Üdv a környéken! Nagyon hangulatos hely.",
                ackId: "Selamat datang! Daerah ini suasananya asyik banget.",
              },
              {
                target: "Csak pár hétre jöttem nyaralni.",
                indonesian: "Aku cuma liburan beberapa minggu aja.",
                ack: "De jó! Mit láttál már a városból?",
                ackId: "Serunya! Udah lihat apa aja di kota ini?",
              },
              {
                target: "Már majdnem egy éve!",
                indonesian: "Sudah hampir satu tahun!",
                ack: "Akkor már biztos ismered a legjobb helyeket!",
                ackId: "Berarti udah tahu semua tempat terbaik dong!",
              },
            ],
          },
          {
            prompt: "Mit szeretsz csinálni hétvégén?",
            translationId: "Pas akhir pekan suka ngapain?",
            options: [
              {
                target: "Szeretek kávézókba járni és olvasni.",
                indonesian: "Aku suka ke kafe dan baca buku.",
                ack: "Én is! A sarkon van egy szuper könyves kávézó.",
                ackId: "Aku juga! Di pojok jalan ada kafe buku keren.",
              },
              {
                target: "Sétálok a Duna-parton vagy a parkban.",
                indonesian: "Jalan santai di tepi sungai atau taman.",
                ack: "Naplementekor gyönyörű a kilátás!",
                ackId: "Pas matahari terbenam pemandangannya cantik banget!",
              },
              {
                target: "Főzök otthon és filmet nézek.",
                indonesian: "Masak di rumah dan nonton film.",
                ack: "Tökéletes pihenés!",
                ackId: "Istirahat yang pas banget!",
              },
            ],
          },
          {
            prompt: "Szombaton vacsorázunk a barátokkal. Van kedved jönni?",
            translationId: "Sabtu ini kami mau makan malam bareng teman-teman. Mau ikut?",
            options: [
              {
                target: "Persze! Hánykor találkozunk?",
                indonesian: "Mau dong! Jam berapa ketemuan?",
                ack: "Este hétkor a főtéren!",
                ackId: "Jam tujuh malam di alun-alun utama!",
              },
              {
                target: "Jól hangzik, holnap írok neked.",
                indonesian: "Kedengarannya seru, besok aku kabari ya.",
                ack: "Szuper, várom az üzeneted!",
                ackId: "Sip, kutunggu pesannya!",
              },
              {
                target: "Hozhatok egy barátot is?",
                indonesian: "Boleh ajak satu teman juga?",
                ack: "Természetesen, minél többen vagyunk, annál jobb!",
                ackId: "Tentu boleh, makin rame makin seru!",
              },
            ],
          },
          {
            prompt: "Nagyon jó volt beszélgetni! Hamarosan találkozunk!",
            translationId: "Senang banget ngobrol sama kamu! Sampai ketemu lagi!",
            options: [],
          },
        ],
      },
      market: {
        steps: [
          {
            prompt: "Szia! Minden friss és forró ma. Mit kóstolnál meg?",
            translationId: "Hai! Semuanya segar dan hangat hari ini. Mau cicipi apa?",
            options: [
              {
                target: "Mi itt a legnépszerűbb étel?",
                indonesian: "Menu paling populer di sini apa?",
                ack: "A ropogós lángos sajttal és tejföllel!",
                ackId: "Roti goreng langos renyah pakai keju dan krim asam!",
              },
              {
                target: "Egy sajtos-tejfölös lángost kérek.",
                indonesian: "Minta satu langos keju dan krim asam.",
                ack: "Máris sütöm frissen!",
                ackId: "Segera saya goreng hangat!",
              },
              {
                target: "Van valami édesség is?",
                indonesian: "Ada camilan manis juga?",
                ack: "Igen, friss fahéjas kürtőskalács!",
                ackId: "Ada, kue cerobong kayu manis hangat!",
              },
            ],
          },
          {
            prompt: "Kérsz rá egy kis fokhagymás szószt?",
            translationId: "Mau dikasih sedikit saus bawang putih?",
            options: [
              {
                target: "Igen, egy keveset kérek!",
                indonesian: "Ya, kasih sedikit ya!",
                ack: "Ettől lesz igazán finom!",
                ackId: "Ini yang bikin makin mantap!",
              },
              {
                target: "Fokhagyma nélkül, köszönöm.",
                indonesian: "Tanpa bawang putih, makasih.",
                ack: "Rendben!",
                ackId: "Sip!",
              },
              {
                target: "Kaphatok pár szalvétát?",
                indonesian: "Boleh minta beberapa tisu?",
                ack: "Tessék!",
                ackId: "Ini silakan!",
              },
            ],
          },
          {
            prompt: "Kérsz mellé egy hideg bodzaszörpöt?",
            translationId: "Mau sekalian minuman sirup elderflower dingin?",
            options: [
              {
                target: "Igen, az nagyon jól esik!",
                indonesian: "Ya, itu segar banget kayaknya!",
                ack: "Tessék, jéghidegen!",
                ackId: "Ini dia, dingin segar!",
              },
              {
                target: "Köszönöm, ennyi elég. Mennyi lesz?",
                indonesian: "Makasih, segini cukup. Totalnya berapa?",
                ack: "Kétezer forint összesen.",
                ackId: "Totalnya dua ribu forint ya.",
              },
              {
                target: "Lehet kártyával fizetni?",
                indonesian: "Bisa bayar pakai kartu?",
                ack: "Igen, érintsd ide a kártyát!",
                ackId: "Bisa, tempel kartunya di sini!",
              },
            ],
          },
          {
            prompt: "Jó étvágyat! Gyere máskor is!",
            translationId: "Selamat makan! Mampir lagi lain kali ya!",
            options: [],
          },
        ],
      },
      transit: {
        steps: [
          {
            prompt: "Szia! Segíthetek megtalálni a megfelelő vonatot?",
            translationId: "Hai! Bisa kubantu cari kereta yang tepat?",
            options: [
              {
                target: "Ez a peron a belvárosba megy?",
                indonesian: "Peron ini menuju ke pusat kota?",
                ack: "Igen, pontosan! Két perc múlva jön a metró.",
                ackId: "Iya betul! Keretanya datang dua menit lagi.",
              },
              {
                target: "Melyik vonal megy a Parlamenthez?",
                indonesian: "Jalur mana yang ke gedung Parlemen?",
                ack: "A piros M2-es metróval két megálló.",
                ackId: "Naik metro M2 jalur merah, dua halte aja.",
              },
              {
                target: "Milyen gyakran jár a metró?",
                indonesian: "Metronya lewat tiap berapa menit?",
                ack: "Három-négy percenként.",
                ackId: "Setiap tiga sampai empat menit.",
              },
            ],
          },
          {
            prompt: "Van már jegyed vagy bérleted?",
            translationId: "Sudah punya tiket atau kartu pass?",
            options: [
              {
                target: "Igen, megvan a mobiljegyem.",
                indonesian: "Sudah, punya tiket di HP.",
                ack: "Nagyszerű, csak olvasd be a kódot!",
                ackId: "Mantap, tinggal scan kodenya aja!",
              },
              {
                target: "Hol van a jegyautomata?",
                indonesian: "Di mana mesin tiketnya?",
                ack: "Közvetlenül a lépcső mellett.",
                ackId: "Persis di sebelah tangga itu.",
              },
              {
                target: "Érvényesíteni kell a papírjegyet?",
                indonesian: "Tiket kertasnya harus divalidasi di mesin?",
                ack: "Igen, a narancssárga készülékben.",
                ackId: "Iya, masukkan ke mesin warna oranye itu.",
              },
            ],
          },
          {
            prompt: "Melyik megállónál szállsz le?",
            translationId: "Kamu turun di halte mana?",
            options: [
              {
                target: "A Deák Ferenc téren.",
                indonesian: "Di Deák Ferenc tér.",
                ack: "Onnan minden irányba át lehet szállni.",
                ackId: "Dari situ bisa pindah ke semua jalur dengan mudah.",
              },
              {
                target: "Át kell szállnom a villamosra.",
                indonesian: "Aku harus pindah ke trem.",
                ack: "Kövesd a kijárati táblákat felfelé.",
                ackId: "Ikuti aja papan pintu keluar ke atas.",
              },
              {
                target: "Nagyon köszönöm a segítséget!",
                indonesian: "Terima kasih banyak atas bantuannya!",
                ack: "Igazán nincs mit, jó utat!",
                ackId: "Sama-sama, selamat jalan!",
              },
            ],
          },
          {
            prompt: "Itt is jön a metró! Jó utazást!",
            translationId: "Tuh metronya datang! Selamat menikmati perjalanan!",
            options: [],
          },
        ],
      },
    },
  },
  ms: {
    tutorName: "Aiman",
    scenarios: {
      cafe: {
        steps: [
          {
            prompt: "Hai, selamat datang! Hari ni nak minum apa?",
            translationId: "Hai, selamat datang! Hari ini mau minum apa?",
            options: [
              {
                target: "Kopi ais satu, kurang manis ya.",
                indonesian: "Es kopi satu, kurangi manisnya ya.",
                ack: "Baik! Kopi ais kaw kurang manis siap kejap lagi.",
                ackId: "Siap! Es kopi kental kurang manis segera jadi.",
              },
              {
                target: "Teh tarik panas satu, tolong.",
                indonesian: "Teh tarik panas satu, tolong.",
                ack: "Mantap! Teh tarik berbuih tinggi datang!",
                ackId: "Mantap! Teh tarik berbusa lembut segera datang!",
              },
              {
                target: "Ada jus tembikai segar tak?",
                indonesian: "Ada jus semangka segar nggak?",
                ack: "Ada, baru kisar sejuk-sejuk!",
                ackId: "Ada, baru diblender dingin segar!",
              },
            ],
          },
          {
            prompt: "Nak minum sini ke atau bungkus bawa balik?",
            translationId: "Mau minum di sini atau dibungkus bawa pulang?",
            options: [
              {
                target: "Minum di sini je.",
                indonesian: "Minum di sini aja.",
                ack: "Boleh, duduk dekat tepi tingkap tu selesa.",
                ackId: "Boleh, duduk dekat jendela itu nyaman.",
              },
              {
                target: "Bungkus bawa balik ya.",
                indonesian: "Bungkus bawa pulang ya.",
                ack: "Okay, saya ikat tepi kemas-kemas!",
                ackId: "Oke, saya bungkus rapi ya!",
              },
              {
                target: "Minum sini, nak air suam segelas juga.",
                indonesian: "Minum sini, minta air hangat segelas juga.",
                ack: "Boleh sangat, saya bawa sekali!",
                ackId: "Boleh banget, saya bawakan sekalian!",
              },
            ],
          },
          {
            prompt: "Kami ada roti bakar kaya dengan karipap panas. Nak tambah?",
            translationId: "Kami ada roti bakar srikaya sama pastel panas. Mau tambah?",
            options: [
              {
                target: "Boleh, roti bakar kaya satu set!",
                indonesian: "Boleh, roti bakar srikaya satu porsi!",
                ack: "Pilihan terbaik, rangup dan wangi!",
                ackId: "Pilihan mantap, renyah dan wangi!",
              },
              {
                target: "Hari ni air je dulu, terima kasih.",
                indonesian: "Hari ini minumannya aja dulu, makasih.",
                ack: "Tak ada hal, lain kali cuba ya!",
                ackId: "Nggak masalah, lain kali coba ya!",
              },
              {
                target: "Karipap dua biji ya.",
                indonesian: "Pastel dua biji ya.",
                ack: "Siap, masih panas dari kuali!",
                ackId: "Siap, masih hangat baru diangkat!",
              },
            ],
          },
          {
            prompt: "Ini pesanan awak! Jemput minum dan selamat beraktiviti!",
            translationId: "Ini pesanan kamu! Selamat menikmati dan semangat beraktivitas!",
            options: [],
          },
        ],
      },
      friends: {
        steps: [
          {
            prompt: "Hai! Seronok jumpa awak. Dah lama duduk kawasan ni?",
            translationId: "Hai! Senang ketemu kamu. Udah lama tinggal di daerah sini?",
            options: [
              {
                target: "Baru je pindah ke sini tak lama dulu.",
                indonesian: "Baru aja pindah ke sini belum lama.",
                ack: "Selamat datang! Kawasan ni banyak kedai makan sedap.",
                ackId: "Selamat datang! Daerah ini banyak tempat makan enak.",
              },
              {
                target: "Datang bercuti beberapa minggu je.",
                indonesian: "Cuma liburan beberapa minggu aja.",
                ack: "Bestnya! Dah pergi jalan-jalan mana je?",
                ackId: "Asyiknya! Udah jalan-jalan ke mana aja?",
              },
              {
                target: "Dah hampir setahun dah!",
                indonesian: "Udah hampir setahun!",
                ack: "Wah, mesti dah hafal semua tempat menarik!",
                ackId: "Wah, pasti udah hafal semua tempat seru!",
              },
            ],
          },
          {
            prompt: "Hujung minggu biasanya awak buat apa untuk rehat?",
            translationId: "Akhir pekan biasanya ngapain buat santai?",
            options: [
              {
                target: "Suka lepak kafe sambil baca buku.",
                indonesian: "Suka nongkrong di kafe sambil baca buku.",
                ack: "Sama lah kita! Nanti boleh lepak sekali.",
                ackId: "Sama banget! Nanti bisa nongkrong bareng.",
              },
              {
                target: "Jalan santai dekat taman atau bersukan.",
                indonesian: "Jalan santai di taman atau olahraga.",
                ack: "Pagi-pagi kat taman memang segar udara dia!",
                ackId: "Pagi-pagi di taman udaranya segar banget!",
              },
              {
                target: "Masak kat rumah dan tengok filem.",
                indonesian: "Masak di rumah dan nonton film.",
                ack: "Santai habis tu!",
                ackId: "Santai banget tuh!",
              },
            ],
          },
          {
            prompt: "Sabtu malam ni kami nak makan satay dengan kawan-kawan. Nak ikut?",
            translationId: "Sabtu malam ini kami mau makan sate bareng teman-teman. Mau ikut?",
            options: [
              {
                target: "Nak! Pukul berapa dan jumpa kat mana?",
                indonesian: "Mau dong! Jam berapa dan ketemu di mana?",
                ack: "Pukul lapan malam kat dataran utama!",
                ackId: "Jam delapan malam di alun-alun utama!",
              },
              {
                target: "Bunyi best, esok saya mesej awak ya.",
                indonesian: "Kedengarannya seru, besok aku kabari ya.",
                ack: "Okay, nanti WhatsApp je!",
                ackId: "Sip, kabari lewat chat aja nanti!",
              },
              {
                target: "Boleh bawa seorang kawan sekali tak?",
                indonesian: "Boleh ajak satu teman juga nggak?",
                ack: "Boleh sangat, lagi ramai lagi meriah!",
                ackId: "Boleh banget, makin rame makin seru!",
              },
            ],
          },
          {
            prompt: "Seronok borak dengan awak! Jumpa lagi nanti ya!",
            translationId: "Seru ngobrol sama kamu! Sampai ketemu lagi nanti ya!",
            options: [],
          },
        ],
      },
      market: {
        steps: [
          {
            prompt: "Mari singgah! Semua panas-panas lagi ni. Nak makan apa?",
            translationId: "Mari mampir! Semuanya masih hangat nih. Mau makan apa?",
            options: [
              {
                target: "Apa menu paling laku kat sini?",
                indonesian: "Menu paling laris di sini apa?",
                ack: "Nasi lemak ayam berempah dan char kuey teow!",
                ackId: "Nasi lemak ayam goreng rempah dan kwetiau goreng kami!",
              },
              {
                target: "Nasi lemak biasa satu bungkus ya.",
                indonesian: "Nasi lemak biasa satu bungkus ya.",
                ack: "Siap! Sambal lebih sikit nak?",
                ackId: "Siap! Mau sambalnya agak banyak?",
              },
              {
                target: "Ada makanan yang tak pedas tak?",
                indonesian: "Ada makanan yang nggak pedas?",
                ack: "Ada bihun sup hangat yang sedap!",
                ackId: "Ada bihun kuah kaldu hangat yang enak!",
              },
            ],
          },
          {
            prompt: "Nak pedas macam mana?",
            translationId: "Mau pedasnya seberapa?",
            options: [
              {
                target: "Pedas sikit je, cukup rasa.",
                indonesian: "Pedas dikit aja biar pas.",
                ack: "Okay, cun sangat!",
                ackId: "Sip, pas banget!",
              },
              {
                target: "Tak nak pedas langsung ya.",
                indonesian: "Nggak usah pedas sama sekali ya.",
                ack: "Baik, saya asingkan sambalnya!",
                ackId: "Baik, saya pisahkan sambalnya ya!",
              },
              {
                target: "Boleh tambah kacang dan ikan bilis?",
                indonesian: "Boleh tambah kacang sama ikan teri?",
                ack: "Boleh, saya bagi lebih sikit!",
                ackId: "Boleh, saya kasih lebih ya!",
              },
            ],
          },
          {
            prompt: "Nak tambah sirap bandung atau air kelapa sejuk?",
            translationId: "Mau tambah es sirup bandung atau es kelapa dingin?",
            options: [
              {
                target: "Air kelapa sejuk satu, sedap tu!",
                indonesian: "Es kelapa dingin satu, enak tuh!",
                ack: "Ni dia, segar betul!",
                ackId: "Ini dia, segar banget!",
              },
              {
                target: "Cukup ni je. Semua sekali berapa ringgit?",
                indonesian: "Cukup segini aja. Total semuanya berapa?",
                ack: "Semua sepuluh ringgit je.",
                ackId: "Semuanya sepuluh ringgit aja.",
              },
              {
                target: "Boleh bayar guna QR tak?",
                indonesian: "Bisa bayar pakai scan QR?",
                ack: "Boleh, scan je kod kat depan ni!",
                ackId: "Bisa, scan aja kodenya di depan sini!",
              },
            ],
          },
          {
            prompt: "Terima kasih! Jemput makan dan datang lagi ya!",
            translationId: "Terima kasih! Selamat makan dan mampir lagi ya!",
            options: [],
          },
        ],
      },
      transit: {
        steps: [
          {
            prompt: "Hai! Nak saya tolong carikan platform tren?",
            translationId: "Hai! Mau kubantu cari peron keretanya?",
            options: [
              {
                target: "Platform ni menghala ke pusat bandar ke?",
                indonesian: "Peron ini mengarah ke pusat kota ya?",
                ack: "Ya betul! Tren seterusnya tiba dalam dua minit.",
                ackId: "Iya betul! Kereta berikutnya datang dua menit lagi.",
              },
              {
                target: "Nak ke KLCC kena naik laluan mana?",
                indonesian: "Kalau ke KLCC harus naik jalur mana?",
                ack: "Naik laluan merah jambu terus ke sana.",
                ackId: "Naik jalur merah muda langsung ke sana.",
              },
              {
                target: "Berapa minit sekali tren datang?",
                indonesian: "Tiap berapa menit keretanya lewat?",
                ack: "Setiap empat minit sekali waktu sekarang.",
                ackId: "Setiap empat menit sekali jam segini.",
              },
            ],
          },
          {
            prompt: "Dah ada kad perjalanan ke?",
            translationId: "Sudah punya kartu perjalanan?",
            options: [
              {
                target: "Dah, saya ada kad Touch 'n Go.",
                indonesian: "Sudah, ada kartu Touch 'n Go.",
                ack: "Senang, sentuh je kat pintu masuk!",
                ackId: "Gampang, tinggal tap aja di pintu masuk!",
              },
              {
                target: "Kat mana mesin beli token?",
                indonesian: "Di mana mesin beli tokennya?",
                ack: "Kat sebelah kiri tangga utama tu.",
                ackId: "Di sebelah kiri tangga utama itu.",
              },
              {
                target: "Boleh guna kad debit terus tak?",
                indonesian: "Bisa langsung pakai kartu debit?",
                ack: "Ya, boleh imbas di laluan bertanda khas!",
                ackId: "Bisa, tap di gerbang bertanda khusus!",
              },
            ],
          },
          {
            prompt: "Nanti nak turun kat stesen mana?",
            translationId: "Nanti mau turun di stasiun mana?",
            options: [
              {
                target: "Kat Stesen Sentral.",
                indonesian: "Di Stasiun Sentral.",
                ack: "Tiga hentian je lagi dari sini.",
                ackId: "Cuma tiga pemberhentian lagi dari sini.",
              },
              {
                target: "Kena tukar tren kat stesen depan.",
                indonesian: "Harus pindah kereta di stasiun depan.",
                ack: "Ikut je papan tanda kuning bila turun nanti.",
                ackId: "Ikuti aja papan tanda kuning pas turun nanti.",
              },
              {
                target: "Terima kasih banyak sebab tolong!",
                indonesian: "Terima kasih banyak sudah membantu!",
                ack: "Sama-sama, selamat jalan!",
                ackId: "Sama-sama, selamat jalan!",
              },
            ],
          },
          {
            prompt: "Tu tren dah sampai! Hati-hati dalam perjalanan!",
            translationId: "Tuh keretanya sudah tiba! Hati-hati di jalan!",
            options: [],
          },
        ],
      },
    },
  },
  tl: {
    tutorName: "Marco",
    scenarios: {
      cafe: {
        steps: [
          {
            prompt: "Kamusta! Welcome sa café. Ano ang gusto mong i-order ngayon?",
            translationId: "Halo! Selamat datang di kafe. Mau pesan apa hari ini?",
            options: [
              {
                target: "Isang iced Spanish latte, please.",
                indonesian: "Satu es Spanish latte, tolong.",
                ack: "Sige! Gagawa ako ng masarap na iced latte.",
                ackId: "Siap! Saya buatkan es latte yang enak ya.",
              },
              {
                target: "Gusto ko ng brewed coffee lang.",
                indonesian: "Saya mau kopi seduh biasa aja.",
                ack: "Classic! Bagong timpla iyan.",
                ackId: "Klasik! Baru selesai diseduh tuh.",
              },
              {
                target: "Mayroon ba kayong iced matcha?",
                indonesian: "Ada es matcha?",
                ack: "Oo naman, paborito iyan dito!",
                ackId: "Ada dong, itu favorit di sini!",
              },
            ],
          },
          {
            prompt: "Dito mo ba iinumin o take-out?",
            translationId: "Mau diminum di sini atau dibawa pulang?",
            options: [
              {
                target: "Dito na lang, salamat.",
                indonesian: "Di sini aja, makasih.",
                ack: "Sige, may bakanteng mesa sa tabi ng bintana.",
                ackId: "Siap, ada meja kosong di dekat jendela.",
              },
              {
                target: "Take-out po, please.",
                indonesian: "Dibawa pulang aja, tolong.",
                ack: "Okay, ilalagay ko sa to-go cup.",
                ackId: "Oke, saya taruh di gelas bawa pulang ya.",
              },
              {
                target: "Dito, at isang basong tubig na rin.",
                indonesian: "Di sini, plus segelas air putih juga.",
                ack: "Walang problema, dadalhin ko rin!",
                ackId: "Nggak masalah, saya bawakan sekalian!",
              },
            ],
          },
          {
            prompt: "Bagong luto ang ensaymada namin! Gusto mo bang dagdagan ng isa?",
            translationId: "Roti keju manis ensaymada kami baru matang! Mau tambah satu?",
            options: [
              {
                target: "Oo, mukhang masarap iyan!",
                indonesian: "Iya, kelihatannya enak banget!",
                ack: "Mainit-init pa at malambot!",
                ackId: "Masih hangat dan lembut banget!",
              },
              {
                target: "Kape na lang muna ngayon, salamat.",
                indonesian: "Kopinya aja dulu hari ini, makasih.",
                ack: "Sige, sa susunod na lang!",
                ackId: "Oke, lain kali aja ya!",
              },
              {
                target: "May croissant ba kayo?",
                indonesian: "Ada croissant juga?",
                ack: "Oo, crispy pa!",
                ackId: "Ada, masih renyah banget!",
              },
            ],
          },
          {
            prompt: "Ito na ang order mo! Enjoy at magandang araw!",
            translationId: "Ini pesananmu! Selamat menikmati dan semoga harimu indah!",
            options: [],
          },
        ],
      },
      friends: {
        steps: [
          {
            prompt: "Uy, kamusta! Nice to meet you. Matagal ka na bang nakatira rito?",
            translationId: "Hai, apa kabar! Senang kenalan. Udah lama tinggal di sekitar sini?",
            options: [
              {
                target: "Kalilipat ko lang dito kamakailan.",
                indonesian: "Baru aja pindah ke sini belum lama.",
                ack: "Welcome sa neighborhood! Masaya rito.",
                ackId: "Selamat datang! Asyik banget tinggal di sini.",
              },
              {
                target: "Nagbabakasyon lang ako ng ilang linggo.",
                indonesian: "Cuma liburan beberapa minggu aja.",
                ack: "Astig! Anong paborito mong lugar dito?",
                ackId: "Keren! Tempat favoritmu di sini mana?",
              },
              {
                target: "Mag-iisang taon na rin!",
                indonesian: "Udah hampir setahun juga!",
                ack: "Ayos, alam mo na pala ang magagandang kainan!",
                ackId: "Mantap, berarti udah hafal tempat makan enak!",
              },
            ],
          },
          {
            prompt: "Ano ang madalas mong gawin tuwing weekend?",
            translationId: "Pas akhir pekan biasanya ngapain?",
            options: [
              {
                target: "Mahilig akong magkape at magbasa ng libro.",
                indonesian: "Aku suka ngopi di kafe dan baca buku.",
                ack: "Ako rin! Ang sarap mag-relax sa tahimik na café.",
                ackId: "Aku juga! Enak banget santai di kafe yang tenang.",
              },
              {
                target: "Naglalakad ako sa parke tuwing umaga.",
                indonesian: "Jalan pagi di taman.",
                ack: "Presko ang hangin doon!",
                ackId: "Udaranya segar banget di sana!",
              },
              {
                target: "Nagluluto at nanonood ng pelikula sa bahay.",
                indonesian: "Masak dan nonton film di rumah.",
                ack: "Chill weekend lang, solid!",
                ackId: "Akhir pekan santai, mantap!",
              },
            ],
          },
          {
            prompt: "Kakain kami ng mga kaibigan sa Sabado. Gusto mong sumama?",
            translationId: "Sabtu ini kami mau makan bareng teman-teman. Mau ikut?",
            options: [
              {
                target: "Oo naman! Anong oras tayo magkikita?",
                indonesian: "Mau dong! Jam berapa kita ketemuan?",
                ack: "Alas-siyete ng gabi sa main plaza!",
                ackId: "Jam tujuh malam di alun-alun utama!",
              },
              {
                target: "Sige, ite-text kita bukas para sigurado.",
                indonesian: "Sip, besok aku kabari pastinya ya.",
                ack: "Okay, hintayin ko message mo!",
                ackId: "Oke, kutunggu pesannya ya!",
              },
              {
                target: "Puwede ba akong magsama ng kaibigan?",
                indonesian: "Boleh ajak satu teman juga?",
                ack: "Oo naman, mas marami mas masaya!",
                ackId: "Boleh banget, makin rame makin seru!",
              },
            ],
          },
          {
            prompt: "Ang saya mo kausap! Kitakits ulit soon!",
            translationId: "Seru banget ngobrol sama kamu! Sampai ketemu lagi segera!",
            options: [],
          },
        ],
      },
      market: {
        steps: [
          {
            prompt: "Halika na! Bagong luto lahat ngayon. Anong gusto mong kainin?",
            translationId: "Mari mampir! Semuanya baru matang hari ini. Mau makan apa?",
            options: [
              {
                target: "Ano ang bestseller ninyo rito?",
                indonesian: "Menu paling laris di sini apa?",
                ack: "Ang crispy lumpia at mainit na pancit namin!",
                ackId: "Lumpia renyah dan mie goreng pancit hangat kami!",
              },
              {
                target: "Isang order ng lumpiang shanghai, please.",
                indonesian: "Satu porsi lumpia goreng renyah, tolong.",
                ack: "Sige, bagong prito iyan!",
                ackId: "Siap, baru selesai digoreng tuh!",
              },
              {
                target: "Mayroon bang walang karne?",
                indonesian: "Ada menu tanpa daging?",
                ack: "Oo, may lumpiang gulay kami na sariwa!",
                ackId: "Ada, lumpia sayur segar!",
              },
            ],
          },
          {
            prompt: "Gusto mo ba ng matamis na sauce o maanghang?",
            translationId: "Mau pakai saus manis atau pedas?",
            options: [
              {
                target: "Matamis na sauce lang, please.",
                indonesian: "Saus manis aja, tolong.",
                ack: "Okay, bagay na bagay iyan!",
                ackId: "Sip, cocok banget itu!",
              },
              {
                target: "Kaunting anghang lang para sakto.",
                indonesian: "Pedas dikit aja biar pas.",
                ack: "Masarap iyan!",
                ackId: "Enak banget tuh!",
              },
              {
                target: "Puwede bang ihiwalay ang sauce?",
                indonesian: "Boleh sausnya dipisah aja?",
                ack: "Sige, ilalagay ko sa maliit na cup.",
                ackId: "Boleh, saya taruh di wadah kecil ya.",
              },
            ],
          },
          {
            prompt: "Gusto mo ring uminom ng malamig na buko juice?",
            translationId: "Mau sekalian minum es air kelapa muda?",
            options: [
              {
                target: "Oo, isang malamig na buko juice!",
                indonesian: "Ya, satu es air kelapa dingin!",
                ack: "Ito na, sobrang nakakapresko!",
                ackId: "Ini dia, segar banget!",
              },
              {
                target: "Okay na ako dito. Magkano lahat?",
                indonesian: "Cukup segini aja. Totalnya berapa?",
                ack: "Isang daang piso lahat.",
                ackId: "Seratus peso semuanya.",
              },
              {
                target: "Tumatanggap ba kayo ng GCash?",
                indonesian: "Terima pembayaran QR / dompet digital?",
                ack: "Oo, i-scan lang ang QR code dito!",
                ackId: "Bisa, tinggal scan kode QR di sini!",
              },
            ],
          },
          {
            prompt: "Kain nang mabuti! Balik ka ulit!",
            translationId: "Selamat makan! Mampir lagi nanti ya!",
            options: [],
          },
        ],
      },
      transit: {
        steps: [
          {
            prompt: "Uy, kailangan mo ba ng tulong sa direksyon ng tren?",
            translationId: "Hai, butuh bantuan cari arah kereta?",
            options: [
              {
                target: "Papunta ba sa city center ang platform na ito?",
                indonesian: "Peron ini menuju ke pusat kota?",
                ack: "Oo, tama ka! Darating na ang tren sa dalawang minuto.",
                ackId: "Iya betul! Keretanya datang dua menit lagi.",
              },
              {
                target: "Saan sasakay papuntang Ayala?",
                indonesian: "Naik dari mana kalau mau ke Ayala?",
                ack: "Sumakay ka sa kabilang linya, tatlong istasyon lang.",
                ackId: "Naik jalur di seberang, cuma tiga stasiun aja.",
              },
              {
                target: "Gaano kadalas dumaan ang tren?",
                indonesian: "Tiap berapa menit keretanya lewat?",
                ack: "Tuwing apat na minuto ngayon.",
                ackId: "Setiap empat menit sekarang.",
              },
            ],
          },
          {
            prompt: "May ticket ka na ba?",
            translationId: "Sudah punya tiketnya?",
            options: [
              {
                target: "Oo, may Beep card na ako.",
                indonesian: "Sudah, ada kartu Beep.",
                ack: "Ayos, i-tap mo lang sa gate!",
                ackId: "Mantap, tinggal tap aja di gerbang masuk!",
              },
              {
                target: "Saan puwedeng bumili ng ticket?",
                indonesian: "Di mana bisa beli tiketnya?",
                ack: "Doon sa ticket booth malapit sa hagdan.",
                ackId: "Di loket tiket dekat tangga itu.",
              },
              {
                target: "Puwede bang mag-load dito?",
                indonesian: "Bisa isi saldo kartu di sini?",
                ack: "Oo, sa blue machine sa tabi ng entrance.",
                ackId: "Bisa, di mesin biru sebelah pintu masuk.",
              },
            ],
          },
          {
            prompt: "Saang istasyon ka bababa?",
            translationId: "Kamu mau turun di stasiun mana?",
            options: [
              {
                target: "Sa Central Station.",
                indonesian: "Di Stasiun Sentral.",
                ack: "Dalawang istasyon na lang mula rito.",
                ackId: "Tinggal dua stasiun lagi dari sini.",
              },
              {
                target: "Lilipat pa ako sa kabilang linya.",
                indonesian: "Aku harus pindah ke jalur satunya.",
                ack: "Sundin lang ang yellow signs pagbaba mo.",
                ackId: "Ikuti aja papan tanda kuning pas turun nanti.",
              },
              {
                target: "Maraming salamat sa tulong mo!",
                indonesian: "Terima kasih banyak atas bantuannya!",
                ack: "Walang anuman, ingat sa biyahe!",
                ackId: "Sama-sama, hati-hati di jalan!",
              },
            ],
          },
          {
            prompt: "Ayan na ang tren! Ingat!",
            translationId: "Tuh keretanya datang! Hati-hati di jalan!",
            options: [],
          },
        ],
      },
    },
  },
};
