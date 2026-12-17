# Kenapa Bawang Bikin Nangis — Animasi 3D (9:16, 59,5 dtk)

Animasi edukatif bergaya toon 3D (blocky-toy, outline cokelat, palet hangat) yang menjelaskan reaksi kimia di balik air mata saat memotong bawang. Narasi: `public/audio/narration.wav` (narator pria dokumenter, 59,5 dtk). Karakter (Dina) dan dunianya original.

## Isi animasi (ikut kalimat narasi)
1. Hook: dapur, memotong bawang merah, mata mulai berair.
2. "Bukan sedih": wajah tersenyum berair + wide shot.
3. Mikroskopik: sel bawang dipotong, enzim (kuning) bertemu senyawa sulfur (ungu) → gas.
4. Kartu zat sin-propanetial-S-oksida (C₃H₆OS), uap naik ke wajah.
5. Makro mata: molekul menempel di lapisan air mata, ujung saraf menyala.
6. Otak menerima sinyal iritasi.
7. Kelenjar air mata aktif, air mata melimpah.
8. Kesimpulan: "Bukan sedih. Cuma kimia."

## Teknologi
Three.js 0.169 (WebGL) · React 18 + React Three Fiber 8 · TypeScript · Vite 5 · Playwright (Chromium headless) + FFmpeg untuk render. Font Poppins dibundel lewat `@fontsource` (tanpa CDN). Tidak ada API eksternal / kredensial.

## Struktur
```
render.config.json        konfigurasi utama (dibaca scripts/render.ts & scripts/validate.ts)
src/main.tsx, App.tsx     entry + preview + window.__RENDER__ (API render)
src/animation/            Timeline.ts (durasi), Keyframes.ts (shot, mood, label, kartu),
                          AnimationController.ts (evaluate(t) -> state murni), math.ts
src/rendering/            FrameController.ts (satu-satunya sumber waktu), RenderConfig.ts
src/scene/                Scene.tsx, Camera.ts, Lighting.ts, Objects.tsx, world/*.ts (dapur, karakter, sel, mata, otak)
src/Overlays.tsx          subtitle TikTok, label, kartu info (HTML/CSS/SVG)
src/data/narration.json   timing kata/kalimat/caption + durasi (dari scripts/align.py)
scripts/                  render.ts, validate.ts, duration.ts, align.py
public/audio/             narration.wav
```

## Instalasi & preview
```bash
npm install --legacy-peer-deps
npm run dev        # buka URL Vite; tombol Putar/Geser untuk scrub timeline
```

## Konfigurasi & durasi
`render.config.json` memuat fps (30), ukuran (1080×1920), bitrate, dan `duration: "auto"`.
Durasi dideteksi otomatis dari panjang audio di `src/data/narration.json` (`durationFrames` = 1785, 59,5 dtk):
```bash
npm run duration     # cetak durasi terdeteksi
npm run validate     # cek konsistensi config, file, durasi, rasio
```
Ganti narasi? Taruh WAV baru, edit teks di `scripts/align.py`, jalankan `npm run align`, lalu sesuaikan waktu shot di `Keyframes.ts`.

## Render
```bash
npx playwright install chromium     # sekali saja (atau set CHROME_PATH)
npm run build
npm run render                       # -> out/animation.mp4 (video + narasi)
npm run render -- --scale 0.5        # draft cepat
npm run render -- --start 0 --end 90 --out out/tes.mp4
```
Cara kerja: `vite preview` → Chromium headless (WebGL software/SwiftShader) membuka `/?render=1` → tunggu `window.__RENDER__.ready` → untuk tiap frame memanggil `window.__RENDER__.renderFrame(frameIndex, fps)` → screenshot → FFmpeg menggabungkan frame + audio.

`renderFrame(frameIndex, fps)` bersifat deterministik: `t = frameIndex / fps` → `evaluate(t)` (fungsi murni, tanpa `Math.random`, tanpa jam sistem) → scene & overlay diperbarui → `gl.render`. Render loop R3F dimatikan (`frameloop="never"`).

## Persyaratan & catatan kompatibilitas cloud
- Node 18+, FFmpeg di PATH, Chromium (Playwright). Tidak butuh GPU; tanpa interaksi manual.
- Kecepatan di CPU software: ± 1 dtk/frame pada `--scale 0.5`, lebih lambat pada 1080×1920 penuh (rencanakan puluhan menit hingga beberapa jam untuk 1785 frame di 1–2 CPU).
- Timing kata pada `narration.json` adalah **estimasi (±0,2 dtk)** dari energi audio dan jumlah suku kata, karena model Whisper word-timestamp tidak tersedia offline. Teks narasi diperoleh dari transkripsi otomatis lalu dirapikan (lihat `scripts/align.py`); mohon periksa ejaan nama zat.
- Tidak ada musik latar/SFX; hanya narasi.
