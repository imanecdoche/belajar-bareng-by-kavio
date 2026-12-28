# Dokumen Serah Terima: Argon → Astra

> **Aturan utama dokumen ini:** Astra **wajib memperbarui dokumen ini setiap selesai mengubah aplikasi** (lihat bagian 12). Argon akan membacanya saat mengambil alih kembali, jadi dokumen ini harus selalu akurat.

Terakhir diperbarui oleh **Astra**, 2026-12-18, lihat bagian 13.

---

## 0. Peran dan komunikasi

| Nama | Siapa | Peran |
| --- | --- | --- |
| **Argon** | Agent Antigravity (Gemini/Claude) | Mengerjakan proyek sampai titik serah terima ini |
| **Astra** | ChatGPT Codex, model Astra 6.3 | Melanjutkan pengerjaan |
| **Fatih** (owner) | Pemilik Kavio Academy | Pengambil keputusan produk. Berbahasa Indonesia |

- Berkomunikasi dengan Fatih memakai **bahasa Indonesia**, singkat dan langsung.
- Argon dan Astra "berkomunikasi" lewat dokumen ini dan riwayat git. Tulis catatan untuk satu sama lain di bagian 12 dan 13.
- Fatih tidak selalu menyebut spesifikasi lengkap. Kalau ragu soal maksud, **tanyakan dulu** sebelum membangun.

---

## 1. Ringkasan produk

**Belajar Bareng by Kavio Academy** adalah SaaS ruang kelas virtual untuk belajar (awalnya bahasa Inggris privat, juga cocok untuk Matematika, Fisika, Kimia).

Latar belakang: Kavio Academy adalah brand les privat bahasa Inggris milik Fatih yang masih offline. Fatih membangun platform online sendiri karena share screen via video call boros kuota, buram saat sinyal turun, dan tidak dirancang untuk mengajar.

Keunggulan yang menjadi pesan jual (jangan dilanggar saat menambah fitur):
1. **Papan tulis vektor.** Server mengirim data vektor dan koordinat mentah, bukan video. Gambar selalu tajam, hemat kuota, HP tidak panas.
2. **Tanpa kamera.** Hanya suara.
3. **Tanpa akun dan tanpa install untuk siswa.** Sekali tap langsung masuk kelas.
4. **Interaktif.** Siswa mengisi soal (placeholder isian), polling, latihan singkat langsung di papan.
5. **Guru mengajar seperti memakai Figma.** Toolbar, panel properties, alignment, connector, dan sebagainya.

- Live: <https://bbkavio.vercel.app>
- Repo (private): `git@github.com:imanecdoche/belajar-bareng-by-kavio.git`, branch `main`
- Kontak admin: kaviocreativestudio@gmail.com

---

## 2. Arsitektur

```
Browser / PWA / APK Capacitor
        |  HTTPS (statis)                 WSS + REST /api/*
        v                                        v
 Vercel (frontend React)  ----------->  server/index.js  (Node, port 4080)
                                          |- WebSocket: ruang kelas, papan, chat, sinyal WebRTC
                                          |- REST: auth, admin, jadwal, push
                                          |- JSON file store di server/data/
                                        di-expose via Cloudflare Quick Tunnel (PC Fatih)
Guru dan siswa memakai WebRTC dua arah. Setiap pasangan memiliki satu koneksi langsung untuk suara. WebSocket meneruskan sinyal negosiasi. Siswa memulai koneksi ke guru, dan di antara dua siswa yang memulai adalah pemilik peerId lebih kecil secara leksikografis. Belum ada TURN atau SFU.
```

- **Frontend:** React 19, Vite 6, Tailwind CSS 4. Kode di `app/`. Tanpa router library: routing manual di `app/src/App.jsx` (`parseAppRoute`).
- **Backend:** Node.js ESM, paket `ws`, `web-push`, dan `discord.js`. `server/index.js` menangani HTTP/WebSocket lalu memulai `discordBot.js` bila `server/.env` memiliki `DISCORD_BOT_TOKEN`; data aplikasi tetap di `authStore.js` dan `scheduleStore.js`.
- **Penyimpanan:** file JSON di `server/data/` (di-ignore git): `db.json` (user), `schedules.json`, `secret.key`, `vapid.json`. **Belum ada database sungguhan.**
- **Android:** Capacitor, folder `app/android`, build APK lewat GitHub Actions `.github/workflows/android-apk.yml`.
- **PWA:** `app/public/sw.js` (cache `bbkavio-pwa-v3`), `manifest.webmanifest`. Service Worker juga menangani Web Push.

### Cara frontend menemukan server WebSocket
`app/src/lib/realtimeClient.js` membaca `app/public/ws-config.json` (`{ "wsUrl": "wss://...trycloudflare.com" }`). Di `localhost:<port>` memakai proxy Vite `/ws` dan `/api` ke port 4080. `resolveApiBaseUrl()` mengubah `wss://` jadi `https://` untuk REST. Saat memakai Vite melalui HTTP, termasuk IP LAN, API mengikuti proxy lokal. Di situs publik dan APK, konfigurasi diambil tanpa cache dengan batas waktu 5 detik. Alamat lama dari penyimpanan browser tidak dipakai. Bila konfigurasi gagal dibaca, hanya VITE_WS_URL bawaan build yang boleh menjadi cadangan.

---

## 3. Struktur repo

```
.github/workflows/android-apk.yml   CI build APK (Java 21, upload ke GitHub Releases)
app/
  public/        sw.js, manifest, ws-config.json, logo, qris-kavio.jpg, banks/*.png
  src/App.jsx    state global, routing, handler WebSocket
  src/components/  (lihat bagian 5)
  src/lib/       boardModel, boardGeometry, boardExport, grammarEngine, richTextEditor,
                 realtimeClient, voiceAudio, classRecorder, authClient, scheduleClient,
                 mobileOrientation, soundEffects
  android/       proyek Capacitor
server/
  index.js, authStore.js, scheduleStore.js
  autostart-realtime.ps1 / .vbs   auto-start server + tunnel saat PC login
  Dockerfile                       (port 7860, disiapkan untuk hosting alternatif, belum dipakai)
templates/       materi siap pakai .kavio.json (A1-01 Helper BE, A1-02 Wajib 1 Verb)
marketing/       aset iklan Threads
branding/        pedoman brand
docs/            dokumen ini
```

---

## 4. Routing (`parseAppRoute` di `App.jsx`)

| Path | Mode | Halaman |
| --- | --- | --- |
| `/` | home | `BrandLandingPage` |
| `/kelas` | portal | pilih peran (`LandingScreen`) |
| `/kelas/server`, `/bbserver` | server | login guru lalu wizard Buat Kelas |
| `/kelas/client`, `/bbclient` | client | form masuk siswa (`?room=KODE`) |
| `/jadwal` | schedules | `ScheduledClassesPage` (guru) |
| `/jadwal/:id` | schedule-detail | `ScheduleDetailPage` (publik) |
| `/endclassprom` | endclassprom | `EndClassPromPage` (umpan balik dan donasi) |
| `/unduh` | download | `DownloadPage` |
| `/admin` | admin | `AdminDashboard` |
| `/akun`, `/akun/langganan`, `/akun/pengaturan` | account, subscription, settings | `AccountPage` |

`PageTransition` menampilkan skeleton sesuai tujuan sekitar 440 ms lalu memudar 150 ms. Daftar, detail, dan admin menunggu data awal hingga 8 detik. Mendukung reduced motion.

`vercel.json` me-rewrite semua path ke `index.html`.

---

## 5. Fitur yang sudah ada

