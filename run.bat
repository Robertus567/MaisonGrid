@echo off
setlocal EnableExtensions EnableDelayedExpansion
chcp 65001 >nul
title MaisonGrid - menjalankan aplikasi
cd /d "%~dp0"

echo.
echo   =============================================
echo      MaisonGrid  ^|  Kelola rumah makan dari satu denah
echo   =============================================
echo.

rem ---------- 1. Node.js ----------
where node >nul 2>nul
if errorlevel 1 goto :nonode
for /f "tokens=1 delims=." %%v in ('node -v') do set "NODEV=%%v"
set "NODEV=!NODEV:v=!"
if !NODEV! LSS 20 (
  echo   [PERHATIAN] Node.js kamu versi !NODEV!. MaisonGrid butuh Node.js 20.19 atau lebih baru.
  goto :nonode
)
echo   [OK] Node.js terpasang:
node -v

rem ---------- 2. Kunci API (.env.local) ----------
set "HASENV=0"
if exist ".env.local" (
  findstr /r /c:"^GEMINI_API_KEY=..*" ".env.local" >nul 2>nul && set "HASENV=1"
)
if "!HASENV!"=="1" (
  echo.
  echo   [OK] Pengaturan .env.local sudah ada.
  choice /c YN /n /t 8 /d N /m "   Ganti GEMINI_API_KEY / DATABASE_URL? [Y/N] (otomatis N dalam 8 detik): "
  if errorlevel 2 goto :deps
)

echo.
echo   --- Kunci yang dibutuhkan ---
echo   GEMINI_API_KEY  : untuk fitur AI (saran belanja, tulis teks website, dll.)
echo                     Buat gratis di https://aistudio.google.com/apikey
echo                     Kosongkan (tekan Enter) = AI tetap jalan dengan Mode Hemat.
echo.
set "GKEY="
set /p "GKEY=   Tempel GEMINI_API_KEY lalu Enter: "
echo.
echo   DATABASE_URL    : OPSIONAL. Alamat Postgres Neon bila ingin data tersimpan permanen.
echo                     Kosongkan (Enter) = data disimpan di memori selama aplikasi berjalan.
echo.
set "DBURL="
set /p "DBURL=   Tempel DATABASE_URL (opsional) lalu Enter: "

> ".env.local" (
  echo # Dibuat oleh run.bat. Jangan dibagikan / jangan di-commit.
  echo GEMINI_API_KEY=!GKEY!
  echo DATABASE_URL=!DBURL!
  echo GEMINI_MODELS=gemini-3.5-flash-lite,gemini-flash-lite-latest,gemini-3.5-flash
  echo AI_DAILY_LIMIT=30
)
echo.
echo   [OK] Tersimpan di .env.local

:deps
rem ---------- 3. Paket ----------
echo.
if not exist "node_modules\vite\package.json" (
  echo   Memasang paket untuk pertama kali. Ini bisa makan beberapa menit...
  call npm install --no-audit --no-fund
  if errorlevel 1 (
    echo   [PERHATIAN] Gagal memasang paket. Periksa koneksi internet lalu jalankan run.bat lagi.
    pause
    exit /b 1
  )
) else (
  echo   [OK] Paket sudah terpasang.
)

rem ---------- 4. Jalankan ----------
echo.
echo   Menjalankan MaisonGrid... browser akan terbuka otomatis.
echo   Biarkan jendela ini terbuka selama memakai aplikasi. Tekan Ctrl+C untuk berhenti.
echo.
call npm run dev -- --open --port 5173
echo.
pause
exit /b 0

:nonode
echo.
echo   [PERHATIAN] Node.js 20.19+ belum terpasang.
where winget >nul 2>nul
if not errorlevel 1 (
  choice /c YN /n /m "   Pasang Node.js LTS otomatis lewat winget? [Y/N]: "
  if not errorlevel 2 (
    winget install -e --id OpenJS.NodeJS.LTS --accept-source-agreements --accept-package-agreements
    echo.
    echo   Selesai. TUTUP jendela ini, lalu klik dua kali run.bat sekali lagi.
    pause
    exit /b 0
  )
)
echo   Unduh Node.js LTS dari https://nodejs.org lalu jalankan run.bat lagi.
start "" "https://nodejs.org/"
pause
exit /b 1
