# Cloud Render Studio

Aplikasi web minimalis (terinspirasi dari tampilan Zed Editor) untuk **meng-upload project kode animasi/video (.zip)** dan **me-render-nya langsung di server** hanya dengan satu klik tombol **Render**.

## Fitur Utama
- **Upload & Drag-and-Drop ZIP**: Ekstrak project otomatis ke workspace server.
- **File Explorer & Preview**: Lihat struktur folder di sidebar kanan, preview kode, maupun putar & download file video (`.mp4`, `.webm`, `.mov`) hasil render langsung di layar editor.
- **One-Click Server Render**: Tidak perlu mengetik perintah manual di terminal. Cukup klik tombol **Render**, server akan menjalankan perintah (default `npm run render`) beserta opsi `auto-install` jika `node_modules` belum ada.
- **Live Terminal Stream**: Output log dari proses render di server mengalir real-time ke konsol bawah menggunakan *Server-Sent Events (SSE)*.

## Cara Menjalankan di Server / Lokal
Pastikan **Node.js (v18+)** dan **FFmpeg** (jika project video kamu membutuhkannya) sudah terpasang di server.

```bash
npm install
npm start
```

Buka browser dan akses:
```
http://localhost:3000
```
# rendy