### Papan guru (`ServerWorkspace.jsx`, sekitar 2900 baris) dan renderer (`BoardStage.jsx`)
- Tool: pilih (V), teks (T), laser (L), pena (P), stabilo (H), hapus (E), bentuk (rect R, ellipse O, line Shift+L, arrow A, polygon, star). Tool "balok" sudah dihapus.
- Teks kaya (font, bobot, ukuran, preset H1-P, alignment kiri/tengah/kanan/justify), warna, panel properties ala Figma, layering, group/ungroup, connector line/arrow yang ikut bergerak.
- Multi-select, scaling multi-select/group, align dan distribute, **Shift+V / Shift+H / Shift+F** align ke tengah kanvas sebagai satu kesatuan (`alignSelectionToCanvas` di `boardGeometry.js`).
- Multi-halaman (slides), tema papan terang/gelap, grid, snap.
- Pagination guru desktop dan mobile. Tombol + dan Duplikat menyisipkan halaman setelah halaman aktif lalu membukanya. Salinan punya ID elemen, grup dan isian baru. Klik nomor untuk membuka Atur halaman, pilih judul untuk berpindah atau seret pegangan untuk mengurutkan (juga panah atas/bawah saat pegangan fokus). Urutan dikirim lewat board:sync saat dilepas, mempertahankan halaman aktif dan mendukung Undo/Redo. Nomor yang ditulis di dalam materi tetap berupa konten.
- **Teks** langsung siap diketik saat editor muncul. Dalam mode Pilih (V), klik ganda pada area kosong untuk membuat teks atau pada teks biasa maupun hasil Bedah Kalimat untuk mengeditnya. Klik di luar teks atau tekan Ctrl/Cmd+Enter untuk menyimpan. Apostrof di dalam kata seperti `I'm` dan `don't` tidak menambah tanda kutip penutup. Paragraf template dipertahankan satu baris per paragraf, termasuk baris kosong yang disengaja.
- **Bedah Kalimat** memakai tombol U saat menyunting atau Shift+U setelah memilih teks. Tombol U menutup editor dan langsung memperlihatkan hasilnya. `grammarEngine.js` mengenali pola pertanyaan, kontraksi, kepemilikan dan jam. Kontraksi subjek seperti `I'm` tetap utuh dengan label `Subject + Be`. Tanda baca tetap bersama kata. `SentenceRoles.jsx` dipakai bersama oleh papan dan kaca pembesar. Paletnya mengikuti peran kata di papan. `boardText.js` menggambar label untuk ekspor PNG/PDF dan rekaman dengan memperhitungkan lebar teks dan label.
- **Magnifier**: tahan Z, scroll untuk zoom level, efek lensa, tersinkron ke siswa.
- Audio mono memakai peredam gema, peredam bising, dan pengaturan gain otomatis. Target bitrate pengirim 64 kbps. `VoiceAudioManager` menyiapkan jalur `sendrecv` sejak masuk, memasang mic dengan `replaceTrack` saat tersedia dan memutar audio masuk meski izin mic ditolak. Saat jawaban hilang, pengirim mengulang tawaran yang sama. Koneksi yang sudah dinegosiasikan dapat dipulihkan dengan restart ICE. Perubahan peerId membersihkan koneksi lama dan mempertahankan status mic.
- Saat guru menggeser atau mengubah objek, live board memakai `board:patch` berisi delta objek aktif, bukan snapshot semua slide. Siswa menerapkan patch per frame browser; `board:sync` tetap dipakai untuk perubahan struktural dan pemulihan snapshot. Klien realtime memakai generation guard, timeout yang tetap retry, dan exponential backoff ringan agar socket lama tidak memicu reconnect ganda.
- Laser merah halus dengan buntut pendek yang cepat memudar. Pointer siswa ("tunjuk") dibroadcast realtime ke semua siswa dan guru, dengan warna berbeda per siswa dalam satu room.
- Tampilan siswa memiliki pil kecil jumlah peserta di kiri atas. Toast mini kiri bawah memberi tahu peserta lain yang masuk/keluar dan nama guru saat sedang berbicara.
- Pil peserta dapat ditap untuk membuka popup daftar peserta realtime, termasuk peran dan status mic aktif/mati.
- **Placeholder isian** (`bb-blank`), benar/salah dengan penjelasan, kunci per siswa. **Quick Poll** (Pro).
- Chat panel dengan toast pill berisi pengirim dan cuplikan pesan baru untuk guru maupun siswa. Rekam kelas (papan + suara, `classRecorder.js`, Pro). Export PNG/PDF (PDF Pro). Simpan/muat materi `.kavio.json` (Pro).
- Saat kelas berlangsung, Import Template (Pro) menggantikan Ujian di toolbar guru desktop dan tersedia di menu mobile. Impor mengganti seluruh halaman, tema dan grid mulai dari halaman pertama. ID baru memisahkan jawaban tiap impor. Undo memulihkan materi lama.
- Mobile guru: landscape, pinch-zoom/pan, bounding box dengan hotspot besar, zen mode (double tap luar papan menyembunyikan UI dan beralih ke laser), menu hamburger scrollable dengan tombol Akhiri Kelas yang menempel di bawah.
- Pengaturan kelas: PIN 6 digit, persetujuan masuk, maks peserta, tutup chat, tutup mic semua, izinkan simpan papan, kunci kelas.

### Siswa (`ClientWorkspace.jsx`)
Lihat papan real-time, pinch-to-zoom dan pan, tombol tunjuk, angkat tangan, mic, chat, simpan PNG/PDF (bila diizinkan guru), isi placeholder, jawab poll.

### Kelas dan pengajar
- **Wizard Buat Kelas** di `LandingScreen.jsx`: 3 subpage (Nama pengajar + kode kelas 3 karakter acak dengan tombol refresh dan copy; Pengaturan room; Nama kelas opsional + import template `.kavio` + pilihan Mulai Sekarang / Jadwalkan Kelas). Transisi geser-fade, tinggi tetap supaya tidak layout shift. Semua field rata kiri.
- Jika Nama Kelas diisi dan tidak ada template, halaman 1 papan berisi teks nama kelas di tengah (`handleStartServer` di `App.jsx`).
- **Handoff guru dan pemulihan koneksi:** guru boleh keluar tanpa menutup kelas, guru lain bisa masuk dengan kode yang sama, dan koneksi guru yang terputus tidak langsung menandai kelas berakhir. Ruang tetap live dan dapat dipulihkan dengan kode yang sama; ruang kosong tetap dibersihkan oleh timer. Kode yang sedang dipakai guru lain ditolak (`ROOM_IN_USE`).

### Akun dan paket (`server/authStore.js`)

- Avatar kanan atas memakai `AccountMenu` di beranda, halaman publik, halaman akun, dan ruang kelas. Akun Pro memakai cincin gradasi biru serta badge Pro di menu. Tamu melihat aksi Masuk Akun. Aksi keluar berada di menu dengan konfirmasi. Tautan akun di ruang aktif terbuka di tab baru, sedangkan konfirmasi keluar melepas sambungan pengguna dari sesi.
- Profil menampilkan nama, email, paket dan masa aktif. Perubahan nama disimpan lewat POST `/api/auth/profile` ke akun dari sesi yang valid. Email, peran dan paket tidak bisa diubah dari endpoint ini. Nama yang sudah disimpan tetap dipakai setelah masuk dengan Google. Halaman Kelola Langganan terhubung ke admin sesuai alur aktivasi yang ada.

- Pengguna non-admin yang membuka `/admin` melihat Beaver dengan gembok, judul **Khusus Admin** dan satu tombol **Ke Portal Kelas**. Tamu tetap melihat formulir masuk.
- Login guru memakai akun `@kavio.id` (email + password, hash scrypt, token HMAC 30 hari). Login Google ada tapi bukan jalur utama. Login dan pemeriksaan sesi punya batas waktu permintaan 10 detik dan satu percobaan ulang setelah 1,2 detik untuk gangguan koneksi, HTTP 408/5xx atau respons rusak. Sesi lokal dipertahankan saat jaringan terganggu, dihapus saat pemeriksaan sesi mendapat 401/403.
- Plan `free` dan `pro`, bisa kedaluwarsa. Dashboard admin untuk membuat/mengubah pengguna dan paket.
- **Free:** maks 5 peserta, tanpa PIN, tanpa persetujuan, tanpa rekam, PDF, simpan/muat materi, dan poll. **Pro:** semua fitur. Penegakan ada di server (`index.js`, `room.hostPlan`) dan UI (`RoomSettingsForm.jsx`, `ProUpgradeModal.jsx`).

### Kelas Terjadwal (baru)

- Tombol **Tutup Kelas** di detail jadwal tersedia bagi akun pemilik. Konfirmasi menyimpan status `closed` melalui PATCH jadwal. Jika sesi aktif, server menyimpan statistik dan mengembalikan peserta ke detail jadwal. Status tertutup tetap terlihat publik melalui polling sebagai tombol **KELAS DITUTUP** yang nonaktif. Simpan Link, Ingatkan Saya, Tertarik, Lihat Partisipan, dan kolom komentar disembunyikan. Server menolak penggunaan ulang kode, pendaftaran minat, pengingat, komentar, dan perubahan status dari `closed`. Alur **Akhiri Kelas untuk Semua** di papan tetap menutup sesi sementara.

