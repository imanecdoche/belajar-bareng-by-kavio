# Brand Identity Guidelines — Belajar Bareng by Kavio Academy

Dokumen acuan resmi (*Single Source of Truth*) identitas visual, palet warna, tipografi, dan variasi logo untuk ekosistem **Belajar Bareng by Kavio Academy** (**Belajar Bareng Server** untuk PC Guru & **Belajar Bareng Client** untuk HP/PC Siswa).

**Referensi Master Visual:**
- `branding/Brand_guidelines_logo_variations_de306c64.jpg` *(Section 01: Logo Variations & Primary Color Palette)*
- `branding/logo.jpg` *(Primary Stacked Logo)*

---

## 1. Identitas & Filosofi Logo
- **Nama Brand:** **Belajar Bareng**
- **Endorser:** **BY KAVIO ACADEMY** *(Uppercase, letter-spacing lega, warna Primary Blue `#0052FF`)*
- **Konsep Logomark:** Simbol **Interlocking "BB" / Connected Nodes** — dua lengkung kolaboratif (`Deep Navy #121824` & gradien `Primary Blue #0052FF` → `Electric Cyan #00D2FF`) yang saling mengunci dengan titik-titik simpul koneksi di tengah, melambangkan keterhubungan *real-time* tanpa jeda antara **Server (Guru)** dan **Client (Siswa)**.

### Variasi Logo Resmi (8 Variasi)
1. **Primary Logo (Stacked):** Logomark di atas, wordmark `Belajar Bareng` + `BY KAVIO ACADEMY` di bawah (`logo.jpg`).
2. **Logomark:** Simbol interlocking BB mandiri tanpa teks.
3. **App Icon (iOS / Android / Windows):** Squircle gradien `#00D2FF` → `#0052FF` dengan logomark putih & aksen node *Electric Cyan*.
4. **Horizontal Lockup:** Logomark di kiri, wordmark `Belajar Bareng` + `BY KAVIO ACADEMY` di kanan *(ideal untuk Top Header & Toolbar)*.
5. **Logotype:** Wordmark `Belajar` (`#121824`) + `Bareng` (`#0052FF`) + `BY KAVIO ACADEMY` tanpa ikon.
6. **Badge / Emblem:** Segel lingkaran `BELAJAR BARENG ★ BY KAVIO ACADEMY ★` *(untuk sertifikat, watermark, & stampel sesi)*.
7. **Reverse (Dark BG):** Logomark dengan bagian gelap menjadi putih di atas latar **Deep Navy `#121824`**.
8. **Monochrome:** Versi satu warna hitam murni (`#000000`) untuk cetak monokrom.

---

## 2. Primary Color Palette (Resmi)

| Nama Warna | Kode Hex | Peran Utama |
| :--- | :--- | :--- |
| **Primary Blue** | `#0052FF` | Warna utama brand, tombol aksi utama, teks *"Bareng"*, & gradien ikon |
| **Deep Navy** | `#121824` | Teks utama Light Mode, latar utama Dark Mode, jangkar visual korporat |
| **Electric Cyan** | `#00D2FF` | Aksen energi tinggi, highlight Dark Mode, node konektor, & laser pointer |
| **Background Tint** | `#F4F7FA` | Latar kanvas aplikasi Light Mode yang bersih dan sejuk |

### Warna Semantik Pendukung (UI & Papan Tulis)
- **Live / Mic Active (Emerald):** `#10B981` *(Dark)* / `#059669` *(Light)* — khusus indikator kelas LIVE & mikrofon aktif.
- **Warning / Perhatian (Amber):** `#FBBF24` *(Dark)* / `#D97706` *(Light)*.
- **Danger / Mute / Hapus (Coral/Crimson):** `#F87171` *(Dark)* / `#DC2626` *(Light)*.

### 4 Warna Balok Logika KAVIO di Papan Tulis (Shortcut Keyboard `1`–`4`)
- **`[1]` Subject:** `#00D2FF` *(Dark)* / `#0052FF` *(Light)* — Electric Cyan / Primary Blue
- **`[2]` Helper / BE / Modal:** `#F87171` *(Dark)* / `#DC2626` *(Light)* — Coral / Crimson
- **`[3]` Action Verb:** `#34D399` *(Dark)* / `#059669` *(Light)* — Emerald
- **`[4]` Object / Time Signal:** `#FBBF24` *(Dark)* / `#D97706` *(Light)* — Amber

---

## 3. Tipografi Utama
- **Font Primer (Logo, Judul, UI, & Papan Tulis):** **`Plus Jakarta Sans`**
  - Wordmark `Belajar Bareng`: `Bold (700)` / `ExtraBold (800)`, tracking `-0.025em`
  - Subtext `BY KAVIO ACADEMY`: `SemiBold (600)`, uppercase, tracking `0.06em`
  - UI & Teks Papan: `Regular (400)`, `Medium (500)`, `SemiBold (600)`, `Bold (700)`
- **Font Pendamping (Kode Room, Timer, Rumus):** **`JetBrains Mono`** (`tabular-nums`).

---

## 4. Sinkronisasi Token Desain
Seluruh warna dan tipografi di atas telah dikodekan dalam:
- `branding/brand-tokens.css` *(CSS Custom Properties Dark & Light Mode)*
- `branding/design-tokens.json` *(Token JSON terstruktur untuk Tailwind / Capacitor / Tauri)*
