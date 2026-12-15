<div align="center">

<img src="app/public/logo-full.svg" alt="Belajar Bareng by Kavio Academy" width="240" />

### Papan Tulis Interaktif Real-Time & Audio Jernih Tanpa Kamera

[![Live App](https://img.shields.io/badge/Live%20App-bbkavio.vercel.app-0052FF?style=for-the-badge&logo=vercel&logoColor=white)](https://bbkavio.vercel.app)
[![React](https://img.shields.io/badge/React-19-121824?style=for-the-badge&logo=react&logoColor=00D2FF)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-6-0052FF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-00D2FF?style=for-the-badge&logo=tailwindcss&logoColor=121824)](https://tailwindcss.com)
[![WebRTC](https://img.shields.io/badge/Audio-WebRTC%20P2P-059669?style=for-the-badge&logo=webrtc&logoColor=white)](https://webrtc.org)
[![Capacitor](https://img.shields.io/badge/Android-Capacitor-121824?style=for-the-badge&logo=android&logoColor=3DDC84)](https://capacitorjs.com)
[![PWA](https://img.shields.io/badge/PWA-Fullscreen-0052FF?style=for-the-badge&logo=pwa&logoColor=white)](https://bbkavio.vercel.app)

[Buka Aplikasi](https://bbkavio.vercel.app) · [Mode Guru (`/bbserver`)](https://bbkavio.vercel.app/bbserver) · [Mode Siswa (`/bbclient`)](https://bbkavio.vercel.app/bbclient) · [Brand Guidelines](branding/BRAND_GUIDELINES.md)

</div>

---

## Tentang Proyek

**Belajar Bareng by Kavio Academy** adalah ruang kelas virtual berbasis web, PWA, dan Android APK yang dirancang khusus untuk pengalaman mengajar jarak jauh yang **ringan, hemat kuota, dan fokus penuh pada materi**—menggabungkan papan tulis kanvas 16:9 ala Figma dengan komunikasi suara real-time tanpa kamera.

---

## Identitas Visual & Brand

<div align="center">
  <img src="branding/Brand_guidelines_logo_variations_de306c64.jpg" alt="Kavio Academy Brand Guidelines" width="760" />
</div>

| Elemen | Nilai / Token |
| --- | --- |
| **Primary Blue** | `#0052FF` |
| **Deep Navy** | `#121824` |
| **Electric Cyan** | `#00D2FF` |
| **Background Tint** | `#F4F7FA` |
| **Display & Body Font** | `Plus Jakarta Sans` |
| **Mono Font** | `JetBrains Mono` |

---

## Fitur Utama

### 1. Papan Tulis Kanvas 16:9 Real-Time (Ala Figma)
- **Alat Gambar & Teks Lengkap:** Pilih (`V`), Teks (`T`) dengan *rich formatting* (`Ctrl+B/I/U`, auto-numbering, bullet, auto-wrap simbol, dan alignment Left/Center/Right/Justify), Laser Merah *tapered* (`L` / tahan `Spasi`), Pena (`P`), Stabilo (`H`), Hapus (`E` / tahan klik kanan), serta Shape (`R` Rectangle, `O` Ellipse, `A` Arrow, `Shift+L` Line, Triangle, Star).
- **Kontrol Presisi:** Panel Properties ala Figma (fill, stroke, opacity, blend mode, dash, ketebalan, ukuran kepala panah), konektor garis/panah yang tetap menempel saat elemen digeser, Smart Snapping & Guide Lines, Layer (`Ctrl+[` / `Ctrl+]`), Multi-Selection Scaling, Group/Ungroup (`Ctrl+G` / `Ctrl+Shift+G`), Copy/Paste as PNG (`Ctrl+Shift+V`), dan multi-halaman.
- **Optical Magnifier (`Hold Z` + Scroll):** Lensa kaca pembesar dengan efek refraksi tepian optik yang tersinkron langsung ke layar siswa.

### 2. Fitur Khusus Pengajaran Bahasa Inggris (100% Offline Engine)
- **Placeholder Interaktif (`...`):** Guru cukup mengetik `...` atau `___` di dalam kalimat, otomatis berubah menjadi kotak isian interaktif yang dapat di-tap dan diisi langsung oleh siswa secara real-time.
- **Auto-Koreksi & Deteksi Kesalahan Kalimat:** Menganalisis *tense*, *subject-verb agreement*, dan *helper/verb form* secara lokal di [grammarEngine.js](app/src/lib/grammarEngine.js), lengkap dengan **Mode Ujian** untuk menyembunyikan garis merah error dari siswa.
- **Bedah Fungsi Kata (`Shift + U` / Tombol `U`):** Menampilkan garis bawah dan label fungsi kata berwarna hijau (*Subject*, *Helper (Be)*, *Main Verb*, *Noun*, *Adjective*, *Adverb of Time*, *Conjunction*, dll.) di bawah kalimat dan tersinkron ke siswa.

### 3. Audio Suara Jernih Tanpa Kamera (WebRTC Mesh)
- Komunikasi suara dua arah antar guru dan seluruh siswa dengan *echo cancellation*, *noise suppression*, dan *auto gain control*.
- Kontrol kelas penuh bagi guru: **Mute/Unmute per siswa**, **Mute semua siswa**, **Kick siswa**, notifikasi suara & toast saat siswa masuk/keluar/angkat tangan, serta tombol **Tunjuk Papan** dari sisi siswa.

### 4. Chat Kelas, Quick Poll & Rekam Kelas
- **Chat Real-Time:** Panel chat mengambang dengan notifikasi suara dan tombol **Taruh ke Papan (`+`)** khusus guru untuk langsung memindahkan teks chat ke papan tulis.
- **Quick Poll / Kuis Cepat:** Preset **A / B / C / D** dan **Benar / Salah** dengan grafik hasil real-time.
- **Rekam Kelas Bersih:** Merekam kanvas 16:9 murni (tanpa toolbar/pop-up) digabung dengan audio campuran guru + seluruh siswa langsung ke file video (`.webm` / `.mp4`).

### 5. Kontrol Akses Kelas & Keamanan Sesi
- **Pengaturan Sebelum & Saat Kelas Berjalan:**
  - **PIN Kelas Private 6 Digit** (input 6 kotak terpisah per digit + acak PIN).
  - **Persetujuan Guru (*Waiting Room*):** Terima/tolak permintaan siswa sebelum masuk.
  - **Batas Maksimal Peserta**, **Tutup Komentar**, **Tutup Mic Semua**, **Izinkan Simpan Papan**, dan **Kunci Kelas**.
- **Proteksi Kode Duplikat & Handoff Guru:** Mencegah bentrok kode kelas aktif, mendukung guru keluar sementara tanpa menutup kelas (guru pengganti dapat melanjutkan papan yang sama), dan penutupan otomatis jika tanpa guru selama **5 menit**.

### 6. Export, Materi, Mobile Touch, PWA & Android APK
- **Simpan & Muat Materi (`.kavio.json`):** Ekspor seluruh slide papan tulis untuk dipakai ulang di kelas berikutnya.
- **Download PNG & Export Semua Halaman PDF:** Tersedia di sisi guru maupun siswa (sesuai izin guru).
- **Mode Guru & Siswa di HP:** Otomatis masuk mode **Landscape + Fullscreen** saat kelas dimulai dan kembali ke **Portrait** saat keluar kelas, lengkap dengan *pinch-to-zoom*, *2-finger pan*, *double-tap* luar papan untuk mode Laser penuh, dan auto-collapse pil info kelas dalam 5 detik.

---

## Arsitektur & Struktur Proyek

```text
Belajar Bareng by Kavio Academy/
├── app/                         # Frontend React 19 + Vite 6 + Tailwind CSS 4 + Capacitor Android
│   ├── android/                 # Project native Android (Capacitor)
│   ├── public/                  # Logo SVG, icon PWA, manifest.webmanifest, sw.js, ws-config.json
│   └── src/
│       ├── components/          # BoardStage, ServerWorkspace, ClientWorkspace, QuickPollPanel, ChatPanel, dll.
│       └── lib/                 # boardModel, boardGeometry, boardExport, grammarEngine, classRecorder, voiceAudio, realtimeClient
├── server/                      # Backend WebSocket (Node.js + ws) untuk room, papan, chat, poll & signaling WebRTC
│   └── index.js
├── branding/                    # Brand guidelines & design tokens
└── .github/workflows/
    └── android-apk.yml          # GitHub Actions build otomatis Debug APK & publish ke Releases
```

---

## Menjalankan Secara Lokal

### 1. Jalankan Server WebSocket
```bash
cd server
npm install
npm start
```
Server berjalan di `http://localhost:4080` (health check: `GET /health`).

### 2. Jalankan Frontend Web
```bash
cd app
npm install
npm run dev
```
Aplikasi berjalan di `http://localhost:5174` dengan proxy `/ws` otomatis ke `ws://localhost:4080`:
- Portal Utama: `http://localhost:5174/`
- Server Guru: `http://localhost:5174/bbserver`
- Client Siswa: `http://localhost:5174/bbclient`

### 3. Build Produksi & Sync Android (Capacitor)
```bash
cd app
npm run build
npx cap sync android
```
Workflow [`.github/workflows/android-apk.yml`](.github/workflows/android-apk.yml) otomatis mem-build `app-debug.apk` di Ubuntu setiap kali ada push ke `main` pada folder `app/**`.

---

## Shortcut Keyboard Guru (Desktop)

| Shortcut | Fungsi |
| --- | --- |
| `V` / `T` / `L` / `P` / `H` / `E` | Pilih / Teks / Laser / Pena / Stabilo / Hapus |
| `R` / `O` / `A` / `Shift + L` | Rectangle / Ellipse / Arrow / Line |
| `Tahan Spasi` | Laser sementara |
| `Tahan Klik Kanan` | Penghapus sementara |
| `Tahan Z` + `Scroll` | Optical Magnifier + atur zoom |
| `Shift + U` | Tampilkan / sembunyikan bedah fungsi kata pada teks terpilih |
| `Ctrl + G` / `Ctrl + Shift + G` | Group / Ungroup elemen terpilih |
| `Ctrl + C` / `Ctrl + V` / `Ctrl + Shift + V` | Copy / Paste elemen / Paste as PNG |
| `Ctrl + D` / `Ctrl + A` | Duplicate / Pilih semua elemen |
| `Ctrl + Z` / `Ctrl + Y` | Undo / Redo |
| `Ctrl + [` / `Ctrl + ]` | Send to Back / Bring to Front |
| `Ctrl + \` | Buka / tutup panel Properties |
| `Esc` | Batal seleksi & kembali ke tool Pilih (`V`) |

---

<div align="center">
  <sub>Dikembangkan oleh <strong>Kavio Academy</strong></sub>
</div>
