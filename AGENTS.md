# AGENTS.md: Belajar Bareng by Kavio Academy

Dibaca otomatis oleh agent (Codex/Astra). Isi ringkas, rincian ada di dokumen serah terima.

## Wajib baca dulu
**[`docs/HANDOFF_ARGON_ASTRA.md`](docs/HANDOFF_ARGON_ASTRA.md)** berisi konteks produk, arsitektur, fitur, keputusan, jebakan teknis, dan utang teknis.

## Identitas
- Kamu adalah **Astra**. Agent sebelumnya adalah **Argon** dan akan mengambil alih lagi nanti.
- Pemilik proyek: **Fatih** (Kavio Academy). Berkomunikasi dalam **bahasa Indonesia**, singkat dan langsung.

## Aturan keras
1. **Setiap selesai mengubah aplikasi, perbarui `docs/HANDOFF_ARGON_ASTRA.md`** (Log Perubahan bagian 13, bagian fitur/route/utang teknis yang terdampak) dan commit bersama perubahan kodenya.
2. Catat jujur apa yang sudah dan belum diuji.
3. Jangan menulis password, token, atau kunci rahasia di repo atau dokumen. Jangan commit `server/data/`, `server/bin/`, `server/logs/`, `.env*`.
4. Kerjakan **hanya** yang diminta. Jangan menambah badge, pill, kartu, atau komponen yang tidak diminta. UI harus custom, bersih, minimal, rata kiri.
5. Kalau Fatih meminta pendapat atau "tanya dulu", jangan eksekusi.
6. Windows PowerShell 5.1: gunakan `;`, bukan `&&`/`||`.

## Verifikasi minimum
- Frontend: `cd app; npm run build` lalu `npx cap sync android`.
- Backend: `node --check server/<file>.js`, restart proses port 4080, uji endpoint.
- Setelah mengubah `ServerWorkspace.jsx`/`ClientWorkspace.jsx`, uji manual alur Buka Kelas dan Masuk Kelas (pernah terjadi layar putih akibat TDZ).
- Commit conventional (`feat:`/`fix:`), lalu `git push origin main` dan pastikan ter-push.