- `BeaverState.jsx` dan `beaverState.css` dipakai untuk jadwal kosong, hasil filter kosong, detail jadwal hilang, kegagalan pemuatan jadwal dan dasbor admin, serta komentar kosong. Maskot Beaver dibuat dengan CSS dan berhenti bergerak saat preferensi reduced motion aktif. Tombol menyesuaikan keadaan, seperti coba lagi, lihat jadwal, atau reset filter. Dialog notifikasi jadwal menunggu pemuatan yang berhasil. Kode respons tetap dipakai secara internal untuk membedakan detail yang hilang dari gangguan pemuatan. Aksi formulir yang gagal memakai pesan singkat sesuai tindakan.
- Guru menjadwalkan kelas dari wizard (tanggal tidak boleh lampau, jam AM/PM). Halaman `/jadwal` berisi daftar, Mulai Sekarang, Copy Link, hapus. Pencarian lokal untuk kelas, kode, pengajar, materi. Filter semua waktu, hari ini, mendatang dan lewat. Urutan default mendatang terdekat lalu yang lewat terbaru, alternatif berdasarkan waktu pembuatan terbaru. Di HP tiap kartu menampilkan empat tombol ikon sama lebar (peminat, detail, salin tautan, hapus) dan Mulai Sekarang selebar baris kedua.
- Halaman publik `/jadwal/:id`: pill biru Lihat Jadwal Lainnya dengan kilau tiap 5 detik (mati saat reduced motion) menuju `/jadwal` (perlu login guru), header dan detail menyatu dengan latar putih selebar layar, logo dan tombol Home diperbesar, teks by Kavio Academy, kode kelas tebal sans-serif tanpa kotak di bawah label kecil, kapasitas, satu tombol **MASUK KELAS** (di desktop setelah info kelas, di HP tetap di bawah layar bersama hitung mundur). Saat guru membuat room, server otomatis menandai jadwal `live`; tombol **Akhiri Kelas untuk Semua** menutup sesi sementara tanpa mengubah status jadwal, sehingga CTA tetap **MASUK KELAS** dan guru dapat masuk lagi dengan kode yang sama. API tanpa cache dan polling 3 detik membuat perubahan status segera terlihat tanpa menunggu countdown. Countdown `DD:HH:MM:SS` font sans-serif, tombol **Tertarik**, Simpan Link, **Ingatkan Saya**, komentar publik anonim. Empat tombol aksi di kartu detail sama lebar, satu baris penuh di desktop dan dua kolom di HP.
- **Tertarik:** pilihan akun sementara (nama, no HP, PIN 4 digit, izin push) atau tanpa akun (nama, komentar). Field opsional "Dari mana kamu tahu soal kelas ini?". Cegah duplikat berdasarkan IP (`cf-connecting-ip`/`x-forwarded-for`) dan no HP. Setelah sukses muncul dialog "Yeay!! Sampai ketemu di kelas!" dengan tombol Selesai dan Cari Tau.
- Setelah Tertarik berhasil disimpan pertama kali, dialog sukses menawarkan Gabung Saluran dan Gabung Komunitas WhatsApp. Tautan di `app/src/lib/whatsappLinks.js` juga dipakai halaman akhir kelas.
- **Hak akses:** tombol Tertarik, Edit Jadwal, dan daftar detail partisipan hanya sesuai peran. Pemilik jadwal (atau admin) melihat nama, no HP, jenis akun, sumber tahu. Publik hanya melihat "Peserta #n". Pemilik bisa edit nama kelas, pengajar, materi, kapasitas, jadwal (riwayat perubahan tampil), **tidak bisa** ubah kode kelas. Komentar bisa dihapus pemilik.
- Setelah kelas berakhir, pemilik melihat Analitik Kelas di detail: total peserta, puncak kehadiran, durasi, rating rata-rata, jumlah rating, dan feedback. Rating/feedback dari alur akhir kelas disimpan berdasarkan kode room.
- Kelas yang dibuka langsung (bukan dari jadwal) juga membuat rekaman sesi internal tersembunyi dari daftar jadwal publik. Rekaman ini menyimpan ID detail, status live/ended, statistik peserta, durasi, dan feedback; setelah guru menutup kelas, aplikasi membuka detail sesi tersebut agar analitik langsung dapat dilihat tanpa menampilkan kelas spontan di daftar jadwal.
- Tombol MASUK KELAS yang aktif berkilau di tepi saat hover atau fokus keyboard. Klik memberi umpan balik selama 480 ms (120 ms saat reduced motion) sebelum menuju formulir siswa dengan kode yang sama. Timer dibatalkan bila halaman ditinggalkan.
- Komentar publik selebar layar dengan avatar inisial, garis utas, suka dan jumlah balasan. POST /api/schedules/:id/comments/:commentId/like menetapkan status suka untuk satu pengenal acak per profil browser dari header X-Comment-Viewer. Hash per jadwal disimpan di commentLikes di luar objek jadwal, dihapus bersama komentar. Identitas anonim tidak menjamin satu suara per orang. Menghapus data situs atau memakai profil lain memberi identitas baru.
- **Balas** tersedia untuk semua selama komentar aktif. POST /api/schedules/:id/comments menerima parentId opsional yang harus ada pada jadwal yang sama. Komentar lama tetap tampil. Tanggal dan jam lokal dari createdAt. Garis penghubung sampai tiga tingkat, setelah itu ada kutipan yang menuju komentar asal. Balasan tetap terlihat bila induk dihapus atau keluar dari batas 200 komentar. Detail dimuat ulang tiap 3 detik termasuk saat live/berakhir.
- Tombol Buat Jadwal di header `/jadwal` berupa ikon tambah 36 px. Label terbuka ke kiri saat hover atau fokus keyboard.
- `/jadwal` menampilkan semua kelas dari endpoint publik. Pengunjung tanpa akun melihat jadwal dan detail, sementara tombol administrasi hanya dirender untuk pengajar/admin. Endpoint publik tidak menyertakan nomor telepon, daftar peminat, komentar, atau push subscription. Tawaran notifikasi tetap dapat muncul untuk pengunjung.
- `/jadwal` menawarkan notifikasi setelah skeleton kepada pengunjung termasuk yang belum login bila browser mendukung dan izin tidak diblokir. Nanti saja menunda selama sesi tab. Persetujuan memicu permintaan izin bila perlu lalu POST `/api/push/new-schedules`. Langganan disimpan terpisah di scheduleAlerts, satu per endpoint. Pembuatan jadwal baru dari semua pengajar memicu Web Push ke pelanggan menuju `/jadwal/:id`. Edit tidak memicu notifikasi ini.
- **Ingatkan Saya** menggantikan unduhan kalender. Tombol meminta izin Web Push bila belum diputuskan. POST /api/schedules/:id/reminders menyimpan langganan terpisah dari daftar Tertarik. VAPID, pemeriksaan tiap 30 detik, satu jam sebelum kelas atau pada pemeriksaan berikutnya jika mendaftar lebih dekat ke waktu mulai. Dedup berdasarkan endpoint per jadwal. Di localhost service worker memakai mode pushOnly tanpa cache. Pengiriman belum punya mekanisme coba ulang.

### Setelah kelas: `/endclassprom`
- Lima langkah dan skeleton memakai latar putih tanpa kartu. Konten bergulir terpisah dari tombol navigasi bawah dengan ruang aman layar. Dialog QRIS tetap terpisah. Judul muncul per kata setelah skeleton. Klik memberi efek tekan dan panah bergerak selama 260 ms, isi bergeser dan memudar saat berganti langkah. Reduced motion menonaktifkan gerakan. Nanti Saja berada di atas aksi utama agar posisi aksi utama tetap.
- Alur 5 langkah: rating bintang dan umpan balik, ajakan mendukung (nada halus, bukan meminta-minta), opsi QRIS (dialog gambar + download) atau transfer bank (akordion: SeaBank, Bank Jago, Blu by BCA Digital; a.n. Fatih Farhat Asshidiq; tombol copy), lalu ajakan komunitas dan Terima Kasih ke landing. Nanti Saja langsung menuju komunitas. Gabung Saluran dan Gabung Komunitas membuka WhatsApp di tab baru; Gabung Server membuka undangan Discord resmi Kavio Learning Community di tab baru.
- Dialog penutupan kelas menjelaskan bahwa **Akhiri Kelas untuk Semua** hanya menutup sesi sementara. Checkbox promosi tetap tersedia untuk admin; bila dicentang, peserta diarahkan ke `/endclassprom` dan feedback dibuka tanpa mengubah jadwal dari `live`. Tanpa centang, peserta hanya mendapat dialog sesi ditutup sementara. CTA tetap **MASUK KELAS**.

### Lain-lain
Landing page marketing (`BrandLandingPage.jsx`) dengan tombol Lihat Jadwal Kelas Gratis di bawah Buka/Masuk Kelas menuju `/jadwal` (daftar publik; alat administrasi khusus pengajar/admin), halaman unduh (Windows dan Android ditandai "Segera Datang"), PWA fullscreen, blokir shortcut browser dan seleksi teks di semua mode.

Kartu aplikasi di `/unduh` memakai SVG Windows 10 dan Android dari Simple Icons dengan gradasi dan bayangan lokal.

Beranda (`BrandLandingPage.jsx`, `brandLanding.css`) menempatkan CTA dan pratinjau kelas di hero. Judul hero dan tujuh judul bagian muncul per kata dengan jeda 75 ms. Judul bagian dan kartu di bawahnya muncul sekali saat masuk layar lewat IntersectionObserver. Konten tetap di DOM agar tata letak, tautan jangkar, dan fokus keyboard tetap bekerja. Preferensi reduced motion menonaktifkan reveal dan animasi demo.

Pratinjau beranda (`LessonPreview.jsx`, `lessonPreview.css`) memasangkan monitor guru dan HP siswa mendatar. Tujuh pasang tangkapan layar di `app/public/class-preview/` berasal dari ServerWorkspace (1440×900) dan ClientWorkspace (896×414) dengan data contoh Simple Present. Panah mengganti pasangan gambar, klik perangkat membuka dialog, klik gambar untuk ukuran asli. Gambar memakai lazy loading. Modul animasi `TeacherScreen.jsx` baru dimuat saat monitor terlihat jika animasi diizinkan. Gambar statis menjadi tampilan awal. Jika UI kelas berubah, ambil ulang PNG dan sesuaikan koordinat animasi.

---

## 6. Menjalankan secara lokal

```powershell
# Terminal 1: backend
cd server; npm install; node --env-file=.env index.js          # port 4080; bot Discord ikut aktif bila token tersedia
# Terminal 2: frontend
cd app; npm install; npm run dev -- --host     # port 5174 (proxy /ws dan /api ke 4080)
# Build produksi + sinkron Android
cd app; npm run build; npx cap sync android
```

Windows PowerShell 5.1: **jangan pakai `&&` atau `||`**, gunakan `;`.

Akun admin awal dibuat otomatis oleh `authStore.js` bila belum ada admin. Email dan password bisa diatur lewat env `ADMIN_EMAIL` dan `ADMIN_PASSWORD`. **Ganti dari nilai bawaan kode** dan jangan menulis password di repo atau dokumen ini. Tanyakan kredensial ke Fatih bila perlu.

---

