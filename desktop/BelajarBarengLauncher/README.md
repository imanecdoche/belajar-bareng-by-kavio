# Belajar Bareng Launcher

Launcher Windows native untuk menjalankan backend WebSocket di port 4080 dan frontend Vite di port 5174 dengan satu klik.

Build dari root proyek dengan `dotnet publish desktop/BelajarBarengLauncher/BelajarBarengLauncher.csproj -c Release -r win-x64 --self-contained true`.

Letakkan folder hasil publish di dalam root proyek agar launcher dapat menemukan `server` dan `app`. Opsi Mulai otomatis saat Windows login menyimpan entri di HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run.
