# Panduan Penggunaan, Publikasi HTTPS & Pembuatan APK Android
## Media Pembelajaran Digital Interaktif: Petualangan Warisan Budaya Indonesia

Halo Bapak/Ibu Guru! 🎉
Proyek ini sudah **100% siap** dijalankan offline di laptop, dipublikasikan online dengan **HTTPS gratis**, dan dikemas menjadi **aplikasi Android (APK)** tanpa perlu coding sama sekali.

---

### 1. Cara Menjalankan Offline di Laptop
1. Buka folder **`petualangan-warisan-budaya`**.
2. Klik dua kali file **`index.html`**.
3. Media akan langsung terbuka di Google Chrome / Edge / Firefox.
4. Tekan tombol **Layar Penuh (`⛶`)** di pojok kanan atas untuk tampilan proyektor kelas.

---

### 2. Cara Publikasi Online (Link HTTPS Gratis yang Bisa Dibagikan)
1. Buka situs gratis **Netlify Drop**: https://app.netlify.com/drop
2. Seret (*drag & drop*) seluruh folder **`petualangan-warisan-budaya`** ke kotak yang tersedia.
3. Dalam beberapa detik, Anda akan mendapatkan **link HTTPS permanen** (contoh: `https://petualangan-budaya.netlify.app`).
4. Link ini bisa langsung dibagikan ke dosen, teman, siswa, maupun orang tua melalui WhatsApp/QR Code dan dapat dibuka di Google Chrome laptop maupun HP.

> *Catatan: Agar file `manifest.json` dan `sw.js` (PWA) aktif penuh untuk APK, selalu gunakan link **HTTPS** dari Netlify Drop (atau hosting HTTPS lainnya).*

---

### 3. Cara Mengemas Menjadi Aplikasi Android (APK) via PWABuilder
Proyek ini sudah dilengkapi konfigurasi PWA lengkap:
- `manifest.json` (nama: **Petualangan Warisan Budaya Indonesia**)
- `sw.js` (*Service Worker* untuk dukungan offline)
- Ikon aplikasi resmi: `assets/icons/icon-192.png`, `icon-512.png`, dan `icon-maskable-512.png`

Langkah membuat APK tanpa coding:
1. Setelah mendapatkan link **HTTPS** dari langkah 2, buka https://www.pwabuilder.com
2. Tempelkan link HTTPS website Anda, lalu klik **Start**.
3. Tunggu hasil pemeriksaan PWA (status *Manifest*, *Service Worker*, dan *Icons* sudah disiapkan lengkap).
4. Klik **Package for stores** → pilih **Android** → klik **Generate Package** (atau **Download Package**).
5. Ekstrak file ZIP hasil unduhan — di dalamnya terdapat file **`.apk`** yang siap dipasang dan dibagikan ke HP Android!

---

### 4. Ringkasan Fitur Media Pembelajaran
- **Halaman Pembuka**: Background penuh, karakter anak SD laki-laki & perempuan berjalan bersama, kontrol suara **Guru: Ibu Devi Dwi Lestari** (*Putar / Berhenti / Ulang*), **Musik Instrumental Nusantara** (*ON/OFF & Volume*), **Efek Suara Kuis (SFX)**, serta formulir **Nama Lengkap & Kelas**.
- **Peta Petualangan Materi (5 Pos)**: Penguncian berurutan (`localStorage`), animasi ombak, kilauan air, ikan, perahu, awan, burung, kupu-kupu, daun bergoyang, dan lampu kuning menyala di Tantangan Kuis.
- **Peta Kuis (5 Halaman Soal Terpisah)**: Burung Garuda utuh tanpa terpotong, penguncian soal berurutan, efek suara & narator perempuan Bahasa Indonesia (*benar/salah*), konfeti, dan skor otomatis.
- **Kesimpulan, Refleksi Siswa, Piagam Penghargaan (bisa dicetak), & Penutup**.

Selamat mengajar! 🇮🇩