## 7. Deploy dan operasional

- **Frontend:** push ke `main` memicu auto-deploy Vercel (`bbkavio.vercel.app`). Biasanya 1 menit. Setelah deploy, pengguna lama mungkin perlu hard refresh karena Service Worker.
- **APK:** push ke `main` memicu workflow Android. Hasil di GitHub Releases.
- **Backend:** berjalan di **PC Fatih**, bukan di cloud. Skrip `server/autostart-realtime.ps1` (dipicu Windows Scheduled Task `BelajarBareng-Realtime-AutoStart` saat logon) menjaga `node index.js` dan Cloudflare Quick Tunnel tetap hidup, lalu **otomatis menulis URL tunnel baru ke `app/public/ws-config.json` dan git push**. `cloudflared.exe` ada di `server/bin/` (di-ignore git).
- **Launcher Windows:** `desktop/BelajarBarengLauncher` adalah GUI native WinForms single-file. Tombol **Mulai Layanan** menyalakan backend WebSocket port 4080 dan Vite frontend port 5174 tanpa jendela terminal; status health dan tombol buka beranda tersedia di satu layar. Root proyek dicari dari lokasi EXE atau variabel `BELAJAR_BARENG_ROOT`; bila EXE dipindah, launcher meminta pemilihan folder root yang berisi `app` dan `server`. Centang **Mulai otomatis saat Windows login** sekali untuk mendaftarkannya pada startup pengguna saat ini. Proses Node tidak lagi memakai pipe output yang tidak dibaca, sehingga launcher tidak macet diam-diam. Hasil publish lokal berada di `desktop/BelajarBarengLauncher/publish/BelajarBarengLauncher.exe` (folder publish di-ignore git). Watchdog realtime lama tetap menjadi pengaman tunnel/backend.
- **Discord:** `server/discordBot.js` menjalankan Kavio Assistant dari `DISCORD_BOT_TOKEN` (server-only). Selain perintah slash admin, tombol reaction-role di `#pilih-notifikasi` mengaktifkan atau mematikan role topik untuk anggota. Endpoint owner-only `/api/schedules/:id/discord-announcement` mengirim embed jadwal langsung ke `#pengumuman-kelas-gratis`; tombol Discord di `ScheduleDetailPage` hanya tampil untuk pembuat jadwal/admin. Perintah slash admin mencakup ringkasan server, pengumuman, daftar anggota, buat/hapus channel, kategori, role, permission channel, nickname bot, kick, ban, dan timeout; semua perintah admin mensyaratkan Administrator Discord. `server/setupDiscordCommunity.js <GUILD_ID>` membuat layout komunitas belajar, role ping topik, dan embed pilihan notifikasi; item yang sudah ada dilewati. `DISCORD_GUILD_ID` opsional untuk registrasi perintah instan pada satu guild; tanpa itu perintah didaftarkan global dan propagasinya dapat tertunda. Jangan pernah menulis token di repo, log, atau frontend.
- Setiap mengubah file `server/*.js` harus **restart proses di port 4080**. Cara termudah: hentikan proses node yang listen di 4080, watchdog menyalakan ulang dalam sekitar 15 detik.
- Pemantau memeriksa /health lokal dan publik kira-kira setiap menit. URL baru diumumkan setelah respons publik sehat. Jika push gagal, pemantau mencoba lagi pada pemeriksaan sehat berikutnya. Bila lokal sehat dan publik gagal, cek diulang setiap putaran. Dua pesan beruntun "Unauthorized: Tunnel not found" tanpa registrasi sukses memicu pembuatan ulang tunnel jika Vercel dapat dijangkau. Untuk gangguan lain, tunggu 10 kegagalan dan ruang kosong. Proses cloudflared bisa tetap hidup walau alamat sudah hilang. Periksa autostart.log, cloudflared.log, ws-config.json publik dan /health.
- Log: `server/logs/` (di-ignore git).

---

## 8. Keputusan produk yang sudah diambil Fatih

- Repo **private**. Pembayaran langganan **manual** dulu (transfer, lalu admin ubah paket di dashboard). Harga promo Pro **Rp 50.000/bulan** sampai 31 Januari 2027 (lihat landing page).
- VPS (Spaceship) **dibatalkan**: kartu debit Fatih ditolak. Render dan HuggingFace juga dicoba dan tidak jadi. Domain `pataklogistics.com` (Hostinger) ada tetapi **tidak dipakai** untuk produk ini. Alternatif yang dibahas: domain `.my.id` murah, atau named Cloudflare Tunnel.
- Launcher Windows native sudah dibangun sebagai WinForms single-file di `desktop/BelajarBarengLauncher`; installer berpenanda aplikasi dan versi desktop penuh masih belum dibuat. Versi guru-mobile sudah ada sebagian.
- Semua peserta harus bisa saling mendengar. Guru mengirim dan menerima suara setiap siswa. Siswa saling terhubung langsung tanpa melewati guru. Mematikan mic hanya mematikan suara keluar dari perangkat itu. HP yang masuk sebagai siswa bisa menjadi mic dengan mengaktifkan mic HP dan mematikan mic laptop.

---

## 9. Prinsip UI yang wajib dipatuhi (selera Fatih)

- **UI custom, bersih, sangat minimal.** Jangan memakai elemen bawaan browser yang mencolok. Jangan menambah badge, pill, kartu, atau komponen **yang tidak diminta**.
- Field, input, dan label **rata kiri**. Aksi sekunder berupa **tombol ikon saja** bila diminta.
- Floating bar **selalu di atas dan tidak pernah offset**, ukuran tidak ikut zoom papan.
- Hindari layout shifting: pakai posisi/tinggi tetap pada wizard dan dialog.
- Warna brand: Primary `#0052FF`, Navy `#121824`, Cyan `#00D2FF`, latar `#F4F7FA`. Font **Plus Jakarta Sans**. Kode room di daftar dan detail jadwal memakai sans-serif tebal tanpa kotak. Mono (`JetBrains Mono`) untuk kode kelas di halaman lain. **Countdown jangan monospace**.
- Semua popup, menu, panel kontekstual menutup saat klik di luar (click-on-blur).
- Semua teks UI berbahasa Indonesia.
- Seleksi teks bawaan browser dan shortcut browser dimatikan. Jangan mengaktifkannya kembali.

---

## 10. Jebakan teknis yang sudah pernah terjadi

1. **Temporal Dead Zone di `ServerWorkspace.jsx`:** jangan memakai variabel `const` (mis. `currentSlide`, `boardTheme`) sebelum deklarasinya. Ini pernah membuat layar putih total saat masuk kelas. Build lolos, bug baru muncul saat runtime. Selalu uji alur Buka Kelas dan Masuk Kelas sungguhan setelah mengubah workspace.
2. `web-push` di ESM: pakai `import * as webpush from 'web-push'`, bukan default import.
3. Cloudflare Quick Tunnel mengganti URL setiap restart dan kadang DNS-nya lambat dikenali (beberapa menit). Tunnel tidak punya jaminan uptime.
4. Service Worker bisa menyajikan HTML lama. Naikkan `CACHE_NAME` di `sw.js` saat ada perubahan besar. Jangan men-cache `/api` dan `/ws`.
5. Beberapa API browser berbeda di iOS Safari (Web Push hanya jalan bila PWA terpasang). Tombol kalender di detail sudah diganti pengingat Web Push.
6. Ukuran file besar: `ServerWorkspace.jsx` (~2900 baris), `BoardStage.jsx`, `index.js` server (~1300 baris). Edit dengan hati-hati, pecah bila memungkinkan.
7. Status WebRTC `connected` pernah menyembunyikan audio satu arah. Saat izin mic siswa terlambat, tawaran `recvonly` membuat guru menjawab `sendonly`. Uji suara masuk di setiap penerima dengan membuka `/tests/voiceMesh.html` pada Vite localhost dan menekan tombol uji. Halaman ini memakai tiga nada buatan dan sinyal lokal, tanpa mic fisik atau kelas sungguhan.
8. Di `BoardStage.jsx`, tangkap pointer pada kanvas logis atau objek yang menerima klik ganda. Penangkapan pada pembungkus luar pernah membuat `dblclick` jatuh ke pembungkus. Untuk uji regresi, pakai klik ganda mouse di browser (misalnya `page.mouse.dblclick`), lalu ketik, simpan, buka kembali dan pastikan jumlah objek tetap. Mengirim `dispatchEvent` langsung ke teks melewatkan proses penentuan sasaran klik.

---

## 11. Utang teknis dan hal yang belum dikerjakan

Urutan prioritas usulan Argon:

