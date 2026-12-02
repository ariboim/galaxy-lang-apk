import type { RoleplayLanguagePack } from "./types.ts";

export const ROLEPLAY_BATCH_1: Record<string, RoleplayLanguagePack> = {
  es: {
    tutorName: "Sofía",
    scenarios: {
      cafe: {
        steps: [
          {
            prompt: "¡Hola! Bienvenido al café. ¿Qué te pongo hoy?",
            translationId: "Halo! Selamat datang di kafe. Mau pesan apa hari ini?",
            options: [
              {
                target: "Un café con leche frío, por favor.",
                indonesian: "Satu es kopi susu, tolong.",
                ack: "¡Genial! El café con leche frío sale en seguida.",
                ackId: "Mantap! Es kopi susunya segera dibuat.",
              },
              {
                target: "Quiero un espresso doble.",
                indonesian: "Saya mau satu espresso double.",
                ack: "¡Buena energía! Un espresso doble bien cargado.",
                ackId: "Penuh semangat! Espresso double yang mantap.",
              },
              {
                target: "¿Tienen té verde o matcha?",
                indonesian: "Ada teh hijau atau matcha?",
                ack: "¡Sí, claro! Nuestro matcha es súper fresco.",
                ackId: "Ada dong! Matcha kami segar banget.",
              },
            ],
          },
          {
            prompt: "¿Lo quieres para tomar aquí o para llevar?",
            translationId: "Mau diminum di sini atau dibawa pulang?",
            options: [
              {
                target: "Para tomar aquí, gracias.",
                indonesian: "Minum di sini, terima kasih.",
                ack: "Perfecto, puedes sentarte cerca de la ventana.",
                ackId: "Sip, kamu bisa duduk di dekat jendela.",
              },
              {
                target: "Para llevar, por favor.",
                indonesian: "Bawa pulang saja, tolong.",
                ack: "Muy bien, te lo preparo en vaso para llevar.",
                ackId: "Baik, saya siapkan pakai gelas bawa pulang ya.",
              },
              {
                target: "Para llevar, y un vaso de agua también.",
                indonesian: "Bawa pulang, dan segelas air putih juga.",
                ack: "¡Con mucho gusto! El agua va por la casa.",
                ackId: "Dengan senang hati! Air putihnya gratis.",
              },
            ],
          },
          {
            prompt: "Acabamos de hornear croissants de almendra. ¿Te apetece algo dulce?",
            translationId: "Kami baru panggang croissant almond. Mau sekalian camilan manis?",
            options: [
              {
                target: "Sí, me llevo uno. ¡Tiene muy buena pinta!",
                indonesian: "Ya, saya ambil satu. Kelihatannya enak banget!",
                ack: "¡Te va a encantar, todavía está tibio!",
                ackId: "Kamu pasti suka, masih hangat lho!",
              },
              {
                target: "Hoy solo la bebida, gracias.",
                indonesian: "Hari ini minumannya saja, terima kasih.",
                ack: "Sin problema, la próxima vez lo pruebas.",
                ackId: "Nggak masalah, lain kali coba ya.",
              },
              {
                target: "¿Tienen algo sin azúcar?",
                indonesian: "Ada camilan yang tanpa gula?",
                ack: "Sí, tenemos galletas de avena naturales.",
                ackId: "Ada, kami punya kue gandum alami.",
              },
            ],
          },
          {
            prompt: "Aquí tienes tu pedido. ¡Disfrútalo mucho y vuelve pronto!",
            translationId: "Ini pesananmu. Selamat menikmati dan sering mampir lagi ya!",
            options: [],
          },
        ],
      },
      friends: {
        steps: [
          {
            prompt: "¡Hola! Qué buena onda conocerte. ¿Hace mucho que vives por aquí?",
            translationId: "Halo! Senang kenalan sama kamu. Sudah lama tinggal di sekitar sini?",
            options: [
              {
                target: "Llegué hace poco, estoy conociendo el barrio.",
                indonesian: "Baru datang belum lama, lagi keliling mengenal lingkungan.",
                ack: "¡Qué emocionante! Este barrio tiene lugares increíbles.",
                ackId: "Seru banget! Lingkungan ini punya banyak tempat keren.",
              },
              {
                target: "Solo estoy de visita unas semanas.",
                indonesian: "Saya cuma berkunjung beberapa minggu aja.",
                ack: "¡Qué bien! Tienes que aprovechar cada día aquí.",
                ackId: "Asyik! Harus manfaatkan tiap hari di sini ya.",
              },
              {
                target: "Ya llevo casi un año por aquí.",
                indonesian: "Sudah hampir setahun tinggal di sini.",
                ack: "¡Ah, entonces ya conoces los mejores rincones!",
                ackId: "Wah, berarti udah tahu spot-spot terbaik dong!",
              },
            ],
          },
          {
            prompt: "¿Qué sueles hacer los fines de semana para relajarte?",
            translationId: "Biasanya ngapain pas akhir pekan buat santai?",
            options: [
              {
                target: "Me encanta explorar cafeterías nuevas y leer.",
                indonesian: "Aku suka keliling kafe baru dan baca buku.",
                ack: "¡Igual que yo! Hay una librería-café buenísima cerca.",
                ackId: "Sama banget! Ada kafe toko buku yang asyik dekat sini.",
              },
              {
                target: "Salgo a caminar por el parque o hago deporte.",
                indonesian: "Aku jalan santai di taman atau olahraga.",
                ack: "¡Qué sano! El parque central se llena de vida los sábados.",
                ackId: "Sehat banget! Taman pusat rame dan seru tiap Sabtu.",
              },
              {
                target: "Me gusta cocinar y ver series en casa.",
                indonesian: "Aku suka masak dan nonton serial di rumah.",
                ack: "¡Planazo total! Nada mejor que comida casera.",
                ackId: "Rencana mantap! Nggak ada yang ngalahin masakan rumah.",
              },
            ],
          },
          {
            prompt: "Oye, este sábado vamos varios amigos a cenar tapas. ¿Te animas?",
            translationId: "Eh, Sabtu ini kami beberapa teman mau makan tapas bareng. Mau ikut?",
            options: [
              {
                target: "¡Claro que sí! ¿A qué hora quedamos?",
                indonesian: "Tentu aja mau! Jam berapa kita ketemuan?",
                ack: "¡Súper! Nos vemos a las ocho en la plaza.",
                ackId: "Mantap! Kita ketemu jam delapan di alun-alun ya.",
              },
              {
                target: "Suena genial, te confirmo mañana por mensaje.",
                indonesian: "Kedengarannya seru, besok aku kabari lewat chat ya.",
                ack: "Perfecto, escríbeme cuando sepas.",
                ackId: "Siap, kabari aja kalau sudah pasti.",
              },
              {
                target: "Me encantaría, ¿puedo llevar a un amigo?",
                indonesian: "Mau banget, boleh ajak satu teman juga?",
                ack: "¡Por supuesto! Cuantos más, mejor.",
                ackId: "Tentu boleh! Makin rame makin seru.",
              },
            ],
          },
          {
            prompt: "¡Qué gusto hablar contigo! Nos vemos muy pronto, amigo.",
            translationId: "Senang banget ngobrol sama kamu! Sampai ketemu lagi sebentar lagi.",
            options: [],
          },
        ],
      },
      market: {
        steps: [
          {
            prompt: "¡Buenas! Todo está recién hecho hoy. ¿Qué se te antoja probar?",
            translationId: "Halo! Semuanya baru matang hari ini. Lagi pengen coba apa?",
            options: [
              {
                target: "¿Qué es lo más popular de tu puesto?",
                indonesian: "Menu paling favorit di kedai ini apa?",
                ack: "Sin duda nuestros tacos al pastor con piña.",
                ackId: "Pastinya taco al pastor pakai nanas buatan kami.",
              },
              {
                target: "Quiero probar algo típico y suave.",
                indonesian: "Aku mau coba makanan khas yang nggak pedas.",
                ack: "Entonces las empanadas de queso te van a encantar.",
                ackId: "Kalau begitu empanada keju pasti cocok buat kamu.",
              },
              {
                target: "¿Tienes algo picante y bien sabroso?",
                indonesian: "Ada menu yang pedas dan gurih?",
                ack: "¡Sí! Tengo una salsa roja casera que pica rico.",
                ackId: "Ada! Ada sambal merah rumahan yang pedasnya nendang.",
              },
            ],
          },
          {
            prompt: "¿Cuántas porciones te preparo y con qué salsa?",
            translationId: "Mau dibikinin berapa porsi dan pakai saus apa?",
            options: [
              {
                target: "Dos porciones con salsa suave, por favor.",
                indonesian: "Dua porsi pakai saus yang nggak pedas, tolong.",
                ack: "Anotado, dos con salsa verde suave.",
                ackId: "Siap, dua porsi pakai saus hijau yang lembut.",
              },
              {
                target: "Una porción con todo y un poco de limón.",
                indonesian: "Satu porsi komplit dan kasih jeruk nipis sedikit.",
                ack: "¡Así se come mejor! Ahí va con su limón.",
                ackId: "Begitu cara makan paling enak! Ini pakai jeruk nipis.",
              },
              {
                target: "Tres para compartir, con la salsa aparte.",
                indonesian: "Tiga porsi buat barengan, sausnya dipisah aja.",
                ack: "Excelente idea, así cada quien se sirve.",
                ackId: "Ide bagus, jadi masing-masing bisa ambil sendiri.",
              },
            ],
          },
          {
            prompt: "¿Quieres acompañarlo con una horchata bien fría?",
            translationId: "Mau sekalian pesan es horchata segar?",
            options: [
              {
                target: "Sí, una horchata fría suena deliciosa.",
                indonesian: "Ya, satu horchata dingin kedengarannya enak.",
                ack: "¡Aquí la tienes bien fresquita!",
                ackId: "Ini dia, masih dingin segar!",
              },
              {
                target: "Mejor un jugo natural de mango.",
                indonesian: "Mending jus mangga segar aja.",
                ack: "Recién licuado para ti.",
                ackId: "Baru diblender spesial buat kamu.",
              },
              {
                target: "Con esto está perfecto, ¿cuánto es?",
                indonesian: "Segitu aja udah pas, totalnya berapa?",
                ack: "Son ocho euros en total.",
                ackId: "Totalnya delapan euro ya.",
              },
            ],
          },
          {
            prompt: "¡Buen provecho! Disfruta tu comida y que tengas un gran día.",
            translationId: "Selamat makan! Nikmati makanannya dan semoga harimu menyenangkan.",
            options: [],
          },
        ],
      },
      transit: {
        steps: [
          {
            prompt: "¡Hola! Te veo mirando el mapa. ¿Te ayudo a encontrar tu tren?",
            translationId: "Halo! Kulihat kamu lagi lihat peta. Mau kubantu cari keretamu?",
            options: [
              {
                target: "Sí, por favor. ¿Este andén va al centro?",
                indonesian: "Ya, tolong. Peron ini arah ke pusat kota?",
                ack: "¡Sí, vas por buen camino! Este andén va directo al centro.",
                ackId: "Iya, sudah benar! Peron ini langsung ke pusat kota.",
              },
              {
                target: "Busco la línea azul hacia el museo.",
                indonesian: "Saya cari jalur biru ke arah museum.",
                ack: "Ah, la línea azul sale del andén tres.",
                ackId: "Oh, jalur biru berangkat dari peron tiga.",
              },
              {
                target: "¿Cada cuánto pasa el próximo tren?",
                indonesian: "Kereta berikutnya lewat tiap berapa menit?",
                ack: "Pasa uno cada cinco minutos más o menos.",
                ackId: "Lewat tiap sekitar lima menit sekali.",
              },
            ],
          },
          {
            prompt: "¿Ya tienes tu tarjeta de transporte o necesitas comprar boleto?",
            translationId: "Sudah punya kartu transport atau perlu beli tiket dulu?",
            options: [
              {
                target: "Ya tengo tarjeta recargable.",
                indonesian: "Sudah punya kartu isi ulang.",
                ack: "Genial, solo pásala por el lector verde al entrar.",
                ackId: "Bagus, tinggal tap di mesin hijau waktu masuk.",
              },
              {
                target: "¿Dónde puedo comprar un boleto sencillo?",
                indonesian: "Di mana saya bisa beli tiket sekali jalan?",
                ack: "En las máquinas azules junto a las escaleras.",
                ackId: "Di mesin warna biru dekat tangga itu.",
              },
              {
                target: "¿Puedo pagar directamente con tarjeta bancaria?",
                indonesian: "Boleh bayar langsung pakai kartu debit/kredit?",
                ack: "¡Sí! Los torniquetes aceptan pago sin contacto.",
                ackId: "Bisa! Gerbang tiketnya sudah terima pembayaran tap kartu.",
              },
            ],
          },
          {
            prompt: "Mira, en el tablero dice que tu tren llega en dos minutos. ¿En qué estación bajas?",
            translationId: "Lihat, di papan info keretamu datang dua menit lagi. Kamu turun di stasiun mana?",
            options: [
              {
                target: "Bajo en la Plaza Mayor.",
                indonesian: "Saya turun di Plaza Mayor.",
                ack: "Son solo cuatro paradas desde aquí.",
                ackId: "Cuma empat pemberhentian dari sini kok.",
              },
              {
                target: "En la estación central para hacer transbordo.",
                indonesian: "Di stasiun pusat buat pindah kereta.",
                ack: "Muy fácil, sigue las señales amarillas al bajar.",
                ackId: "Gampang banget, tinggal ikuti papan kuning pas turun.",
              },
              {
                target: "¿Me avisas cuál es la parada del mercado?",
                indonesian: "Boleh kasih tahu halte pasar itu yang mana?",
                ack: "Claro, yo también bajo ahí, vamos juntos.",
                ackId: "Boleh, aku juga turun di situ, bareng aja.",
              },
            ],
          },
          {
            prompt: "¡Ya llegó el tren! Que tengas un excelente viaje por la ciudad.",
            translationId: "Keretanya sudah datang! Selamat menikmati perjalanan keliling kota.",
            options: [],
          },
        ],
      },
    },
  },
  ja: {
    tutorName: "Haruka",
    scenarios: {
      cafe: {
        steps: [
          {
            prompt: "いらっしゃいませ！今日は何をご注文されますか？",
            translationId: "Selamat datang! Hari ini mau pesan apa?",
            options: [
              {
                target: "アイスカフェラテを一つお願いします。",
                indonesian: "Tolong satu es kafe latte.",
                ack: "かしこまりました！アイスカフェラテですね。",
                ackId: "Baik! Satu es kafe latte ya.",
              },
              {
                target: "ホットの抹茶ラテはありますか？",
                indonesian: "Apakah ada matcha latte hangat?",
                ack: "はい、ありますよ！甘さ控えめで人気です。",
                ackId: "Iya, ada! Manisnya pas dan populer banget.",
              },
              {
                target: "ブラックコーヒーをください。",
                indonesian: "Minta kopi hitam satu ya.",
                ack: "承知しました！香り高い豆で淹れますね。",
                ackId: "Siap! Saya seduhkan dengan biji kopi yang wangi.",
              },
            ],
          },
          {
            prompt: "店内でお召し上がりですか？それともテイクアウトですか？",
            translationId: "Mau diminum di dalam toko atau dibawa pulang?",
            options: [
              {
                target: "店内でお願いします。",
                indonesian: "Minum di sini ya.",
                ack: "ありがとうございます。窓側の席が空いていますよ。",
                ackId: "Terima kasih. Kursi dekat jendela masih kosong kok.",
              },
              {
                target: "テイクアウトでお願いします。",
                indonesian: "Bawa pulang saja, tolong.",
                ack: "はい、持ち帰り用のカップでお作りします。",
                ackId: "Baik, saya buatkan pakai gelas bawa pulang ya.",
              },
              {
                target: "店内で、お水もいただけますか？",
                indonesian: "Di sini ya, boleh minta air putih juga?",
                ack: "もちろんです！一緒にお持ちしますね。",
                ackId: "Tentu saja! Saya bawakan sekalian ya.",
              },
            ],
          },
          {
            prompt: "焼きたてのチーズケーキもおすすめですよ。ご一緒にいかがですか？",
            translationId: "Kue keju yang baru dipanggang juga rekomendasi lho. Mau sekalian?",
            options: [
              {
                target: "おいしそう！一つお願いします。",
                indonesian: "Kelihatannya enak! Tolong satu ya.",
                ack: "最高のおやつになりますよ！",
                ackId: "Bakal jadi camilan yang mantap banget!",
              },
              {
                target: "今日は飲み物だけで大丈夫です。",
                indonesian: "Hari ini minumannya saja cukup.",
                ack: "わかりました！また次回ぜひお試しください。",
                ackId: "Baik! Lain kali silakan dicoba ya.",
              },
              {
                target: "サイズは大きいですか？",
                indonesian: "Ukurannya besar nggak?",
                ack: "ちょうど食べやすいサイズですよ。",
                ackId: "Ukurannya pas dan gampang dimakan kok.",
              },
            ],
          },
          {
            prompt: "お待たせしました！ごゆっくりどうぞ。",
            translationId: "Terima kasih sudah menunggu! Silakan nikmati dengan santai.",
            options: [],
          },
        ],
      },
      friends: {
        steps: [
          {
            prompt: "こんにちは！ここで会えてうれしいです。この辺りに住んでいますか？",
            translationId: "Halo! Senang ketemu di sini. Tinggal di sekitar sini?",
            options: [
              {
                target: "最近引っ越してきたばかりなんです。",
                indonesian: "Baru saja pindah ke sini belum lama.",
                ack: "そうなんですね！この街はとても住みやすいですよ。",
                ackId: "Oh begitu! Kota ini nyaman banget buat ditinggali lho.",
              },
              {
                target: "旅行で数週間滞在しています。",
                indonesian: "Lagi liburan selama beberapa minggu.",
                ack: "わあ、素敵！日本のどこが一番好きですか？",
                ackId: "Wah, seru! Paling suka bagian mana di Jepang?",
              },
              {
                target: "近くの大学に通っています。",
                indonesian: "Saya kuliah di universitas dekat sini.",
                ack: "いいですね！勉強は忙しいですか？",
                ackId: "Keren! Kuliahnya lagi sibuk nggak?",
              },
            ],
          },
          {
            prompt: "休みの日はいつもどんなことをして過ごしていますか？",
            translationId: "Kalau hari libur biasanya ngapain aja?",
            options: [
              {
                target: "カフェ巡りや写真を撮るのが好きです。",
                indonesian: "Saya suka keliling kafe dan foto-foto.",
                ack: "私もです！今度おしゃれなカフェを教えますね。",
                ackId: "Aku juga! Kapan-kapan kukasih tahu kafe kece ya.",
              },
              {
                target: "アニメを見たり、日本語を勉強したりします。",
                indonesian: "Nonton anime atau belajar bahasa Jepang.",
                ack: "すごい！日本語がとても上手ですね。",
                ackId: "Hebat! Bahasa Jepangmu udah jago banget.",
              },
              {
                target: "公園を散歩してリラックスします。",
                indonesian: "Jalan santai di taman buat relaksasi.",
                ack: "気持ちよさそうですね！天気のいい日は最高ですね。",
                ackId: "Kedengarannya asyik! Kalau cuaca cerah pasti enak banget.",
              },
            ],
          },
          {
            prompt: "もしよかったら、今週末みんなでラーメンを食べに行きませんか？",
            translationId: "Kalau mau, akhir pekan ini mau ikut makan ramen bareng?",
            options: [
              {
                target: "ぜひ行きたいです！何時に会いますか？",
                indonesian: "Mau banget! Ketemuan jam berapa?",
                ack: "やった！土曜日の午後6時に駅で会いましょう。",
                ackId: "Asyik! Kita ketemu hari Sabtu jam 6 sore di stasiun ya.",
              },
              {
                target: "いいですね！おすすめの店はありますか？",
                indonesian: "Boleh banget! Ada tempat yang direkomendasikan?",
                ack: "駅前にすごく美味しい味噌ラーメン屋がありますよ。",
                ackId: "Di depan stasiun ada kedai miso ramen enak banget.",
              },
              {
                target: "予定を確認してから連絡しますね。",
                indonesian: "Aku cek jadwalku dulu lalu kabari ya.",
                ack: "はい、メッセージ待っていますね！",
                ackId: "Oke, aku tunggu pesannya ya!",
              },
            ],
          },
          {
            prompt: "話せて楽しかったです！またすぐに会いましょうね。",
            translationId: "Senang banget bisa ngobrol! Sampai ketemu lagi segera ya.",
            options: [],
          },
        ],
      },
      market: {
        steps: [
          {
            prompt: "いらっしゃい！今日は全部アツアツだよ。何が食べたい？",
            translationId: "Selamat datang! Hari ini semuanya masih hangat mengepul. Mau makan apa?",
            options: [
              {
                target: "一番人気のメニューは何ですか？",
                indonesian: "Menu paling laris di sini apa?",
                ack: "やっぱり外はカリッと中はトロトロのたこ焼きだね！",
                ackId: "Pastinya takoyaki yang luarnya renyah dalamnya lumer!",
              },
              {
                target: "焼きそばを一つください。",
                indonesian: "Tolong mie goreng yakisoba satu.",
                ack: "あいよ！目玉焼きものせようか？",
                ackId: "Siap! Mau sekalian pakai telur mata sapi di atasnya?",
              },
              {
                target: "辛くないものはどれですか？",
                indonesian: "Yang nggak pedas yang mana?",
                ack: "お好み焼きなら甘口ソースで食べやすいよ。",
                ackId: "Okonomiyaki pakai saus manis gampang banget dimakan.",
              },
            ],
          },
          {
            prompt: "マヨネーズと青のりはかけても大丈夫ですか？",
            translationId: "Boleh dikasih mayones dan taburan rumput laut?",
            options: [
              {
                target: "はい、全部お願いします！",
                indonesian: "Ya, kasih semuanya saja!",
                ack: "了解！たっぷりかけておくね。",
                ackId: "Siap! Saya kasih yang banyak biar mantap.",
              },
              {
                target: "マヨネーズは少なめでお願いします。",
                indonesian: "Tolong mayonesnya sedikit saja.",
                ack: "オッケー、さっぱりめに仕上げるよ。",
                ackId: "Oke, saya bikin lebih ringan rasanya ya.",
              },
              {
                target: "ソースだけにしてください。",
                indonesian: "Pakai saus saja ya.",
                ack: "わかった、シンプルが一番だね！",
                ackId: "Sip, yang simpel memang paling pas!",
              },
            ],
          },
          {
            prompt: "お飲み物も一緒にどう？冷たい緑茶とラムネがあるよ。",
            translationId: "Mau sekalian minuman? Ada teh hijau dingin dan soda ramune.",
            options: [
              {
                target: "冷たい緑茶を一つください。",
                indonesian: "Minta satu teh hijau dingin.",
                ack: "はい、よく冷えてるよ！",
                ackId: "Ini dia, dingin segar banget!",
              },
              {
                target: "ラムネを試してみたいです。",
                indonesian: "Saya mau coba soda ramune.",
                ack: "お祭りの気分が味わえるね！",
                ackId: "Jadi berasa suasana festival Jepang ya!",
              },
              {
                target: "大丈夫です、お会計をお願いします。",
                indonesian: "Sudah cukup, tolong hitung totalnya.",
                ack: "全部で600円になります。",
                ackId: "Totalnya 600 yen ya.",
              },
            ],
          },
          {
            prompt: "まいどあり！熱いうちにどうぞ召し上がれ！",
            translationId: "Terima kasih banyak! Silakan dinikmati selagi masih hangat!",
            options: [],
          },
        ],
      },
      transit: {
        steps: [
          {
            prompt: "すみません、道に迷いましたか？どこへ行きたいですか？",
            translationId: "Permisi, apakah tersesat? Mau pergi ke mana?",
            options: [
              {
                target: "このホームは渋谷行きですか？",
                indonesian: "Apakah peron ini menuju Shibuya?",
                ack: "はい、合っていますよ！次の電車で行けます。",
                ackId: "Iya, benar sekali! Bisa naik kereta berikutnya.",
              },
              {
                target: "東京駅へはどう行けばいいですか？",
                indonesian: "Bagaimana cara pergi ke Stasiun Tokyo?",
                ack: "向かいの2番線に乗ると直通ですよ。",
                ackId: "Naik dari jalur 2 di seberang nanti langsung sampai.",
              },
              {
                target: "特急電車はここに止まりますか？",
                indonesian: "Apakah kereta ekspres berhenti di sini?",
                ack: "ここは各駅停車だけ止まります。",
                ackId: "Di sini cuma kereta lokal yang berhenti.",
              },
            ],
          },
          {
            prompt: "ICカードはお持ちですか？それとも切符を買いますか？",
            translationId: "Sudah punya kartu IC, atau mau beli tiket?",
            options: [
              {
                target: "Suicaカードを持っています。",
                indonesian: "Saya punya kartu Suica.",
                ack: "それなら改札でタッチするだけで大丈夫ですよ！",
                ackId: "Kalau gitu tinggal tap di gerbang tiket aja!",
              },
              {
                target: "切符の買い方を教えてもらえますか？",
                indonesian: "Boleh ajari cara beli tiketnya?",
                ack: "もちろん、そこの券売機で英語表示も選べますよ。",
                ackId: "Tentu, di mesin tiket itu bisa pilih bahasa Inggris juga.",
              },
              {
                target: "チャージしたいんですが、どこですか？",
                indonesian: "Saya mau isi saldo kartu, di mana ya?",
                ack: "あのピンクの機械で簡単にチャージできます。",
                ackId: "Di mesin warna pink itu bisa isi saldo dengan mudah.",
              },
            ],
          },
          {
            prompt: "もうすぐ電車が来ますよ。何駅目で降りますか？",
            translationId: "Sebentar lagi keretanya datang. Turun di stasiun ke berapa?",
            options: [
              {
                target: "3つ目の駅で降ります。",
                indonesian: "Saya turun di stasiun ketiga.",
                ack: "5分くらいで着きますからすぐですよ。",
                ackId: "Sekitar 5 menit langsung sampai kok.",
              },
              {
                target: "乗り換えの駅はどこですか？",
                indonesian: "Stasiun untuk pindah keretanya di mana?",
                ack: "次の新宿駅で青いラインに乗り換えてください。",
                ackId: "Di Stasiun Shinjuku berikutnya silakan pindah ke jalur biru.",
              },
              {
                target: "本当に助かりました、ありがとうございます！",
                indonesian: "Sangat terbantu, terima kasih banyak!",
                ack: "どういたしまして！気をつけて行ってきてくださいね。",
                ackId: "Sama-sama! Hati-hati di jalan ya.",
              },
            ],
          },
          {
            prompt: "電車が到着しました。良い旅を！",
            translationId: "Keretanya sudah tiba. Semoga perjalananmu menyenangkan!",
            options: [],
          },
        ],
      },
    },
  },
  ko: {
    tutorName: "Minji",
    scenarios: {
      cafe: {
        steps: [
          {
            prompt: "안녕하세요! 어서 오세요. 오늘 어떤 음료로 드릴까요?",
            translationId: "Halo! Selamat datang. Hari ini mau pesan minuman apa?",
            options: [
              {
                target: "아이스 아메리카노 한 잔 주세요.",
                indonesian: "Tolong satu es Americano.",
                ack: "네, 시원한 아이스 아메리카노 한 잔이요!",
                ackId: "Baik, satu es Americano segar ya!",
              },
              {
                target: "따뜻한 바닐라 라떼 있어요?",
                indonesian: "Ada vanilla latte hangat?",
                ack: "네, 달콤하고 부드러워서 인기가 많아요.",
                ackId: "Ada, manis dan lembut jadi favorit banyak orang.",
              },
              {
                target: "녹차 라떼 한 잔 부탁해요.",
                indonesian: "Minta satu green tea latte ya.",
                ack: "좋아요! 진하고 고소하게 만들어 드릴게요.",
                ackId: "Siap! Saya buatkan yang pekat dan gurih ya.",
              },
            ],
          },
          {
            prompt: "매장에서 드시고 가세요, 아니면 포장해 드릴까요?",
            translationId: "Mau minum di sini atau dibungkus bawa pulang?",
            options: [
              {
                target: "먹고 갈게요.",
                indonesian: "Minum di sini aja.",
                ack: "네, 창가 자리가 햇빛도 좋고 편해요.",
                ackId: "Baik, kursi dekat jendela adem dan nyaman lho.",
              },
              {
                target: "포장해 주세요.",
                indonesian: "Tolong dibungkus bawa pulang.",
                ack: "알겠습니다, 테이크아웃 컵에 담아 드릴게요.",
                ackId: "Siap, saya siapkan di gelas take-away ya.",
              },
              {
                target: "먹고 갈게요. 물도 조금 주세요.",
                indonesian: "Minum di sini. Minta air putih sedikit juga ya.",
                ack: "물론이죠! 얼음물 같이 드릴게요.",
                ackId: "Tentu! Saya kasih air es sekalian ya.",
              },
            ],
          },
          {
            prompt: "방금 나온 소금빵이 진짜 맛있는데 같이 드셔 보실래요?",
            translationId: "Roti garam yang baru keluar oven enak banget, mau sekalian coba?",
            options: [
              {
                target: "네, 소금빵 하나도 같이 주세요!",
                indonesian: "Iya, sekalian satu roti garamnya ya!",
                ack: "딱 좋은 조합이에요! 아직 따끈따끈해요.",
                ackId: "Kombinasi pas banget! Masih hangat lho.",
              },
              {
                target: "오늘은 음료만 마실게요.",
                indonesian: "Hari ini minumannya saja deh.",
                ack: "네, 괜찮아요! 다음에 꼭 드셔 보세요.",
                ackId: "Oke, nggak apa-apa! Lain kali wajib coba ya.",
              },
              {
                target: "혹시 덜 단 디저트 있나요?",
                indonesian: "Ada dessert yang nggak terlalu manis?",
                ack: "플레인 스콘이 담백하고 커피랑 잘 어울려요.",
                ackId: "Plain scone rasanya ringan dan cocok banget sama kopi.",
              },
            ],
          },
          {
            prompt: "주문하신 메뉴 나왔습니다! 맛있게 드시고 좋은 하루 보내세요!",
            translationId: "Pesanan Anda sudah siap! Selamat menikmati dan semoga harinya menyenangkan!",
            options: [],
          },
        ],
      },
      friends: {
        steps: [
          {
            prompt: "안녕! 반가워요. 이 동네에 산 지 오래됐어요?",
            translationId: "Hai! Senang kenalan. Udah lama tinggal di daerah sini?",
            options: [
              {
                target: "아직 얼마 안 됐어요. 이제 적응 중이에요.",
                indonesian: "Belum lama kok. Baru mulai menyesuaikan diri.",
                ack: "아 진짜요? 여기 맛집이 정말 많아서 금방 좋아질 거예요!",
                ackId: "Serius? Di sini banyak tempat makan enak, pasti betah!",
              },
              {
                target: "여행으로 잠깐 와 있어요.",
                indonesian: "Lagi liburan sebentar ke sini.",
                ack: "우와, 좋겠다! 한국 음식 중에 뭐가 제일 좋아요?",
                ackId: "Wah asyiknya! Makanan Korea favoritmu apa?",
              },
              {
                target: "일 년 정도 됐어요!",
                indonesian: "Udah sekitar satu tahun!",
                ack: "오, 그럼 저보다 동네를 더 잘 알겠네요!",
                ackId: "Wah, berarti udah lebih hafal daerah sini dari aku dong!",
              },
            ],
          },
          {
            prompt: "주말에는 보통 뭐 하면서 쉬어요?",
            translationId: "Akhir pekan biasanya ngapain buat santai?",
            options: [
              {
                target: "예쁜 카페 가고 산책하는 걸 좋아해요.",
                indonesian: "Aku suka ke kafe estetik dan jalan santai.",
                ack: "저도요! 한강 근처 카페가 분위기 진짜 좋아요.",
                ackId: "Aku juga! Kafe dekat Sungai Han suasananya kece banget.",
              },
              {
                target: "한국 드라마 보면서 집에서 쉬어요.",
                indonesian: "Istirahat di rumah sambil nonton drakor.",
                ack: "최고죠! 요즘 재밌는 드라마 추천해 줄까요?",
                ackId: "Mantap! Mau aku rekomendasiin drakor seru belakangan ini?",
              },
              {
                target: "친구들이랑 노래방이나 맛집에 가요.",
                indonesian: "Pergi ke karaoke atau kulineran bareng teman.",
                ack: "와, 완전 재밌겠다! 저도 노래 부르는 거 좋아해요.",
                ackId: "Wah seru banget! Aku juga suka nyanyi lho.",
              },
            ],
          },
          {
            prompt: "이번 토요일에 친구들이랑 삼겹살 먹으러 가는데 같이 갈래요?",
            translationId: "Sabtu ini teman-teman mau makan samgyeopsal bareng, mau ikut?",
            options: [
              {
                target: "좋아요! 몇 시에 어디서 만나요?",
                indonesian: "Mau banget! Jam berapa dan ketemu di mana?",
                ack: "토요일 6시에 홍대입구역에서 봐요!",
                ackId: "Kita ketemu hari Sabtu jam 6 di Stasiun Hongik Univ!",
              },
              {
                target: "재밌겠다! 시간 확인하고 카톡할게요.",
                indonesian: "Seru nih! Aku cek jadwal dulu lalu chat ya.",
                ack: "네, 편하게 연락 주세요!",
                ackId: "Sip, kabari santai aja ya!",
              },
              {
                target: "삼겹살 말고 다른 메뉴도 있어요?",
                indonesian: "Selain samgyeopsal ada menu lain juga?",
                ack: "네! 김치찌개랑 냉면도 아주 맛있어요.",
                ackId: "Ada! Kimchi jjigae sama naengmyeon-nya juga enak banget.",
              },
            ],
          },
          {
            prompt: "오늘 이야기해서 정말 즐거웠어요! 조만간 또 봐요!",
            translationId: "Hari ini senang banget ngobrol sama kamu! Sampai ketemu lagi ya!",
            options: [],
          },
        ],
      },
      market: {
        steps: [
          {
            prompt: "어서 와요! 오늘 떡볶이랑 어묵 다 따끈따끈해요. 뭐 드릴까요?",
            translationId: "Selamat datang! Hari ini tteokbokki dan odeng masih hangat semua. Mau pesan apa?",
            options: [
              {
                target: "떡볶이 1인분 주세요.",
                indonesian: "Minta tteokbokki satu porsi ya.",
                ack: "네! 쫄깃한 쌀떡으로 맛있게 담아 드릴게요.",
                ackId: "Siap! Saya kasih kue beras yang kenyal dan enak.",
              },
              {
                target: "여기 제일 잘 나가는 메뉴가 뭐예요?",
                indonesian: "Menu paling laris di sini apa ya?",
                ack: "매콤달콤한 떡볶이랑 따뜻한 어묵 국물 세트예요!",
                ackId: "Paket tteokbokki pedas manis sama kuah odeng hangat!",
              },
              {
                target: "안 매운 것도 있어요?",
                indonesian: "Ada yang nggak pedas juga?",
                ack: "네, 바삭한 튀김이랑 순대도 있어요.",
                ackId: "Ada, gorengan renyah sama sundae juga tersedia.",
              },
            ],
          },
          {
            prompt: "매운 정도는 어떻게 해 드릴까요?",
            translationId: "Tingkat kepedasannya mau dibikin gimana?",
            options: [
              {
                target: "안 맵게 해 주세요.",
                indonesian: "Tolong bikin yang nggak pedas.",
                ack: "네, 달콤하고 순하게 드릴게요.",
                ackId: "Baik, saya kasih yang manis dan ringan ya.",
              },
              {
                target: "보통 맛으로 주세요.",
                indonesian: "Yang sedang aja ya.",
                ack: "딱 맛있게 매콤한 보통 맛으로 준비할게요!",
                ackId: "Saya siapkan rasa sedang yang pedasnya pas!",
              },
              {
                target: "어묵 국물도 조금 같이 주실 수 있어요?",
                indonesian: "Boleh sekalian minta kuah odeng sedikit?",
                ack: "당연하죠! 종이컵에 따뜻하게 담아 드릴게요.",
                ackId: "Tentu aja! Saya tuangkan hangat di gelas kertas ya.",
              },
            ],
          },
          {
            prompt: "튀김도 하나 추가하시면 국물에 찍어 먹기 좋아요!",
            translationId: "Kalau tambah gorengan juga enak buat dicelup ke sausnya!",
            options: [
              {
                target: "오징어 튀김 두 개 추가해 주세요.",
                indonesian: "Tambahin dua gorengan cumi ya.",
                ack: "센스 최고! 바삭한 걸로 골라 드릴게요.",
                ackId: "Pilihan mantap! Saya pilih yang paling renyah.",
              },
              {
                target: "아뇨, 이 정도면 충분해요. 얼마예요?",
                indonesian: "Nggak usah, segini cukup. Jadi berapa?",
                ack: "총 5,000원입니다!",
                ackId: "Totalnya 5.000 won ya!",
              },
              {
                target: "카드 결제도 되나요?",
                indonesian: "Bisa bayar pakai kartu juga?",
                ack: "네, 카드랑 현금 다 가능해요.",
                ackId: "Bisa, kartu maupun tunai sama-sama oke.",
              },
            ],
          },
          {
            prompt: "맛있게 드세요! 또 놀러 오세요!",
            translationId: "Selamat menikmati! Sering mampir lagi ya!",
            options: [],
          },
        ],
      },
      transit: {
        steps: [
          {
            prompt: "저기요, 길 찾고 계세요? 어디로 가시나요?",
            translationId: "Permisi, lagi cari jalan? Mau pergi ke mana?",
            options: [
              {
                target: "이 승강장이 명동 가는 방향 맞나요?",
                indonesian: "Peron ini benar arah ke Myeongdong?",
                ack: "네, 맞아요! 4호선 타고 세 정거장만 가면 돼요.",
                ackId: "Iya betul! Naik Jalur 4 cuma tiga stasiun lagi.",
              },
              {
                target: "강남역 가려면 어디서 갈아타요?",
                indonesian: "Kalau mau ke Stasiun Gangnam pindah di mana?",
                ack: "다음 역에서 2호선 초록색으로 환승하시면 돼요.",
                ackId: "Di stasiun berikutnya pindah ke Jalur 2 warna hijau ya.",
              },
              {
                target: "다음 열차 언제 와요?",
                indonesian: "Kereta berikutnya datang kapan?",
                ack: "전광판 보니까 2분 뒤에 도착하네요.",
                ackId: "Lihat di layar, 2 menit lagi nyampe kok.",
              },
            ],
          },
          {
            prompt: "교통카드는 있으세요?",
            translationId: "Sudah punya kartu transportasi?",
            options: [
              {
                target: "네, 티머니 카드 있어요.",
                indonesian: "Ya, saya punya kartu T-money.",
                ack: "좋아요! 개찰구에 태그하고 바로 들어가시면 돼요.",
                ackId: "Mantap! Tinggal tap di gerbang lalu langsung masuk.",
              },
              {
                target: "충전을 어디서 할 수 있어요?",
                indonesian: "Bisa isi ulang saldo di mana?",
                ack: "저쪽 매표기 옆에 충전 기계가 있어요.",
                ackId: "Di sebelah loket tiket sana ada mesin isi ulangnya.",
              },
              {
                target: "1회용 교통카드도 살 수 있나요?",
                indonesian: "Bisa beli tiket sekali jalan juga?",
                ack: "네, 기계에서 한국어나 영어 선택하고 누르면 돼요.",
                ackId: "Bisa, di mesin tinggal pilih bahasa lalu ikuti petunjuknya.",
              },
            ],
          },
          {
            prompt: "내리실 때 출구 번호도 확인하셨나요?",
            translationId: "Sudah cek nomor pintu keluar pas turun nanti?",
            options: [
              {
                target: "네, 6번 출구로 나갈 거예요.",
                indonesian: "Sudah, nanti keluar lewat pintu 6.",
                ack: "안내 방송 잘 들으면 쉽게 찾을 수 있어요.",
                ackId: "Dengerin pengumumannya aja nanti gampang ketemu.",
              },
              {
                target: "출구 찾는 게 조금 헷갈려요.",
                indonesian: "Agak bingung cari pintu keluarnya.",
                ack: "노란색 출구 표지판만 따라가면 바로 나와요.",
                ackId: "Ikuti aja papan petunjuk kuning pasti langsung ketemu.",
              },
              {
                target: "친절하게 알려주셔서 감사합니다!",
                indonesian: "Terima kasih sudah menjelaskan dengan ramah!",
                ack: "별말씀을요! 즐거운 서울 여행 되세요.",
                ackId: "Sama-sama! Selamat menikmati jalan-jalan di Seoul.",
              },
            ],
          },
          {
            prompt: "열차 들어오네요! 조심히 잘 다녀오세요.",
            translationId: "Keretanya sudah masuk tuh! Hati-hati di jalan ya.",
            options: [],
          },
        ],
      },
    },
  },
  fr: {
    tutorName: "Camille",
    scenarios: {
      cafe: {
        steps: [
          {
            prompt: "Bonjour ! Bienvenue au café. Qu'est-ce qui vous ferait plaisir aujourd'hui ?",
            translationId: "Halo! Selamat datang di kafe. Hari ini mau pesan apa?",
            options: [
              {
                target: "Je vais prendre un café crème, s'il vous plaît.",
                indonesian: "Saya pesan satu café crème, tolong.",
                ack: "Très bon choix ! Un café crème bien mousseux.",
                ackId: "Pilihan mantap! Satu café crème yang lembut berbusa.",
              },
              {
                target: "Un espresso et un verre d'eau, s'il vous plaît.",
                indonesian: "Satu espresso dan segelas air putih, tolong.",
                ack: "Tout de suite ! L'espresso arrive dans une minute.",
                ackId: "Segera siap! Espressonya datang sebentar lagi.",
              },
              {
                target: "Est-ce que vous avez du thé glacé maison ?",
                indonesian: "Apakah ada es teh racikan sendiri?",
                ack: "Oui, au citron et à la menthe fraîche !",
                ackId: "Ada, rasa lemon dan daun mint segar!",
              },
            ],
          },
          {
            prompt: "Ce sera sur place ou à emporter ?",
            translationId: "Minum di sini atau dibawa pulang?",
            options: [
              {
                target: "Sur place, en terrasse si possible.",
                indonesian: "Di sini aja, di teras luar kalau bisa.",
                ack: "Avec plaisir, il y a une table libre au soleil.",
                ackId: "Dengan senang hati, ada meja kosong di area terang.",
              },
              {
                target: "À emporter, merci.",
                indonesian: "Bawa pulang aja, terima kasih.",
                ack: "Parfait, je vous mets ça dans un gobelet.",
                ackId: "Sip, saya siapkan dalam gelas bawa pulang ya.",
              },
              {
                target: "Sur place, près de l'intérieur.",
                indonesian: "Di dalam ruangan aja.",
                ack: "Bien sûr, installez-vous confortablement.",
                ackId: "Tentu, silakan duduk yang nyaman ya.",
              },
            ],
          },
          {
            prompt: "Nos croissants au beurre viennent de sortir du four. Vous en voulez un ?",
            translationId: "Croissant mentega kami baru keluar dari oven. Mau tambah satu?",
            options: [
              {
                target: "Oui, ça sent tellement bon ici !",
                indonesian: "Mau dong, baunya harum banget di sini!",
                ack: "Vous allez voir, il est super croustillant !",
                ackId: "Pasti suka, teksturnya renyah banget!",
              },
              {
                target: "Non merci, juste la boisson aujourd'hui.",
                indonesian: "Nggak dulu makasih, minumannya saja hari ini.",
                ack: "Pas de souci, ce sera pour une prochaine fois.",
                ackId: "Nggak masalah, buat lain kali aja ya.",
              },
              {
                target: "Vous avez plutôt un pain au chocolat ?",
                indonesian: "Ada pain au chocolat aja nggak?",
                ack: "Oui, il en reste tout chauds !",
                ackId: "Ada, masih ada yang hangat!",
              },
            ],
          },
          {
            prompt: "Et voilà pour vous ! Bonne dégustation et belle journée.",
            translationId: "Ini dia pesanan Anda! Selamat menikmati dan semoga harinya indah.",
            options: [],
          },
        ],
      },
      friends: {
        steps: [
          {
            prompt: "Salut ! Enchantée. Tu habites dans le quartier depuis longtemps ?",
            translationId: "Hai! Senang kenalan. Udah lama tinggal di lingkungan sini?",
            options: [
              {
                target: "Je viens d'arriver il y a quelques semaines.",
                indonesian: "Aku baru pindah ke sini beberapa minggu lalu.",
                ack: "Bienvenue alors ! Tu vas adorer l'ambiance ici.",
                ackId: "Selamat datang kalau begitu! Kamu pasti suka suasananya.",
              },
              {
                target: "Je suis juste de passage pour les vacances.",
                indonesian: "Aku cuma mampir liburan aja.",
                ack: "Génial ! Tu as déjà visité le centre-ville ?",
                ackId: "Seru! Udah keliling pusat kotanya belum?",
              },
              {
                target: "Ça fait presque six mois maintenant.",
                indonesian: "Sudah hampir enam bulan sekarang.",
                ack: "Ah super, tu commences à avoir tes habitudes !",
                ackId: "Wah asyik, berarti udah mulai punya tempat langganan dong!",
              },
            ],
          },
          {
            prompt: "Qu'est-ce que tu aimes faire le week-end quand tu as du temps libre ?",
            translationId: "Biasanya suka ngapain pas akhir pekan kalau lagi senggang?",
            options: [
              {
                target: "J'aime flâner dans les librairies et prendre un café.",
                indonesian: "Aku suka jalan ke toko buku dan ngopi santai.",
                ack: "Moi aussi ! On a les mêmes goûts.",
                ackId: "Aku juga! Selera kita sama nih.",
              },
              {
                target: "Je fais du vélo ou je vais courir au parc.",
                indonesian: "Aku sepedaan atau lari pagi di taman.",
                ack: "C'est top le matin quand il fait frais !",
                ackId: "Enak banget pagi-pagi pas udara masih sejuk!",
              },
              {
                target: "Je cuisine des plats simples et je regarde des films.",
                indonesian: "Aku masak menu simpel terus nonton film.",
                ack: "Rien de mieux pour décompresser.",
                ackId: "Nggak ada yang lebih santai dari itu.",
              },
            ],
          },
          {
            prompt: "On organise un pique-nique samedi après-midi avec des amis. Tu veux te joindre à nous ?",
            translationId: "Hari Sabtu sore kami mau piknik bareng teman-teman. Mau ikut gabung?",
            options: [
              {
                target: "Avec grand plaisir ! Qu'est-ce que je peux apporter ?",
                indonesian: "Dengan senang hati! Aku bisa bawa apa nih?",
                ack: "Juste ta bonne humeur, ou un peu de jus de fruit !",
                ackId: "Cukup bawa semangat atau jus buah sedikit aja!",
              },
              {
                target: "C'est où exactement et à quelle heure ?",
                indonesian: "Tempatnya di mana dan jam berapa tepatnya?",
                ack: "Au parc Monceau vers quinze heures.",
                ackId: "Di Taman Monceau sekitar jam tiga sore.",
              },
              {
                target: "Je regarde mon emploi du temps et je te dis vite.",
                indonesian: "Aku cek jadwal dulu lalu kabari cepat ya.",
                ack: "D'accord, tiens-moi au courant !",
                ackId: "Oke, kabari aku ya!",
              },
            ],
          },
          {
            prompt: "C'était super sympa de discuter ! À très vite !",
            translationId: "Seru banget ngobrol sama kamu! Sampai ketemu lagi sebentar lagi!",
            options: [],
          },
        ],
      },
      market: {
        steps: [
          {
            prompt: "Bonjour ! Tout est frais du matin. Qu'est-ce que vous aimeriez goûter ?",
            translationId: "Halo! Semuanya segar dari pagi. Mau cicipi apa nih?",
            options: [
              {
                target: "Qu'est-ce que vous me conseillez aujourd'hui ?",
                indonesian: "Hari ini rekomendasinya apa?",
                ack: "Nos crêpes salées au fromage sont délicieuses !",
                ackId: "Crêpes gurih keju buatan kami enak banget!",
              },
              {
                target: "Je voudrais une galette jambon-fromage.",
                indonesian: "Saya mau satu galette isi keju.",
                ack: "Ça marche, je vous la prépare bien dorée.",
                ackId: "Siap, saya masak sampai keemasan renyah ya.",
              },
              {
                target: "Vous avez des fruits frais ou des tartes ?",
                indonesian: "Ada buah segar atau kue tar?",
                ack: "Oui, ma tarte aux pommes maison vient d'arriver.",
                ackId: "Ada, pai apel rumahan baru saja siap.",
              },
            ],
          },
          {
            prompt: "Vous voulez un peu de poivre ou d'herbes fraîches dessus ?",
            translationId: "Mau ditambah lada atau taburan rempah segar di atasnya?",
            options: [
              {
                target: "Oui, un peu d'herbes fraîches, s'il vous plaît.",
                indonesian: "Ya, kasih sedikit rempah segar, tolong.",
                ack: "Ça relève tout de suite le goût !",
                ackId: "Langsung bikin aromanya makin sedap!",
              },
              {
                target: "Juste nature, comme ça c'est parfait.",
                indonesian: "Polosan aja, gitu udah pas banget.",
                ack: "Très bien, simple et authentique.",
                ackId: "Baik, simpel dan autentik.",
              },
              {
                target: "Est-ce que je peux avoir une serviette en plus ?",
                indonesian: "Boleh minta tisu tambahan?",
                ack: "Bien sûr, tenez !",
                ackId: "Tentu, ini silakan!",
              },
            ],
          },
          {
            prompt: "Je vous sers un petit cidre ou une limonade avec ?",
            translationId: "Mau sekalian minuman atau limun segar?",
            options: [
              {
                target: "Une limonade bien fraîche, merci.",
                indonesian: "Satu limun dingin segar, terima kasih.",
                ack: "Voici une bonne limonade artisanale.",
                ackId: "Ini limun racikan segar buat Anda.",
              },
              {
                target: "Juste ça pour moi. Ça fait combien ?",
                indonesian: "Itu saja cukup. Jadi berapa totalnya?",
                ack: "Ça vous fait six euros cinquante.",
                ackId: "Totalnya enam euro lima puluh sen.",
              },
              {
                target: "Vous prenez la carte sans contact ?",
                indonesian: "Bisa bayar pakai kartu tap?",
                ack: "Oui, bien sûr ! Posez votre carte ici.",
                ackId: "Bisa tentu! Tempelkan kartunya di sini ya.",
              },
            ],
          },
          {
            prompt: "Merci beaucoup et bon appétit !",
            translationId: "Terima kasih banyak dan selamat menikmati makanannya!",
            options: [],
          },
        ],
      },
      transit: {
        steps: [
          {
            prompt: "Bonjour, vous avez l'air de chercher votre chemin. Je peux vous aider ?",
            translationId: "Halo, kelihatannya lagi cari arah. Bisa kubantu?",
            options: [
              {
                target: "Est-ce que ce quai va bien vers le centre-ville ?",
                indonesian: "Peron ini benar menuju pusat kota?",
                ack: "Oui, tout à fait ! Le métro arrive dans deux minutes.",
                ackId: "Iya, benar! Keretanya datang dua menit lagi.",
              },
              {
                target: "Je cherche la ligne 1 pour aller au Louvre.",
                indonesian: "Saya cari jalur 1 untuk ke Museum Louvre.",
                ack: "Descendez les escaliers à droite, suivez le panneau jaune.",
                ackId: "Turun tangga di sebelah kanan lalu ikuti papan kuning.",
              },
              {
                target: "Est-ce que ce train est direct jusqu'à la gare ?",
                indonesian: "Kereta ini langsung sampai stasiun utama?",
                ack: "Oui, sans changement jusqu'au terminus.",
                ackId: "Iya, langsung tanpa perlu pindah kereta.",
              },
            ],
          },
          {
            prompt: "Vous avez déjà votre ticket de métro ?",
            translationId: "Sudah punya tiket keretanya?",
            options: [
              {
                target: "Oui, j'ai mon pass sur mon téléphone.",
                indonesian: "Sudah, saya pakai kartu pass di HP.",
                ack: "Pratique ! Passez directement aux portiques.",
                ackId: "Praktis! Langsung tempel aja di gerbang masuk.",
              },
              {
                target: "Où est-ce que je peux acheter un billet ?",
                indonesian: "Di mana saya bisa beli tiketnya?",
                ack: "Aux bornes tactiles juste devant l'entrée.",
                ackId: "Di mesin layar sentuh tepat di depan pintu masuk.",
              },
              {
                target: "Un ticket est valable pour les correspondances ?",
                indonesian: "Satu tiket berlaku juga buat pindah jalur?",
                ack: "Oui, tant que vous ne sortez pas de la station.",
                ackId: "Berlaku, selama belum keluar dari area stasiun.",
              },
            ],
          },
          {
            prompt: "Vous descendez à quel arrêt ?",
            translationId: "Anda mau turun di pemberhentian mana?",
            options: [
              {
                target: "À Châtelet, dans trois stations.",
                indonesian: "Di Châtelet, tiga stasiun lagi.",
                ack: "C'est rapide, comptez environ cinq minutes.",
                ackId: "Cepat kok, sekitar lima menit saja.",
              },
              {
                target: "À la station Opéra.",
                indonesian: "Di Stasiun Opéra.",
                ack: "Super, c'est juste après la grande place.",
                ackId: "Sip, persis setelah alun-alun besar.",
              },
              {
                target: "Merci infiniment pour votre aide !",
                indonesian: "Terima kasih banyak atas bantuannya!",
                ack: "Avec grand plaisir, bon trajet !",
                ackId: "Sama-sama, selamat jalan!",
              },
            ],
          },
          {
            prompt: "Voilà la rame qui arrive ! Bonne journée à Paris !",
            translationId: "Keretanya sudah datang! Semoga harimu menyenangkan!",
            options: [],
          },
        ],
      },
    },
  },
  de: {
    tutorName: "Lukas",
    scenarios: {
      cafe: {
        steps: [
          {
            prompt: "Hallo! Willkommen im Café. Was darf ich dir heute bringen?",
            translationId: "Halo! Selamat datang di kafe. Mau pesan apa hari ini?",
            options: [
              {
                target: "Ich hätte gern einen Eiskaffee, bitte.",
                indonesian: "Saya mau satu es kopi, tolong.",
                ack: "Sehr gern! Ein frischer Eiskaffee kommt sofort.",
                ackId: "Dengan senang hati! Es kopi segar segera dibuat.",
              },
              {
                target: "Einen Cappuccino mit Hafermilch, bitte.",
                indonesian: "Satu cappuccino pakai susu oat, tolong.",
                ack: "Klar, Hafermilch haben wir immer da!",
                ackId: "Siap, susu oat selalu tersedia di sini!",
              },
              {
                target: "Haben Sie auch heißen Pfefferminztee?",
                indonesian: "Ada teh peppermint hangat juga?",
                ack: "Ja natürlich, mit frischer Minze!",
                ackId: "Tentu ada, pakai daun mint segar!",
              },
            ],
          },
          {
            prompt: "Zum Hiertrinken oder zum Mitnehmen?",
            translationId: "Mau diminum di sini atau dibawa pulang?",
            options: [
              {
                target: "Zum Hiertrinken, bitte.",
                indonesian: "Minum di sini aja, tolong.",
                ack: "Super, such dir gern einen schönen Platz aus.",
                ackId: "Mantap, silakan pilih tempat duduk yang nyaman.",
              },
              {
                target: "Zum Mitnehmen, danke.",
                indonesian: "Dibawa pulang aja, makasih.",
                ack: "Alles klar, ich mache dir einen Becher fertig.",
                ackId: "Baik, saya siapkan di gelas bawa pulang ya.",
              },
              {
                target: "Zum Hiertrinken, und ein Glas Wasser dazu.",
                indonesian: "Minum di sini, plus segelas air putih ya.",
                ack: "Sehr gern, das Wasser geht aufs Haus.",
                ackId: "Siap, air putihnya gratis.",
              },
            ],
          },
          {
            prompt: "Unser Apfelstrudel ist noch warm. Möchtest du ein Stück probieren?",
            translationId: "Kue apel strudel kami masih hangat. Mau coba sepotong?",
            options: [
              {
                target: "Ja, das klingt richtig lecker!",
                indonesian: "Mau, kedengarannya enak banget!",
                ack: "Gute Entscheidung, mit etwas Vanillesoße?",
                ackId: "Pilihan tepat, mau pakai sedikit saus vanila?",
              },
              {
                target: "Heute nur das Getränk, danke.",
                indonesian: "Hari ini minumannya aja, makasih.",
                ack: "Kein Problem, vielleicht beim nächsten Mal.",
                ackId: "Nggak masalah, mungkin lain kali ya.",
              },
              {
                target: "Habt ihr auch eine Brezel?",
                indonesian: "Ada roti pretzel juga?",
                ack: "Ja klar, frisch mit Butter!",
                ackId: "Ada dong, masih hangat pakai mentega!",
              },
            ],
          },
          {
            prompt: "Hier ist deine Bestellung. Lass es dir schmecken!",
            translationId: "Ini pesananmu. Selamat menikmati!",
            options: [],
          },
        ],
      },
      friends: {
        steps: [
          {
            prompt: "Hey! Schön dich kennenzulernen. Wohnst du schon lange hier in der Gegend?",
            translationId: "Hei! Senang kenalan sama kamu. Udah lama tinggal di daerah sini?",
            options: [
              {
                target: "Ich bin erst vor kurzem hergezogen.",
                indonesian: "Aku baru pindah ke sini belum lama.",
                ack: "Herzlich willkommen! Wie gefällt es dir bis jetzt?",
                ackId: "Selamat datang! Sejauh ini suka sama lingkungannya?",
              },
              {
                target: "Ich bin nur für ein paar Wochen zu Besuch.",
                indonesian: "Aku cuma berkunjung beberapa minggu aja.",
                ack: "Cool! Dann musst du unbedingt die Altstadt sehen.",
                ackId: "Keren! Kalau gitu wajib mampir ke kota tuanya.",
              },
              {
                target: "Schon fast ein ganzes Jahr!",
                indonesian: "Sudah hampir setahun penuh!",
                ack: "Oh stark, dann kennst du dich ja schon richtig aus!",
                ackId: "Wah mantap, berarti udah hafal tempat-tempat asyik di sini!",
              },
            ],
          },
          {
            prompt: "Was machst du am Wochenende am liebsten zum Entspannen?",
            translationId: "Pas akhir pekan paling suka ngapain buat santai?",
            options: [
              {
                target: "Ich gehe gern ins Café oder lese ein Buch.",
                indonesian: "Aku suka nongkrong di kafe atau baca buku.",
                ack: "Total entspannt! Ich lese auch total gern.",
                ackId: "Santai banget! Aku juga suka baca buku.",
              },
              {
                target: "Ich fahre Fahrrad oder gehe im Park spazieren.",
                indonesian: "Aku naik sepeda atau jalan kaki di taman.",
                ack: "Bei gutem Wetter ist der Park echt ein Traum.",
                ackId: "Kalau cuaca cerah tamannya enak banget.",
              },
              {
                target: "Ich koche gern mit Freunden und höre Musik.",
                indonesian: "Aku suka masak bareng teman dan dengerin musik.",
                ack: "Das klingt nach einem perfekten Abend!",
                ackId: "Kedengarannya malam yang seru banget!",
              },
            ],
          },
          {
            prompt: "Wir treffen uns am Samstag im Biergarten. Hast du Lust mitzukommen?",
            translationId: "Hari Sabtu kami mau kumpul santai di taman kafe. Mau ikut gabung?",
            options: [
              {
                target: "Klar, sehr gern! Wann geht es los?",
                indonesian: "Boleh banget! Mulai jam berapa?",
                ack: "Wir treffen uns um 17 Uhr am Eingang.",
                ackId: "Kita ketemu jam 5 sore di pintu masuk ya.",
              },
              {
                target: "Klingt super, ich schreibe dir morgen noch.",
                indonesian: "Kedengarannya seru, besok aku chat lagi ya.",
                ack: "Alles klar, meld dich einfach!",
                ackId: "Sip, kabari aja nanti!",
              },
              {
                target: "Gibt es dort auch alkoholfreie Getränke?",
                indonesian: "Di sana ada minuman non-alkohol juga?",
                ack: "Na klar, leckere Apfelschorle und Limos!",
                ackId: "Tentu ada, jus apel soda dan limun segar!",
              },
            ],
          },
          {
            prompt: "Hat echt Spaß gemacht mit dir zu quatschen! Bis ganz bald!",
            translationId: "Asyik banget ngobrol sama kamu! Sampai ketemu lagi segera!",
            options: [],
          },
        ],
      },
      market: {
        steps: [
          {
            prompt: "Hallo! Alles frisch vom Grill. Worauf hast du Appetit?",
            translationId: "Halo! Semuanya baru matang dari panggangan. Lagi pengen makan apa?",
            options: [
              {
                target: "Was ist hier der Klassiker?",
                indonesian: "Menu andalan di sini apa?",
                ack: "Unsere Currywurst mit knusprigen Pommes ist legendär!",
                ackId: "Sosis saus kari sama kentang goreng renyah kami terkenal banget!",
              },
              {
                target: "Ich nehme gern eine Portion Pommes mit Mayo.",
                indonesian: "Saya pesan satu porsi kentang goreng pakai mayo.",
                ack: "Kommt sofort, schön heiß und goldbraun!",
                ackId: "Segera siap, masih panas dan renyah keemasan!",
              },
              {
                target: "Gibt es auch etwas Vegetarisches?",
                indonesian: "Ada pilihan menu vegetarian juga?",
                ack: "Ja, wir haben leckere Gemüsepuffer mit Kräuterdip.",
                ackId: "Ada, perkedel sayur gurih pakai saus rempah.",
              },
            ],
          },
          {
            prompt: "Wie scharf darf die Soße sein?",
            translationId: "Tingkat pedas sausnya mau seberapa?",
            options: [
              {
                target: "Bitte ganz mild, nicht zu scharf.",
                indonesian: "Tolong yang lembut aja, jangan terlalu pedas.",
                ack: "Alles klar, mit unserer fruchtig-milden Soße.",
                ackId: "Siap, pakai saus tomat manis yang lembut.",
              },
              {
                target: "Mittel, mit extra Currypulver drauf.",
                indonesian: "Sedang aja, tambahin bubuk kari ekstra di atasnya.",
                ack: "Genau so schmeckt es am besten!",
                ackId: "Memang paling mantap kalau begitu!",
              },
              {
                target: "Kann ich eine Gabel und Servietten haben?",
                indonesian: "Boleh minta garpu dan tisu?",
                ack: "Klar, hier bitteschön!",
                ackId: "Tentu, ini silakan!",
              },
            ],
          },
          {
            prompt: "Möchtest du noch eine kalte Apfelschorle dazu?",
            translationId: "Mau tambah minuman jus apel soda dingin?",
            options: [
              {
                target: "Ja, eine kalte Apfelschorle nehme ich gern.",
                indonesian: "Ya, saya mau satu jus apel soda dingin.",
                ack: "Bitte sehr, direkt aus dem Kühlschrank!",
                ackId: "Ini dia, baru keluar dari kulkas!",
              },
              {
                target: "Danke, das reicht schon. Was macht das?",
                indonesian: "Makasih, segitu aja cukup. Jadi berapa?",
                ack: "Das macht zusammen 6 Euro 50.",
                ackId: "Totalnya 6 euro 50 sen ya.",
              },
              {
                target: "Kann ich mit Karte zahlen?",
                indonesian: "Bisa bayar pakai kartu?",
                ack: "Ja, halte die Karte einfach ans Lesegerät.",
                ackId: "Bisa, tinggal tempelkan kartunya ke mesin.",
              },
            ],
          },
          {
            prompt: "Guten Appetit und noch einen schönen Tag!",
            translationId: "Selamat makan dan semoga harimu menyenangkan!",
            options: [],
          },
        ],
      },
      transit: {
        steps: [
          {
            prompt: "Hallo! Suchst du einen bestimmten Zug? Ich helfe dir gern.",
            translationId: "Halo! Lagi cari kereta tertentu? Aku bantu ya.",
            options: [
              {
                target: "Fährt dieses Gleis Richtung Hauptbahnhof?",
                indonesian: "Jalur ini arahnya ke Stasiun Utama?",
                ack: "Ja genau, die S-Bahn fährt direkt dorthin!",
                ackId: "Iya betul, kereta S-Bahn langsung ke sana!",
              },
              {
                target: "Wie komme ich am besten zum Museum?",
                indonesian: "Cara paling cepat ke museum naik apa?",
                ack: "Nimm die U-Bahn U2 auf Gleis 4, drei Stationen.",
                ackId: "Naik kereta U2 di jalur 4, turun setelah tiga stasiun.",
              },
              {
                target: "Wann kommt die nächste Bahn?",
                indonesian: "Kereta berikutnya datang kapan?",
                ack: "Laut Anzeige in genau drei Minuten.",
                ackId: "Di papan informasi tertulis tiga menit lagi.",
              },
            ],
          },
          {
            prompt: "Hast du schon eine Fahrkarte gekauft?",
            translationId: "Sudah beli tiket keretanya?",
            options: [
              {
                target: "Ja, ich habe ein Tagesticket auf dem Handy.",
                indonesian: "Sudah, ada tiket harian di HP.",
                ack: "Super praktisch, dann kannst du direkt einsteigen.",
                ackId: "Praktis banget, tinggal langsung naik aja.",
              },
              {
                target: "Wo ist der nächste Ticketautomat?",
                indonesian: "Di mana mesin tiket terdekat?",
                ack: "Gleich da drüben neben dem Bäcker.",
                ackId: "Persis di sebelah sana dekat toko roti.",
              },
              {
                target: "Muss ich das Ticket noch entwerten?",
                indonesian: "Tiketnya masih harus dicap di mesin?",
                ack: "Ja, kurz in den kleinen gelben Kasten stecken.",
                ackId: "Iya, masukkan sebentar ke kotak kuning kecil itu.",
              },
            ],
          },
          {
            prompt: "An welcher Haltestelle möchtest du aussteigen?",
            translationId: "Kamu mau turun di halte mana?",
            options: [
              {
                target: "Am Alexanderplatz.",
                indonesian: "Di Alexanderplatz.",
                ack: "Das sind nur noch zwei Haltestellen.",
                ackId: "Tinggal dua pemberhentian lagi kok.",
              },
              {
                target: "Ich muss einmal umsteigen.",
                indonesian: "Saya harus pindah jalur sekali.",
                ack: "Folge einfach dem blauen U-Bahn-Schild.",
                ackId: "Ikuti aja papan tanda biru U-Bahn nanti.",
              },
              {
                target: "Vielen Dank für deine Hilfe!",
                indonesian: "Terima kasih banyak atas bantuannya!",
                ack: "Sehr gern! Gute Weiterfahrt!",
                ackId: "Sama-sama! Selamat melanjutkan perjalanan!",
              },
            ],
          },
          {
            prompt: "Da kommt der Zug schon! Gute Fahrt!",
            translationId: "Tuh keretanya sudah datang! Selamat jalan!",
            options: [],
          },
        ],
      },
    },
  },
  it: {
    tutorName: "Giulia",
    scenarios: {
      cafe: {
        steps: [
          {
            prompt: "Ciao! Benvenuto al bar. Cosa ti preparo oggi?",
            translationId: "Halo! Selamat datang di kafe. Mau dibuatin apa hari ini?",
            options: [
              {
                target: "Un cappuccino, per favore.",
                indonesian: "Satu cappuccino, tolong.",
                ack: "Perfetto! Te lo faccio con tanta bella schiuma.",
                ackId: "Mantap! Saya buatkan dengan busa susu yang lembut.",
              },
              {
                target: "Vorrei un caffè freddo.",
                indonesian: "Saya mau satu es kopi.",
                ack: "Ottima scelta con questo caldo!",
                ackId: "Pilihan pas banget buat cuaca hangat begini!",
              },
              {
                target: "Avete un succo d'arancia fresco?",
                indonesian: "Ada jus jeruk segar?",
                ack: "Sì, spremuto al momento!",
                ackId: "Ada, baru diperas langsung!",
              },
            ],
          },
          {
            prompt: "Lo prendi al banco o al tavolo?",
            translationId: "Mau dinikmati di meja bar atau duduk di meja?",
            options: [
              {
                target: "Al tavolo, grazie.",
                indonesian: "Di meja saja, terima kasih.",
                ack: "Accomodati pure, te lo porto subito.",
                ackId: "Silakan duduk, segera saya antarkan.",
              },
              {
                target: "Al banco, vado di fretta.",
                indonesian: "Di meja bar aja, lagi agak buru-buru.",
                ack: "Va benissimo, arriva in trenta secondi!",
                ackId: "Siap, tiga puluh detik langsung jadi!",
              },
              {
                target: "Da portare via, per favore.",
                indonesian: "Dibawa pulang aja, tolong.",
                ack: "Certo, lo preparo subito d'asporto.",
                ackId: "Tentu, saya siapkan buat dibawa pulang.",
              },
            ],
          },
          {
            prompt: "Vuoi assaggiare un cornetto alla crema appena sfornato?",
            translationId: "Mau cicipi roti croissant isi krim yang baru dipanggang?",
            options: [
              {
                target: "Sì, ne prendo uno volentieri!",
                indonesian: "Iya, saya ambil satu dengan senang hati!",
                ack: "Vedrai che bontà, è ancora caldo!",
                ackId: "Pasti suka rasanya, masih hangat lho!",
              },
              {
                target: "Solo il caffè per oggi, grazie.",
                indonesian: "Hari ini kopinya aja, makasih.",
                ack: "Nessun problema, sarà per domani!",
                ackId: "Nggak masalah, buat besok aja ya!",
              },
              {
                target: "Avete qualcosa al cioccolato?",
                indonesian: "Ada yang rasa cokelat?",
                ack: "Sì, il cornetto al cioccolato è fantastico.",
                ackId: "Ada, croissant cokelatnya enak banget.",
              },
            ],
          },
          {
            prompt: "Ecco a te! Buona giornata e torna presto!",
            translationId: "Ini pesananmu! Semoga harimu menyenangkan dan sering mampir ya!",
            options: [],
          },
        ],
      },
      friends: {
        steps: [
          {
            prompt: "Ciao! Piacere di conoscerti. Abiti qui in zona?",
            translationId: "Halo! Senang kenalan. Tinggal di area sini?",
            options: [
              {
                target: "Sì, mi sono trasferito da poco.",
                indonesian: "Iya, aku baru pindah belum lama ini.",
                ack: "Benvenuto! Questo quartiere è pieno di vita.",
                ackId: "Selamat datang! Daerah ini ramai dan asyik banget.",
              },
              {
                target: "Sono qui in vacanza per qualche giorno.",
                indonesian: "Aku lagi liburan di sini beberapa hari.",
                ack: "Che bello! Ti sta piacendo l'Italia?",
                ackId: "Serunya! Suka sama suasana di Italia?",
              },
              {
                target: "Studio all'università qui vicino.",
                indonesian: "Aku kuliah di universitas dekat sini.",
                ack: "Fantastico! Che cosa studi di bello?",
                ackId: "Keren! Lagi ambil jurusan apa nih?",
              },
            ],
          },
          {
            prompt: "Cosa ti piace fare nel tempo libero?",
            translationId: "Kalau waktu luang suka ngapain aja?",
            options: [
              {
                target: "Adoro scoprire posti nuovi e mangiare gelato.",
                indonesian: "Aku suka keliling tempat baru dan makan gelato.",
                ack: "Ti devo portare nella mia gelateria preferita!",
                ackId: "Kapan-kapan harus kuajak ke toko gelato favoritku!",
              },
              {
                target: "Ascolto musica e faccio passeggiate.",
                indonesian: "Dengerin musik dan jalan-jalan santai.",
                ack: "Che bel modo per rilassarsi.",
                ackId: "Cara yang asyik buat relaksasi.",
              },
              {
                target: "Mi piace cucinare piatti semplici.",
                indonesian: "Aku suka masak menu sederhana.",
                ack: "Grande! La cucina italiana ti darà tante idee.",
                ackId: "Mantap! Masakan Italia bakal kasih banyak ide nih.",
              },
            ],
          },
          {
            prompt: "Sabato sera andiamo a mangiare una pizza con gli amici. Ti va di venire?",
            translationId: "Sabtu malam kami mau makan pizza bareng teman-teman. Mau ikut?",
            options: [
              {
                target: "Sì, con piacere! A che ora ci vediamo?",
                indonesian: "Mau dong! Jam berapa kita ketemu?",
                ack: "Alle otto davanti alla fontana in piazza!",
                ackId: "Jam delapan di depan air mancur alun-alun ya!",
              },
              {
                target: "Volentieri, ti mando un messaggio domani.",
                indonesian: "Mau banget, besok aku kirim pesan ya.",
                ack: "Perfetto, aspetto tue notizie!",
                ackId: "Sip, kutunggu kabarnya ya!",
              },
              {
                target: "Conosco una pizzeria buonissima lì vicino!",
                indonesian: "Aku tahu tempat pizza enak banget dekat situ!",
                ack: "Allora scegli tu il posto!",
                ackId: "Kalau gitu kamu aja yang pilih tempatnya!",
              },
            ],
          },
          {
            prompt: "È stato un piacere parlare con te! A presto!",
            translationId: "Senang banget ngobrol sama kamu! Sampai ketemu lagi!",
            options: [],
          },
        ],
      },
      market: {
        steps: [
          {
            prompt: "Buongiorno! È tutto freschissimo. Cosa ti va di mangiare?",
            translationId: "Selamat pagi! Semuanya masih segar banget. Mau makan apa?",
            options: [
              {
                target: "Cosa c'è di buono oggi?",
                indonesian: "Hari ini menu yang paling enak apa?",
                ack: "I nostri supplì croccanti sono appena fritti!",
                ackId: "Nasi goreng bola keju renyah kami baru saja digoreng!",
              },
              {
                target: "Vorrei una fetta di pizza margherita.",
                indonesian: "Saya mau sepotong pizza margherita.",
                ack: "Ottimo, la scaldo subito così fila la mozzarella.",
                ackId: "Mantap, saya hangatkan sebentar biar kejunya meleleh.",
              },
              {
                target: "Avete un panino veloce con verdure?",
                indonesian: "Ada roti lapis cepat isi sayuran?",
                ack: "Sì, con pomodori secchi e rucola!",
                ackId: "Ada, pakai tomat manis dan daun selada!",
              },
            ],
          },
          {
            prompt: "Ci metto un filo d'olio piccante o preferisci semplice?",
            translationId: "Mau dikasih sedikit minyak pedas atau yang biasa aja?",
            options: [
              {
                target: "Un po' di olio piccante, grazie.",
                indonesian: "Kasih sedikit minyak pedas, makasih.",
                ack: "Ecco fatto, dà subito più gusto!",
                ackId: "Ini dia, langsung makin gurih rasanya!",
              },
              {
                target: "Semplice va benissimo.",
                indonesian: "Yang biasa aja sudah enak banget.",
                ack: "Perfetto, così senti i sapori veri.",
                ackId: "Sip, jadi rasa aslinya lebih terasa.",
              },
              {
                target: "Aggiungi un po' di origano, per favore.",
                indonesian: "Tambahin sedikit oregano, tolong.",
                ack: "Certo, profuma subito tutto!",
                ackId: "Tentu, aromanya langsung wangi!",
              },
            ],
          },
          {
            prompt: "Prendi anche una bottiglietta d'acqua o una bibita?",
            translationId: "Sekalian ambil air mineral atau minuman dingin?",
            options: [
              {
                target: "Un'acqua naturale fresca, grazie.",
                indonesian: "Satu air mineral dingin, makasih.",
                ack: "Subito, ecco una bottiglia bella fresca.",
                ackId: "Segera, ini air dinginnya.",
              },
              {
                target: "Solo questo per me. Quanto viene?",
                indonesian: "Ini saja buat saya. Jadi berapa?",
                ack: "Sono cinque euro in tutto.",
                ackId: "Semuanya lima euro ya.",
              },
              {
                target: "Posso pagare con il bancomat?",
                indonesian: "Boleh bayar pakai kartu debit?",
                ack: "Sì certo, appoggia pure la carta qui.",
                ackId: "Bisa tentu, tinggal tempel kartunya di sini.",
              },
            ],
          },
          {
            prompt: "Grazie mille e buon appetito!",
            translationId: "Terima kasih banyak dan selamat makan!",
            options: [],
          },
        ],
      },
      transit: {
        steps: [
          {
            prompt: "Ciao! Ti serve una mano per orientarti qui in stazione?",
            translationId: "Halo! Butuh bantuan cari arah di stasiun?",
            options: [
              {
                target: "Questo binario va verso il centro?",
                indonesian: "Peron ini mengarah ke pusat kota?",
                ack: "Sì, è quello giusto! Passa tra tre minuti.",
                ackId: "Iya betul! Keretanya lewat tiga menit lagi.",
              },
              {
                target: "Quale treno devo prendere per il Colosseo?",
                indonesian: "Saya harus naik kereta mana ke Colosseum?",
                ack: "Prendi la linea B blu e scendi dopo due fermate.",
                ackId: "Naik jalur B biru lalu turun setelah dua halte.",
              },
              {
                target: "Ogni quanto passa la metropolitana?",
                indonesian: "Kereta bawah tanahnya lewat tiap berapa lama?",
                ack: "Ogni quattro o cinque minuti a quest'ora.",
                ackId: "Tiap empat sampai lima menit di jam segini.",
              },
            ],
          },
          {
            prompt: "Hai già fatto il biglietto?",
            translationId: "Sudah punya tiketnya belum?",
            options: [
              {
                target: "Sì, ce l'ho già in tasca.",
                indonesian: "Sudah, ada di kantongku.",
                ack: "Ottimo, ricordati solo di timbrarlo ai tornelli!",
                ackId: "Sip, ingat tap di gerbang masuk ya!",
              },
              {
                target: "Posso pagare direttamente ai tornelli?",
                indonesian: "Bisa bayar langsung di gerbang tiket?",
                ack: "Sì, funziona con qualsiasi carta contactless!",
                ackId: "Bisa, semua kartu contactless langsung jalan!",
              },
              {
                target: "Dove sono le macchinette automatiche?",
                indonesian: "Di mana mesin tiket otomatisnya?",
                ack: "Proprio laggiù vicino all'edicola.",
                ackId: "Persis di sebelah sana dekat kios koran.",
              },
            ],
          },
          {
            prompt: "A che fermata scendi di preciso?",
            translationId: "Kamu mau turun di stasiun mana tepatnya?",
            options: [
              {
                target: "Alla stazione Termini.",
                indonesian: "Di Stasiun Termini.",
                ack: "È facilissimo, è la prossima fermata importante.",
                ackId: "Gampang banget, stasiun besar berikutnya.",
              },
              {
                target: "Devo cambiare linea lungo il tragitto.",
                indonesian: "Aku harus pindah jalur di tengah jalan.",
                ack: "Segui le frecce verdi quando scendi.",
                ackId: "Ikuti aja panah warna hijau pas turun nanti.",
              },
              {
                target: "Grazie mille per la gentilezza!",
                indonesian: "Terima kasih banyak atas kebaikannya!",
                ack: "Figurati, è un piacere!",
                ackId: "Sama-sama, senang bisa bantu!",
              },
            ],
          },
          {
            prompt: "Ecco il treno! Buon viaggio in città!",
            translationId: "Tuh keretanya datang! Selamat jalan keliling kota!",
            options: [],
          },
        ],
      },
    },
  },
  zh: {
    tutorName: "Lin",
    scenarios: {
      cafe: {
        steps: [
          {
            prompt: "你好！欢迎光临，今天想喝点什么？",
            translationId: "Halo! Selamat datang, hari ini mau minum apa?",
            options: [
              {
                target: "我要一杯冰拿铁，谢谢。",
                indonesian: "Saya mau satu es latte, terima kasih.",
                ack: "好的！一杯冰拿铁马上为您做好。",
                ackId: "Baik! Satu es latte segera dibuatkan untuk Anda.",
              },
              {
                target: "请问你们有热美式咖啡吗？",
                indonesian: "Permisi, apakah ada kopi Americano panas?",
                ack: "有的，今天豆子特别香！",
                ackId: "Ada, biji kopi hari ini wangi banget!",
              },
              {
                target: "来一杯珍珠奶茶，少糖。",
                indonesian: "Pesan satu boba milk tea, gulanya dikit aja.",
                ack: "没问题！少糖少冰最受欢迎。",
                ackId: "Siap! Gula sedikit dan es sedikit paling populer.",
              },
            ],
          },
          {
            prompt: "在这里喝还是打包带走？",
            translationId: "Minum di sini atau dibungkus bawa pulang?",
            options: [
              {
                target: "在这里喝。",
                indonesian: "Minum di sini.",
                ack: "好的，靠窗还有空位可以坐。",
                ackId: "Baik, dekat jendela masih ada kursi kosong.",
              },
              {
                target: "打包带走，谢谢。",
                indonesian: "Bawa pulang aja, makasih.",
                ack: "好嘞，我帮您装好带盖子的杯子。",
                ackId: "Oke, saya siapkan gelas pakai tutup ya.",
              },
              {
                target: "在这里喝，可以再给我一杯温水吗？",
                indonesian: "Minum di sini, boleh minta segelas air hangat juga?",
                ack: "当然可以，马上一起给您端过去。",
                ackId: "Tentu boleh, segera saya bawakan sekalian.",
              },
            ],
          },
          {
            prompt: "今天刚烤好的羊角面包很香，要不要配一块？",
            translationId: "Croissant yang baru dipanggang hari ini wangi banget, mau tambah satu?",
            options: [
              {
                target: "好啊，看起来很好吃，来一个！",
                indonesian: "Boleh, kelihatannya enak, tambah satu!",
                ack: "配咖啡简直绝配！",
                ackId: "Cocok banget dimakan bareng kopi!",
              },
              {
                target: "今天只要饮料就可以了。",
                indonesian: "Hari ini minumannya saja cukup.",
                ack: "好的，下次有机会再尝尝。",
                ackId: "Oke, lain kali silakan coba ya.",
              },
              {
                target: "有没有不甜一点的点心？",
                indonesian: "Ada camilan yang nggak terlalu manis?",
                ack: "我们的海盐面包咸香不腻。",
                ackId: "Roti garam laut kami gurih dan nggak bikin enek.",
              },
            ],
          },
          {
            prompt: "您的饮品好了！请慢用，祝您今天开心！",
            translationId: "Minuman Anda sudah jadi! Selamat menikmati, semoga harinya menyenangkan!",
            options: [],
          },
        ],
      },
      friends: {
        steps: [
          {
            prompt: "你好呀！很高兴认识你。你住在这附近吗？",
            translationId: "Halo! Senang kenal sama kamu. Tinggal di dekat sini?",
            options: [
              {
                target: "对，我刚搬过来不久。",
                indonesian: "Iya, aku baru pindah belum lama ini.",
                ack: "欢迎欢迎！这里生活特别方便。",
                ackId: "Selamat datang! Tinggal di sini praktis banget lho.",
              },
              {
                target: "我是来这里旅游几个星期的。",
                indonesian: "Aku ke sini buat liburan beberapa minggu.",
                ack: "太棒了！你最喜欢这里什么地方？",
                ackId: "Asyik banget! Paling suka tempat mana di sini?",
              },
              {
                target: "我在这附近上班。",
                indonesian: "Aku kerja di sekitar sini.",
                ack: "那我们以后可以经常一起吃午饭！",
                ackId: "Kalau gitu nanti kita bisa sering makan siang bareng!",
              },
            ],
          },
          {
            prompt: "你周末平时喜欢做什么放松一下？",
            translationId: "Kalau akhir pekan biasanya suka ngapain buat santai?",
            options: [
              {
                target: "我喜欢逛咖啡馆或者看看书。",
                indonesian: "Aku suka keliling kafe atau baca buku.",
                ack: "我也一样！这边有几家书店咖啡馆很安静。",
                ackId: "Aku juga! Di sini ada beberapa kafe toko buku yang tenang.",
              },
              {
                target: "我常去公园散步或者打羽毛球。",
                indonesian: "Aku sering jalan santai di taman atau main badminton.",
                ack: "真健康！下次叫上我一起打球吧。",
                ackId: "Sehat banget! Lain kali ajak aku main bareng ya.",
              },
              {
                target: "我喜欢在家做饭和看电影。",
                indonesian: "Aku suka masak di rumah dan nonton film.",
                ack: "这样过周末最舒服了！",
                ackId: "Menghabiskan akhir pekan gitu paling nyaman!",
              },
            ],
          },
          {
            prompt: "这周六晚上我们几个朋友去吃火锅，你要不要一起来？",
            translationId: "Sabtu malam ini kami beberapa teman mau makan hotpot, kamu mau ikut?",
            options: [
              {
                target: "太好了！我们几点在哪里集合？",
                indonesian: "Seru banget! Jam berapa dan ketemu di mana?",
                ack: "周六晚上六点半在地铁站口见！",
                ackId: "Sabtu jam setengah tujuh malam di depan pintu stasiun metro!",
              },
              {
                target: "听起来不错，我回去看下时间再回复你。",
                indonesian: "Kedengarannya seru, aku cek jadwal dulu lalu kabari ya.",
                ack: "好的，定了发微信告诉我！",
                ackId: "Sip, kalau sudah pasti kirim pesan aja ya!",
              },
              {
                target: "太好了，有不辣的锅底吗？",
                indonesian: "Mau dong, ada kuah yang nggak pedas?",
                ack: "有鸳鸯锅，清汤番茄锅超级鲜！",
                ackId: "Ada panci dua rasa, kuah kaldu tomatnya segar banget!",
              },
            ],
          },
          {
            prompt: "今天跟你聊天很开心！我们回头见！",
            translationId: "Hari ini senang banget ngobrol sama kamu! Sampai ketemu lagi nanti!",
            options: [],
          },
        ],
      },
      market: {
        steps: [
          {
            prompt: "来来来，刚出锅的小吃特别香！想吃点什么？",
            translationId: "Mari silakan, jajanan baru matang wangi banget! Mau makan apa?",
            options: [
              {
                target: "老板，你们这里招牌是什么？",
                indonesian: "Kak, menu andalan di sini apa?",
                ack: "煎饼果子和香酥小笼包最受欢迎！",
                ackId: "Crepe isi gurih dan xiaolongbao renyah paling laris!",
              },
              {
                target: "给我来一份炒面，谢谢。",
                indonesian: "Tolong buatin satu porsi mie goreng, makasih.",
                ack: "好嘞，大火现炒马上就好！",
                ackId: "Siap, langsung dimasak api besar sebentar jadi!",
              },
              {
                target: "请问有素食的吗？",
                indonesian: "Permisi, ada menu vegetarian?",
                ack: "有的，玉米蔬菜煎饼特别香。",
                ackId: "Ada, pancake jagung sayur gurih banget.",
              },
            ],
          },
          {
            prompt: "要不要加点香菜或者辣椒？",
            translationId: "Mau tambah daun ketumbar atau sambal cabai sedikit?",
            options: [
              {
                target: "微辣就好，不要香菜。",
                indonesian: "Sedikit pedas aja, nggak pakai daun ketumbar.",
                ack: "明白！微辣不放香菜。",
                ackId: "Siap! Pedas sedikit tanpa daun ketumbar.",
              },
              {
                target: "都可以，按你们平时那样做就行。",
                indonesian: "Apa aja oke, bikin kayak biasanya aja.",
                ack: "好，标准配料最地道！",
                ackId: "Oke, racikan standar paling autentik!",
              },
              {
                target: "可以多加一点蒜蓉酱吗？",
                indonesian: "Boleh tambah saus bawang putih lebih banyak?",
                ack: "没问题，多给你刷一点！",
                ackId: "Beres, saya olesin lebih banyak ya!",
              },
            ],
          },
          {
            prompt: "要不要再来一杯冰豆浆或者酸梅汤解解腻？",
            translationId: "Mau sekalian es susu kedelai atau es plum biar makin segar?",
            options: [
              {
                target: "来一杯冰酸梅汤吧！",
                indonesian: "Pesan satu es plum dingin deh!",
                ack: "冰凉爽口，给你拿好了！",
                ackId: "Dingin menyegarkan, ini buat kamu!",
              },
              {
                target: "不用啦，一共多少钱？",
                indonesian: "Nggak usah, totalnya jadi berapa?",
                ack: "一共二十五块钱。",
                ackId: "Totalnya 25 yuan ya.",
              },
              {
                target: "可以扫码付款吗？",
                indonesian: "Bisa bayar scan QR?",
                ack: "可以，扫桌上的二维码就行。",
                ackId: "Bisa, tinggal scan kode QR di meja.",
              },
            ],
          },
          {
            prompt: "拿好啦，趁热吃！欢迎下次再来！",
            translationId: "Ini silakan, makan selagi hangat! Sering mampir lagi ya!",
            options: [],
          },
        ],
      },
      transit: {
        steps: [
          {
            prompt: "你好，需要帮忙看路吗？你想去哪个站？",
            translationId: "Halo, butuh bantuan lihat arah? Mau pergi ke stasiun mana?",
            options: [
              {
                target: "请问这个站台是去市中心的吗？",
                indonesian: "Permisi, peron ini arah ke pusat kota?",
                ack: "是的，方向没错！坐两站就到了。",
                ackId: "Iya, arahnya benar! Naik dua stasiun langsung sampai.",
              },
              {
                target: "去博物馆应该坐哪条线？",
                indonesian: "Kalau mau ke museum naik jalur yang mana?",
                ack: "去对面坐二号线，大概十分钟。",
                ackId: "Ke seberang naik Jalur 2, sekitar sepuluh menit.",
              },
              {
                target: "下一班地铁还有多久来？",
                indonesian: "Kereta bawah tanah berikutnya berapa lama lagi datang?",
                ack: "屏幕上写着两分钟后进站。",
                ackId: "Di layar tertulis dua menit lagi masuk stasiun.",
              },
            ],
          },
          {
            prompt: "你买好地铁票或者刷卡了吗？",
            translationId: "Sudah beli tiket kereta atau tap kartu?",
            options: [
              {
                target: "我有交通卡，直接刷就行吗？",
                indonesian: "Saya ada kartu transport, langsung tap aja?",
                ack: "对，在闸机右边轻轻一刷就开了。",
                ackId: "Iya, tempel pelan di sisi kanan gerbang langsung kebuka.",
              },
              {
                target: "用手机扫码能坐地铁吗？",
                indonesian: "Bisa naik kereta pakai scan QR di HP?",
                ack: "可以呀，打开乘车码扫一下就行。",
                ackId: "Bisa banget, buka kode tiket lalu scan aja.",
              },
              {
                target: "请问买票机在哪里？",
                indonesian: "Permisi, mesin beli tiketnya di mana?",
                ack: "就在扶梯旁边的白色机器。",
                ackId: "Di mesin warna putih sebelah eskalator itu.",
              },
            ],
          },
          {
            prompt: "车快来了，你在哪一站下车？",
            translationId: "Keretanya sebentar lagi datang, kamu turun di stasiun mana?",
            options: [
              {
                target: "我在人民广场站下车。",
                indonesian: "Saya turun di Stasiun People's Square.",
                ack: "那是个大站，注意看B出口的牌子。",
                ackId: "Itu stasiun besar, perhatikan papan pintu keluar B ya.",
              },
              {
                target: "我等会儿需要换乘一次。",
                indonesian: "Nanti aku harus pindah kereta sekali.",
                ack: "下车跟着蓝色换乘箭头走很方便。",
                ackId: "Pas turun ikuti panah biru bertuliskan transfer, gampang kok.",
              },
              {
                target: "太感谢你的热心帮忙了！",
                indonesian: "Makasih banyak sudah bantu dengan ramah!",
                ack: "不客气！祝你在城市里玩得愉快。",
                ackId: "Sama-sama! Selamat menikmati jalan-jalan di kota.",
              },
            ],
          },
          {
            prompt: "地铁来了！一路顺风！",
            translationId: "Keretanya sudah datang! Selamat jalan!",
            options: [],
          },
        ],
      },
    },
  },
  ar: {
    tutorName: "Layla",
    scenarios: {
      cafe: {
        steps: [
          {
            prompt: "أهلاً وسهلاً! نورت المقهى. ماذا تحب أن تطلب اليوم؟",
            translationId: "Halo selamat datang! Senang kamu mampir. Hari ini mau pesan apa?",
            options: [
              {
                target: "أريد قهوة مثلجة بالحليب من فضلك.",
                indonesian: "Saya mau satu es kopi susu, tolong.",
                ack: "حاضر! القهوة المثلجة ستكون جاهزة حالاً.",
                ackId: "Siap! Es kopi susunya segera dibuatkan.",
              },
              {
                target: "هل لديكم شاي بالنعناع الطازج؟",
                indonesian: "Ada teh daun mint segar?",
                ack: "نعم بالتأكيد، شاي النعناع عندنا رائع!",
                ackId: "Ada tentu, teh mint di sini enak banget!",
              },
              {
                target: "قهوة عربية متوسطة السكر لو سمحت.",
                indonesian: "Kopi Arab manisnya sedang ya, permisi.",
                ack: "اختيار ممتاز! مع قليل من الهيل.",
                ackId: "Pilihan mantap! Pakai sedikit kapulaga biar wangi.",
              },
            ],
          },
          {
            prompt: "هل ستشرب هنا أم تفضل سفري؟",
            translationId: "Mau minum di sini atau dibawa pulang?",
            options: [
              {
                target: "هنا في المقهى من فضلك.",
                indonesian: "Minum di sini aja, tolong.",
                ack: "تفضل بالجلوس في أي طاولة تعجبك.",
                ackId: "Silakan duduk di meja mana saja yang kamu suka.",
              },
              {
                target: "سفري من فضلك، شكراً.",
                indonesian: "Bawa pulang saja, terima kasih.",
                ack: "على عيني، سأضعها في كوب سفري.",
                ackId: "Siap, saya taruh di gelas bawa pulang ya.",
              },
              {
                target: "هنا، ومعها كوب ماء بارد.",
                indonesian: "Di sini, sekalian segelas air dingin.",
                ack: "بكل سرور، الماء سيصل مع المشروب.",
                ackId: "Dengan senang hati, airnya datang bareng minuman.",
              },
            ],
          },
          {
            prompt: "لدينا حلوى الكنافة والكرواسون الطازج، هل تحب قطعة مع المشروب؟",
            translationId: "Kami ada kue kunafa dan croissant segar, mau tambah satu?",
            options: [
              {
                target: "نعم، قطعة كرواسون ساخنة لو سمحت!",
                indonesian: "Ya, satu croissant hangat tolong!",
                ack: "ممتاز، طعمها لذيذ جداً!",
                ackId: "Mantap, rasanya enak banget!",
              },
              {
                target: "المشروب فقط اليوم، شكراً لك.",
                indonesian: "Minumannya saja hari ini, terima kasih.",
                ack: "لا بأس، في المرة القادمة إن شاء الله.",
                ackId: "Tidak apa-apa, lain kali insyaallah ya.",
              },
              {
                target: "هل يوجد بسكويت بالتمر؟",
                indonesian: "Ada biskuit kurma?",
                ack: "نعم، طازج ومحضر اليوم!",
                ackId: "Ada, baru dibuat hari ini!",
              },
            ],
          },
          {
            prompt: "تفضل طلبك! بالهناء والشفاء، ويوم سعيد لك!",
            translationId: "Ini pesananmu! Selamat menikmati dan semoga harimu indah!",
            options: [],
          },
        ],
      },
      friends: {
        steps: [
          {
            prompt: "أهلاً بك! تشرفت بمعرفتك. هل تسكن في هذا الحي؟",
            translationId: "Halo! Senang berkenalan denganmu. Tinggal di lingkungan ini?",
            options: [
              {
                target: "نعم، انتقلت إلى هنا منذ فترة قصيرة.",
                indonesian: "Ya, aku baru pindah ke sini belum lama.",
                ack: "أهلاً بك بيننا! الحي هادئ وجميل جداً.",
                ackId: "Selamat datang! Lingkungan ini tenang dan indah banget.",
              },
              {
                target: "أنا هنا في زيارة سياحية لبضعة أسابيع.",
                indonesian: "Aku di sini lagi liburan beberapa minggu.",
                ack: "رائع! ما أكثر مكان أعجبك حتى الآن؟",
                ackId: "Keren! Tempat apa yang paling kamu suka sejauh ini?",
              },
              {
                target: "أعمل في شركة قريبة من هنا.",
                indonesian: "Aku kerja di perusahaan dekat sini.",
                ack: "جميل جداً، ربما نلتقي وقت الغداء يوماً ما!",
                ackId: "Bagus sekali, kapan-kapan kita bisa ketemu pas makan siang!",
              },
            ],
          },
          {
            prompt: "ماذا تحب أن تفعل في عطلة نهاية الأسبوع؟",
            translationId: "Biasanya suka ngapain di akhir pekan?",
            options: [
              {
                target: "أحب الجلوس في المقاهي وقراءة الكتب.",
                indonesian: "Aku suka duduk di kafe dan baca buku.",
                ack: "أنا أيضاً! هناك مقهى هادئ رائع في الشارع التالي.",
                ackId: "Aku juga! Ada kafe tenang yang keren di jalan sebelah.",
              },
              {
                target: "أخرج للمشي في الحديقة مع الأصدقاء.",
                indonesian: "Aku jalan santai di taman bareng teman-teman.",
                ack: "الجو يكون منعشاً جداً في الصباح.",
                ackId: "Udaranya segar banget kalau pagi.",
              },
              {
                target: "أطبخ في البيت وأشاهد الأفلام.",
                indonesian: "Masak di rumah dan nonton film.",
                ack: "أفضل طريقة للراحة والهدوء.",
                ackId: "Cara terbaik buat istirahat dan santai.",
              },
            ],
          },
          {
            prompt: "سنجتمع يوم السبت على العشاء مع الأصدقاء، هل تود الانضمام إلينا؟",
            translationId: "Hari Sabtu kami mau kumpul makan malam bareng teman, mau ikut?",
            options: [
              {
                target: "بالتأكيد! متى وأين نلتقي؟",
                indonesian: "Tentu aja! Kapan dan di mana kita ketemu?",
                ack: "الساعة الثامنة مساءً في الساحة الرئيسية.",
                ackId: "Jam delapan malam di alun-alun utama ya.",
              },
              {
                target: "فكرة رائعة، سأؤكد لك غداً.",
                indonesian: "Ide bagus, besok aku kabari pastinya ya.",
                ack: "تمام، أرسل لي رسالة عندما تكون متفرغاً.",
                ackId: "Sip, kirim pesan aja kalau sudah senggang.",
              },
              {
                target: "أحب ذلك، ماذا سنأكل؟",
                indonesian: "Mau dong, nanti makan apa?",
                ack: "مشويات ومقبلات عربية لذيذة!",
                ackId: "Aneka panggang dan pembuka khas Arab yang lezat!",
              },
            ],
          },
          {
            prompt: "سعدت جداً بالحديث معك! أراك قريباً يا صديقي.",
            translationId: "Senang banget ngobrol sama kamu! Sampai ketemu lagi, teman.",
            options: [],
          },
        ],
      },
      market: {
        steps: [
          {
            prompt: "أهلاً! الأكل كله ساخن وطازج اليوم. ماذا تحب أن تجرب؟",
            translationId: "Halo! Makanannya hangat dan segar semua hari ini. Mau coba apa?",
            options: [
              {
                target: "ما هو أشهر طبق عندكم؟",
                indonesian: "Hidangan paling terkenal di sini apa?",
                ack: "الشاورما والفلافل المقرمشة هي الأفضل هنا!",
                ackId: "Shawarma dan falafel renyah kami yang terbaik di sini!",
              },
              {
                target: "أريد ساندويتش فلافل من فضلك.",
                indonesian: "Saya mau satu sandwich falafel, tolong.",
                ack: "حاضر! سأجهزها لك بالطحينة الطازجة.",
                ackId: "Siap! Saya buatkan pakai saus wijen tahini segar.",
              },
              {
                target: "هل لديكم طبق غير حار؟",
                indonesian: "Ada menu yang tidak pedas?",
                ack: "نعم، كل شيء لدينا متبل ولطيف.",
                ackId: "Ada, semua di sini bumbunya gurih dan lembut.",
              },
            ],
          },
          {
            prompt: "هل أضيف قليل من المخلل والصلصة الحارة؟",
            translationId: "Mau ditambah acar dan sedikit saus pedas?",
            options: [
              {
                target: "نعم، مع مخلل وبدون حار من فضلك.",
                indonesian: "Ya, pakai acar tapi tanpa saus pedas.",
                ack: "على عيني، سيكون لذيذاً جداً.",
                ackId: "Siap, rasanya pasti lezat banget.",
              },
              {
                target: "القليل من الحار ممتاز.",
                indonesian: "Sedikit pedas mantap tuh.",
                ack: "اختيار ذواق!",
                ackId: "Pilihan yang pas banget!",
              },
              {
                target: "أضف طحينة إضافية لو سمحت.",
                indonesian: "Tambahin saus tahini sedikit lagi ya.",
                ack: "تكرم، سأزيدها لك.",
                ackId: "Tentu, saya tambahin buat kamu.",
              },
            ],
          },
          {
            prompt: "هل تريد عصير ليمون بالنعناع بارد مع الأكل؟",
            translationId: "Mau sekalian jus lemon mint dingin?",
            options: [
              {
                target: "نعم، عصير الليمون بالنعناع رائع.",
                indonesian: "Ya, jus lemon mint kedengarannya segar.",
                ack: "تفضل، بارد ومنعش جداً!",
                ackId: "Ini dia, dingin dan menyegarkan banget!",
              },
              {
                target: "شكراً، هذا يكفي. كم الحساب؟",
                indonesian: "Makasih, segini cukup. Totalnya berapa?",
                ack: "الحساب كله عشرون ريالاً.",
                ackId: "Totalnya dua puluh riyal ya.",
              },
              {
                target: "هل تقبلون الدفع بالبطاقة؟",
                indonesian: "Bisa bayar pakai kartu?",
                ack: "نعم بالتأكيد، تفضل هنا.",
                ackId: "Bisa tentu, silakan di sini.",
              },
            ],
          },
          {
            prompt: "صحة وعافية! أهلاً بك دائماً.",
            translationId: "Selamat makan dan semoga sehat selalu! Mampir lagi ya.",
            options: [],
          },
        ],
      },
      transit: {
        steps: [
          {
            prompt: "مرحباً! هل تحتاج مساعدة في معرفة اتجاه القطار؟",
            translationId: "Halo! Butuh bantuan tahu arah kereta?",
            options: [
              {
                target: "هل هذا الرصيف يتجه إلى وسط المدينة؟",
                indonesian: "Peron ini menuju ke pusat kota?",
                ack: "نعم، هذا الرصيف صحيح! القطار قادم خلال دقيقتين.",
                ackId: "Ya betul, peronnya tepat! Kereta datang dua menit lagi.",
              },
              {
                target: "كيف أصل إلى المتحف الوطني؟",
                indonesian: "Bagaimana cara pergi ke Museum Nasional?",
                ack: "اركب الخط الأزرق وانزل في المحطة الثالثة.",
                ackId: "Naik jalur biru lalu turun di stasiun ketiga.",
              },
              {
                target: "متى يصل القطار القادم؟",
                indonesian: "Kereta berikutnya tiba jam berapa?",
                ack: "بعد أربع دقائق تقريباً.",
                ackId: "Sekitar empat menit lagi.",
              },
            ],
          },
          {
            prompt: "هل معك بطاقة المترو أم تريد شراء تذكرة؟",
            translationId: "Sudah punya kartu metro atau mau beli tiket?",
            options: [
              {
                target: "نعم، معي البطاقة الذكية.",
                indonesian: "Ya, saya punya kartu pintar.",
                ack: "ممتاز، مررها على البوابة الخضراء فقط.",
                ackId: "Bagus, tinggal tempelkan di gerbang hijau saja.",
              },
              {
                target: "أين توجد ماكينة التذاكر؟",
                indonesian: "Di mana mesin tiketnya?",
                ack: "بجانب البوابة الرئيسية مباشرة.",
                ackId: "Tepat di sebelah gerbang utama.",
              },
              {
                target: "هل يمكنني الدفع بالبطاقة البنكية؟",
                indonesian: "Bisa bayar pakai kartu bank langsung?",
                ack: "نعم، البوابات تقبل الدفع اللاتلامسي.",
                ackId: "Bisa, gerbangnya sudah terima pembayaran contactless.",
              },
            ],
          },
          {
            prompt: "في أي محطة ستنزل؟",
            translationId: "Kamu mau turun di stasiun mana?",
            options: [
              {
                target: "في المحطة المركزية.",
                indonesian: "Di Stasiun Pusat.",
                ack: "سأشير لك عند الوصول إليها، سهلة جداً.",
                ackId: "Gampang banget, nanti dekat sini juga.",
              },
              {
                target: "أين سأبدل القطار للخط الآخر؟",
                indonesian: "Di mana saya pindah ke jalur lain?",
                ack: "اتبع اللوحات الصفراء بعد النزول.",
                ackId: "Ikuti saja papan tanda kuning setelah turun.",
              },
              {
                target: "شكراً جزيلاً على مساعدتك!",
                indonesian: "Terima kasih banyak atas bantuannya!",
                ack: "العفو، رحلة سعيدة لك!",
                ackId: "Sama-sama, semoga perjalananmu menyenangkan!",
              },
            ],
          },
          {
            prompt: "ها قد وصل القطار! ترافقتك السلامة.",
            translationId: "Keretanya sudah tiba! Semoga selamat sampai tujuan.",
            options: [],
          },
        ],
      },
    },
  },
  pt: {
    tutorName: "Gabriel",
    scenarios: {
      cafe: {
        steps: [
          {
            prompt: "Oi! Tudo bem? Bem-vindo ao café. O que vai querer hoje?",
            translationId: "Hai! Apa kabar? Selamat datang di kafe. Mau pesan apa hari ini?",
            options: [
              {
                target: "Um café com leite gelado, por favor.",
                indonesian: "Satu es kopi susu, tolong.",
                ack: "Beleza! Já vou preparar bem geladinho.",
                ackId: "Siap! Segera saya buatkan yang dingin segar.",
              },
              {
                target: "Quero um expresso duplo.",
                indonesian: "Saya mau satu espresso double.",
                ack: "Ótima pedida pra dar energia!",
                ackId: "Pilihan pas buat nambah semangat!",
              },
              {
                target: "Vocês têm suco natural de maracujá?",
                indonesian: "Ada jus markisa segar?",
                ack: "Temos sim, fresquinho feito na hora!",
                ackId: "Ada dong, segar baru dibuat langsung!",
              },
            ],
          },
          {
            prompt: "Vai tomar aqui ou é para viagem?",
            translationId: "Minum di sini atau dibawa pulang?",
            options: [
              {
                target: "Vou tomar aqui mesmo, obrigado.",
                indonesian: "Minum di sini aja, terima kasih.",
                ack: "Ótimo, pode sentar ali perto da janela.",
                ackId: "Sip, boleh duduk di sana dekat jendela.",
              },
              {
                target: "Para viagem, por favor.",
                indonesian: "Bawa pulang saja, tolong.",
                ack: "Fechado, já coloco no copo de viagem.",
                ackId: "Oke, saya taruh di gelas bawa pulang ya.",
              },
              {
                target: "Para viagem, e um copo d'água também.",
                indonesian: "Bawa pulang, dan segelas air putih juga.",
                ack: "Claro, com certeza!",
                ackId: "Tentu saja!",
              },
            ],
          },
          {
            prompt: "Acabou de sair pão de queijo quentinho! Quer levar um?",
            translationId: "Roti keju Brasil baru matang masih hangat! Mau sekalian satu?",
            options: [
              {
                target: "Com certeza! Pão de queijo é maravilhoso.",
                indonesian: "Pasti mau! Roti kejunya enak banget.",
                ack: "Você vai adorar, tá derretendo!",
                ackId: "Kamu pasti suka, kejunya lumer banget!",
              },
              {
                target: "Hoje só o café mesmo, valeu.",
                indonesian: "Hari ini kopinya saja, makasih.",
                ack: "Tranquilo, fica pra próxima!",
                ackId: "Santai, buat lain kali aja ya!",
              },
              {
                target: "Tem bolo de cenoura também?",
                indonesian: "Ada kue wortel cokelat juga?",
                ack: "Tem sim, com cobertura de chocolate!",
                ackId: "Ada dong, pakai lelehan cokelat di atasnya!",
              },
            ],
          },
          {
            prompt: "Aqui está o seu pedido! Aproveite bastante e bom dia!",
            translationId: "Ini pesananmu! Selamat menikmati dan semoga harimu menyenangkan!",
            options: [],
          },
        ],
      },
      friends: {
        steps: [
          {
            prompt: "Oi! Prazer em conhecer você. Mora aqui no bairro faz tempo?",
            translationId: "Hai! Senang kenalan sama kamu. Udah lama tinggal di lingkungan ini?",
            options: [
              {
                target: "Cheguei faz pouco tempo, ainda tô explorando.",
                indonesian: "Baru sampai belum lama, masih keliling lihat-lihat.",
                ack: "Que legal! O bairro tem vários cantinhos ótimos.",
                ackId: "Asyik! Daerah ini punya banyak tempat keren.",
              },
              {
                target: "Tô só passeando por algumas semanas.",
                indonesian: "Aku cuma lagi jalan-jalan beberapa minggu.",
                ack: "Show! Tá curtindo a cidade até agora?",
                ackId: "Mantap! Suka sama kotanya sejauh ini?",
              },
              {
                target: "Já faz quase um ano!",
                indonesian: "Udah hampir satu tahun!",
                ack: "Nossa, então já conhece tudo por aqui!",
                ackId: "Wah, berarti udah hafal semua tempat di sini dong!",
              },
            ],
          },
          {
            prompt: "O que você costuma fazer no fim de semana pra relaxar?",
            translationId: "Biasanya ngapain pas akhir pekan buat santai?",
            options: [
              {
                target: "Gosto de ir a cafés novos e ler um livro.",
                indonesian: "Aku suka ke kafe baru dan baca buku.",
                ack: "Eu também! Tem um café lindo na esquina.",
                ackId: "Aku juga! Ada kafe cantik di pojok jalan.",
              },
              {
                target: "Gosto de caminhar no parque ou jogar futebol.",
                indonesian: "Aku suka jalan di taman atau main bola.",
                ack: "Muito bom! Sábado o parque fica bem animado.",
                ackId: "Seru! Hari Sabtu tamannya rame banget.",
              },
              {
                target: "Prefiro cozinhar e assistir séries em casa.",
                indonesian: "Lebih suka masak dan nonton serial di rumah.",
                ack: "Programa perfeito pra descansar.",
                ackId: "Rencana pas banget buat istirahat.",
              },
            ],
          },
          {
            prompt: "Sábado a galera vai comer pizza juntos. Bora ir com a gente?",
            translationId: "Hari Sabtu teman-teman mau makan pizza bareng. Mau ikut nggak?",
            options: [
              {
                target: "Bora sim! Que horas vocês vão?",
                indonesian: "Ayo dong! Kalian pergi jam berapa?",
                ack: "Às oito horas lá na praça!",
                ackId: "Jam delapan di alun-alun ya!",
              },
              {
                target: "Parece ótimo, te confirmo amanhã.",
                indonesian: "Kedengarannya seru, besok aku kabari pastinya.",
                ack: "Combinado, me manda mensagem!",
                ackId: "Oke, kirim pesan aja ya!",
              },
              {
                target: "Posso levar um amigo também?",
                indonesian: "Boleh ajak satu teman juga?",
                ack: "Claro! Quanto mais gente, melhor!",
                ackId: "Boleh banget! Makin rame makin seru!",
              },
            ],
          },
          {
            prompt: "Adorei conversar com você! A gente se vê logo!",
            translationId: "Senang banget ngobrol sama kamu! Sampai ketemu lagi segera!",
            options: [],
          },
        ],
      },
      market: {
        steps: [
          {
            prompt: "E aí! Tudo fresquinho hoje. O que você gostaria de comer?",
            translationId: "Halo! Semuanya masih segar hari ini. Mau makan apa?",
            options: [
              {
                target: "Qual é o salgado mais famoso daqui?",
                indonesian: "Camilan paling terkenal di sini apa?",
                ack: "Nossa coxinha de frango crocante é imbatível!",
                ackId: "Coxinha ayam renyah kami juara banget!",
              },
              {
                target: "Quero um pastel de queijo, por favor.",
                indonesian: "Saya mau satu pastel keju, tolong.",
                ack: "Boa escolha! Já vou fritar bem sequinho.",
                ackId: "Pilihan mantap! Segera saya goreng sampai renyah.",
              },
              {
                target: "Tem alguma opção sem carne?",
                indonesian: "Ada pilihan tanpa daging?",
                ack: "Temos empada de palmito deliciosa!",
                ackId: "Ada pastel panggang isi rebung palm yang gurih!",
              },
            ],
          },
          {
            prompt: "Quer um pouco de molho de pimenta por cima?",
            translationId: "Mau pakai sedikit saus sambal di atasnya?",
            options: [
              {
                target: "Só um pouquinho, por favor.",
                indonesian: "Sedikit aja, tolong.",
                ack: "Na medida certa!",
                ackId: "Pas banget takarannya!",
              },
              {
                target: "Sem pimenta, obrigado.",
                indonesian: "Tanpa sambal, terima kasih.",
                ack: "Beleza, puro assim já é ótimo.",
                ackId: "Sip, polos gitu aja udah enak.",
              },
              {
                target: "Pode mandar o molho separado?",
                indonesian: "Boleh sausnya dipisah aja?",
                ack: "Claro, coloco num potinho.",
                ackId: "Tentu, saya taruh di wadah kecil terpisah.",
              },
            ],
          },
          {
            prompt: "Vai querer um caldo de cana bem gelado pra acompanhar?",
            translationId: "Mau sekalian es air tebu segar buat temannya?",
            options: [
              {
                target: "Sim! Com limão fica perfeito.",
                indonesian: "Mau! Pakai jeruk nipis pasti mantap banget.",
                ack: "Combinação clássica! Aqui está.",
                ackId: "Kombinasi klasik! Ini dia.",
              },
              {
                target: "Hoje só a comida mesmo. Quanto deu?",
                indonesian: "Hari ini makanannya aja. Totalnya berapa?",
                ack: "Deu quinze reais no total.",
                ackId: "Totalnya lima belas real ya.",
              },
              {
                target: "Aceita Pix ou cartão?",
                indonesian: "Terima pembayaran Pix atau kartu?",
                ack: "Aceito os dois, fica à vontade!",
                ackId: "Terima dua-duanya, bebas pilih aja!",
              },
            ],
          },
          {
            prompt: "Valeu mesmo! Bom apetite e ótimo dia!",
            translationId: "Makasih banyak! Selamat makan dan semoga harimu menyenangkan!",
            options: [],
          },
        ],
      },
      transit: {
        steps: [
          {
            prompt: "Oi! Posso ajudar a encontrar o seu trem ou metrô?",
            translationId: "Hai! Bisa kubantu cari kereta atau metromu?",
            options: [
              {
                target: "Essa plataforma vai para o centro?",
                indonesian: "Peron ini mengarah ke pusat kota?",
                ack: "Vai sim! É o próximo trem que chega.",
                ackId: "Betul! Kereta berikutnya langsung ke sana.",
              },
              {
                target: "Qual linha eu pego para o parque?",
                indonesian: "Saya naik jalur mana untuk ke taman?",
                ack: "Pega a linha verde do outro lado.",
                ackId: "Naik jalur hijau di seberang sana.",
              },
              {
                target: "Quanto tempo falta pro próximo metrô?",
                indonesian: "Berapa lama lagi kereta berikutnya datang?",
                ack: "Só dois minutinhos segundo o painel.",
                ackId: "Cuma dua menit lagi kata papan jadwal.",
              },
            ],
          },
          {
            prompt: "Você já tem o bilhete de embarque?",
            translationId: "Sudah punya tiket keretanya?",
            options: [
              {
                target: "Já sim, tenho o cartão de transporte.",
                indonesian: "Sudah, saya punya kartu transportasinya.",
                ack: "Ótimo, é só encostar na catraca!",
                ackId: "Mantap, tinggal tempel aja di gerbang masuk!",
              },
              {
                target: "Onde compro um bilhete único?",
                indonesian: "Di mana beli tiket sekali jalan?",
                ack: "Ali na máquina azul perto da escada.",
                ackId: "Di mesin biru dekat tangga itu.",
              },
              {
                target: "Dá pra pagar por aproximação na catraca?",
                indonesian: "Bisa langsung tap kartu bank di gerbang?",
                ack: "Dá sim! Super rápido e fácil.",
                ackId: "Bisa dong! Cepat dan gampang banget.",
              },
            ],
          },
          {
            prompt: "Em qual estação você vai descer?",
            translationId: "Kamu mau turun di stasiun mana?",
            options: [
              {
                target: "Na Estação Central.",
                indonesian: "Di Stasiun Pusat.",
                ack: "São só três paradas daqui.",
                ackId: "Cuma tiga halte dari sini kok.",
              },
              {
                target: "Preciso fazer baldeação na próxima.",
                indonesian: "Saya harus pindah jalur di stasiun depan.",
                ack: "É bem sinalizado, só seguir as placas amarelas.",
                ackId: "Petunjuknya jelas, tinggal ikuti papan kuning.",
              },
              {
                target: "Muito obrigado pela ajuda!",
                indonesian: "Terima kasih banyak atas bantuannya!",
                ack: "Imagina, boa viagem pela cidade!",
                ackId: "Sama-sama, selamat jalan keliling kota!",
              },
            ],
          },
          {
            prompt: "Olha o trem chegando! Boa viagem!",
            translationId: "Tuh keretanya datang! Selamat jalan!",
            options: [],
          },
        ],
      },
    },
  },
  ru: {
    tutorName: "Anya",
    scenarios: {
      cafe: {
        steps: [
          {
            prompt: "Привет! Добро пожаловать в кофейню. Что вам приготовить сегодня?",
            translationId: "Halo! Selamat datang di kafe. Hari ini mau pesan apa?",
            options: [
              {
                target: "Мне, пожалуйста, айс-латте.",
                indonesian: "Tolong satu es latte untuk saya.",
                ack: "Отлично! Сейчас сделаю прохладный айс-латте.",
                ackId: "Mantap! Segera saya buatkan es latte yang segar.",
              },
              {
                target: "У вас есть чёрный чай с лимоном?",
                indonesian: "Ada teh hitam pakai lemon?",
                ack: "Да, конечно! Очень ароматный чай.",
                ackId: "Ada tentu! Tehnya harum banget.",
              },
              {
                target: "Можно капучино на овсяном молоке?",
                indonesian: "Boleh cappuccino pakai susu oat?",
                ack: "Конечно, сделаем с нежной пенкой!",
                ackId: "Tentu, saya buatkan dengan busa yang lembut!",
              },
            ],
          },
          {
            prompt: "Будете пить здесь или с собой?",
            translationId: "Minum di sini atau dibawa pulang?",
            options: [
              {
                target: "Здесь, спасибо.",
                indonesian: "Di sini saja, terima kasih.",
                ack: "Прекрасно, у окна есть свободный столик.",
                ackId: "Bagus, dekat jendela ada meja kosong.",
              },
              {
                target: "С собой, пожалуйста.",
                indonesian: "Dibawa pulang ya, tolong.",
                ack: "Хорошо, налью в стаканчик с крышкой.",
                ackId: "Siap, saya tuang di gelas bertutup ya.",
              },
              {
                target: "Здесь, и стакан воды, пожалуйста.",
                indonesian: "Di sini, plus segelas air putih ya.",
                ack: "Без проблем, вода бесплатно!",
                ackId: "Beres, air putihnya gratis!",
              },
            ],
          },
          {
            prompt: "У нас свежие сырники и круассаны. Хотите что-нибудь к кофе?",
            translationId: "Kami ada kue keju syrniki dan croissant segar. Mau sekalian?",
            options: [
              {
                target: "Да, возьму один круассан!",
                indonesian: "Ya, saya ambil satu croissant!",
                ack: "Отличный выбор, он ещё тёплый!",
                ackId: "Pilihan pas, masih hangat lho!",
              },
              {
                target: "Спасибо, сегодня только напиток.",
                indonesian: "Makasih, hari ini minumannya saja.",
                ack: "Хорошо, попробуете в следующий раз!",
                ackId: "Oke, lain kali dicoba ya!",
              },
              {
                target: "А сырники со сметаной?",
                indonesian: "Syrniki-nya pakai krim asam?",
                ack: "Да, со сметаной и ягодами!",
                ackId: "Iya, pakai krim lembut dan buah beri!",
              },
            ],
          },
          {
            prompt: "Вот ваш заказ! Приятного отдыха и хорошего дня!",
            translationId: "Ini pesanan Anda! Selamat menikmati dan semoga harinya indah!",
            options: [],
          },
        ],
      },
      friends: {
        steps: [
          {
            prompt: "Привет! Приятно познакомиться. Ты давно живёшь в этом районе?",
            translationId: "Hai! Senang kenalan. Sudah lama tinggal di sekitar sini?",
            options: [
              {
                target: "Нет, я переехал совсем недавно.",
                indonesian: "Belum, aku baru pindah belum lama ini.",
                ack: "Добро пожаловать! Здесь очень уютный район.",
                ackId: "Selamat datang! Daerah ini nyaman banget lho.",
              },
              {
                target: "Я здесь как турист на пару недель.",
                indonesian: "Aku ke sini liburan beberapa minggu aja.",
                ack: "Здорово! Какие места тебе уже понравились?",
                ackId: "Keren! Tempat mana aja yang udah kamu suka?",
              },
              {
                target: "Уже почти год!",
                indonesian: "Sudah hampir satu tahun!",
                ack: "Ого, значит ты уже всё тут знаешь!",
                ackId: "Wah, berarti udah hafal semua tempat dong!",
              },
            ],
          },
          {
            prompt: "Чем ты обычно любишь заниматься на выходных?",
            translationId: "Biasanya akhir pekan suka ngapain?",
            options: [
              {
                target: "Люблю гулять по парку и пить кофе.",
                indonesian: "Aku suka jalan di taman sambil minum kopi.",
                ack: "Я тоже! В субботу в парке особенно красиво.",
                ackId: "Aku juga! Hari Sabtu tamannya cantik banget.",
              },
              {
                target: "Читаю книги или смотрю фильмы дома.",
                indonesian: "Baca buku atau nonton film di rumah.",
                ack: "Отличный способ отдохнуть после недели!",
                ackId: "Cara asyik buat istirahat setelah seminggu sibuk!",
              },
              {
                target: "Занимаюсь спортом и слушаю музыку.",
                indonesian: "Olahraga dan dengerin musik.",
                ack: "Класс, так держать!",
                ackId: "Mantap, lanjutkan!",
              },
            ],
          },
          {
            prompt: "Мы с друзьями идём в субботу в кафе. Пойдёшь с нами?",
            translationId: "Hari Sabtu kami mau kumpul di kafe bareng teman-teman. Mau ikut?",
            options: [
              {
                target: "С удовольствием! Во сколько встречаемся?",
                indonesian: "Dengan senang hati! Jam berapa ketemuan?",
                ack: "В шесть вечера у главного входа в парк!",
                ackId: "Jam enam sore di pintu masuk utama taman!",
              },
              {
                target: "Звучит здорово, напишу тебе завтра.",
                indonesian: "Kedengarannya seru, besok aku kabari lagi ya.",
                ack: "Хорошо, буду ждать сообщения!",
                ackId: "Oke, aku tunggu pesannya ya!",
              },
              {
                target: "А можно взять с собой друга?",
                indonesian: "Boleh ajak satu teman juga?",
                ack: "Конечно, приходите вдвоём!",
                ackId: "Tentu boleh, datang berdua aja!",
              },
            ],
          },
          {
            prompt: "Было очень приятно пообщаться! До скорой встречи!",
            translationId: "Senang banget bisa ngobrol sama kamu! Sampai ketemu lagi!",
            options: [],
          },
        ],
      },
      market: {
        steps: [
          {
            prompt: "Привет! Всё свежее, только с плиты. Что хотите попробовать?",
            translationId: "Halo! Semuanya masih segar baru matang. Mau coba apa?",
            options: [
              {
                target: "Что у вас самое вкусное?",
                indonesian: "Menu paling enak di sini apa?",
                ack: "Горячие пирожки и блины с творогом!",
                ackId: "Roti isi hangat dan panekuk keju lembut kami!",
              },
              {
                target: "Мне один блин с сыром, пожалуйста.",
                indonesian: "Saya mau satu panekuk isi keju, tolong.",
                ack: "Отлично, сейчас поджарю до золотистой корочки!",
                ackId: "Siap, saya panggang sampai keemasan renyah ya!",
              },
              {
                target: "Есть что-нибудь сладкое к чаю?",
                indonesian: "Ada camilan manis buat teman minum teh?",
                ack: "Да, свежие булочки с корицей!",
                ackId: "Ada, roti kayu manis yang masih hangat!",
              },
            ],
          },
          {
            prompt: "Добавить немного сметаны или зелени?",
            translationId: "Mau ditambah krim asam atau taburan daun segar?",
            options: [
              {
                target: "Да, добавьте немного зелени.",
                indonesian: "Ya, tambahin daun segar sedikit.",
                ack: "С зеленью намного ароматнее!",
                ackId: "Pakai daun segar jauh lebih wangi!",
              },
              {
                target: "Без добавок, спасибо.",
                indonesian: "Polosan aja, terima kasih.",
                ack: "Хорошо, классический вкус.",
                ackId: "Sip, rasa klasik aja.",
              },
              {
                target: "Можно салфетки, пожалуйста?",
                indonesian: "Boleh minta tisu, tolong?",
                ack: "Конечно, держите!",
                ackId: "Tentu, ini silakan!",
              },
            ],
          },
          {
            prompt: "Возьмёте тёплый ягодный морс или чай?",
            translationId: "Sekalian pesan jus beri hangat atau teh?",
            options: [
              {
                target: "Один ягодный морс, пожалуйста!",
                indonesian: "Satu jus beri, tolong!",
                ack: "Вот, очень освежает!",
                ackId: "Ini dia, menyegarkan banget!",
              },
              {
                target: "Только еду. Сколько с меня?",
                indonesian: "Makanannya aja. Totalnya berapa?",
                ack: "Всего триста рублей.",
                ackId: "Totalnya tiga ratus rubel ya.",
              },
              {
                target: "Картой можно оплатить?",
                indonesian: "Bisa bayar pakai kartu?",
                ack: "Да, прикладывайте карту сюда.",
                ackId: "Bisa, tempelkan kartunya di sini ya.",
              },
            ],
          },
          {
            prompt: "Приятного аппетита! Заходите ещё!",
            translationId: "Selamat makan! Mampir lagi kapan-kapan ya!",
            options: [],
          },
        ],
      },
      transit: {
        steps: [
          {
            prompt: "Здравствуйте! Подсказать вам, как добраться до нужной станции?",
            translationId: "Halo! Perlu dibantu petunjuk ke stasiun tujuan?",
            options: [
              {
                target: "Эта платформа идёт в центр?",
                indonesian: "Peron ini arahnya ke pusat kota?",
                ack: "Да, всё верно! Следующий поезд туда.",
                ackId: "Iya benar! Kereta berikutnya langsung ke sana.",
              },
              {
                target: "Как доехать до парка культуры?",
                indonesian: "Bagaimana cara ke stasiun taman budaya?",
                ack: "Садитесь здесь и выходите через три остановки.",
                ackId: "Naik dari sini lalu turun setelah tiga pemberhentian.",
              },
              {
                target: "Когда придёт следующий поезд?",
                indonesian: "Kereta berikutnya datang kapan?",
                ack: "Буквально через две минуты.",
                ackId: "Cuma dua menit lagi kok.",
              },
            ],
          },
          {
            prompt: "У вас уже есть проездной билет?",
            translationId: "Sudah punya tiket perjalanannya?",
            options: [
              {
                target: "Да, у меня есть карта «Тройка».",
                indonesian: "Ya, saya punya kartu Troika.",
                ack: "Отлично, просто приложите к турникету!",
                ackId: "Mantap, tinggal tempelkan aja di gerbang masuk!",
              },
              {
                target: "Где можно купить билет?",
                indonesian: "Di mana bisa beli tiketnya?",
                ack: "Вон там красные автоматы у входа.",
                ackId: "Di mesin warna merah dekat pintu masuk itu.",
              },
              {
                target: "Можно оплатить банковской картой?",
                indonesian: "Bisa bayar langsung pakai kartu bank?",
                ack: "Да, прямо на турникете.",
                ackId: "Bisa, langsung tempel di gerbang tiket.",
              },
            ],
          },
          {
            prompt: "На какой станции вы выходите?",
            translationId: "Anda mau turun di stasiun mana?",
            options: [
              {
                target: "На центральной площади.",
                indonesian: "Di stasiun alun-alun pusat.",
                ack: "Это совсем близко, пять минут езды.",
                ackId: "Dekat banget, cuma lima menit perjalanan.",
              },
              {
                target: "Мне нужно пересесть на синюю ветку.",
                indonesian: "Saya harus pindah ke jalur biru.",
                ack: "Смотрите на указатели на полу — очень удобно.",
                ackId: "Ikuti panah penunjuknya — gampang banget.",
              },
              {
                target: "Большое спасибо за помощь!",
                indonesian: "Terima kasih banyak atas bantuannya!",
                ack: "Не за что! Хорошей дороги!",
                ackId: "Sama-sama! Selamat jalan!",
              },
            ],
          },
          {
            prompt: "Вот и поезд подъезжает! Счастливого пути!",
            translationId: "Tuh keretanya datang! Semoga perjalananmu menyenangkan!",
            options: [],
          },
        ],
      },
    },
  },
  nl: {
    tutorName: "Sanne",
    scenarios: {
      cafe: {
        steps: [
          {
            prompt: "Hoi! Welkom in ons café. Wat kan ik vandaag voor je maken?",
            translationId: "Hai! Selamat datang di kafe kami. Mau dibuatkan apa hari ini?",
            options: [
              {
                target: "Mag ik een ijskoffie, alsjeblieft?",
                indonesian: "Boleh pesan satu es kopi, tolong?",
                ack: "Natuurlijk! Ik maak meteen een lekkere ijskoffie voor je.",
                ackId: "Tentu! Langsung saya buatkan es kopi enak buat kamu.",
              },
              {
                target: "Een cappuccino met havermelk, graag.",
                indonesian: "Satu cappuccino pakai susu oat, ya.",
                ack: "Komt eraan! Havermelk schuimt heerlijk op.",
                ackId: "Segera datang! Busa susu oat-nya lembut banget.",
              },
              {
                target: "Hebben jullie verse muntthee?",
                indonesian: "Ada teh daun mint segar?",
                ack: "Ja zeker, met echte verse munt en honing!",
                ackId: "Ada dong, pakai daun mint segar dan madu!",
              },
            ],
          },
          {
            prompt: "Wil je het hier opdrinken of meenemen?",
            translationId: "Mau diminum di sini atau dibawa pulang?",
            options: [
              {
                target: "Hier opdrinken, graag.",
                indonesian: "Minum di sini aja, ya.",
                ack: "Gezellig! Zoek maar een fijn tafeltje uit.",
                ackId: "Asyik! Silakan pilih meja yang nyaman.",
              },
              {
                target: "Om mee te nemen, dank je.",
                indonesian: "Dibawa pulang aja, makasih.",
                ack: "Helemaal goed, ik doe het in een meeneembeker.",
                ackId: "Siap, saya siapkan pakai gelas bawa pulang ya.",
              },
              {
                target: "Hier, en ook een glas water alsjeblieft.",
                indonesian: "Di sini, plus segelas air putih tolong.",
                ack: "Tuurlijk, dat krijg je er gewoon bij.",
                ackId: "Tentu, air putihnya gratis.",
              },
            ],
          },
          {
            prompt: "We hebben verse stroopwafels en appeltaart. Zin in iets lekkers erbij?",
            translationId: "Kami ada stroopwafel segar dan pai apel. Mau tambah camilan enak?",
            options: [
              {
                target: "Ja, een warme stroopwafel klinkt geweldig!",
                indonesian: "Iya, stroopwafel hangat kedengarannya enak banget!",
                ack: "Lekker zeg! Nog lekker zacht van binnen.",
                ackId: "Mantap! Bagian dalamnya masih lembut manis.",
              },
              {
                target: "Vandaag alleen iets te drinken, dank je.",
                indonesian: "Hari ini minumannya saja, makasih.",
                ack: "Prima hoor, misschien een volgende keer!",
                ackId: "Sip nggak masalah, lain kali aja ya!",
              },
              {
                target: "Doe mij maar een klein stukje appeltaart.",
                indonesian: "Boleh sepotong kecil pai apel deh.",
                ack: "Met slagroom erbij?",
                ackId: "Mau pakai krim kocok di atasnya?",
              },
            ],
          },
          {
            prompt: "Alstublieft! Geniet ervan en een fijne dag verder!",
            translationId: "Silakan dinikmati! Semoga harimu menyenangkan!",
            options: [],
          },
        ],
      },
      friends: {
        steps: [
          {
            prompt: "Hoi! Leuk je te ontmoeten. Woon je al lang hier in de buurt?",
            translationId: "Hai! Senang kenalan sama kamu. Udah lama tinggal di daerah sini?",
            options: [
              {
                target: "Ik ben hier pas net komen wonen.",
                indonesian: "Aku baru aja pindah ke sini.",
                ack: "Wat leuk! Hoe bevalt de buurt tot nu toe?",
                ackId: "Seru! Sejauh ini gimana rasanya tinggal di sini?",
              },
              {
                target: "Ik ben hier maar een paar weken op bezoek.",
                indonesian: "Aku cuma berkunjung beberapa minggu aja.",
                ack: "Gaaf! Heb je al een fiets gehuurd?",
                ackId: "Keren! Udah sempat sewa sepeda belum?",
              },
              {
                target: "Al bijna een jaar!",
                indonesian: "Sudah hampir satu tahun!",
                ack: "Oh top, dan ken je alle leuke plekjes al!",
                ackId: "Wah mantap, berarti udah tahu semua tempat asyik!",
              },
            ],
          },
          {
            prompt: "Wat doe je graag in het weekend om te ontspannen?",
            translationId: "Pas akhir pekan biasanya suka ngapain buat santai?",
            options: [
              {
                target: "Ik ga graag naar een leuk koffietentje.",
                indonesian: "Aku suka nongkrong di kedai kopi yang cozy.",
                ack: "Ik ook! Zullen we er een keer samen heen gaan?",
                ackId: "Aku juga! Kapan-kapan bareng yuk?",
              },
              {
                target: "Ik fiets door het park als het mooi weer is.",
                indonesian: "Aku sepedaan lewat taman kalau cuacanya bagus.",
                ack: "Heerlijk toch, even lekker buiten zijn!",
                ackId: "Enak banget ya, santai di luar ruangan!",
              },
              {
                target: "Thuis koken en een film kijken.",
                indonesian: "Masak di rumah terus nonton film.",
                ack: "Lekker rustig, helemaal goed!",
                ackId: "Tenang dan santai banget!",
              },
            ],
          },
          {
            prompt: "Zaterdag gaan we met wat vrienden borrelen. Ga je gezellig mee?",
            translationId: "Sabtu ini kami mau kumpul santai bareng teman-teman. Mau ikut?",
            options: [
              {
                target: "Ja leuk! Hoe laat spreken we af?",
                indonesian: "Mau dong! Jam berapa kita ketemuan?",
                ack: "Om vijf uur op het plein!",
                ackId: "Jam lima sore di alun-alun ya!",
              },
              {
                target: "Klinkt goed, ik stuur je morgen een appje.",
                indonesian: "Kedengarannya seru, besok aku chat ya.",
                ack: "Top, ik hoor het wel van je!",
                ackId: "Sip, kutunggu kabarnya ya!",
              },
              {
                target: "Mag ik ook een vriend meenemen?",
                indonesian: "Boleh ajak satu teman juga?",
                ack: "Ja natuurlijk, hoe meer zielen hoe meer vreugd!",
                ackId: "Tentu boleh, makin rame makin seru!",
              },
            ],
          },
          {
            prompt: "Superleuk om met je te kletsen! Tot snel!",
            translationId: "Asyik banget ngobrol sama kamu! Sampai ketemu lagi!",
            options: [],
          },
        ],
      },
      market: {
        steps: [
          {
            prompt: "Hallo! Alles vers gebakken vandaag. Waar heb je trek in?",
            translationId: "Halo! Semuanya baru matang hari ini. Lagi pengen makan apa?",
            options: [
              {
                target: "Wat is hier de specialiteit?",
                indonesian: "Menu spesial paling enak di sini apa?",
                ack: "Onze knapperige bitterballen en verse kibbeling!",
                ackId: "Bola daging renyah dan ikan goreng tepung kami juara!",
              },
              {
                target: "Een portie patat met mayonaise, graag.",
                indonesian: "Satu porsi kentang goreng pakai mayones, ya.",
                ack: "Lekker! Met lekker veel echte Hollandse mayo.",
                ackId: "Mantap! Pakai mayones Belanda asli yang melimpah.",
              },
              {
                target: "Hebben jullie iets vegetarisch?",
                indonesian: "Ada pilihan vegetarian?",
                ack: "Ja, we hebben heerlijke kaassoufflés!",
                ackId: "Ada, kroket keju lumer yang enak banget!",
              },
            ],
          },
          {
            prompt: "Wil je er wat uitjes of extra saus bij?",
            translationId: "Mau tambah bawang bombai atau saus tambahan?",
            options: [
              {
                target: "Ja, met uitjes graag!",
                indonesian: "Iya, pakai bawang cincang ya!",
                ack: "Helemaal goed, komt voor elkaar!",
                ackId: "Siap, langsung dibuatkan!",
              },
              {
                target: "Gewoon naturel is prima.",
                indonesian: "Polosan aja udah pas kok.",
                ack: "Prima, zo proef je het beste.",
                ackId: "Sip, rasa aslinya lebih kerasa.",
              },
              {
                target: "Mag ik een paar servetjes erbij?",
                indonesian: "Boleh minta beberapa tisu sekalian?",
                ack: "Tuurlijk, hier zijn ze!",
                ackId: "Tentu, ini dia!",
              },
            ],
          },
          {
            prompt: "Ook een koud drankje erbij?",
            translationId: "Sekalian minuman dingin juga?",
            options: [
              {
                target: "Ja, een koude appelsap graag.",
                indonesian: "Iya, satu jus apel dingin ya.",
                ack: "Alstublieft, lekker fris!",
                ackId: "Ini silakan, dingin segar!",
              },
              {
                target: "Nee dank je, hoeveel is het samen?",
                indonesian: "Nggak makasih, totalnya jadi berapa?",
                ack: "Dat is dan vijf euro vijftig.",
                ackId: "Totalnya lima euro lima puluh sen ya.",
              },
              {
                target: "Kan ik hier pinnen?",
                indonesian: "Bisa bayar pakai kartu di sini?",
                ack: "Ja zeker, houd je pasje er maar tegenaan.",
                ackId: "Bisa tentu, tinggal tempel kartunya aja.",
              },
            ],
          },
          {
            prompt: "Eet smakelijk en een fijne dag!",
            translationId: "Selamat makan dan semoga harimu menyenangkan!",
            options: [],
          },
        ],
      },
      transit: {
        steps: [
          {
            prompt: "Hoi! Kan ik je helpen het juiste perron te vinden?",
            translationId: "Hai! Bisa kubantu cari peron yang tepat?",
            options: [
              {
                target: "Gaat dit spoor naar het centrum?",
                indonesian: "Jalur ini menuju pusat kota?",
                ack: "Ja klopt! De trein komt over drie minuten.",
                ackId: "Betul! Keretanya datang tiga menit lagi.",
              },
              {
                target: "Welke trein gaat naar het museumplein?",
                indonesian: "Kereta mana yang ke alun-alun museum?",
                ack: "Neem tram 2 net buiten het station.",
                ackId: "Naik trem nomor 2 tepat di luar stasiun.",
              },
              {
                target: "Hoe vaak rijdt de trein?",
                indonesian: "Keretanya lewat tiap berapa menit?",
                ack: "Elke tien minuten gaat er wel eentje.",
                ackId: "Setiap sepuluh menit pasti ada satu yang lewat.",
              },
            ],
          },
          {
            prompt: "Heb je al een OV-chipkaart of kaartje?",
            translationId: "Sudah punya kartu transport OV atau tiket?",
            options: [
              {
                target: "Ja, ik check in met mijn bankpas.",
                indonesian: "Sudah, aku tap masuk pakai kartu bank.",
                ack: "Oh super handig, dat werkt overal!",
                ackId: "Praktis banget, langsung jalan di semua gerbang!",
              },
              {
                target: "Waar staat de kaartautomaat?",
                indonesian: "Mesin tiketnya ada di mana?",
                ack: "Daar bij de gele borden in de hal.",
                ackId: "Di dekat papan kuning di aula utama.",
              },
              {
                target: "Moet ik ook weer uitchecken?",
                indonesian: "Nanti pas keluar harus tap lagi?",
                ack: "Ja, vergeet nooit uit te checken op het eind!",
                ackId: "Iya, jangan lupa tap keluar di stasiun tujuan ya!",
              },
            ],
          },
          {
            prompt: "Bij welk station moet je uitstappen?",
            translationId: "Kamu harus turun di stasiun mana?",
            options: [
              {
                target: "Op Centraal Station.",
                indonesian: "Di Stasiun Sentral.",
                ack: "Dat is maar twee haltes verderop.",
                ackId: "Cuma dua halte lagi dari sini.",
              },
              {
                target: "Ik moet een keer overstappen.",
                indonesian: "Aku harus pindah kereta satu kali.",
                ack: "Volg gewoon de blauwe borden op het perron.",
                ackId: "Ikuti aja papan tanda biru di peron nanti.",
              },
              {
                target: "Heel erg bedankt voor je hulp!",
                indonesian: "Terima kasih banyak atas bantuannya!",
                ack: "Graag gedaan, goede reis!",
                ackId: "Sama-sama, selamat jalan!",
              },
            ],
          },
          {
            prompt: "Kijk, de trein komt er al aan! Fijne reis!",
            translationId: "Lihat, keretanya sudah datang! Selamat menikmati perjalanan!",
            options: [],
          },
        ],
      },
    },
  },
  th: {
    tutorName: "Mali",
    scenarios: {
      cafe: {
        steps: [
          {
            prompt: "สวัสดีค่ะ! ยินดีต้อนรับค่ะ วันนี้รับเครื่องดื่มอะไรดีคะ?",
            translationId: "Halo! Selamat datang. Hari ini mau pesan minuman apa kak?",
            options: [
              {
                target: "ขอลาเต้เย็นแก้วนึงค่ะ",
                indonesian: "Minta satu es latte ya.",
                ack: "ได้เลยค่ะ เดี๋ยวชงลาเต้เย็นหอมๆ ให้นะคะ",
                ackId: "Baik kak! Segera saya buatkan es latte yang wangi.",
              },
              {
                target: "มีชาไทยเย็นไหมคะ?",
                indonesian: "Ada es teh Thailand (Thai tea)?",
                ack: "มีค่ะ ชาไทยร้านเราเข้มข้นมากเลยค่ะ!",
                ackId: "Ada dong! Thai tea toko kami kental dan enak banget!",
              },
              {
                target: "ขออเมริกาโน่ไม่หวานค่ะ",
                indonesian: "Minta Americano tanpa gula ya.",
                ack: "รับทราบค่ะ ไม่ใส่ไซรัปเลยนะคะ",
                ackId: "Siap kak, tanpa sirup gula sama sekali ya.",
              },
            ],
          },
          {
            prompt: "ทานที่นี่หรือสั่งกลับบ้านดีคะ?",
            translationId: "Minum di sini atau dibawa pulang kak?",
            options: [
              {
                target: "ทานที่นี่ค่ะ",
                indonesian: "Minum di sini saja.",
                ack: "เชิญนั่งมุมริมหน้าต่างได้เลยนะคะ แอร์เย็นสบายค่ะ",
                ackId: "Silakan duduk di pojok dekat jendela, AC-nya sejuk nyaman.",
              },
              {
                target: "ใส่แก้วกลับบ้านค่ะ",
                indonesian: "Taruh gelas bawa pulang aja.",
                ack: "ได้ค่ะ เดี๋ยวใส่ถุงหิ้วให้ด้วยนะคะ",
                ackId: "Baik, saya siapkan kantong pegangan sekalian ya.",
              },
              {
                target: "ทานที่นี่ ขอน้ำเปล่าด้วยได้ไหมคะ?",
                indonesian: "Minum di sini, boleh minta air putih juga?",
                ack: "ได้เลยค่ะ น้ำเปล่าบริการฟรีค่ะ",
                ackId: "Boleh banget, air putihnya gratis kak.",
              },
            ],
          },
          {
            prompt: "วันนี้มีเค้กมะพร้าวอ่อนอบใหม่ด้วยนะคะ รับเพิ่มสักชิ้นไหมคะ?",
            translationId: "Hari ini ada kue kelapa muda yang baru dipanggang juga, mau tambah sepotong?",
            options: [
              {
                target: "น่ากินมาก ขอชิ้นนึงค่ะ!",
                indonesian: "Kelihatannya enak banget, minta satu potong ya!",
                ack: "รับรองติดใจแน่นอนค่ะ เนื้อนุ่มมาก!",
                ackId: "Dijamin suka banget! Teksturnya lembut banget!",
              },
              {
                target: "วันนี้เอาแค่เครื่องดื่มก่อนค่ะ ขอบคุณค่ะ",
                indonesian: "Hari ini minumannya dulu aja, terima kasih.",
                ack: "ไม่เป็นไรค่ะ ไว้คราวหน้ามาลองนะคะ",
                ackId: "Nggak apa-apa kak, lain kali mampir coba ya.",
              },
              {
                target: "มีครัวซองต์ไหมคะ?",
                indonesian: "Ada roti croissant?",
                ack: "มีค่ะ อุ่นร้อนๆ ให้เลยนะคะ",
                ackId: "Ada kak, langsung saya hangatkan ya.",
              },
            ],
          },
          {
            prompt: "เครื่องดื่มได้แล้วค่ะ! ทานให้อร่อยนะคะ ขอบคุณค่ะ!",
            translationId: "Minumannya sudah jadi! Selamat menikmati ya, terima kasih!",
            options: [],
          },
        ],
      },
      friends: {
        steps: [
          {
            prompt: "สวัสดีค่ะ! ยินดีที่ได้รู้จักนะคะ อยู่แถวนี้มานานหรือยังคะ?",
            translationId: "Halo! Senang kenalan ya. Sudah lama tinggal di sekitar sini?",
            options: [
              {
                target: "เพิ่งย้ายมาอยู่ไม่นานนี้เองค่ะ",
                indonesian: "Baru saja pindah ke sini belum lama kok.",
                ack: "ยินดีต้อนรับนะคะ แถวนี้ของกินอร่อยเยอะมาก!",
                ackId: "Selamat datang ya! Di sekitar sini banyak makanan enak lho!",
              },
              {
                target: "มาเที่ยวสักสองสามอาทิตย์ค่ะ",
                indonesian: "Lagi liburan sekitar dua-tiga minggu di sini.",
                ack: "ว้าว สนุกไหมคะ ชอบที่ไหนที่สุด?",
                ackId: "Wah seru nggak? Paling suka tempat mana?",
              },
              {
                target: "อยู่ที่นี่เกือบปีแล้วค่ะ",
                indonesian: "Sudah tinggal di sini hampir setahun.",
                ack: "เก่งจังเลย งั้นต้องรู้จักร้านเด็ดเยอะแน่ๆ!",
                ackId: "Hebat, berarti udah hafal banyak kedai enak dong!",
              },
            ],
          },
          {
            prompt: "วันหยุดปกติชอบทำอะไรพักผ่อนคะ?",
            translationId: "Kalau hari libur biasanya suka ngapain buat santai?",
            options: [
              {
                target: "ชอบไปคาเฟ่น่ารักๆ แล้วก็อ่านหนังสือค่ะ",
                indonesian: "Suka ke kafe lucu sambil baca buku.",
                ack: "เหมือนกันเลยค่ะ ไว้เราไปร้านใหม่ด้วยกันไหมคะ?",
                ackId: "Sama banget! Kapan-kapan kita ke kafe baru bareng yuk?",
              },
              {
                target: "ชอบเดินเล่นในสวนสาธารณะค่ะ",
                indonesian: "Suka jalan santai di taman kota.",
                ack: "อากาศตอนเย็นที่สวนสบายมากเลยค่ะ",
                ackId: "Udara sore di taman nyaman banget lho.",
              },
              {
                target: "ชอบทำอาหารและดูหนังอยู่บ้านค่ะ",
                indonesian: "Suka masak dan nonton film di rumah.",
                ack: "ชิลมากเลยค่ะ!",
                ackId: "Santai banget!",
              },
            ],
          },
          {
            prompt: "เสาร์นี้กลุ่มเพื่อนจะไปกินหมูกระทะกัน สนใจไปด้วยกันไหมคะ?",
            translationId: "Sabtu ini teman-teman mau makan BBQ Thailand bareng, mau ikut nggak?",
            options: [
              {
                target: "ไปด้วยค่ะ! เจอกันกี่โมงที่ไหนคะ?",
                indonesian: "Ikut dong! Ketemuan jam berapa di mana?",
                ack: "หกโมงเย็นหน้าสถานีรถไฟนะคะ!",
                ackId: "Jam enam sore di depan stasiun kereta ya!",
              },
              {
                target: "น่าสนุกจัง เดี๋ยวเช็คตารางแล้วทักไปนะคะ",
                indonesian: "Kedengarannya seru, nanti aku cek jadwal lalu chat ya.",
                ack: "ได้เลยค่ะ ทักไลน์มาบอกได้ตลอดนะ",
                ackId: "Sip kak, chat aja kapan pun ya!",
              },
              {
                target: "ร้านนั้นอร่อยไหมคะ?",
                indonesian: "Tempatnya enak banget nggak?",
                ack: "อร่อยมาก น้ำจิ้มเด็ดสุดๆ เลยค่ะ!",
                ackId: "Enak banget, saus celupnya juara!",
              },
            ],
          },
          {
            prompt: "วันนี้คุยสนุกมากเลยค่ะ แล้วเจอกันใหม่เร็วๆ นี้นะคะ!",
            translationId: "Hari ini seru banget ngobrolnya! Sampai ketemu lagi segera ya!",
            options: [],
          },
        ],
      },
      market: {
        steps: [
          {
            prompt: "สวัสดีครับ/ค่ะ! ทำสดๆ ร้อนๆ เลย วันนี้อยากทานเมนูไหนดีคะ?",
            translationId: "Halo! Baru dimasak hangat semua. Hari ini mau makan menu apa?",
            options: [
              {
                target: "เมนูแนะนำของร้านคืออะไรคะ?",
                indonesian: "Menu andalan di kedai ini apa ya?",
                ack: "ผัดไทยกุ้งสดกับข้าวเหนียวมะม่วงขายดีที่สุดเลยค่ะ!",
                ackId: "Pad Thai udang segar sama ketan mangga paling laris di sini!",
              },
              {
                target: "ขอผัดไทยธรรมดาจานนึงค่ะ",
                indonesian: "Minta satu porsi Pad Thai biasa ya.",
                ack: "ได้เลยค่ะ เดี๋ยวผัดให้หอมๆ เลย",
                ackId: "Siap! Segera saya tumis sampai wangi.",
              },
              {
                target: "มีเมนูไม่ใส่เนื้อสัตว์ไหมคะ?",
                indonesian: "Ada menu tanpa daging?",
                ack: "มีผัดไทยเจใส่เต้าหู้กับผักสดค่ะ",
                ackId: "Ada Pad Thai vegetarian pakai tahu dan sayur segar.",
              },
            ],
          },
          {
            prompt: "เอาเผ็ดระดับไหนดีคะ?",
            translationId: "Mau level pedas seberapa kak?",
            options: [
              {
                target: "ไม่เผ็ดเลยค่ะ",
                indonesian: "Nggak usah pedas sama sekali ya.",
                ack: "ได้เลยค่ะ ไม่ใส่พริกเลยนะคะ",
                ackId: "Oke kak, tanpa cabai sama sekali ya.",
              },
              {
                target: "เอาเผ็ดน้อยกำลังดีค่ะ",
                indonesian: "Pedas sedikit aja biar pas.",
                ack: "กำลังอร่อยเลยค่ะสูตรนี้!",
                ackId: "Pas banget enaknya racikan ini!",
              },
              {
                target: "ขอถั่วลิสงกับมะนาวเพิ่มด้วยนะคะ",
                indonesian: "Minta kacang tumbuk sama jeruk nipis tambahan ya.",
                ack: "จัดให้เต็มที่เลยค่ะ!",
                ackId: "Siap, saya kasih melimpah!",
              },
            ],
          },
          {
            prompt: "รับน้ำมะพร้าวเย็นๆ สักลูกด้วยไหมคะ?",
            translationId: "Sekalian es kelapa muda segar nggak kak?",
            options: [
              {
                target: "เอาค่ะ อากาศร้อนแบบนี้สดชื่นดี!",
                indonesian: "Mau dong! Cuaca panas gini bikin seger!",
                ack: "นี่เลยค่ะ น้ำมะพร้าวหอมหวานมาก!",
                ackId: "Ini dia, air kelapanya manis harum banget!",
              },
              {
                target: "พอแล้วค่ะ ทั้งหมดเท่าไหร่คะ?",
                indonesian: "Cukup segini aja. Totalnya berapa?",
                ack: "ทั้งหมด 70 บาทค่ะ",
                ackId: "Totalnya 70 baht ya.",
              },
              {
                target: "สแกนจ่ายได้ไหมคะ?",
                indonesian: "Bisa bayar scan QR?",
                ack: "ได้ค่ะ สแกนตรงป้ายนี้ได้เลย",
                ackId: "Bisa kak, scan di papan ini aja.",
              },
            ],
          },
          {
            prompt: "ได้แล้วค่ะ ทานให้อร่อยนะคะ ขอบคุณที่อุดหนุนค่ะ!",
            translationId: "Ini pesanannya! Selamat makan dan terima kasih sudah mampir!",
            options: [],
          },
        ],
      },
      transit: {
        steps: [
          {
            prompt: "สวัสดีค่ะ มีอะไรให้ช่วยดูทางรถไฟฟ้าไหมคะ?",
            translationId: "Halo, ada yang bisa dibantu cari jalur kereta BTS/MRT?",
            options: [
              {
                target: "ชานชาลานี้ไปสยามใช่ไหมคะ?",
                indonesian: "Peron ini arah ke Stasiun Siam ya?",
                ack: "ใช่เลยค่ะ รออีก 2 นาทีรถก็มาแล้ว",
                ackId: "Betul sekali! Tunggu 2 menit lagi keretanya datang.",
              },
              {
                target: "จะไปตลาดจตุจักรต้องขึ้นสายไหนคะ?",
                indonesian: "Kalau mau ke Pasar Chatuchak naik jalur mana?",
                ack: "ขึ้นสายสีเขียวฝั่งตรงข้ามได้เลยค่ะ",
                ackId: "Naik jalur hijau di sisi seberang aja kak.",
              },
              {
                target: "รถไฟมาทุกกี่นาทีคะ?",
                indonesian: "Keretanya lewat tiap berapa menit?",
                ack: "ช่วงนี้มาทุก 4-5 นาทีค่ะ",
                ackId: "Jam segini lewat tiap 4–5 menit sekali.",
              },
            ],
          },
          {
            prompt: "มีบัตรโดยสารแล้วหรือยังคะ?",
            translationId: "Sudah punya kartu tiketnya belum?",
            options: [
              {
                target: "มีบัตรแรบบิทแล้วค่ะ",
                indonesian: "Sudah punya kartu Rabbit.",
                ack: "สะดวกมากเลยค่ะ แตะที่ประตูได้เลย",
                ackId: "Praktis banget, tinggal tap aja di pintu masuk.",
              },
              {
                target: "ตู้ซื้อตั๋วอยู่ตรงไหนคะ?",
                indonesian: "Mesin beli tiketnya di mana ya?",
                ack: "อยู่ตรงข้างหน้าเคาน์เตอร์เลยค่ะ",
                ackId: "Tepat di depan konter loket itu.",
              },
              {
                target: "เติมเงินบัตรได้ที่ไหนคะ?",
                indonesian: "Isi saldo kartu di mana?",
                ack: "เติมที่ห้องจำหน่ายตั๋วตรงหัวมุมได้ค่ะ",
                ackId: "Bisa isi di loket tiket di pojok itu.",
              },
            ],
          },
          {
            prompt: "เดี๋ยวคุณจะลงที่สถานีไหนคะ?",
            translationId: "Nanti kamu mau turun di stasiun mana?",
            options: [
              {
                target: "ลงสถานีอโศกค่ะ",
                indonesian: "Turun di Stasiun Asok.",
                ack: "อีกแค่สามสถานีก็ถึงแล้วค่ะ",
                ackId: "Tinggal tiga stasiun lagi langsung sampai.",
              },
              {
                target: "ต้องเปลี่ยนไปสายใต้ดินด้วยค่ะ",
                indonesian: "Harus pindah ke kereta bawah tanah MRT juga.",
                ack: "มีทางเชื่อมเดินตามป้าย MRT ไปได้เลย",
                ackId: "Ada jembatan penghubung, tinggal ikuti papan MRT aja.",
              },
              {
                target: "ขอบคุณมากๆ เลยนะคะที่ช่วยบอกทาง!",
                indonesian: "Makasih banyak ya sudah bantu tunjukin jalan!",
                ack: "ยินดีมากเลยค่ะ เดินทางปลอดภัยนะคะ",
                ackId: "Sama-sama kak, hati-hati di jalan ya.",
              },
            ],
          },
          {
            prompt: "รถไฟฟ้ามาแล้วค่ะ! ขอให้เที่ยวให้สนุกนะคะ!",
            translationId: "Keretanya sudah datang! Selamat jalan-jalan ya!",
            options: [],
          },
        ],
      },
    },
  },
  vi: {
    tutorName: "Linh",
    scenarios: {
      cafe: {
        steps: [
          {
            prompt: "Chào bạn! Mời bạn vào quán. Hôm nay bạn muốn uống gì nào?",
            translationId: "Halo! Selamat datang di kafe. Hari ini kamu mau minum apa?",
            options: [
              {
                target: "Cho mình một ly cà phê sữa đá nhé.",
                indonesian: "Minta satu es kopi susu Vietnam ya.",
                ack: "Dạ có ngay! Cà phê sữa đá đậm đà lắm ạ.",
                ackId: "Siap! Es kopi susunya mantap dan segar banget.",
              },
              {
                target: "Quán có trà đào cam sả không?",
                indonesian: "Di sini ada es teh persik jeruk serai?",
                ack: "Có chứ bạn! Món bán chạy nhất quán mình đấy.",
                ackId: "Ada dong! Itu menu paling laris di kedai kami.",
              },
              {
                target: "Cho mình một bạc xỉu ít ngọt.",
                indonesian: "Minta satu kopi susu manis ringan (bac xiu).",
                ack: "Okela, mình pha béo thơm mà không bị gắt nhé!",
                ackId: "Sip, saya racik gurih wangi dan nggak kemanisan ya!",
              },
            ],
          },
          {
            prompt: "Bạn uống tại quán hay mang đi ạ?",
            translationId: "Mau minum di tempat atau dibawa pulang kak?",
            options: [
              {
                target: "Mình uống tại quán nha.",
                indonesian: "Aku minum di tempat aja ya.",
                ack: "Mời bạn lên tầng hai nhé, ban công mát lắm!",
                ackId: "Silakan naik ke lantai dua ya, balkonnya adem banget!",
              },
              {
                target: "Cho mình mang đi nhé.",
                indonesian: "Tolong bungkus buat dibawa pulang ya.",
                ack: "Vâng, mình đóng ly mang đi cẩn thận cho bạn.",
                ackId: "Baik, saya siapkan gelas bawa pulang yang rapi.",
              },
              {
                target: "Uống tại quán, cho mình thêm ly trà đá nhé.",
                indonesian: "Minum di sini, tambahin segelas es teh tawar ya.",
                ack: "Dạ trà đá miễn phí, mình mang ra liền ạ!",
                ackId: "Siap, es teh tawarnya gratis, langsung saya bawakan!",
              },
            ],
          },
          {
            prompt: "Quán mới làm bánh sừng bò giòn tan, bạn dùng thêm một chiếc không?",
            translationId: "Kafe baru bikin croissant renyah, mau tambah satu nggak?",
            options: [
              {
                target: "Có chứ, lấy cho mình một cái nhé!",
                indonesian: "Boleh dong, ambilin satu buatku ya!",
                ack: "Tuyệt vời, ăn nóng với cà phê là hết sảy!",
                ackId: "Mantap, dimakan hangat bareng kopi juara banget!",
              },
              {
                target: "Hôm nay mình chỉ uống nước thôi, cảm ơn bạn.",
                indonesian: "Hari ini minumannya aja cukup, makasih.",
                ack: "Dạ không sao, lần sau bạn ghé thử nhé!",
                ackId: "Nggak masalah, lain kali mampir coba ya!",
              },
              {
                target: "Có bánh tiramisu không bạn?",
                indonesian: "Ada kue tiramisu juga?",
                ack: "Có luôn, mới để lạnh ngon lắm ạ!",
                ackId: "Ada banget, baru didinginkan rasanya mantap!",
              },
            ],
          },
          {
            prompt: "Đồ uống của bạn đây rồi! Chúc bạn một ngày thật vui nhé!",
            translationId: "Ini pesananmu! Semoga harimu menyenangkan ya!",
            options: [],
          },
        ],
      },
      friends: {
        steps: [
          {
            prompt: "Chào bạn! Rất vui được làm quen. Bạn sống ở khu này lâu chưa?",
            translationId: "Hai! Senang kenalan sama kamu. Udah lama tinggal di daerah sini?",
            options: [
              {
                target: "Mình mới chuyển đến đây gần đây thôi.",
                indonesian: "Aku baru aja pindah ke sini belum lama.",
                ack: "Chào mừng bạn nhé! Khu này nhiều quán ăn ngon lắm.",
                ackId: "Selamat datang! Di daerah ini banyak tempat makan enak lho.",
              },
              {
                target: "Mình chỉ đi du lịch vài tuần thôi.",
                indonesian: "Aku cuma lagi liburan beberapa minggu.",
                ack: "Thích quá! Bạn đi chơi được những đâu rồi?",
                ackId: "Serunya! Udah jalan-jalan ke mana aja nih?",
              },
              {
                target: "Mình ở đây cũng gần một năm rồi.",
                indonesian: "Aku udah tinggal di sini hampir setahun.",
                ack: "Ồ vậy là rành đường khu này lắm rồi nha!",
                ackId: "Wah berarti udah hafal banget jalan di sini ya!",
              },
            ],
          },
          {
            prompt: "Cuối tuần bạn thường làm gì để thư giãn?",
            translationId: "Akhir pekan kamu biasanya ngapain buat santai?",
            options: [
              {
                target: "Mình thích đi cà phê với bạn bè và đọc sách.",
                indonesian: "Aku suka ngopi bareng teman dan baca buku.",
                ack: "Mình cũng vậy! Gần đây có quán cà phê sách yên tĩnh lắm.",
                ackId: "Aku juga! Dekat sini ada kafe buku yang tenang banget.",
              },
              {
                target: "Mình hay đi dạo công viên hoặc chạy bộ.",
                indonesian: "Aku sering jalan santai di taman atau lari pagi.",
                ack: "Buổi sáng ở công viên không khí trong lành cực kỳ!",
                ackId: "Pagi di taman udaranya segar banget!",
              },
              {
                target: "Mình thích nấu ăn và xem phim ở nhà.",
                indonesian: "Aku suka masak dan nonton film di rumah.",
                ack: "Cuối tuần thế là thoải mái nhất rồi!",
                ackId: "Akhir pekan begitu memang paling nyaman!",
              },
            ],
          },
          {
            prompt: "Thứ Bảy này tụi mình định đi ăn bún chả, bạn tham gia cùng nhé?",
            translationId: "Sabtu ini kami mau makan bun cha bareng, kamu mau ikut nggak?",
            options: [
              {
                target: "Đi chứ! Mấy giờ mình gặp nhau vậy?",
                indonesian: "Ikut dong! Jam berapa kita ketemuan?",
                ack: "6 giờ tối ở góc phố đi bộ nhé!",
                ackId: "Jam 6 sore di ujung jalan pejalan kaki ya!",
              },
              {
                target: "Nghe hấp dẫn quá, mai mình nhắn lại bạn nhé.",
                indonesian: "Kedengarannya seru, besok aku kabari ya.",
                ack: "Okela, có gì nhắn tin cho mình nha!",
                ackId: "Sip, kabari lewat chat aja nanti!",
              },
              {
                target: "Mình rủ thêm một người bạn được không?",
                indonesian: "Boleh ajak satu teman juga?",
                ack: "Được quá đi chứ! Càng đông càng vui!",
                ackId: "Boleh banget! Makin rame makin seru!",
              },
            ],
          },
          {
            prompt: "Hôm nay nói chuyện vui quá! Hẹn gặp bạn sớm nhé!",
            translationId: "Hari ini seru banget ngobrolnya! Sampai ketemu lagi segera ya!",
            options: [],
          },
        ],
      },
      market: {
        steps: [
          {
            prompt: "Chào bạn! Đồ ăn nóng hổi vừa ra lò đây. Bạn muốn ăn gì nào?",
            translationId: "Halo! Makanannya masih hangat mengepul nih. Mau makan apa?",
            options: [
              {
                target: "Quán mình món nào ngon nhất ạ?",
                indonesian: "Di sini menu yang paling enak apa ya?",
                ack: "Bánh mì thịt nướng với phở bò là ngon số một!",
                ackId: "Banh mi daging panggang sama pho sapi juara satu!",
              },
              {
                target: "Cho mình một ổ bánh mì thập cẩm nhé.",
                indonesian: "Minta satu roti isi banh mi komplit ya.",
                ack: "Có ngay! Bánh mì vỏ giòn rụm luôn.",
                ackId: "Siap! Rotinya renyah banget di luar.",
              },
              {
                target: "Có món chay không bạn?",
                indonesian: "Ada menu vegetarian nggak?",
                ack: "Có gỏi cuốn chay tươi ngon lắm ạ.",
                ackId: "Ada lumpia segar vegetarian yang enak banget.",
              },
            ],
          },
          {
            prompt: "Bạn ăn được rau mùi và ớt không?",
            translationId: "Kamu bisa makan daun ketumbar dan cabai?",
            options: [
              {
                target: "Cho mình ít ớt thôi, có rau mùi nhé.",
                indonesian: "Kasih cabai sedikit aja, pakai daun ketumbar ya.",
                ack: "Ok bạn, vừa thơm vừa cay nhẹ!",
                ackId: "Siap, wangi dan pedasnya ringan pas!",
              },
              {
                target: "Không cay nha bạn.",
                indonesian: "Nggak usah pedas ya.",
                ack: "Được luôn, mình không bỏ ớt.",
                ackId: "Beres, nggak saya kasih cabai.",
              },
              {
                target: "Thêm chút nước tương nhé.",
                indonesian: "Tambahin sedikit kecap asin ya.",
                ack: "Vâng, rưới thêm cho đậm vị!",
                ackId: "Baik, saya tambah biar makin gurih!",
              },
            ],
          },
          {
            prompt: "Làm thêm ly nước mía hay trà tắc cho mát không bạn?",
            translationId: "Mau tambah es air tebu atau es teh jeruk nipis biar adem?",
            options: [
              {
                target: "Cho mình một ly trà tắc mát lạnh nhé!",
                indonesian: "Minta satu es teh jeruk nipis dingin ya!",
                ack: "Uống cái này giải nhiệt cực đã!",
                ackId: "Minum ini langsung seger banget!",
              },
              {
                target: "Thôi đủ rồi ạ. Tổng cộng bao nhiêu tiền?",
                indonesian: "Cukup segini aja. Totalnya berapa?",
                ack: "Tất cả bốn mươi nghìn đồng nha.",
                ackId: "Semuanya empat puluh ribu dong ya.",
              },
              {
                target: "Mình chuyển khoản được không?",
                indonesian: "Bisa bayar transfer / scan QR?",
                ack: "Được bạn ơi, mã QR ngay trên bàn nhé.",
                ackId: "Bisa banget, kode QR-nya ada di meja ya.",
              },
            ],
          },
          {
            prompt: "Cảm ơn bạn nhiều! Chúc bạn ngon miệng nha!",
            translationId: "Terima kasih banyak! Selamat makan ya!",
            options: [],
          },
        ],
      },
      transit: {
        steps: [
          {
            prompt: "Chào bạn! Bạn đang tìm đường đi tàu hay xe buýt à?",
            translationId: "Halo! Kamu lagi cari jalur kereta atau bus?",
            options: [
              {
                target: "Tuyến này có đi vào trung tâm thành phố không?",
                indonesian: "Jalur ini menuju ke pusat kota nggak?",
                ack: "Có bạn nhé! Chuyến tiếp theo đi thẳng vào trung tâm.",
                ackId: "Iya betul! Perjalanan berikutnya langsung ke pusat kota.",
              },
              {
                target: "Đi bảo tàng thì lên cổng nào ạ?",
                indonesian: "Kalau ke museum naik dari pintu mana ya?",
                ack: "Bạn qua cổng số 2 bên tay phải nhé.",
                ackId: "Kamu lewat pintu nomor 2 di sebelah kanan ya.",
              },
              {
                target: "Bao lâu nữa thì có chuyến tiếp theo?",
                indonesian: "Berapa lama lagi ada kereta/bus berikutnya?",
                ack: "Khoảng 5 phút nữa là tới nơi rồi.",
                ackId: "Sekitar 5 menit lagi sampai kok.",
              },
            ],
          },
          {
            prompt: "Bạn đã mua vé chưa?",
            translationId: "Kamu sudah beli tiketnya belum?",
            options: [
              {
                target: "Mình có thẻ đi tàu rồi.",
                indonesian: "Aku sudah punya kartu naik keretanya.",
                ack: "Tiện quá, cứ quẹt thẻ ở cổng là vào thôi!",
                ackId: "Praktis banget, tinggal tap kartu di gerbang langsung masuk!",
              },
              {
                target: "Quầy bán vé ở chỗ nào vậy bạn?",
                indonesian: "Loket tiketnya ada di sebelah mana ya?",
                ack: "Ở ngay gần lối vào chính kia kìa.",
                ackId: "Di dekat pintu masuk utama sana tuh.",
              },
              {
                target: "Vé này dùng cả ngày được không?",
                indonesian: "Tiket ini bisa dipakai seharian?",
                ack: "Bạn có thể mua vé ngày ở máy tự động rất rẻ.",
                ackId: "Kamu bisa beli tiket harian di mesin otomatis, murah banget.",
              },
            ],
          },
          {
            prompt: "Bạn định xuống ở trạm nào?",
            translationId: "Kamu rencananya turun di stasiun mana?",
            options: [
              {
                target: "Mình xuống ở ga Bến Thành.",
                indonesian: "Aku turun di Stasiun Ben Thanh.",
                ack: "Chỉ khoảng ba trạm nữa thôi.",
                ackId: "Cuma tiga stasiun lagi kok.",
              },
              {
                target: "Tới đó mình có phải đổi tuyến không?",
                indonesian: "Sampai situ harus pindah jalur lagi nggak?",
                ack: "Không cần đâu, đi thẳng một mạch luôn.",
                ackId: "Nggak perlu, langsung lurus aja.",
              },
              {
                target: "Cảm ơn bạn nhiều lắm vì đã chỉ đường!",
                indonesian: "Makasih banyak ya udah bantuin tunjukin jalan!",
                ack: "Không có gì đâu! Chúc bạn đi chơi vui vẻ!",
                ackId: "Sama-sama! Selamat jalan-jalan ya!",
              },
            ],
          },
          {
            prompt: "Tàu tới rồi kìa! Thượng lộ bình an nhé!",
            translationId: "Tuh keretanya datang! Selamat jalan ya!",
            options: [],
          },
        ],
      },
    },
  },
  tr: {
    tutorName: "Elif",
    scenarios: {
      cafe: {
        steps: [
          {
            prompt: "Merhaba! Kafemize hoş geldin. Bugün ne içmek istersin?",
            translationId: "Halo! Selamat datang di kafe kami. Hari ini mau minum apa?",
            options: [
              {
                target: "Bir buzlu latte alabilir miyim, lütfen?",
                indonesian: "Boleh pesan satu es latte, tolong?",
                ack: "Tabii ki! Hemen buz gibi bir latte hazırlıyorum.",
                ackId: "Tentu! Segera saya buatkan es latte yang dingin segar.",
              },
              {
                target: "Orta şekerli bir Türk kahvesi istiyorum.",
                indonesian: "Saya mau kopi Turki manisnya sedang.",
                ack: "Harika seçim! Yanında lokum da ikram ediyoruz.",
                ackId: "Pilihan mantap! Ada permen lokum gratisnya juga lho.",
              },
              {
                target: "Taze demlenmiş çayınız var mı?",
                indonesian: "Ada teh yang baru diseduh?",
                ack: "Olmaz mı, ince belli bardakta taze çayımız var!",
                ackId: "Pasti ada dong, teh segar di gelas khas Turki!",
              },
            ],
          },
          {
            prompt: "Burada mı içeceksiniz yoksa paket mi yapalım?",
            translationId: "Mau minum di sini atau dibungkus bawa pulang?",
            options: [
              {
                target: "Burada içeceğim, teşekkürler.",
                indonesian: "Minum di sini aja, makasih.",
                ack: "Buyurun, bahçedeki masalar çok keyifli.",
                ackId: "Silakan, meja di taman belakang asyik banget.",
              },
              {
                target: "Paket olsun lütfen.",
                indonesian: "Bawa pulang aja tolong.",
                ack: "Tamamdır, karton bardağa hazırlıyorum.",
                ackId: "Siap, saya siapkan pakai gelas bawa pulang ya.",
              },
              {
                target: "Burada, bir de su alabilir miyim?",
                indonesian: "Di sini, boleh minta segelas air putih juga?",
                ack: "Elbette, hemen getiriyorum.",
                ackId: "Tentu, segera saya bawakan.",
              },
            ],
          },
          {
            prompt: "Fırından yeni çıkmış taze simit ve baklava var. İster misiniz?",
            translationId: "Ada roti simit dan baklava yang baru keluar dari oven. Mau sekalian?",
            options: [
              {
                target: "Evet, bir dilim fıstıklı baklava harika olur!",
                indonesian: "Mau, sepotong baklava pistachio pasti enak banget!",
                ack: "Afiyet olsun şimdiden, çıtır çıtır!",
                ackId: "Selamat menikmati, renyah banget!",
              },
              {
                target: "Bugün sadece içecek yeterli, sağ olun.",
                indonesian: "Hari ini minumannya aja cukup, makasih.",
                ack: "Peki, bir dahaki sefere bekleriz!",
                ackId: "Oke, lain kali ditunggu lagi ya!",
              },
              {
                target: "Bir tane taze simit alayım.",
                indonesian: "Saya ambil satu roti simit segar deh.",
                ack: "Hemen sıcak sıcak veriyorum!",
                ackId: "Langsung saya kasih yang masih hangat!",
              },
            ],
          },
          {
            prompt: "Siparişiniz hazır! Afiyet olsun, iyi günler!",
            translationId: "Pesanan Anda sudah siap! Selamat menikmati, semoga harinya indah!",
            options: [],
          },
        ],
      },
      friends: {
        steps: [
          {
            prompt: "Selam! Tanıştığımıza çok memnun oldum. Bu mahallede mi oturuyorsun?",
            translationId: "Hai! Senang banget kenalan. Kamu tinggal di daerah sini?",
            options: [
              {
                target: "Evet, yakın zamanda taşındım.",
                indonesian: "Iya, aku baru pindah belum lama ini.",
                ack: "Hoş geldin! Buranın atmosferi çok güzeldir.",
                ackId: "Selamat datang! Suasana di sini enak banget lho.",
              },
              {
                target: "Sadece birkaç haftalığına gezmeye geldim.",
                indonesian: "Aku cuma liburan beberapa minggu aja.",
                ack: "Ne güzel! Şehri nasıl buldun?",
                ackId: "Serunya! Gimana kesanmu sama kota ini?",
              },
              {
                target: "Yaklaşık bir yıldır buradayım.",
                indonesian: "Udah hampir satu tahun di sini.",
                ack: "Süper, o zaman en iyi yerleri biliyorsundur!",
                ackId: "Mantap, berarti udah tahu tempat-tempat keren di sini!",
              },
            ],
          },
          {
            prompt: "Hafta sonları dinlenmek için neler yapmayı seversin?",
            translationId: "Kalau akhir pekan suka ngapain buat santai?",
            options: [
              {
                target: "Sahilde yürüyüp çay içmeyi seviyorum.",
                indonesian: "Aku suka jalan di pinggir pantai sambil minum teh.",
                ack: "Bence de dünyanın en güzel keyfi!",
                ackId: "Setuju banget, itu kegiatan paling asyik!",
              },
              {
                target: "Yeni kafeler keşfetmeyi ve kitap okumayı severim.",
                indonesian: "Suka keliling kafe baru dan baca buku.",
                ack: "Harika! Sana çok güzel bir kafe önerebilirim.",
                ackId: "Keren! Aku bisa rekomendasiin satu kafe bagus banget.",
              },
              {
                target: "Evde yemek yapıp film izliyorum.",
                indonesian: "Masak di rumah terus nonton film.",
                ack: "Bazen en iyisi evde dinlenmek.",
                ackId: "Kadang memang paling enak santai di rumah.",
              },
            ],
          },
          {
            prompt: "Cumartesi akşamı arkadaşlarla kebap yemeye gidiyoruz. Gelmek ister misin?",
            translationId: "Sabtu malam kami mau makan kebab bareng teman-teman. Mau ikut?",
            options: [
              {
                target: "Tabii ki! Saat kaçta buluşuyoruz?",
                indonesian: "Tentu aja! Jam berapa kita ketemuan?",
                ack: "Saat yedide meydanda buluşalım!",
                ackId: "Kita ketemu jam tujuh malam di alun-alun ya!",
              },
              {
                target: "Çok iyi fikir, yarın sana haber veririm.",
                indonesian: "Ide bagus, besok aku kabari ya.",
                ack: "Tamamdır, mesajını bekliyorum!",
                ackId: "Siap, kutunggu pesannya ya!",
              },
              {
                target: "Ben de bir arkadaşımı getirebilir miyim?",
                indonesian: "Boleh ajak satu teman juga?",
                ack: "Elbette, ne kadar kalabalık o kadar güzel!",
                ackId: "Boleh banget, makin rame makin seru!",
              },
            ],
          },
          {
            prompt: "Seninle sohbet etmek çok güzeldi! Yakında görüşürüz!",
            translationId: "Senang banget ngobrol sama kamu! Sampai ketemu lagi segera!",
            options: [],
          },
        ],
      },
      market: {
        steps: [
          {
            prompt: "Hoş geldin! Her şey taze ve sıcak. Bugün ne denemek istersin?",
            translationId: "Selamat datang! Semuanya segar dan hangat. Hari ini mau coba apa?",
            options: [
              {
                target: "Buradaki en meşhur lezzet nedir?",
                indonesian: "Makanan paling terkenal di sini apa?",
                ack: "Çıtır lahmacun ve sıcak gözleme çok meşhur!",
                ackId: "Lahmacun renyah dan roti gozleme hangat kami terkenal banget!",
              },
              {
                target: "Bir tane peynirli gözleme alayım.",
                indonesian: "Saya mau satu gozleme isi keju.",
                ack: "Hemen taze açıp pişiriyorum!",
                ackId: "Segera saya giling adonannya dan panggang hangat!",
              },
              {
                target: "Acısız bir seçeneğiniz var mı?",
                indonesian: "Ada pilihan yang nggak pedas?",
                ack: "Evet, patatesli böreğimiz çok hafif ve lezzetli.",
                ackId: "Ada, pastel isi kentang kami gurih dan lembut.",
              },
            ],
          },
          {
            prompt: "Üzerine biraz limon veya sumak ister misiniz?",
            translationId: "Mau dikasih sedikit perasan lemon atau rempah sumac di atasnya?",
            options: [
              {
                target: "Evet, biraz limon çok yakışır.",
                indonesian: "Iya, pakai sedikit lemon pasti cocok banget.",
                ack: "Hemen taze limon dilimi ekliyorum!",
                ackId: "Langsung saya tambahin potongan lemon segar!",
              },
              {
                target: "Sade olsun lütfen, teşekkürler.",
                indonesian: "Polosan aja tolong, makasih.",
                ack: "Tamamdır, sade hali de harika!",
                ackId: "Siap, polosan juga udah enak banget!",
              },
              {
                target: "Birkaç peçete alabilir miyim?",
                indonesian: "Boleh minta beberapa tisu?",
                ack: "Buyurun, burada!",
                ackId: "Silakan, ini dia!",
              },
            ],
          },
          {
            prompt: "Yanına buz gibi bir ayran ister misiniz?",
            translationId: "Mau sekalian minuman yogurt ayran dingin?",
            options: [
              {
                target: "Evet, köpüklü bir ayran harika olur!",
                indonesian: "Mau, satu ayran berbusa pasti mantap!",
                ack: "Hemen veriyorum, çok ferahlatıcı!",
                ackId: "Ini dia, menyegarkan banget!",
              },
              {
                target: "Teşekkürler, bu kadar yeterli. Borcum ne kadar?",
                indonesian: "Makasih, segini cukup. Totalnya berapa?",
                ack: "Toplam yüz elli lira.",
                ackId: "Totalnya seratus lima puluh lira ya.",
              },
              {
                target: "Kredi kartı geçiyor mu?",
                indonesian: "Bisa bayar pakai kartu kredit?",
                ack: "Evet geçiyor, buraya okutabilirsiniz.",
                ackId: "Bisa, tinggal tap di sini aja.",
              },
            ],
          },
          {
            prompt: "Afiyet şeker olsun! Yine bekleriz!",
            translationId: "Selamat makan! Ditunggu kedatangannya lagi ya!",
            options: [],
          },
        ],
      },
      transit: {
        steps: [
          {
            prompt: "Merhaba! Metro veya tramvay bulmakta yardıma ihtiyacın var mı?",
            translationId: "Halo! Butuh bantuan cari jalur metro atau trem?",
            options: [
              {
                target: "Bu peron şehir merkezine mi gidiyor?",
                indonesian: "Peron ini menuju ke pusat kota?",
                ack: "Evet doğru yerdesin! İki dakika sonra geliyor.",
                ackId: "Iya benar banget! Dua menit lagi keretanya datang.",
              },
              {
                target: "Sultanahmet'e nasıl gidebilirim?",
                indonesian: "Bagaimana cara pergi ke Sultanahmet?",
                ack: "T1 tramvayına binin, beş durak sonra inin.",
                ackId: "Naik trem T1, terus turun setelah lima halte.",
              },
              {
                target: "Bir sonraki tren ne zaman gelir?",
                indonesian: "Kereta berikutnya datang kapan?",
                ack: "Yaklaşık dört dakika içinde burada olur.",
                ackId: "Sekitar empat menit lagi sampai di sini.",
              },
            ],
          },
          {
            prompt: "Ulaşım kartın var mı yoksa bilet mi alacaksın?",
            translationId: "Sudah punya kartu transportasi atau mau beli tiket?",
            options: [
              {
                target: "Evet, İstanbulkart'ım var.",
                indonesian: "Sudah, saya punya Istanbulkart.",
                ack: "Süper, turnikeye okutup geçebilirsin!",
                ackId: "Mantap, tinggal tap di gerbang lalu masuk!",
              },
              {
                target: "Bilet makinesi nerede?",
                indonesian: "Mesin tiketnya ada di mana?",
                ack: "Hemen merdivenlerin yanındaki sarı makineler.",
                ackId: "Mesin kuning tepat di sebelah tangga itu.",
              },
              {
                target: "Temassız banka kartı çalışıyor mu?",
                indonesian: "Kartu bank contactless bisa dipakai?",
                ack: "Evet, doğrudan turnikede kullanabilirsin.",
                ackId: "Bisa, langsung pakai aja di gerbang masuk.",
              },
            ],
          },
          {
            prompt: "Hangi durakta ineceksin?",
            translationId: "Kamu mau turun di halte mana?",
            options: [
              {
                target: "Taksim durağında ineceğim.",
                indonesian: "Saya turun di Halte Taksim.",
                ack: "Çok yakın, sadece iki durak kaldı.",
                ackId: "Dekat banget, tinggal dua halte lagi.",
              },
              {
                target: "Oradan vapura aktarma yapacağım.",
                indonesian: "Dari situ mau pindah naik kapal feri.",
                ack: "İskele çıkışı çok net görünüyor, merak etme.",
                ackId: "Pintu keluar dermaganya jelas banget kok, tenang aja.",
              },
              {
                target: "Yardımın için çok teşekkür ederim!",
                indonesian: "Terima kasih banyak atas bantuannya!",
                ack: "Rica ederim, iyi yolculuklar!",
                ackId: "Sama-sama, selamat jalan!",
              },
            ],
          },
          {
            prompt: "İşte tren geldi! İyi yolculuklar!",
            translationId: "Tuh keretanya datang! Selamat menikmati perjalanan!",
            options: [],
          },
        ],
      },
    },
  },
  hi: {
    tutorName: "Aarav",
    scenarios: {
      cafe: {
        steps: [
          {
            prompt: "नमस्ते! कैफ़े में आपका स्वागत है। आज क्या लेना चाहेंगे?",
            translationId: "Halo! Selamat datang di kafe. Hari ini mau pesan apa?",
            options: [
              {
                target: "एक कोल्ड कॉफ़ी दीजिए, प्लीज़।",
                indonesian: "Tolong satu es kopi ya.",
                ack: "बिल्कुल! अभी बढ़िया ठंडी कॉफ़ी बनाता हूँ।",
                ackId: "Siap! Segera saya buatkan es kopi yang segar.",
              },
              {
                target: "क्या आपके पास मसाला चाय है?",
                indonesian: "Apakah ada teh masala chai?",
                ack: "जी हाँ, ताज़ी अदरक और इलायची वाली चाय है!",
                ackId: "Ada dong, teh jahe kapulaga yang masih segar!",
              },
              {
                target: "एक हॉट कैपुचिनो, कम चीनी के साथ।",
                indonesian: "Satu cappuccino hangat, gulanya sedikit ya.",
                ack: "जी ज़रूर, कम चीनी के साथ तैयार करता हूँ।",
                ackId: "Tentu, saya buatkan dengan gula sedikit ya.",
              },
            ],
          },
          {
            prompt: "यहीं पिएंगे या पैक करवाएंगे?",
            translationId: "Minum di sini atau dibungkus bawa pulang?",
            options: [
              {
                target: "यहीं बैठकर पिएंगे।",
                indonesian: "Minum duduk di sini aja.",
                ack: "बहुत अच्छा, खिड़की के पास टेबल खाली है।",
                ackId: "Mantap, meja dekat jendela masih kosong kok.",
              },
              {
                target: "पैक कर दीजिए, धन्यवाद।",
                indonesian: "Tolong bungkus bawa pulang, terima kasih.",
                ack: "जी, अभी टेकअवे कप में दे देता हूँ।",
                ackId: "Baik, saya siapkan di gelas bawa pulang ya.",
              },
              {
                target: "यहीं, और एक गिलास पानी भी दीजिए।",
                indonesian: "Di sini, plus segelas air putih juga ya.",
                ack: "ज़रूर, पानी साथ में लाता हूँ।",
                ackId: "Siap, air putihnya saya bawakan sekalian.",
              },
            ],
          },
          {
            prompt: "अभी गरमा-गरम समोसे और कुकीज़ बने हैं। साथ में कुछ लेंगे?",
            translationId: "Baru matang samosa hangat dan kue kering. Mau sekalian?",
            options: [
              {
                target: "हाँ, एक गरम समोसा भी दीजिए!",
                indonesian: "Iya, sekalian satu samosa hangatnya ya!",
                ack: "चाय के साथ एकदम मज़ेदार लगेगा!",
                ackId: "Cocok banget dimakan bareng teh!",
              },
              {
                target: "आज सिर्फ़ ड्रिंक काफ़ी है, शुक्रिया।",
                indonesian: "Hari ini minumannya aja cukup, makasih.",
                ack: "कोई बात नहीं, अगली बार ज़रूर ट्राई कीजिएगा!",
                ackId: "Nggak masalah, lain kali wajib coba ya!",
              },
              {
                target: "क्या चॉकलेट मफ़िन है?",
                indonesian: "Ada muffin cokelat?",
                ack: "जी हाँ, बहुत सॉफ्ट और टेस्टी है!",
                ackId: "Ada, lembut dan enak banget!",
              },
            ],
          },
          {
            prompt: "लीजिए आपका ऑर्डर! आराम से आनंद लीजिए और आपका दिन शुभ हो!",
            translationId: "Ini pesanan Anda! Selamat menikmati dan semoga harinya indah!",
            options: [],
          },
        ],
      },
      friends: {
        steps: [
          {
            prompt: "हाय! आपसे मिलकर बहुत खुशी हुई। क्या आप यहीं आस-पास रहते हैं?",
            translationId: "Hai! Senang banget ketemu kamu. Tinggal di sekitar sini?",
            options: [
              {
                target: "हाँ, मैं अभी हाल ही में यहाँ आया हूँ।",
                indonesian: "Iya, aku baru aja pindah ke sini belum lama.",
                ack: "स्वागत है! यह इलाक़ा बहुत शांत और बढ़िया है।",
                ackId: "Selamat datang! Daerah ini tenang dan asyik banget.",
              },
              {
                target: "मैं कुछ हफ़्तों के लिए घूमने आया हूँ।",
                indonesian: "Aku ke sini lagi jalan-jalan beberapa minggu.",
                ack: "वाह! अब तक कौन-सी जगह सबसे अच्छी लगी?",
                ackId: "Wah! Sejauh ini tempat mana yang paling kamu suka?",
              },
              {
                target: "लगभग एक साल से यहीं हूँ।",
                indonesian: "Udah hampir setahun di sini.",
                ack: "अरे वाह, फिर तो आप सारी अच्छी जगहें जानते होंगे!",
                ackId: "Wah, berarti udah tahu semua tempat keren dong!",
              },
            ],
          },
          {
            prompt: "वीकेंड पर आराम करने के लिए आपको क्या करना पसंद है?",
            translationId: "Pas akhir pekan biasanya suka ngapain buat santai?",
            options: [
              {
                target: "मुझे नए कैफ़े में जाकर किताब पढ़ना पसंद है।",
                indonesian: "Aku suka ke kafe baru dan baca buku.",
                ack: "मुझे भी! पास में एक बहुत अच्छा बुक कैफ़े है।",
                ackId: "Aku juga! Dekat sini ada kafe buku yang nyaman banget.",
              },
              {
                target: "सुबह पार्क में टहलना अच्छा लगता है।",
                indonesian: "Suka jalan pagi di taman.",
                ack: "सुबह की ताज़ी हवा बहुत अच्छी होती है!",
                ackId: "Udara pagi yang segar emang paling enak!",
              },
              {
                target: "घर पर खाना बनाना और फ़िल्म देखना।",
                indonesian: "Masak di rumah dan nonton film.",
                ack: "एकदम बढ़िया प्लान है!",
                ackId: "Rencana yang santai banget!",
              },
            ],
          },
          {
            prompt: "इस शनिवार शाम हम दोस्त डिनर पर जा रहे हैं। क्या आप साथ चलेंगे?",
            translationId: "Sabtu malam ini kami mau makan malam bareng teman-teman. Mau ikut?",
            options: [
              {
                target: "बिल्कुल! कितने बजे और कहाँ मिलना है?",
                indonesian: "Mau banget! Jam berapa dan ketemu di mana?",
                ack: "शनिवार शाम 7 बजे मेन मार्केट के पास!",
                ackId: "Sabtu jam 7 malam di dekat pasar utama ya!",
              },
              {
                target: "बहुत बढ़िया, मैं कल मैसेज करके पक्का बताऊँगा।",
                indonesian: "Seru nih, besok aku kabari pastinya lewat chat.",
                ack: "ठीक है, आपके मैसेज का इंतज़ार रहेगा!",
                ackId: "Oke, kutunggu pesannya ya!",
              },
              {
                target: "क्या मैं अपने एक दोस्त को भी ला सकता हूँ?",
                indonesian: "Boleh ajak satu teman juga?",
                ack: "ज़रूर! जितने ज़्यादा लोग, उतना मज़ा!",
                ackId: "Tentu boleh! Makin rame makin seru!",
              },
            ],
          },
          {
            prompt: "आपसे बात करके बहुत अच्छा लगा! जल्द ही फिर मिलेंगे!",
            translationId: "Senang banget ngobrol sama kamu! Sampai ketemu lagi segera!",
            options: [],
          },
        ],
      },
      market: {
        steps: [
          {
            prompt: "आइए आइए! सब कुछ ताज़ा और गरमा-गरम है। क्या खाएंगे?",
            translationId: "Mari silakan! Semuanya segar dan masih hangat. Mau makan apa?",
            options: [
              {
                target: "यहाँ की सबसे मशहूर डिश क्या है?",
                indonesian: "Menu paling terkenal di sini apa?",
                ack: "हमारी क्रिस्पी पानी पूरी और आलू टिक्की लाजवाब है!",
                ackId: "Pani puri renyah dan kentang panggang bumbu kami juara!",
              },
              {
                target: "एक प्लेट पाव भाजी दीजिए।",
                indonesian: "Minta satu porsi pav bhaji ya.",
                ack: "अभी मक्खन डालकर गरम-गरम देता हूँ!",
                ackId: "Segera saya kasih mentega dan sajikan hangat!",
              },
              {
                target: "कुछ हल्का और कम मसालेदार है?",
                indonesian: "Ada yang ringan dan nggak terlalu berbumbu tajam?",
                ack: "दही भल्ला लीजिए, बहुत ठंडा और स्वादिष्ट है।",
                ackId: "Coba dahi bhalla, dingin lembut dan gurih banget.",
              },
            ],
          },
          {
            prompt: "तीखा कितना रखूँ और प्याज़ डालूँ क्या?",
            translationId: "Pedasnya seberapa dan mau pakai irisan bawang merah?",
            options: [
              {
                target: "कम तीखा और थोड़ा प्याज़ डालिए।",
                indonesian: "Pedas dikit aja dan pakai sedikit bawang.",
                ack: "बिल्कुल, स्वादानुसार बना देता हूँ!",
                ackId: "Siap, saya bikin pas sesuai selera!",
              },
              {
                target: "मीडियम तीखा बहुत अच्छा रहेगा।",
                indonesian: "Pedas sedang udah pas banget.",
                ack: "यही सबसे सही स्वाद है!",
                ackId: "Rasa ini memang paling nikmat!",
              },
              {
                target: "चटनी अलग से दे सकते हैं?",
                indonesian: "Boleh saus chutney-nya dipisah?",
                ack: "हाँ, छोटी कटोरी में दे देता हूँ।",
                ackId: "Boleh, saya taruh di mangkuk kecil ya.",
              },
            ],
          },
          {
            prompt: "साथ में ठंडी आम की लस्सी लेंगे?",
            translationId: "Mau sekalian pesan es mangga lassi segar?",
            options: [
              {
                target: "हाँ, एक मैंगो लस्सी ज़रूर दीजिए!",
                indonesian: "Mau, satu es mangga lassi ya!",
                ack: "लीजिए, एकदम गाढ़ी और ताज़ा!",
                ackId: "Ini dia, kental dan segar banget!",
              },
              {
                target: "बस इतना काफ़ी है। कितने पैसे हुए?",
                indonesian: "Segini aja cukup. Jadi berapa totalnya?",
                ack: "कुल एक सौ बीस रुपये हुए।",
                ackId: "Totalnya seratus dua puluh rupee ya.",
              },
              {
                target: "क्या UPI से पेमेंट कर सकते हैं?",
                indonesian: "Bisa bayar pakai QR / UPI?",
                ack: "हाँ जी, सामने QR कोड स्कैन कर लीजिए।",
                ackId: "Bisa dong, tinggal scan kode QR di depan itu.",
              },
            ],
          },
          {
            prompt: "मज़े से खाइए! फिर ज़रूर आइएगा!",
            translationId: "Selamat menikmati! Sering mampir lagi ya!",
            options: [],
          },
        ],
      },
      transit: {
        steps: [
          {
            prompt: "नमस्ते! क्या आपको मेट्रो या ट्रेन ढूँढने में मदद चाहिए?",
            translationId: "Halo! Perlu bantuan cari metro atau kereta?",
            options: [
              {
                target: "क्या यह प्लेटफॉर्म सिटी सेंटर जाता है?",
                indonesian: "Peron ini mengarah ke pusat kota?",
                ack: "जी हाँ, बिल्कुल सही! अगली ट्रेन वहीं जाती है।",
                ackId: "Iya benar sekali! Kereta berikutnya langsung ke sana.",
              },
              {
                target: "म्यूज़ियम के लिए कौन-सी लाइन लेनी होगी?",
                indonesian: "Untuk ke museum harus naik jalur mana?",
                ack: "येलो लाइन पकड़िए और चार स्टेशन बाद उतर जाइए।",
                ackId: "Naik Jalur Kuning dan turun setelah empat stasiun.",
              },
              {
                target: "अगली मेट्रो कितनी देर में आएगी?",
                indonesian: "Metro berikutnya datang berapa lama lagi?",
                ack: "बस तीन मिनट में आने वाली है।",
                ackId: "Tinggal tiga menit lagi datang kok.",
              },
            ],
          },
          {
            prompt: "क्या आपके पास मेट्रो कार्ड या टोकन है?",
            translationId: "Sudah punya kartu metro atau token?",
            options: [
              {
                target: "जी हाँ, मेरे पास स्मार्ट कार्ड है।",
                indonesian: "Ya, saya sudah punya kartu pintar.",
                ack: "बढ़िया, बस गेट पर टैप करके अंदर जाइए!",
                ackId: "Mantap, tinggal tap di gerbang masuk aja!",
              },
              {
                target: "टोकन मशीन कहाँ पर है?",
                indonesian: "Di mana mesin beli tokennya?",
                ack: "सीढ़ियों के ठीक बाईं तरफ़।",
                ackId: "Tepat di sebelah kiri tangga itu.",
              },
              {
                target: "क्या मोबाइल QR टिकट चलता है?",
                indonesian: "Tiket QR di HP bisa dipakai di sini?",
                ack: "जी हाँ, सभी गेट पर स्कैनर लगा है।",
                ackId: "Bisa, semua gerbang sudah ada pemindai QR.",
              },
            ],
          },
          {
            prompt: "आपको किस स्टेशन पर उतरना है?",
            translationId: "Anda mau turun di stasiun mana?",
            options: [
              {
                target: "सेंट्रल स्टेशन पर।",
                indonesian: "Di Stasiun Pusat.",
                ack: "यहाँ से सिर्फ़ दो स्टेशन दूर है।",
                ackId: "Cuma dua stasiun lagi dari sini.",
              },
              {
                target: "क्या मुझे लाइन बदलनी होगी?",
                indonesian: "Saya perlu pindah jalur nggak?",
                ack: "इंटरचेंज साइन फॉलो कीजिए, बहुत आसान है।",
                ackId: "Ikuti tanda pindah jalur aja, gampang banget.",
              },
              {
                target: "मदद के लिए बहुत-बहुत धन्यवाद!",
                indonesian: "Terima kasih banyak atas bantuannya!",
                ack: "कोई बात नहीं! आपकी यात्रा मंगलमय हो!",
                ackId: "Sama-sama! Semoga perjalananmu menyenangkan!",
              },
            ],
          },
          {
            prompt: "लीजिए मेट्रो आ गई! शुभ यात्रा!",
            translationId: "Tuh metonya datang! Selamat jalan!",
            options: [],
          },
        ],
      },
    },
  },
};
