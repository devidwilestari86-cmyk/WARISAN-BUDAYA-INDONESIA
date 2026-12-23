/* =====================================================================
   DATA MATERI, KUIS, DAN JALUR PETA
   Sumber utama: Mengenal Warisan_20261222_161825_0000.pptx
   Seluruh materi, contoh, dan soal diambil sesuai bahan ajar asli.
   ===================================================================== */

window.GAME_DATA = {
  appTitle: "Petualangan Warisan Budaya Indonesia",
  appSubtitle: "Misi Jelajah Nusantara — Kelas V SD",

  petunjuk: [
    { icon: "🚀", text: "Klik <b>Mulai</b> untuk memulai petualangan." },
    { icon: "🎯", text: "Bacalah <b>tujuan pembelajaran</b>." },
    { icon: "👧", text: "Ikuti <b>petunjuk pemandu</b> pada setiap halaman." },
    { icon: "➡️", text: "Klik <b>Lanjut</b> atau pilih pos di peta untuk menuju halaman berikutnya." },
    { icon: "⬅️", text: "Klik <b>Kembali</b> untuk membuka halaman sebelumnya." },
    { icon: "🏠", text: "Klik <b>Home</b> untuk kembali ke menu utama." },
    { icon: "🏆", text: "Kerjakan <b>kuis</b> di akhir petualangan." }
  ],

  tujuan: [
    { icon: "🏛️", text: "Mengenal warisan budaya Indonesia." },
    { icon: "🧩", text: "Membedakan warisan budaya benda dan tak benda." },
    { icon: "🌏", text: "Menjelaskan makna filosofi dan asal daerah warisan budaya." },
    { icon: "🤝", text: "Peduli dan mengetahui cara melestarikan warisan budaya." },
    { icon: '<span class="flag-id" aria-label="Indonesia"></span>', text: "Bangga dengan semangat melestarikan budaya Indonesia." }
  ],

  pos1: {
    badge: "POS 1",
    title: "Mengenal Warisan Budaya",
    question: "Apa Itu Warisan Budaya?",
    paragraphs: [
      "<strong>Warisan budaya</strong> adalah peninggalan dari nenek moyang yang diwariskan secara turun-temurun dan menjadi bagian dari identitas suatu daerah atau bangsa.",
      "Warisan budaya memiliki <strong>nilai sejarah</strong>, <strong>keunikan</strong>, dan <strong>makna</strong> yang perlu kita kenali serta lestarikan."
    ],
    image: "assets/images/materi/candi-borobudur.png",
    imageCaption: "Contoh warisan budaya: Candi bersejarah peninggalan nenek moyang",
    simpleExamples: [
      { emoji: "🏯", label: "Bangunan Bersejarah", desc: "Seperti candi, masjid bersejarah, dan rumah adat daerah." },
      { emoji: "🎶", label: "Kesenian & Alat Musik", desc: "Seperti angklung, wayang kulit, dan tarian daerah." },
      { emoji: "🌸", label: "Adat & Tradisi", desc: "Kebiasaan baik turun-temurun yang dijaga masyarakat." }
    ],
    guideTip: "Hebat! Sekarang kamu sudah tahu arti warisan budaya. Yuk lanjut ke Pos 2 untuk mengenal jenis-jenisnya!"
  },

  pos2: {
    badge: "POS 2",
    title: "Jenis-Jenis Warisan Budaya",
    intro: "Warisan budaya di Indonesia terbagi menjadi dua jenis, yaitu:",
    types: [
      {
        id: "benda",
        badge: "Jenis 1",
        title: "Warisan Budaya Benda",
        color: "amber",
        desc: "Peninggalan budaya yang berwujud fisik, bisa dilihat dan disentuh.",
        examples: [
          { name: "Candi", img: "assets/images/materi/icon-candi.png" },
          { name: "Rumah Adat", img: "assets/images/materi/icon-rumah-gadang.png" }
        ]
      },
      {
        id: "takbenda",
        badge: "Jenis 2",
        title: "Warisan Budaya Tak Benda",
        color: "teal",
        desc: "Peninggalan budaya yang tidak berwujud fisik, berupa tradisi, adat, atau pengetahuan.",
        examples: [
          { name: "Tari Tradisional", img: "assets/images/materi/icon-penari.png" },
          { name: "Alat Musik & Tradisi", img: "assets/images/materi/icon-angklung.png" }
        ]
      }
    ],
    guideTip: "Ingat perbedaannya ya! Benda bisa dilihat dan disentuh, sedangkan tak benda berupa tradisi, adat, seni, atau pengetahuan."
  },

  pos3: {
    badge: "POS 3",
    title: "Contoh Warisan Budaya Indonesia",
    benda: [
      {
        id: "candi-prambanan",
        name: "Candi Prambanan",
        origin: "Jawa Tengah",
        img: "assets/images/materi/candi-prambanan.png",
        desc: "Bangunan candi bersejarah dari batu yang menjulang megah dan menjadi kebanggaan masyarakat Jawa Tengah."
      },
      {
        id: "rumah-gadang",
        name: "Rumah Gadang",
        origin: "Sumatera Barat",
        img: "assets/images/materi/rumah-gadang.png",
        desc: "Rumah adat khas Minangkabau di Sumatera Barat yang terkenal dengan bentuk atapnya yang melengkung runcing."
      },
      {
        id: "keris",
        name: "Keris",
        origin: "Jawa Tengah",
        img: "assets/images/materi/keris.png",
        desc: "Senjata tradisional khas Jawa yang bernilai seni dan sejarah tinggi dengan bentuk bilah berlekuk indah."
      },
      {
        id: "masjid-baiturrahman",
        name: "Masjid Baiturrahman",
        origin: "Aceh",
        img: "assets/images/materi/masjid-baiturrahman.png",
        desc: "Masjid bersejarah kebanggaan masyarakat Aceh yang megah dengan kubah hitam dan dinding berwarna putih."
      },
      {
        id: "rumah-honai",
        name: "Rumah Honai",
        origin: "Papua",
        img: "assets/images/materi/rumah-honai.png",
        desc: "Rumah adat tradisional Papua berbentuk bundar dengan atap kerucut dari jerami yang hangat dan nyaman."
      },
      {
        id: "rumah-tongkonan",
        name: "Rumah Tongkonan",
        origin: "Sulawesi Selatan",
        img: "assets/images/materi/rumah-tongkonan.png",
        desc: "Rumah adat masyarakat Toraja di Sulawesi Selatan dengan atap melengkung tinggi menyerupai perahu."
      }
    ],
    takbenda: [
      {
        id: "wayang-kulit",
        name: "Wayang Kulit",
        origin: "Jawa Tengah",
        img: "assets/images/materi/wayang-kulit.png",
        desc: "Seni pertunjukan tradisional menggunakan boneka kulit yang dimainkan dalang dengan iringan musik gamelan."
      },
      {
        id: "angklung",
        name: "Angklung",
        origin: "Jawa Barat",
        img: "assets/images/materi/angklung.png",
        desc: "Alat musik tradisional dari bambu khas Jawa Barat yang dimainkan dengan cara digoyangkan bersama-sama."
      },
      {
        id: "reog-ponorogo",
        name: "Reog Ponorogo",
        origin: "Jawa Timur",
        img: "assets/images/materi/reog-ponorogo.png",
        desc: "Kesenian tari tradisional dari Jawa Timur yang terkenal dengan topeng singa raksasa berhias bulu merak."
      },
      {
        id: "mappaci",
        name: "Mappaci",
        origin: "Sulawesi Selatan",
        img: "assets/images/materi/mappaci.png",
        desc: "Tradisi adat masyarakat Bugis-Makassar di Sulawesi Selatan sebagai doa restu dan penyucian sebelum pernikahan."
      },
      {
        id: "tari-saman",
        name: "Tari Saman",
        origin: "Aceh",
        img: "assets/images/materi/tari-saman.png",
        desc: "Tarian tradisional dari Aceh yang dilakukan secara duduk berbaris rapat dengan gerakan tangan kompak dan cepat."
      },
      {
        id: "ondel-ondel",
        name: "Ondel-Ondel",
        origin: "DKI Jakarta",
        img: "assets/images/materi/ondel-ondel.png",
        desc: "Pertunjukan boneka raksasa khas budaya Betawi dari DKI Jakarta yang ceria dengan pakaian adat warna-warni."
      }
    ],
    guideTip: "Klik salah satu gambar untuk melihat cerita singkatnya! Setelah melihat Budaya Benda, klik Lanjut untuk melihat Budaya Tak Benda."
  },

  pos4: {
    badge: "POS 4",
    title: "Cara Melestarikan Warisan Budaya",
    items: [
      {
        id: "mempelajari",
        title: "Mempelajari",
        img: "assets/images/materi/lestari-mempelajari.png",
        desc: "Mempelajari dan mengenal warisan budaya Indonesia dari buku, guru, dan orang tua.",
        color: "pink"
      },
      {
        id: "menggunakan",
        title: "Menggunakan",
        img: "assets/images/materi/lestari-menggunakan.png",
        desc: "Menggunakan dan memakai warisan budaya dalam kehidupan sehari-hari, seperti memakai batik dan memainkan angklung.",
        color: "amber"
      },
      {
        id: "menjaga",
        title: "Menjaga",
        img: "assets/images/materi/lestari-menjaga.png",
        desc: "Menjaga dan merawat warisan budaya, tidak merusak dan membersihkannya dengan hati-hati.",
        color: "teal"
      },
      {
        id: "menceritakan",
        title: "Menceritakan",
        img: "assets/images/materi/lestari-menceritakan.png",
        desc: "Mengajarkan dan menceritakan warisan budaya kepada teman-teman agar semakin banyak yang cinta budaya Indonesia.",
        color: "purple"
      }
    ],
    guideTip: "Keren sekali! Kamu sudah menyelesaikan 4 pos materi. Sekarang ayo kembali ke peta dan menuju Pos 5: Tantangan Kuis!"
  },

  // 5 Soal persis dari PPTX (Slide 17, 21, 25, 29, 33)
  quiz: [
    {
      num: 1,
      id: "soal-1",
      title: "Soal 1",
      question: "Wayang Kulit berasal dari daerah mana?",
      image: "assets/images/materi/cutout-wayang.png",
      options: [
        { key: "A", text: "Aceh" },
        { key: "B", text: "Jawa Tengah" },
        { key: "C", text: "Bali" },
        { key: "D", text: "Papua" }
      ],
      correctKey: "B",
      fact: "Benar! Wayang Kulit adalah warisan budaya tak benda yang berasal dari Jawa Tengah."
    },
    {
      num: 2,
      id: "soal-2",
      title: "Soal 2",
      question: "Angklung adalah alat musik tradisional dari...",
      image: "assets/images/materi/cutout-angklung.png",
      options: [
        { key: "A", text: "Jawa Barat" },
        { key: "B", text: "DKI Jakarta" },
        { key: "C", text: "Sulawesi Selatan" },
        { key: "D", text: "Aceh" }
      ],
      correctKey: "A",
      fact: "Hebat! Angklung adalah alat musik bambu tradisional dari Jawa Barat."
    },
    {
      num: 3,
      id: "soal-3",
      title: "Soal 3",
      question: "Tari Saman berasal dari daerah mana?",
      image: "assets/images/materi/cutout-saman.png",
      options: [
        { key: "A", text: "Bali" },
        { key: "B", text: "Jawa Timur" },
        { key: "C", text: "Aceh" },
        { key: "D", text: "Papua" }
      ],
      correctKey: "C",
      fact: "Keren! Tari Saman adalah tarian tradisional yang kompak dari Aceh."
    },
    {
      num: 4,
      id: "soal-4",
      title: "Soal 4",
      question: "Ondel-Ondel adalah budaya dari daerah mana?",
      image: "assets/images/materi/cutout-ondel.png",
      options: [
        { key: "A", text: "Jawa Tengah" },
        { key: "B", text: "DKI Jakarta" },
        { key: "C", text: "Aceh" },
        { key: "D", text: "Sulawesi Selatan" }
      ],
      correctKey: "B",
      fact: "Pintar! Ondel-Ondel adalah ikon budaya Betawi dari DKI Jakarta."
    },
    {
      num: 5,
      id: "soal-5",
      title: "Soal 5",
      question: "Salah satu cara melestarikan warisan budaya adalah...",
      image: "assets/images/materi/lestari-menjaga.png",
      options: [
        { key: "A", text: "Merusaknya" },
        { key: "B", text: "Melupakannya" },
        { key: "C", text: "Menjaganya" },
        { key: "D", text: "Membuangnya" }
      ],
      correctKey: "C",
      fact: "Bagus sekali! Kita harus menjaga, merawat, mempelajari, menggunakan, dan menceritakan warisan budaya."
    }
  ],

  // Konfigurasi PETA PETUALANGAN MATERI (koordinat % pada rasio 16:9 sesuai image74.png)
  // labelPos: pusat kotak papan kayu seragam di atas ilustrasi pulau (hasil ukur plaques_grid.jpg)
  materiMap: {
    startPos: { x: 14, y: 72 },
    nodes: [
      { id: 1, label: "Mengenal\nWarisan Budaya", short: "Pos 1", x: 35, y: 40, dockX: 25.5, dockY: 48, plaque: "assets/images/map/pos1-plaque.png", target: "pos1", labelBox: { cx: 50, cy: 71 }, badgePos: { top: "4%", right: "5%" } },
      { id: 2, label: "Jenis-Jenis\nWarisan Budaya", short: "Pos 2", x: 61.5, y: 40, dockX: 52.5, dockY: 46, plaque: "assets/images/map/pos2-plaque.png", target: "pos2", labelBox: { cx: 52, cy: 65 }, badgePos: { top: "4%", right: "5%" } },
      { id: 3, label: "Contoh Warisan\nBudaya Indonesia", short: "Pos 3", x: 41, y: 67, dockX: 30.5, dockY: 66.5, plaque: "assets/images/map/pos3-plaque.png", target: "pos3", labelBox: { cx: 57, cy: 59 }, badgePos: { top: "7%", right: "5%" } },
      { id: 4, label: "Cara Melestarikan\nWarisan Budaya", short: "Pos 4", x: 67.5, y: 66.5, dockX: 56.5, dockY: 67, plaque: "assets/images/map/pos4-plaque.png", target: "pos4", labelBox: { cx: 49, cy: 58 }, badgePos: { top: "6%", right: "6%" } },
      { id: 5, label: "Tantangan\nKuis", short: "Pos 5", x: 90.5, y: 67.5, dockX: 79.5, dockY: 73, plaque: "assets/images/map/pos5-plaque.png", target: "transisi-kuis", labelBox: { cx: 50, cy: 72 }, badgePos: { top: "10%", right: "4%" } }
    ],
    // Titik jalur melengkung halus di atas jalur putih putus-putus
    segments: {
      "0-1": [[14, 72], [20, 66], [23.5, 59], [27, 53], [31, 47], [35, 40]],
      "1-2": [[35, 40], [40, 44], [44, 44], [47, 42], [50.5, 44.5], [55.5, 46.5], [61.5, 40]],
      "2-3": [[61.5, 40], [66, 48], [69, 54.5], [64.5, 59.5], [57, 60], [49, 63], [41, 67]],
      "3-4": [[41, 67], [47, 70.5], [52, 69.5], [55.5, 65.5], [59.5, 67.5], [67.5, 66.5]],
      "4-5": [[67.5, 66.5], [73.5, 72.5], [78.5, 73.5], [83, 72], [86.5, 69], [90.5, 67.5]]
    }
  },

  // Konfigurasi PETA KUIS (koordinat % pada rasio 16:9 sesuai image208.png)
  kuisMap: {
    startPos: { x: 15, y: 63 },
    nodes: [
      { id: 1, label: "Tantangan\nSoal 1", short: "Tantangan Soal 1", x: 35, y: 40, dockX: 25.5, dockY: 48, plaque: "assets/images/map/soal1-plaque.png", target: "quiz-1", labelBox: { cx: 50, cy: 73 }, badgePos: { top: "4%", right: "5%" } },
      { id: 2, label: "Tantangan\nSoal 2", short: "Tantangan Soal 2", x: 61.5, y: 40, dockX: 52.5, dockY: 46, plaque: "assets/images/map/soal2-plaque.png", target: "quiz-2", labelBox: { cx: 57, cy: 62 }, badgePos: { top: "4%", right: "5%" } },
      { id: 3, label: "Tantangan\nSoal 3", short: "Tantangan Soal 3", x: 41, y: 67, dockX: 30.5, dockY: 66.5, plaque: "assets/images/map/soal3-plaque.png", target: "quiz-3", labelBox: { cx: 57, cy: 60 }, badgePos: { top: "7%", right: "5%" } },
      { id: 4, label: "Tantangan\nSoal 4", short: "Tantangan Soal 4", x: 67.5, y: 66.5, dockX: 56.5, dockY: 67, plaque: "assets/images/map/soal4-plaque.png", target: "quiz-4", labelBox: { cx: 49, cy: 60 }, badgePos: { top: "6%", right: "6%" } },
      { id: 5, label: "Tantangan\nSoal 5", short: "Tantangan Soal 5", x: 90.5, y: 67.5, dockX: 79.5, dockY: 73, plaque: "assets/images/map/soal5-plaque.png", target: "quiz-5", labelBox: { cx: 50, cy: 70 }, badgePos: { top: "10%", right: "4%" } }
    ],
    segments: {
      "0-1": [[15, 63], [21, 60], [24.5, 56], [28, 50], [31.5, 45], [35, 40]],
      "1-2": [[35, 40], [40, 44], [44, 44], [47, 42], [50.5, 44.5], [55.5, 46.5], [61.5, 40]],
      "2-3": [[61.5, 40], [66, 48], [69, 54.5], [64.5, 59.5], [57, 60], [49, 63], [41, 67]],
      "3-4": [[41, 67], [47, 70.5], [52, 69.5], [55.5, 65.5], [59.5, 67.5], [67.5, 66.5]],
      "4-5": [[67.5, 66.5], [73.5, 72.5], [78.5, 73.5], [83, 72], [86.5, 69], [90.5, 67.5]]
    }
  }
};