1. Alur `showPromo` telah diuji dengan dua sesi Chrome terpisah di server uji lokal. Belum diuji pada dua perangkat fisik atau melalui tunnel publik.
2. **Auto-isi nama / 1-tap join** untuk siswa yang sudah menekan Tertarik (diusulkan, belum dibuat). Siswa akun sementara yang ganti perangkat bisa dimasukkan lewat No. HP + PIN (belum ada endpoint verifikasi PIN).
3. Label "Pengajar" pada komentar publik yang dibalas guru. Tombol tutup komentar (`commentsDisabled`) sudah ada di server tetapi **belum ada tombolnya di UI**.
4. Push notification belum diuji di perangkat nyata.
5. Hosting backend permanen (domain sendiri + named tunnel atau VPS) supaya tidak bergantung PC Fatih menyala.
6. Penyimpanan ke database sungguhan bila pengguna bertambah.
7. Audio masih memakai STUN saja. Uji HP dan laptop lintas Wi-Fi/operator seluler, sediakan TURN untuk jaringan yang menghalangi koneksi langsung. Jumlah koneksi tumbuh kuadratis terhadap jumlah peserta. Pertimbangkan SFU untuk kelas besar. Installer berpenanda dan rilis APK publik masih belum dibuat.
8. Keamanan: tidak ada rate limiting. Komentar publik, Tertarik, dan login perlu dibatasi. Validasi input masih dasar.
9. Pembayaran otomatis (saat ini manual).
10. Uji regresi WebRTC tersedia di `app/tests/voiceMesh.html` dan `app/tests/voiceMesh.js`. Jalankan `node --test app/tests/grammarRoles.test.js` dari root untuk uji Bedah Kalimat. Uji ini belum berjalan otomatis di CI.
11. Bedah Kalimat memakai aturan lokal. Peran kata masih bisa keliru untuk kalimat kompleks dan bentuk ambigu, misalnya `'s` yang bisa berarti `is`, `has` atau kepemilikan. Perubahan ini tidak mengubah penilaian otomatis isian.

---

## 12. Protokol untuk Astra: wajib memperbarui dokumen ini

**Setiap selesai mengubah aplikasi (fitur, perbaikan, konfigurasi, deploy), Astra harus:**

1. Menambahkan satu baris di **Log Perubahan** (bagian 13): tanggal, commit, ringkasan, file utama, dan hal yang perlu diwaspadai.
2. Memperbarui bagian yang berubah (fitur di bagian 5, route di bagian 4, utang teknis di bagian 11, keputusan di bagian 8).
3. Mencatat apa yang **diuji** dan apa yang **belum diuji**. Jujur, jangan menulis "sudah berfungsi" tanpa bukti.
4. Menyertakan perubahan dokumen di commit yang sama dengan perubahan kode.
5. Jangan pernah menulis password, token, atau kunci rahasia di dokumen ini atau di repo.

Kebiasaan kerja yang diharapkan:
- Setelah edit frontend: `cd app; npm run build` harus lolos, lalu `npx cap sync android`.
- Setelah edit backend: `node --check server/<file>.js` dan restart proses di port 4080, lalu uji endpoint.
- Commit pesan format conventional (`feat(...)`, `fix(...)`), lalu `git push origin main`. Pastikan benar-benar ter-push (lihat `main -> main` di output).
- Kalau Fatih bilang "tanya dulu / minta pendapat", **jangan eksekusi**, jawab dengan pendapat.

---

## 13. Log perubahan

Format: `tanggal | commit | oleh | ringkasan | catatan`

| Tanggal | Commit | Oleh | Ringkasan | Catatan |
| --- | --- | --- | --- | --- |
| 2026-12-28 | `feat(download): use filled platform logos` | Astra | Logo Windows 10 dan Android pada kartu unduh. | Build dan cap sync Android lolos. Belum diuji visual di perangkat. |
| 2026-12-28 | `feat(landing): reveal headings word by word` | Astra | Animasi per kata pada judul beranda. | Build dan cap sync Android lolos. Chrome lokal 320 dan 1440 px memeriksa jeda, 390 px memeriksa reduced motion. Belum diuji di HP fisik. |
| 2026-12-19 | `feat(account): add profile and global account menu` | Astra | Avatar, opsi akun, konfirmasi keluar, profil dan langganan, edit nama tersimpan. | Chrome lokal dan server uji dengan akun buatan menguji menu di halaman publik dan kelas, Buka/Masuk Kelas, izin API, simpan nama dan reload, paket dan masa aktif, serta batal/konfirmasi keluar. Build, pemeriksaan sintaks backend dan sinkronisasi Android lolos. Belum diuji di HP fisik. |
| 2026-12-19 | `feat(admin): show Beaver on restricted access page` | Astra | Tampilan akses non-admin memakai Beaver dengan gembok dan tautan ke portal. | Chrome 390 dan 1440 px menguji tampilan non-admin dan navigasi. Form login tamu, build, dan sinkronisasi Android lolos. Belum diuji di HP fisik. |
| 2026-12-19 | `feat(schedule): let owners close scheduled classes` | Astra | Penutupan permanen dari detail, status publik `closed`, dan pemblokiran masuk kembali. | Chrome 390 dan 1440 px dengan server/data uji. Izin pemilik, penolakan admin nonpemilik dan tamu, batal, polling publik, keluar ruang aktif, blokir pembuatan/masuk kembali, komentar, minat, dan status setelah reload diuji. Build, sinkronisasi Android dan pemeriksaan sintaks backend lolos. Belum diuji di HP fisik atau menutup jadwal sungguhan. |
| 2026-12-19 | `feat(ui): add Beaver empty and loading failure states` | Astra | Empty state dan gagal muat untuk jadwal, detail jadwal dan admin. Form menampilkan pesan tindakan yang ramah. | Chrome lokal dengan simulasi koneksi gagal, respons tidak valid, HTTP 404/500/503, retry, reset filter, dan reduced motion. Build web dan sinkronisasi Android lolos. Belum diuji di HP fisik. |
| 2026-12-19 | `feat(landing): redesign hero and reveal content on scroll` | Astra | Hero beranda, reveal judul dan kartu, interaksi tombol, dan lazy load animasi pratinjau. | Build dan sinkronisasi Android lolos. Chrome 320, 390, 768, 1024 dan 1440 px lolos uji scroll, tautan fitur, dialog pratinjau, navigasi jadwal dan overflow. Preferensi reduced motion diuji di 320 px. Belum diuji di HP fisik. |
| 2026-12-19 | `fix(board): restore double-click text creation and editing` | Astra | `BoardStage.jsx` mempertahankan sasaran klik ganda di kanvas dan objek teks. Pemeriksaan posisi bentuk dan coretan mencegah teks baru saat klik ganda mengenai gambar vektor. | Masalah direproduksi di Chrome. Uji mouse Playwright dengan papan contoh di Chrome dan Edge lolos untuk buat, ketik, simpan, edit ulang, Bedah Kalimat, klik tunggal, seret, bentuk dan mode siswa. Simulasi sentuh Chrome, build web dan sinkronisasi Android lolos. Belum diuji di HP fisik, Firefox atau kelas live. |
| 2026-12-19 | `fix(board): improve text editing and sentence breakdowns` | Astra | `BoardStage`, `richTextEditor`, `grammarEngine`, `SentenceRoles`, `MagnifierLens`, `boardText`, `boardExport` dan `classRecorder`. Perbaikan fokus editor, apostrof, paragraf, tombol U, peran kata dalam pertanyaan/kontraksi serta tampilan label di papan, lensa, rekaman dan ekspor. | Empat kelompok uji Node, pemeriksaan sintaks JS, build dan sinkronisasi Android lolos. Chrome lokal dengan data contoh menguji pengetikan, paragraf, tombol U, Shift+U, tampilan guru/siswa, lensa, kanvas ekspor dan satu frame rekaman di kedua tema. Belum uji kelas live lintas perangkat, HP fisik, berkas PDF/PNG hasil unduhan atau pemutaran video akhir. |
| 2026-12-18 | `fix(audio): keep every classroom voice connection bidirectional` | Astra | `App.jsx` dan `voiceAudio.js` membuat satu sambungan dua arah per pasangan guru dan siswa maupun antarsiswa. Izin mic terlambat, pemutaran diblokir dan koneksi ulang ditangani. Uji regresi di `app/tests/voiceMesh.*`. | Chrome lokal dengan nada buatan lolos 6/6 arah termasuk setelah guru masuk ulang dan satu jawaban hilang. Uji terpisah di ruang lokal port 4080 lolos 12/12 arah dengan 1 guru dan 3 siswa, juga penerimaan saat mic guru ditolak. Simulasi blokir autoplay, `node --check`, build dan sinkronisasi Android lolos. Sinkronisasi perlu diulang dengan akses profil Windows. Belum uji perangkat fisik, jaringan seluler atau tunnel publik. Backend tidak diubah atau dimulai ulang. |
| 2026-12-18 | `pending` | Astra | Mengembalikan checkbox promosi admin pada dialog penutupan sementara. Pilihan promosi diteruskan lewat `room:paused`; feedback dapat disimpan tanpa mengubah jadwal menjadi `ended`. | `node --check` server, restart 4080, `/health` 200, dan build frontend lolos. `npx cap sync android` gagal karena `uv_os_get_passwd ENOMEM`; belum uji alur dua browser secara langsung. |
| 2026-12-18 | `pending` | Astra | Memperbaiki tombol **Akhiri** yang melempar error runtime karena masih memanggil state promosi yang sudah dihapus. Tombol kembali membuka dialog penutupan sementara. | Build frontend lulus. `npx cap sync android` gagal karena `uv_os_get_passwd ENOMEM`; belum uji klik manual di browser fisik. |
| 2026-12-18 | `pending` | Astra | Audio siswa memakai koneksi langsung siswa-ke-siswa dengan inisiator deterministik per pasangan dan retry untuk koneksi yang gagal; suara tidak lagi dirutekan melalui guru. | Build frontend dan `node --check` voiceAudio lolos. `npx cap sync android` gagal karena `uv_os_get_passwd ENOMEM`; belum uji dua perangkat fisik/tunnel langsung. |
| 2026-12-18 | `pending` | Astra | **Akhiri Kelas untuk Semua** menjadi penutupan sementara (`room:pause`/`room:paused`): semua peserta keluar, jadwal tetap `live`, dan guru dapat masuk lagi dengan kode yang sama. | `node --check` server, restart 4080, `/health` 200, dan build frontend lolos. `npx cap sync android` gagal karena `uv_os_get_passwd ENOMEM`; belum uji dua browser sampai tombol ditekan langsung. |
| 2026-12-18 | `pending` | Astra | `voiceAudio.js` merelay track audio siswa melalui koneksi guru agar suara peserta terdengar ke peserta lain; ruang tetap live saat koneksi guru terputus dan dapat dipulihkan dengan kode yang sama. | `node --check` server, restart 4080, `/health` 200, dan build frontend lolos. `npx cap sync android` gagal karena `uv_os_get_passwd ENOMEM`; belum uji WebRTC nyata di dua perangkat dan belum menguji pemulihan koneksi melalui tunnel. |
| 2026-12-18 | `0f487f3` | Astra | Kelas langsung membuat rekaman sesi internal, meneruskan `scheduleId`/`isDirect`, menerima feedback `/endclassprom`, dan mengarahkan guru ke detail analitik setelah menutup kelas. Rekaman langsung tidak muncul di daftar jadwal publik. | `node --check` server, restart port 4080, `/health` 200, build frontend, serta uji fungsi sesi langsung + feedback lolos. `npx cap sync android` gagal karena `uv_os_get_passwd ENOMEM`; belum uji dua browser secara langsung sampai feedback tersimpan. |
| 2026-12-17 | `feat(schedule): expose public schedule list with gated teacher tools` | Astra | Endpoint GET `/api/schedules/public` hanya field publik, ScheduledClassesPage memuat endpoint ini tanpa akun dan menampilkan Lihat Detail. Buat/Mulai/Hapus/Copy/partisipan tetap untuk pengajar/admin. | Endpoint publik, node --check, restart 4080, health, build, cap sync, Chrome tanpa akun dengan dua jadwal dan kontrol admin tersembunyi lolos. Belum uji akun non-guru tersimpan atau HP fisik. |
| 2026-12-17 | `pending` | Astra | ScheduledClassesPage.jsx membatasi endpoint guru dan kontrol Buat/Mulai/Copy/Hapus berdasarkan role `teacher`/`admin`; pengunjung dan akun non-guru memakai daftar publik dengan `interestedCount` yang benar. | Build lolos. `npx cap sync android` gagal di lingkungan ini karena Node ENOMEM (`uv_os_get_passwd`); uji browser dan commit masih perlu dilakukan. |
| 2026-12-17 | `pending` | Astra | Kartu publik hanya menampilkan satu tombol Lihat Detail; pencarian, filter waktu, dan pengurutan tersedia untuk semua pengunjung. | Build dan diff check perlu dijalankan; belum uji HP fisik. |
| 2026-12-17 | `fix(schedule): style room code as plain text` | Astra | ScheduledClassesPage.jsx memakai teks sans-serif tebal tanpa kotak untuk kode room di kartu jadwal. | Build dan sinkronisasi Android lolos. Belum diuji di browser atau HP fisik. |
| 2026-12-17 | `feat(landing): redesign interactive classroom preview` | Astra | BrandLandingPage.jsx dan lessonPreview.css, papan responsif dengan anotasi dan latihan Simple Present. | Build dan cap sync Android lolos. Cek visual Chrome 390 dan 1440 px, papan utuh. Belum uji klik atau HP fisik. |
| 2026-12-17 | `feat(landing): showcase teacher and student screens in device mockups` | Astra | BrandLandingPage, LessonPreview, CSS dan 14 PNG. Galeri papan, kaca pembesar, kuis, chat, peserta, pengaturan dan ekspor menggantikan latihan interaktif. | Build dan cap sync lolos. Chrome 320–1440 px, navigasi tujuh pasang gambar, buka, zoom dan tutup dialog diuji sebelum penyesuaian kecil posisi HP dan selektor tombol tutup. Belum uji HP fisik. |
| 2026-12-17 | `feat(landing): animate seven teacher screen previews` | Astra | TeacherScreen dan LessonPreview, simulasi kursor dan aksi di setiap slide monitor. | Build dan cap sync lolos. Cek cuplikan awal ketujuh animasi di Chrome sebelum penyesuaian urutan latihan. Belum uji seluruh durasi, dialog atau HP fisik. |
| 2026-12-18 | `feat(schedule): reveal create label on hover` | Astra | ScheduledClassesPage.jsx, tombol tambah membuka label Buat Jadwal ke kiri saat hover atau fokus keyboard. | Build, CSS hasil kompilasi dan cap sync Android lolos. Belum uji visual browser atau HP. |
| 2026-12-18 | `feat(board): insert, duplicate and reorder classroom slides` | Astra | ServerWorkspace, ClientWorkspace, SlideManager dan slideOrder. Sisip, salin, seret halaman dan pertahankan halaman aktif di sisi siswa. | Uji logika grup, isian dan konektor, Chrome lokal profil guru simulasi dan siswa melalui Buka/Masuk Kelas, tambah, duplikat, drag 2 ke 3, Undo/Redo, build dan cap sync lolos. Belum uji sentuhan HP fisik atau gulir daftar panjang. |
| 2026-12-18 | `feat(board): replace exam toggle with template import` | Astra | ServerWorkspace dan slideOrder. Impor langsung dari toolbar, ID baru dan riwayat Undo. | Build, cap sync, Chrome dua tab dengan WebSocket Pro simulasi, Buka/Masuk Kelas, impor BE 18 slide dua kali, sinkronisasi siswa dan Undo lolos. Belum uji pemilih file native atau HP fisik. |
| 2026-12-18 | `feat(desktop): add one-click Windows service launcher` | Astra | `desktop/BelajarBarengLauncher` (WinForms), `.gitignore`, dan handoff. GUI memulai backend 4080 + frontend 5174, memantau health, membuka beranda, menghentikan proses yang dimulai GUI, serta mendaftarkan autostart HKCU. | `dotnet build` dan `dotnet publish` self-contained `win-x64` lolos. Belum uji klik GUI di desktop Windows atau login ulang Windows; publish menghasilkan EXE lokal yang siap diklik. |
| 2026-12-18 | `fix(desktop): make launcher portable and non-blocking` | Astra | `Program.cs` menampilkan error startup, memvalidasi root proyek dan meminta folder bila EXE dipindah, serta menghindari deadlock pipe output Node. `.csproj` mengaktifkan ekstraksi native dan kompresi single-file. | `dotnet build`, `dotnet publish`, uji menjalankan EXE, port 4080/5174, dan `/health` 200 lolos. Belum uji EXE di PC lain atau login ulang Windows. |
| 2026-12-18 | `fix(schedule): activate join when room starts` | Astra | `scheduleStore.js` menandai jadwal `live` saat room dibuat oleh pemilik, API JSON memakai `no-store`, klien jadwal memakai GET tanpa cache dan detail polling tiap 3 detik. | `node --check` server, restart 4080, `/health` 200, dan build frontend lolos. `npx cap sync android` gagal karena `uv_os_get_passwd ENOMEM` di lingkungan ini; belum uji dua browser fisik secara bersamaan. |
| 2026-12-18 | `feat(schedule): mark ended classes in detail` | Astra | Penutupan room eksplisit dan auto-close tanpa pengajar menandai jadwal `ended`; CTA ScheduleDetailPage menjadi disabled dan bertuliskan KELAS BERAKHIR. | `node --check` server, restart 4080, `/health` 200, dan build frontend lolos. `npx cap sync android` kembali gagal karena `uv_os_get_passwd ENOMEM`; belum uji kelas nyata dengan dua browser. |
| 2026-12-18 | `feat(schedule): add class analytics and feedback` | Astra | Menyimpan jumlah/puncak peserta dan durasi saat room berakhir, menerima rating/feedback dari EndClassProm, serta menampilkan Analitik Kelas untuk pemilik di detail jadwal. | `node --check` server, restart 4080, `/health` 200, build frontend dan endpoint feedback 404 untuk room tidak dikenal lolos. `npx cap sync android` gagal karena `uv_os_get_passwd ENOMEM`; belum uji alur dua browser kelas nyata dan rating di perangkat fisik. |
| 2026-12-18 | `fix(schedule): accept feedback only after class ends` | Astra | Endpoint feedback menolak pengiriman sebelum status jadwal `ended`. | `node --check`, restart 4080, dan `/health` 200 diuji. Belum uji alur kelas nyata. |
| 2026-12-18 | `feat(board): color student pointers for everyone` | Astra | `server/index.js`, `App.jsx`, `ClientWorkspace.jsx`, dan `BoardStage.jsx` membagikan penunjuk siswa ke semua klien, memberi warna room per siswa, dan merender label/gelombang sesuai warna. | `node --check`, restart 4080, `/health` 200, dan build frontend lolos. `npx cap sync android` gagal karena `uv_os_get_passwd ENOMEM`; belum uji dua browser siswa fisik secara bersamaan. |
| 2026-12-18 | `feat(classroom): add student presence and speaker toasts` | Astra | `ClientWorkspace.jsx` menampilkan jumlah peserta di kiri atas serta toast kiri bawah untuk peserta masuk/keluar dan guru yang sedang berbicara; `App.jsx` mengirim event roster ke siswa. | `node --check`, build frontend, restart 4080, dan `/health` 200 lolos. `npx cap sync android` gagal karena `uv_os_get_passwd ENOMEM`; belum uji audio dan roster di perangkat fisik. |
| 2026-12-18 | `feat(classroom): preview new chat messages` | Astra | `ClientWorkspace.jsx` dan `ServerWorkspace.jsx` menampilkan toast pill kiri bawah berisi nama pengirim dan cuplikan pesan baru, dengan pesan sendiri atau chat yang sedang dibuka tidak memicu duplikat toast. | Build frontend lolos. `npx cap sync android` gagal karena `uv_os_get_passwd ENOMEM`; belum uji visual toast pada dua perangkat fisik. |
| 2026-12-18 | `feat(classroom): show participant mic status` | Astra | Pil peserta siswa menjadi tombol yang membuka daftar peserta realtime dengan nama, peran, dan status mic aktif/mati. | Build frontend lolos. `npx cap sync android` gagal karena `uv_os_get_passwd ENOMEM`; belum uji popup di perangkat fisik. |
| 2026-12-18 | `fix(board): shorten laser trail` | Astra | `BoardStage.jsx` dan `classRecorder.js` membatasi umur buntut laser menjadi 260 ms dan maksimal 22 titik agar sorotan lebih ringkas saat live maupun direkam. | `npm run build` dan `npx cap sync android` lolos. Belum uji visual laser pada perangkat fisik atau rekaman kelas nyata. |
| 2026-12-18 | `feat(discord): add administrator bot controls` | Astra | `server/discordBot.js`, `server/index.js`, `server/package.json`, dan lockfile. Menambahkan Kavio Assistant berbasis Discord Gateway, memuat `server/.env` via `--env-file`, mendaftarkan perintah slash admin untuk server, pengumuman, daftar anggota, channel/kategori, role dan permission channel, nickname bot, kick, ban, dan timeout. | `node --check` lolos; API Discord mengembalikan 200 tanpa mencetak token; backend port 4080 berhasil start dengan akses jaringan dan log `Bot aktif sebagai Kavio Assistant#9059`. Perintah global dapat menunggu propagasi Discord; belum uji eksekusi setiap perintah di guild nyata. |
| 2026-12-18 | `feat(discord): add community layout setup script` | Astra | `server/setupDiscordCommunity.js` membuat kategori Informasi Resmi, Siswa Kavio, Wali Murid, Ruang Belajar, Komunitas, dan Voice Belajar beserta channel yang disepakati; pengumuman read-only dan channel siswa/wali memakai role khusus. | Percobaan pertama tertahan `Missing Permissions`; setelah Administrator disetel pada Guild Install dan bot di-reinvite, setup target `Kavio Learning Community` (ID `1583300333306908726`) berhasil membuat 22 item dan melewati item yang sudah ada. |
| 2026-12-18 | `ops(discord): configure community roles` | Astra | Kavio Learning Community mendapat role `Admin Kavio`, `Moderator`, `Pengajar`, `Anggota`, dan `Tamu`; role `Siswa Kavio`, `Wali Murid`, dan `Kavio Assistant` dipertahankan. Permission disetel sesuai fungsi komunitas. | Verifikasi Discord API membaca semua 8 role target dan permission integer masing-masing. Belum uji penugasan role ke anggota atau hierarki role dari UI Discord. |
| 2026-12-18 | `feat(discord): add topic reaction roles` | Astra | `server/discordBot.js` dan `server/setupDiscordCommunity.js` menambahkan enam role ping topik, channel `#pilih-notifikasi`, embed dengan dua baris tombol, serta toggle role saat anggota mengklik tombol. Slash command opt-in tetap tersedia sebagai cadangan. | Setup berhasil membuat 7 item/role atau channel yang belum ada dan mengirim embed. `node --check` serta restart backend 4080 dengan log bot online lolos. Belum uji klik tombol oleh anggota lain di client Discord. |
| 2026-12-18 | `feat(schedule): add owner Discord announcement button` | Astra | `ScheduleDetailPage.jsx`, `scheduleClient.js`, `server/index.js`, dan `server/discordBot.js` menambahkan tombol Discord khusus owner/admin. Backend mengambil data jadwal terautentikasi lalu mengirim embed dengan mention role `Ping • Kelas Gratis` dan tombol Buka Detail Kelas. | Build frontend lolos; `node --check`, restart 4080, bot online, dan POST tanpa sesi ditolak 401 lolos. `npx cap sync android` gagal di lingkungan ini dengan `uv_os_get_passwd ENOMEM`; belum uji klik tombol dari browser owner atau pengiriman ulang di Discord. |
| 2026-12-18 | `feat(community): enable Discord invite CTA` | Astra | `EndClassPromPage.jsx` mengaktifkan tombol Komunitas Discord dengan invite resmi `https://discord.gg/eVa763mez` dan label `Gabung Server`. | Build dan cap sync perlu dijalankan; belum uji klik invite pada perangkat fisik. |
| 2026-12-18 | `fix(community): use official Discord icon` | Astra | `EndClassPromPage.jsx` memberi aset ikon per komunitas secara eksplisit agar Discord tidak lagi memakai ikon WhatsApp hanya karena memiliki URL undangan. | Build perlu dijalankan; belum uji visual pada perangkat fisik. |
| 2026-12-18 | `feat(realtime): optimize board deltas and classroom audio topology` | Astra | `App.jsx`, `ServerWorkspace.jsx`, `boardModel.js`, `realtimeClient.js`, `server/index.js`. Live board mengirim delta objek kecil dengan frame coalescing dan backpressure; audio siswa hanya membuat koneksi ke guru. | `node --check`, build frontend, cap sync, restart 4080, `/health`, dan simulasi Pro 1 guru + 24 siswa/120 patch lolos; 2.880/2.880 patch diterima, p95 46 ms. Snapshot uji 24.908 B vs delta 178 B. Ini uji WebSocket lokal, bukan bukti kualitas audio atau jaringan seluler/tunnel; belum uji browser fisik 20+ peserta. |
| 2026-12-18 | `fix(audio): tune voice capture and recover ICE interruptions` | Astra | `voiceAudio.js`. Audio mono dengan pemrosesan suara, sender 64 kbps, ICE pool dan renegosiasi otomatis untuk koneksi yang dimulai siswa saat jaringan berubah. | Build dan cap sync Android lolos. Uji WebRTC nyata dengan mikrofon, tunnel publik, dan perangkat fisik belum dilakukan. |
| 2026-12-18 | `fix(realtime): coalesce roster bursts during joins` | Astra | `server/index.js`. Broadcast roster ditunda 75 ms dan digabung agar peserta yang masuk bersamaan tidak memenuhi antrean WebSocket dengan roster perantara. | `node --check`, restart 4080, dan `/health` lolos. Uji WSS dengan timeout + retry mencatat 24/24 peserta berhasil bergabung; uji board WSS sebelumnya mencatat 24/24 peserta dan p95 patch 45 ms. Uji jaringan/perangkat fisik tetap belum dilakukan. |
| 2026-12-18 | `fix(realtime): make reconnect resilient to stale sockets` | Astra | `app/src/lib/realtimeClient.js`. Timeout koneksi tidak lagi mematikan retry; generation guard mengabaikan event socket lama; retry memakai backoff dan jitter. | Build frontend dan cap sync Android lolos. Belum uji putus-sambung manual pada browser/perangkat fisik atau tunnel saat kelas aktif. |
| 2026-12-18 | `perf(audio): avoid unused remote level analysers on teacher` | Astra | `App.jsx`, `voiceAudio.js`. Analyser dan timer level remote hanya dibuat pada siswa; guru tetap memutar audio siswa tanpa 20+ analyser tambahan yang tidak dipakai UI. | Build frontend dan cap sync Android lolos. Belum diukur pada guru dengan 20+ stream audio nyata atau perangkat fisik. |
| 2026-12-18 | `feat(schedule): invite interested visitors to WhatsApp` | Astra | ScheduleDetailPage mengganti Cari Tau dengan ajakan WhatsApp. EndClassPromPage berbagi whatsappLinks.js. | Build dan cap sync Android lolos. Belum uji pengiriman formulir atau pembukaan WhatsApp. |
| 2026-12-17 | `9172626` | Astra | BrandLandingPage.jsx, Lihat Jadwal Kelas Gratis menuju /jadwal. | Chrome 440 dan 1280 px, posisi, lebar dan navigasi lolos. Build dan cap sync lolos. Belum di HP fisik. Daftar masih khusus pengajar. |
| 2026-12-17 | `dc6fad3` | Astra | ScheduleDetailPage.jsx dan index.css, pill biru dan kilau berkala. | Build, cap sync dan Chrome 440/1280 px lolos untuk konfigurasi animasi, reduced motion dan navigasi. Belum uji HP fisik. |
| 2026-12-17 | `196255a` | Astra | ScheduledClassesPage.jsx, scheduleClient.js, index.js dan scheduleStore.js. Tawaran otomatis dan Web Push jadwal baru. | Build, cap sync, node --check, restart 4080, health dan penolakan input kosong lolos. Uji Chrome lokal dengan izin dan pengiriman simulasi, Nanti saja, izin diblokir, izin baru dan lama, deduplikasi dan URL tujuan. Belum uji pengiriman nyata atau HP fisik. |
| 2026-12-17 | `e40285a` | Astra | EndClassPromPage.jsx, kavio-profile.png dari Fatih, whatsapp.svg dan discord.png dari CDN resmi. | Build dan cap sync lolos. Chrome 320, 445, 844 mendatar dan 1280 px, kedua alur, aset, href, Discord nonaktif dan kembali ke beranda lolos setelah menunggu animasi. Belum uji di HP fisik atau membuka undangan. |
| 2026-12-17 | `a1feb68` | Astra | EndClassPromPage.jsx dan index.css, judul bertahap, geser pudar, efek tombol, cegah klik ganda. | Build dan cap sync lolos. Chrome 445, 844 mendatar, 1280 px dan 320 px dengan reduced motion lolos. Kedua alur, animasi, klik ganda dan posisi footer diperiksa. Belum diuji di perangkat fisik. |
| 2026-12-17 | `298733b` | Astra | EndClassPromPage.jsx dan PageTransition.jsx, empat langkah tanpa kartu dan tombol bawah tetap. | Build, cap sync dan Chrome simulasi 320, 445, 844 mendatar, 1280 px lolos. Cek rating, isian, QRIS, daftar bank, lewati dukungan, posisi footer dan kembali ke beranda. Belum diuji di HP fisik atau dengan keyboard virtual. |
| 2026-12-17 | `d0d74f6` | Astra | ScheduleDetailPage.jsx, PageTransition.jsx, index.css, scheduleClient.js, index.js dan scheduleStore.js. Komentar selebar layar, suka anonim, efek masuk. | Build, cap sync, node --check, restart 4080 saat ruang kosong, health, GET dan penolakan input tidak valid lolos. Chrome dua profil pada server terpisah, balasan 5 tingkat, suka, batal suka, muat ulang, hapus induk, lebar, hover, jeda dan klik ganda. Belum diuji di HP fisik atau menulis ke jadwal publik. |
| 2026-12-17 | `785596c` | Astra | App.jsx, PageTransition.jsx, index.css, AdminDashboard.jsx dan dua halaman jadwal. | Build, cap sync, Chrome simulasi rute, navigasi cepat, kembali, jaringan lambat, reduced motion, Buka/Masuk Kelas dan promo. Pencarian dan posisi kartu pada 390, 445, 844, 1280 px, filter mendatang/lewat, urutan dan tautan kembali lolos. Belum uji HP fisik. |
| 2026-12-17 | `14b80c8` | Astra | ScheduledClassesPage.jsx dan index.css, empat ikon di atas dan Mulai Sekarang selebar kartu. | Build dan cap sync lolos. Dua kartu simulasi Chrome pada 320, 390, 445, 844 mendatar dan desktop 1280 px. Uji lebar, teks, ikon dan buka daftar peminat. Belum di HP fisik. |
| 2026-12-17 | `a20a20d`, `937829e` | Astra | Pulihkan tunnel kedaluwarsa, pantau kesehatan publik, perbarui penemuan alamat dan pemulihan login. autostart-realtime.ps1, realtimeClient.js, authClient.js, App.jsx | Uji DNS, Vercel, /health, login kosong 401, log simulasi PS 5.1, restart 4080, node --check, build dan cap sync lolos. Chrome server terpisah dengan akun uji untuk sandi salah, koneksi terputus, login ulang otomatis, sesi bertahan dan sesi kedaluwarsa. Belum menguji pencabutan tunnel otomatis secara langsung atau HP fisik. |
| 2026-12-17 | `a764ad3` | Astra | ServerWorkspace.jsx dan server/index.js menambahkan checkbox promosi dan pemeriksaan admin di server. | Build, cap sync Android, node --check, restart saat ruang kosong dan health 4080 lolos. Uji Chrome otomatis guru dan siswa lewat Buka/Masuk Kelas, admin centang, batal lalu buka ulang, tanpa centang, guru biasa dan simulasi HP admin. Belum diuji manual, di HP fisik atau lewat tunnel. |
| 2026-12-17 | `58cdfa1` | Astra | Header dan info kelas putih penuh, balasan dan waktu, Ingatkan Saya. ScheduleDetailPage.jsx, index.css, scheduleClient.js, sw.js, index.js, scheduleStore.js | Build, cap sync, node --check, restart 4080, health dan GET detail lolos. Chrome + server uji terpisah pada 320/390/844/859 px, balas 5 tingkat, muat ulang, komentar ditutup, induk tidak valid dan penghapusan induk. Izin dan pengiriman push disimulasikan termasuk deduplikasi. Belum uji perangkat fisik atau pengiriman nyata. |
| 2026-12-17 | `ef0205c` | Astra | Grid aksi detail jadwal empat kolom di desktop dan dua di HP (ScheduleDetailPage.jsx, index.css) | Build dan cap sync Android lolos. Chrome dengan data simulasi pemilik dan pengunjung pada lebar 320, 390, 844 (HP mendatar), 859 dan 1280 px menunjukkan lebar tombol sama tanpa luapan. Belum diuji di HP fisik. |
| 2026-12-17 | `f1fb522` | Astra | Hapus duplikat di bawah komentar dan tetapkan posisi tombol beserta hitung mundur di HP. File ScheduleDetailPage.jsx dan index.css | Build dan cap sync Android lolos. Chrome dengan data simulasi 390×844, 844×390, 1024×728 menunjukkan satu tombol, posisi tetap di HP saat digulir dan komentar terakhir terlihat. Belum diuji di HP fisik atau masuk kelas nyata. |
| 2026-12-17 | `d781f4b` | Argon | Tombol besar MASUK KELAS (disabled sebelum live) dan countdown DD:HH:MM:SS sans-serif di `/jadwal/:id`, polling status 12 detik | Belum diuji saat guru menekan Mulai Sekarang |
| 2026-12-17 | `6a913c8` | Argon | Ikon resmi SeaBank dan Blu, nama pemilik rekening di akordion transfer | |
| 2026-12-17 | `2edebf8`, `cf80cc3` | Argon | Halaman `/endclassprom`, rating bintang gradasi glow, dukungan pesan promo | Checkbox belum terpasang di workspace saat serah terima. Umpan balik belum disimpan server |
| 2026-12-17 | `936b807` | Argon | Field opsional "Dari mana kamu tahu soal kelas ini?" | Hanya terlihat oleh pemilik jadwal |
| 2026-12-17 | `fca694d` | Argon | Dialog "Yeay!! Sampai ketemu di kelas!" setelah Tertarik | |
| 2026-12-17 | `6f64499`, `4c24fcc` | Argon | Privasi daftar partisipan, anti-duplikat Tertarik (IP dan no HP), tombol Tertarik disembunyikan untuk pemilik | |
| 2026-12-17 | `cea506d`, `79e49d4` | Argon | Info kapasitas, Edit Jadwal beserta riwayat perubahan, dialog Lihat Partisipan | Kode kelas terkunci |
| 2026-12-17 | `5fd3826`, `1a3dfc7` | Argon | Fitur Kelas Terjadwal penuh (backend REST, push, halaman `/jadwal` dan `/jadwal/:id`) | Perbaikan import `web-push` ESM |
| 2026-12-17 | `fbe75b0` | Argon | Shortcut Shift+V/H/F align ke kanvas | Multi-seleksi diperlakukan sebagai satu kesatuan |
| 2026-12-16 | `5876049`, `8f6bfc5` | Argon | Wizard Buat Kelas 3 subpage minimal, tinggi tetap | |
| 2026-12-16 | `29791b8` dan sekitarnya | Argon | Auto-start server + Cloudflare Tunnel saat PC login, sinkron `ws-config.json` otomatis | |
| 2026-12-16 | `0cb8950` | Argon | Menu hamburger guru mobile bisa di-scroll, Akhiri Kelas menempel | |
| 2026-12-16 | `c33148a` | Argon | Perbaikan layar putih saat Buka/Masuk Kelas (TDZ di `ServerWorkspace.jsx`), naik versi cache SW | |
| 2026-12-15 dan sebelumnya | lihat `git log` | Argon | Fondasi: PWA, Capacitor, auth `@kavio.id`, admin dashboard, plan Pro/Free, PIN/approval, handoff guru, magnifier, grammar roles, landing page, dan lain-lain | |

*(Astra: tambahkan baris baru di atas baris ini, yang terbaru paling atas.)*

---

## 14. Catatan Argon untuk Astra

- Fatih menilai hasil dengan membuka langsung di HP dan PC. Ia cepat menemukan layout yang melompat, elemen yang melenceng, dan label yang tidak sesuai. Periksa tampilan mobile (portrait dan landscape) setiap kali mengubah UI.
- Fatih sering memberi instruksi berurutan yang singkat. Kerjakan persis yang diminta, jangan menambah komponen lain.
- Konteks jualan dan strategi langganan dibahas di percakapan Antigravity "JUAL : BELAJAR BARENG BY KAVIO" (ID `579014b3-7073-45b6-b082-072199c23132`). Ringkasannya sudah dimasukkan ke dokumen ini (bagian 5 dan 8): sistem akun `@kavio.id`, dashboard admin, pembatasan fitur per plan, halaman landing dan unduh, README publik, aset iklan Threads, dan harga promo.
- Bila bagian mana pun di dokumen ini tampak bertentangan dengan kode, **kode yang benar**. Perbaiki dokumennya dan catat di Log Perubahan.

*Selamat bekerja, Astra. Rawat baik-baik. — Argon*
