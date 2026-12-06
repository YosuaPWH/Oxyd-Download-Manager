/* Oxyd Download Manager — Interactive Landing Page Controller
   Zero-dependency JS: live interactive Oxyd desktop app replica, Dark/Light + 6 accents,
   EN/ID localization, scroll-spy nav, speed-aware dynamic segment simulator,
   interactive video playlist picker, crash-resume micro-demo, 11-shot gallery, and GitHub hydration. */

(function () {
  "use strict";

  const REPO = "YosuaPWH/Oxyd-Download-Manager";
  const FALLBACK_VERSION = "v1.0.0";

  const I18N = {
    en: {
      "nav.demo": "Demo",
      "nav.features": "Features",
      "nav.screenshots": "Screenshots",
      "nav.download": "Download",
      "nav.guide": "Guide",
      "nav.faq": "FAQ",
      "nav.get": "Download",

      "hero.new": "New",
      "hero.announce": "AI agents (MCP), video playlists & selective torrents",
      "hero.title1": "Split the load.",
      "hero.title2": "Keep the calm.",
      "hero.lead": "The fast, free, open-source download manager for Windows and Linux.",
      "hero.subtitle":
        "Oxyd splits every file across up to 32 dynamically rebalanced connections, catches downloads and playlists straight from your browser, refreshes expired links, and picks up from the exact last byte — even after a crash.",
      "hero.cta": "Download Oxyd",
      "hero.ctaWin": "Download for Windows",
      "hero.ctaLinux": "Download for Linux",
      "hero.allDl": "All downloads",
      "hero.tryLive": "Interact with live app",
      "hero.starGh": "Star on GitHub",
      "hero.metaPlatform": "Windows 10/11 & 64-bit Linux",
      "hero.otherPlat": "All packages",
      "hero.t1": "Free & open source (MIT)",
      "hero.t2": "21 MB tray footprint",
      "hero.t3": "No ads, no telemetry",

      "demo.accentLabel": "Live theme & 6 accents:",
      "demo.addFile": "+ Simulate download",
      "demo.pauseAll": "Pause all",
      "demo.resumeAll": "Resume all",
      "demo.liveBadge": "Interactive Preview",
      "demo.fAll": "All downloads",
      "demo.fActive": "Downloading",
      "demo.fDone": "Completed",
      "demo.fPaused": "Paused / Expired",
      "demo.catHeading": "Categories",
      "demo.cVideo": "Videos & Playlists",
      "demo.cArchive": "ISO & Archives",
      "demo.queueHeading": "Queues",
      "demo.toastTitle": "Download complete",
      "demo.refreshLink": "Refresh link",

      "stat.conn": "Parallel dynamic connections per file",
      "stat.ram": "Tray memory at ~0% idle CPU",
      "stat.sites": "Supported video & playlist sites",
      "stat.zero": "Ads, trackers, or required accounts",

      "feat.kicker": "Features",
      "feat.title": "Everything a power downloader expects. None of the baggage.",
      "feat.sub":
        "Built in Rust and Tauri around three strict rules: never lose or corrupt a download, keep idle memory tiny, and put every real workflow in one calm window.",

      "eng.kicker": "Multi-Connection Engine",
      "eng.title": "Every connection busy until the very last byte.",
      "eng.sub":
        "When one connection finishes early, Oxyd splits the slowest remaining segment proportionally by measured speed — eliminating the slow-socket tail that leaves ordinary downloaders waiting at 98%.",
      "eng.ms1": "Connections/file",
      "eng.ms2": "Direct offset writes",
      "eng.ms3": "Crash-safe SQLite",
      "eng.browser": "Browser",
      "eng.oxyd8": "Oxyd",
      "eng.oxyd16": "Turbo",
      "eng.stall": "Stall a socket",
      "eng.restart": "Run 512 MB",
      "eng.elapsed": "Time",
      "eng.splits": "Splits",
      "eng.foot1": "Sparse .oxydpart writes directly to final offsets — no slow assembly at 100%.",
      "eng.statusRun": "Simulating per-socket throttled CDN",
      "eng.statusStall": "Socket stalled — fast lanes are splitting its remaining bytes",
      "eng.statusDone": "Transfer complete — verified & atomically renamed",
      "eng.laneStalled": "Stalled",
      "eng.laneRescued": "Split",
      "eng.laneDone": "Done",

      "s2.kicker": "Browser Integration",
      "s2.title": "Every click caught. Expired links refreshed from the last byte.",
      "s2.body":
        "Downloads pause cleanly in Chrome, Edge, Brave, Vivaldi, Thorium, and Firefox 140+ while Oxyd evaluates them, falling back automatically if Oxyd is closed. When a signed cloud link expires mid-download, grab a fresh URL from the browser and continue right where it stopped.",

      "s3.kicker": "Web Videos & Playlists",
      "s3.title": "Single videos or full playlists. Exact codec, audio & subtitles.",
      "s3.body":
        "Paste any URL from YouTube, Instagram, X, TikTok, or 1,800+ sites. Pick specific playlist items, prefer H.264, VP9, or AV1, extract clean MP3/M4A audio, save embedded or standalone .srt subtitles, keep chapters, and strip sponsors with SponsorBlock.",
      "vid.title": "Playlist detected · 4 videos",

      "s4.kicker": "Built-in File Tools",
      "s4.title": "Convert, shrink to exact MB, zip, or extract — right inside Oxyd.",
      "s4.body":
        "Right-click any finished download to transcode between MP4, MKV, WebM, MP3, and M4A, compress a video to hit an exact Discord or email size cap, pack files into a ZIP, or extract ZIP archives safely with zip-slip path validation.",

      "cli.kicker": "AI Agents & Command Line",
      "cli.title": "Scriptable CLI & native MCP server for Claude, Cursor, and VS Code.",
      "cli.sub":
        "Run standalone downloads in the terminal, control the running Oxyd desktop app over its secured local pipe, or let AI coding agents queue, monitor, and inspect downloads directly via Model Context Protocol.",
      "cli.b1": "Off by default — opt in under Settings → Advanced → Local CLI & MCP control.",
      "cli.b2": "Protected by Windows owner/SYSTEM pipe DACLs and Unix 0600 sockets.",
      "cli.b3": "Safe for agents: remote commands can never delete files on disk.",
      "cli.prompt": "\"Download the Ubuntu 24.04 ISO with 16 connections and tell me when it finishes.\"",
      "cli.copy": "Copy",
      "cli.copied": "Copied",

      "bento.kicker": "And everything else you actually use",
      "b1.title": "Named queues & scheduler",
      "b1.body":
        "Create queues like \"Night\" with independent concurrency, speed caps, weekday schedules, and automatic sleep or shutdown when done.",
      "b2.title": "Site grabber & batch patterns",
      "b2.body":
        "Scan any webpage for linked archives, videos, or images — or expand patterns like `photo-[001-120].jpg` with instant preview.",
      "b3.title": "Light & dark. Six mineral accents. 80–200% zoom.",
      "b3.body":
        "Pick Oxide, Copper, Azure, Violet, Rose, or Graphite. Click any swatch below to re-theme the whole page and live app preview right now.",
      "b4.title": "Private by design",
      "b4.body": "Your download history and credentials never leave your machine.",
      "b4.c1": "Zero analytics, telemetry, or accounts",
      "b4.c2": "Windows DPAPI & Linux 0600 cookie encryption",
      "b4.c3": "Cookies never forwarded across redirects & wiped on completion",
      "b4.c4": "Every downloaded yt-dlp / ffmpeg tool verified via SHA-256",
      "b5.title": "Selective BitTorrent & FTP",
      "b5.body":
        "Pick exact files inside magnets or .torrents, add extra trackers, and resume passive FTP with REST.",
      "b6.title": "Pull the plug. Lose nothing.",
      "b6.body":
        "Every segment range is checkpointed in SQLite WAL. Power loss or reboot? Oxyd resumes cleanly from the last verified byte.",
      "b6.btn": "Pull the plug",
      "b7.title": "Out of the way",
      "b7.body":
        "Close the main window and WebView shuts down completely — leaving only the 21 MB Rust engine and optional Mini Window.",

      "gal.kicker": "Full Interface Tour",
      "gal.title": "Every window. Real app screenshots.",
      "gal.sub":
        "Inspect all 11 real screens from Oxyd — both Dark and Light main views, dialogs, queues, batch patterns, site grabber, file tools, settings, and compact windows.",
      "gal.t1": "Main (Dark)",
      "gal.t2": "Main (Light)",
      "gal.t3": "Add URL",
      "gal.t4": "Link Refresh",
      "gal.t5": "Queues",
      "gal.t6": "Batch",
      "gal.t7": "Site Grabber",
      "gal.t8": "File Tools",
      "gal.t9": "Settings",
      "gal.t10": "Progress",
      "gal.t11": "Mini Window",

      "dl.kicker": "Download",
      "dl.title": "Free. For Windows and Linux.",
      "dl.sub":
        "Download official packages from GitHub Releases and verify every installer against `SHA256SUMS.txt`. Per-user Windows NSIS and Linux AppImage update directly in-app.",
      "dl.rec": "Recommended",
      "dl.yourSys": "Your system",
      "dl.winDesc":
        "Per-user NSIS installer needs no admin rights, registers Chrome/Edge native messaging and magnet: links, and supports one-click in-app updates.",
      "dl.winNote": "Unsigned open-source build — if Windows SmartScreen appears, choose More info → Run anyway.",
      "dl.linDesc":
        "Native packages for Debian, Ubuntu, Mint, Fedora, and openSUSE — or a single portable AppImage for any 64-bit distribution.",
      "dl.linNote":
        "Use native .deb/.rpm browsers for native messaging (Flatpak/Snap sandboxes block local bridges).",
      "dl.extTitle": "Companion browser extension",
      "dl.extDesc":
        "Store-ready archives for Chrome, Edge, Brave, Vivaldi, and Firefox 140+ are bundled with every release, with live per-browser bridge checks inside Settings.",
      "dl.extGuide": "Extension setup",
      "dl.allAssets": "All release files",
      "dl.verifyTitle": "Verify your download (SHA-256)",

      "guide.kicker": "Setup Guide",
      "guide.title": "Up and running in two minutes.",
      "guide.sub":
        "Install Oxyd, connect your browser extension, and check quick fixes for common desktop quirks.",
      "guide.tsTitle": "Troubleshooting",
      "ts.q1": "Windows SmartScreen warns about an unknown publisher",
      "ts.a1":
        "Authenticode certificates are paid, so community releases are unsigned. Click \"More info\" → \"Run anyway\", or verify the file against SHA256SUMS.txt first.",
      "ts.q2": "Browser extension says \"Bridge not connected\"",
      "ts.a2":
        "Open Oxyd → Settings → Browser Extension and click \"Check & repair native host\". On unpacked Chromium loads, paste your extension ID into Settings so the native messaging manifest authorizes it.",
      "ts.q3": "Flatpak or Snap browser on Linux cannot reach Oxyd",
      "ts.a3":
        "Flatpak and Snap browser sandboxes block native messaging hosts by default. Install a native .deb or .rpm build of Chrome, Chromium, or Firefox for seamless interception.",
      "ts.q4": "Another download manager is catching clicks first",
      "ts.a4":
        "Disable other download manager browser extensions while using Oxyd, or hold Alt+Shift+O when clicking a link to bypass Oxyd for a single file.",

      "faq.title": "Questions, answered.",
      "faq.q1": "Is Oxyd really free and private?",
      "faq.a1":
        "Yes. Oxyd is released under the MIT License with zero ads, zero accounts, and zero telemetry. Session cookies are only read when needed for authenticated downloads, encrypted with DPAPI on Windows (0600 database on Linux), never forwarded across redirects, and erased immediately when a download finishes.",
      "faq.q2": "How does Oxyd resume an expired download link?",
      "faq.a2":
        "Right-click any paused or failed download and select \"Get a new link from the browser\". Oxyd opens the source page and waits; click the download link again and Oxyd attaches the fresh URL and cookies to the existing download, continuing from the last byte once the file size matches.",
      "faq.q3": "Why is tray memory only ~21 MB if it uses Tauri?",
      "faq.a3":
        "Closing Oxyd's main window destroys its WebView processes completely while keeping the pure Rust download engine alive in the system tray. Reopening the window takes about 0.1–0.2 seconds.",
      "faq.q4": "Do I need to install yt-dlp, ffmpeg, or Deno manually?",
      "faq.a4":
        "No. Oxyd fetches checksum-verified copies on demand the first time you download a web video or run a media tool, and keeps yt-dlp up to date automatically (or lets you point to your own binaries in Settings).",
      "faq.q5": "Can I build Oxyd from source myself?",
      "faq.a5":
        "Yes. Every line of Rust, Svelte, and extension code is open source on GitHub. Clone the repo and build with Node 20+, Rust, and Tauri v2 in a single command.",

      "cta.sub": "Free, open source, and ready for Windows and Linux.",
      "foot.tag": "Fast, calm, crash-safe downloads for Windows and Linux. Released under the MIT License.",
      "foot.colProd": "Product",
      "foot.colGet": "Download",
      "foot.colProj": "Project",
      "foot.releases": "GitHub Releases",
      "foot.privacy": "Privacy Policy",
      "foot.notes": "Architecture Notes",
      "foot.issues": "Issues",
      "foot.disclaimer":
        "Oxyd Download Manager is an independent open-source project and is not affiliated with, endorsed by, or derived from Internet Download Manager (Tonec Inc.)."
    },

    id: {
      "nav.demo": "Demo",
      "nav.features": "Fitur",
      "nav.screenshots": "Tangkapan Layar",
      "nav.download": "Unduh",
      "nav.guide": "Panduan",
      "nav.faq": "FAQ",
      "nav.get": "Unduh",

      "hero.new": "Baru",
      "hero.announce": "Agen AI (MCP), playlist video & torrent selektif",
      "hero.title1": "Bagi bebannya.",
      "hero.title2": "Tetap tenang.",
      "hero.lead": "Download manager cepat, gratis, dan open-source untuk Windows dan Linux.",
      "hero.subtitle":
        "Oxyd membagi tiap file hingga 32 koneksi paralel yang diseimbangkan secara dinamis, menangkap unduhan dan playlist langsung dari browser, menyegarkan tautan kedaluwarsa, dan melanjutkan dari byte terakhir — bahkan setelah crash.",
      "hero.cta": "Unduh Oxyd",
      "hero.ctaWin": "Unduh untuk Windows",
      "hero.ctaLinux": "Unduh untuk Linux",
      "hero.allDl": "Semua paket",
      "hero.tryLive": "Coba demo interaktif",
      "hero.starGh": "Star di GitHub",
      "hero.metaPlatform": "Windows 10/11 & Linux 64-bit",
      "hero.otherPlat": "Semua paket",
      "hero.t1": "Gratis & open source (MIT)",
      "hero.t2": "Hanya 21 MB RAM di tray",
      "hero.t3": "Tanpa iklan & telemetri",

      "demo.accentLabel": "Coba tema & 6 aksen langsung:",
      "demo.addFile": "+ Simulasi unduhan",
      "demo.pauseAll": "Jeda semua",
      "demo.resumeAll": "Lanjut semua",
      "demo.liveBadge": "Pratinjau Interaktif",
      "demo.fAll": "Semua unduhan",
      "demo.fActive": "Mengunduh",
      "demo.fDone": "Selesai",
      "demo.fPaused": "Dijeda / Kedaluwarsa",
      "demo.catHeading": "Kategori",
      "demo.cVideo": "Video & Playlist",
      "demo.cArchive": "ISO & Arsip",
      "demo.queueHeading": "Antrean",
      "demo.toastTitle": "Unduhan selesai",
      "demo.refreshLink": "Segarkan tautan",

      "stat.conn": "Koneksi paralel dinamis per file",
      "stat.ram": "Memori tray di ~0% CPU saat idle",
      "stat.sites": "Situs video & playlist yang didukung",
      "stat.zero": "Iklan, pelacak, atau kewajiban akun",

      "feat.kicker": "Fitur",
      "feat.title": "Semua yang diharapkan power downloader. Tanpa beban berlebih.",
      "feat.sub":
        "Dibangun dengan Rust dan Tauri berpegang pada tiga aturan: jangan pernah menghilangkan atau merusak file, jaga memori idle tetap super kecil, dan hadirkan semua alur kerja di satu jendela tenang.",

      "eng.kicker": "Mesin Multi-Koneksi",
      "eng.title": "Setiap koneksi tetap bekerja sampai byte terakhir.",
      "eng.sub":
        "Saat satu koneksi selesai lebih cepat, Oxyd membelah segmen paling lambat secara proporsional berdasarkan kecepatan nyata — menghilangkan ekor soket lambat yang bikin unduhan tersangkut di 98%.",
      "eng.ms1": "Koneksi/file",
      "eng.ms2": "Tulis offset langsung",
      "eng.ms3": "SQLite WAL aman crash",
      "eng.browser": "Browser",
      "eng.oxyd8": "Oxyd",
      "eng.oxyd16": "Turbo",
      "eng.stall": "Macetkan soket",
      "eng.restart": "Jalankan 512 MB",
      "eng.elapsed": "Waktu",
      "eng.splits": "Belahan",
      "eng.foot1": "File sparse .oxydpart ditulis langsung ke offset akhir — tanpa penggabungan lambat di 100%.",
      "eng.statusRun": "Simulasi CDN terbatas per soket",
      "eng.statusStall": "Soket melambat — jalur cepat langsung membelah sisa byte-nya",
      "eng.statusDone": "Transfer selesai — terverifikasi & diganti nama secara atomik",
      "eng.laneStalled": "Macet",
      "eng.laneRescued": "Bantu",
      "eng.laneDone": "Selesai",

      "s2.kicker": "Integrasi Browser",
      "s2.title": "Tiap klik tertangkap. Tautan kedaluwarsa lanjut dari byte terakhir.",
      "s2.body":
        "Unduhan dijeda rapi di Chrome, Edge, Brave, Vivaldi, Thorium, dan Firefox 140+ saat Oxyd mengevaluasinya, dan otomatis kembali ke browser jika Oxyd ditutup. Saat tautan kedaluwarsa di tengah jalan, ambil URL baru dari browser dan lanjutkan tanpa mengulang.",

      "s3.kicker": "Video Web & Playlist",
      "s3.title": "Video tunggal atau seluruh playlist. Pilih codec, audio & subtitle.",
      "s3.body":
        "Tempel tautan dari YouTube, Instagram, X, TikTok, atau 1.800+ situs. Pilih item playlist tertentu, utamakan H.264, VP9, atau AV1, ekstrak audio MP3/M4A, simpan subtitle tertanam atau .srt, pertahankan chapter, dan lewati sponsor lewat SponsorBlock.",
      "vid.title": "Playlist terdeteksi · 4 video",

      "s4.kicker": "Alat File Bawaan",
      "s4.title": "Konversi, perkecil ke target MB, ZIP, atau ekstrak — langsung di Oxyd.",
      "s4.body":
        "Klik kanan unduhan selesai untuk mengonversi MP4, MKV, WebM, MP3, dan M4A, mengecilkan video agar pas batas Discord/email, mengemas ZIP, atau mengekstrak arsip ZIP dengan perlindungan zip-slip.",

      "cli.kicker": "Agen AI & Command Line",
      "cli.title": "CLI skrip & server MCP bawaan untuk Claude, Cursor, dan VS Code.",
      "cli.sub":
        "Jalankan unduhan mandiri di terminal, kendalikan aplikasi desktop Oxyd lewat pipe lokal yang aman, atau izinkan agen AI mengantrekan dan memantau unduhan lewat Model Context Protocol.",
      "cli.b1": "Nonaktif secara bawaan — aktifkan di Pengaturan → Lanjutan → Kontrol CLI & MCP lokal.",
      "cli.b2": "Dilindungi oleh DACL pipe pemilik/SYSTEM di Windows dan soket 0600 di Unix.",
      "cli.b3": "Aman untuk agen AI: perintah jarak jauh tidak pernah bisa menghapus file di disk.",
      "cli.prompt": "\"Unduh ISO Ubuntu 24.04 dengan 16 koneksi lalu beri tahu kalau sudah selesai.\"",
      "cli.copy": "Salin",
      "cli.copied": "Tersalin",

      "bento.kicker": "Dan semua fitur harian yang benar-benar terpakai",
      "b1.title": "Antrean bernama & penjadwal",
      "b1.body":
        "Buat antrean seperti \"Malam\" dengan batas koneksi, batas kecepatan, jadwal harian, dan aksi sleep/shutdown otomatis.",
      "b2.title": "Site grabber & pola batch",
      "b2.body":
        "Pindai halaman web untuk semua tautan arsip, video, atau gambar — atau kembangkan pola seperti `photo-[001-120].jpg` dengan pratinjau langsung.",
      "b3.title": "Gelap & terang. Enam aksen mineral. Zoom 80–200%.",
      "b3.body":
        "Pilih Oxide, Copper, Azure, Violet, Rose, atau Graphite. Klik warna di bawah untuk langsung mengganti tema seluruh web dan pratinjau aplikasi.",
      "b4.title": "Privasi sejak desain",
      "b4.body": "Riwayat unduhan dan kredensial tidak pernah keluar dari perangkatmu.",
      "b4.c1": "Nol analitik, telemetri, atau akun",
      "b4.c2": "Enkripsi cookie DPAPI di Windows & 0600 di Linux",
      "b4.c3": "Cookie tidak diteruskan saat redirect & langsung dihapus saat selesai",
      "b4.c4": "Setiap biner yt-dlp / ffmpeg diverifikasi dengan SHA-256",
      "b5.title": "BitTorrent selektif & FTP",
      "b5.body":
        "Pilih file tertentu di dalam magnet/.torrent, tambah tracker kustom, dan lanjutkan FTP pasif dengan REST.",
      "b6.title": "Cabut listrik. Tidak ada yang hilang.",
      "b6.body":
        "Setiap rentang segmen dicatat di SQLite WAL. Listrik padam atau restart? Oxyd lanjut rapi dari byte terakhir yang terverifikasi.",
      "b6.btn": "Simulasikan crash",
      "b7.title": "Ringkas & tidak mengganggu",
      "b7.body":
        "Tutup jendela utama dan WebView dimatikan total — menyisakan mesin Rust 21 MB dan Mini Window opsional.",

      "gal.kicker": "Tur Antarmuka Lengkap",
      "gal.title": "Semua jendela. Tangkapan layar asli aplikasi.",
      "gal.sub":
        "Lihat seluruh 11 layar asli Oxyd — tampilan utama Gelap dan Terang, dialog, antrean, pola batch, site grabber, alat file, pengaturan, hingga jendela mini.",
      "gal.t1": "Utama (Gelap)",
      "gal.t2": "Utama (Terang)",
      "gal.t3": "Tambah URL",
      "gal.t4": "Segarkan Tautan",
      "gal.t5": "Antrean",
      "gal.t6": "Batch",
      "gal.t7": "Site Grabber",
      "gal.t8": "Alat File",
      "gal.t9": "Pengaturan",
      "gal.t10": "Progres",
      "gal.t11": "Jendela Mini",

      "dl.kicker": "Unduh",
      "dl.title": "Gratis. Untuk Windows dan Linux.",
      "dl.sub":
        "Unduh paket resmi dari GitHub Releases dan verifikasi tiap installer dengan `SHA256SUMS.txt`. Installer NSIS Windows per-pengguna dan AppImage Linux mendukung pembaruan langsung.",
      "dl.rec": "Disarankan",
      "dl.yourSys": "Sistem kamu",
      "dl.winDesc":
        "Installer NSIS per-pengguna tanpa hak admin, otomatis mendaftarkan native messaging Chrome/Edge dan tautan magnet:, serta mendukung pembaruan sekali klik.",
      "dl.winNote": "Build open-source tanpa sertifikat berbayar — jika Windows SmartScreen muncul, pilih More info → Run anyway.",
      "dl.linDesc":
        "Paket native untuk Debian, Ubuntu, Mint, Fedora, dan openSUSE — atau satu AppImage portabel untuk distro 64-bit mana pun.",
      "dl.linNote":
        "Gunakan browser native .deb/.rpm untuk native messaging (sandbox Flatpak/Snap memblokir bridge lokal).",
      "dl.extTitle": "Ekstensi browser pendamping",
      "dl.extDesc":
        "Paket siap-toko untuk Chrome, Edge, Brave, Vivaldi, dan Firefox 140+ disertakan di setiap rilis, lengkap dengan pemeriksaan status bridge per browser di Pengaturan.",
      "dl.extGuide": "Panduan ekstensi",
      "dl.allAssets": "Semua file rilis",
      "dl.verifyTitle": "Verifikasi unduhan (SHA-256)",

      "guide.kicker": "Panduan Pemasangan",
      "guide.title": "Siap jalan dalam dua menit.",
      "guide.sub":
        "Pasang Oxyd, hubungkan ekstensi browser, dan lihat solusi cepat untuk kendala umum.",
      "guide.tsTitle": "Pemecahan Masalah",
      "ts.q1": "Windows SmartScreen menampilkan peringatan publisher tidak dikenal",
      "ts.a1":
        "Sertifikat Authenticode berbayar, jadi rilis komunitas belum ditandatangani. Klik \"More info\" → \"Run anyway\", atau cek dulu hash-nya dengan SHA256SUMS.txt.",
      "ts.q2": "Ekstensi browser menampilkan \"Bridge not connected\"",
      "ts.a2":
        "Buka Oxyd → Pengaturan → Ekstensi Browser lalu klik \"Periksa & perbaiki native host\". Untuk ekstensi Chromium unpacked, tempel ID ekstensi di Pengaturan agar diizinkan manifest native messaging.",
      "ts.q3": "Browser Flatpak atau Snap di Linux tidak terhubung ke Oxyd",
      "ts.a3":
        "Sandbox Flatpak dan Snap memblokir native messaging host secara bawaan. Pasang browser paket native .deb atau .rpm agar penangkapan unduhan berjalan lancar.",
      "ts.q4": "Download manager lain menangkap klik lebih dulu",
      "ts.a4":
        "Nonaktifkan ekstensi download manager lain saat memakai Oxyd, atau tahan Alt+Shift+O saat mengeklik tautan untuk melewati Oxyd khusus file tersebut.",

      "faq.title": "Pertanyaan yang sering diajukan.",
      "faq.q1": "Apakah Oxyd benar-benar gratis dan menjaga privasi?",
      "faq.a1":
        "Ya. Oxyd dirilis dengan Lisensi MIT tanpa iklan, tanpa akun, dan tanpa telemetri. Cookie sesi hanya dibaca saat dibutuhkan untuk unduhan terautentikasi, dienkripsi DPAPI di Windows (database 0600 di Linux), tidak pernah diteruskan saat redirect, dan langsung dihapus saat selesai.",
      "faq.q2": "Bagaimana Oxyd melanjutkan tautan unduhan yang kedaluwarsa?",
      "faq.a2":
        "Klik kanan unduhan yang dijeda atau gagal lalu pilih \"Ambil tautan baru dari browser\". Oxyd membuka halaman sumber dan menunggu; klik ulang tautan unduhannya dan Oxyd memasangkan URL serta cookie baru untuk lanjut dari byte terakhir.",
      "faq.q3": "Kenapa memori di tray hanya ~21 MB padahal memakai Tauri?",
      "faq.a3":
        "Menutup jendela utama Oxyd mematikan proses WebView sepenuhnya sementara mesin unduhan Rust murni tetap hidup di system tray. Membuka jendela kembali hanya butuh sekitar 0,1–0,2 detik.",
      "faq.q4": "Apakah saya harus memasang yt-dlp, ffmpeg, atau Deno secara manual?",
      "faq.a4":
        "Tidak. Oxyd mengunduh salinan terverifikasi checksum secara otomatis saat pertama kali Anda mengunduh video web atau memakai alat media, dan menjaga yt-dlp tetap mutakhir secara otomatis.",
      "faq.q5": "Bisakah saya membangun Oxyd sendiri dari source code?",
      "faq.a5":
        "Ya. Seluruh kode Rust, Svelte, dan ekstensi tersedia terbuka di GitHub. Clone repositori lalu build dengan Node 20+, Rust, dan Tauri v2 dalam satu perintah.",

      "cta.sub": "Gratis, open source, dan siap untuk Windows serta Linux.",
      "foot.tag": "Unduhan cepat, tenang, dan aman dari crash untuk Windows dan Linux. Lisensi MIT.",
      "foot.colProd": "Produk",
      "foot.colGet": "Unduh",
      "foot.colProj": "Proyek",
      "foot.releases": "GitHub Releases",
      "foot.privacy": "Kebijakan Privasi",
      "foot.notes": "Catatan Arsitektur",
      "foot.issues": "Laporan Masalah",
      "foot.disclaimer":
        "Oxyd Download Manager adalah proyek open-source independen dan tidak berafiliasi dengan, didukung oleh, atau berasal dari Internet Download Manager (Tonec Inc.)."
    }
  };

  const GALLERY_SHOTS = [
    {
      key: "downloads-dark",
      src: "assets/screenshots/downloads-dark.png",
      titleEn: "Main Window (Dark)",
      titleId: "Jendela Utama (Gelap)",
      en: "Virtualized download list, sidebar categories & queues, and one live copper-to-patina lane per connection.",
      id: "Daftar unduhan tervirtualisasi, kategori & antrean di sidebar, serta satu jalur warna per koneksi."
    },
    {
      key: "downloads-light",
      src: "assets/screenshots/downloads-light.png",
      titleEn: "Main Window (Light)",
      titleId: "Jendela Utama (Terang)",
      en: "Daylight mineral patina theme with crisp contrast and JetBrains Mono tabular figures.",
      id: "Tema siang mineral patina dengan kontras tajam dan angka tabular JetBrains Mono."
    },
    {
      key: "add-url",
      src: "assets/screenshots/add-url-dark.png",
      titleEn: "Add URL Dialog",
      titleId: "Dialog Tambah URL",
      en: "Smart Add URL detects file sizes, web video qualities, playlists, subtitles, and torrent metadata.",
      id: "Dialog Tambah URL mendeteksi ukuran file, kualitas video web, playlist, subtitle, dan metadata torrent."
    },
    {
      key: "link-refresh",
      src: "assets/screenshots/link-refresh-dark.png",
      titleEn: "Expired Link Refresh",
      titleId: "Segarkan Tautan Kedaluwarsa",
      en: "Attach a fresh signed URL and cookies from your browser to resume from the exact last downloaded byte.",
      id: "Pasangkan URL dan cookie baru dari browser untuk melanjutkan tepat dari byte terakhir."
    },
    {
      key: "queue",
      src: "assets/screenshots/queue-dark.png",
      titleEn: "Queues & Scheduler",
      titleId: "Antrean & Penjadwal",
      en: "Named queues with independent concurrency, bandwidth limits, weekday schedules, and auto-shutdown.",
      id: "Antrean bernama dengan batas koneksi, batas kecepatan, jadwal harian, dan shutdown otomatis."
    },
    {
      key: "batch",
      src: "assets/screenshots/batch-dark.png",
      titleEn: "Batch URL Expander",
      titleId: "Pembuat Batch URL",
      en: "Preview numeric and alphabetic URL ranges like photo-[001-120].jpg before queueing them together.",
      id: "Pratinjau rentang URL angka/huruf seperti photo-[001-120].jpg sebelum diantrekan bersamaan."
    },
    {
      key: "grabber",
      src: "assets/screenshots/grabber-dark.png",
      titleEn: "Site Grabber",
      titleId: "Site Grabber",
      en: "Crawl any webpage and filter linked archives, videos, images, or documents to download in bulk.",
      id: "Pindai halaman web mana saja lalu saring tautan arsip, video, gambar, atau dokumen untuk diunduh massal."
    },
    {
      key: "tools",
      src: "assets/screenshots/tools-dark.png",
      titleEn: "Built-in File Tools",
      titleId: "Alat File Bawaan",
      en: "Convert media formats, shrink videos to exact MB targets, create ZIPs, or extract archives safely.",
      id: "Konversi format media, perkecil video ke target MB, buat ZIP, atau ekstrak arsip dengan aman."
    },
    {
      key: "settings",
      src: "assets/screenshots/settings-page-dark.png",
      titleEn: "Settings & Appearance",
      titleId: "Pengaturan & Tampilan",
      en: "Theme & 6-accent studio, browser bridge health checks, in-app updater, proxy chip, and 30-day statistics.",
      id: "Pengaturan tema & 6 aksen, pemeriksaan bridge browser, pembaruan dalam aplikasi, proxy, dan statistik 30 hari."
    },
    {
      key: "progress",
      src: "assets/screenshots/progress-window-dark.png",
      titleEn: "Per-Download Progress Window",
      titleId: "Jendela Progres Per Unduhan",
      en: "Classic IDM-inspired progress window showing live segment bars, transfer rate, and post-completion actions.",
      id: "Jendela progres bergaya IDM lengkap dengan bilah segmen, kecepatan transfer, dan aksi selesai."
    },
    {
      key: "mini",
      src: "assets/screenshots/mini-window-dark.png",
      titleEn: "Always-on-Top Mini Window",
      titleId: "Jendela Mini Always-on-Top",
      en: "Compact floating widget with live speed sparkline while the main window stays closed at 21 MB RAM.",
      id: "Widget mengambang ringkas dengan grafik kecepatan saat jendela utama ditutup di 21 MB RAM."
    }
  ];

  const GUIDE_STEPS = {
    chromium: {
      en: [
        "Download and run Oxyd-Setup-*.exe (Windows) or install the .deb/.rpm package on Linux.",
        "Open Oxyd once — it automatically registers the Chromium native messaging host for Chrome and Edge.",
        "Download oxyd-extension-store.zip from GitHub Releases, unzip it, open chrome://extensions (or edge://extensions), enable Developer mode, and click Load unpacked.",
        "Copy the Extension ID into Oxyd → Settings → Browser Extension and click Save. The extension popup will turn green (Connected)."
      ],
      id: [
        "Unduh dan jalankan Oxyd-Setup-*.exe (Windows) atau pasang paket .deb/.rpm di Linux.",
        "Buka Oxyd sekali — aplikasi otomatis mendaftarkan native messaging host untuk Chrome dan Edge.",
        "Unduh oxyd-extension-store.zip dari GitHub Releases, ekstrak, buka chrome://extensions (atau edge://extensions), aktifkan Developer mode, lalu klik Load unpacked.",
        "Salin Extension ID ke Oxyd → Pengaturan → Ekstensi Browser lalu simpan. Popup ekstensi akan berubah hijau (Terhubung)."
      ]
    },
    brave: {
      en: [
        "Install Oxyd and launch it once so the native bridge binary is placed on disk.",
        "Open brave://extensions (or vivaldi://extensions), enable Developer mode, and load the unpacked Chromium extension folder.",
        "Open Oxyd → Settings → Browser Extension, paste the extension ID, and click Check & repair native host.",
        "Hold Alt+Shift+O on any download link whenever you want the browser to handle a single file natively."
      ],
      id: [
        "Pasang Oxyd dan jalankan sekali agar biner native bridge terpasang di sistem.",
        "Buka brave://extensions (atau vivaldi://extensions), aktifkan Developer mode, lalu muat folder ekstensi Chromium.",
        "Buka Oxyd → Pengaturan → Ekstensi Browser, tempel ID ekstensi, lalu klik Periksa & perbaiki native host.",
        "Tahan Alt+Shift+O saat mengeklik tautan kapan pun ingin browser mengunduh satu file secara langsung."
      ]
    },
    firefox: {
      en: [
        "Install Oxyd (v0.4.0+ registers the Firefox native messaging manifest automatically on Windows and Linux).",
        "Download oxyd-extension-firefox.zip from GitHub Releases (supports Firefox 140+ with zero data collection).",
        "Install via Add-ons Manager (about:addons) or load temporarily via about:debugging for local testing.",
        "Confirm Connected status in the toolbar popup — Oxyd pauses downloads while inspecting and falls back cleanly if closed."
      ],
      id: [
        "Pasang Oxyd (v0.4.0+ otomatis mendaftarkan manifest native messaging Firefox di Windows dan Linux).",
        "Unduh oxyd-extension-firefox.zip dari GitHub Releases (mendukung Firefox 140+ tanpa pengumpulan data).",
        "Pasang lewat Add-ons Manager (about:addons) atau muat sementara via about:debugging untuk pengujian lokal.",
        "Pastikan status Terhubung di popup toolbar — Oxyd menjeda unduhan saat mengevaluasi dan otomatis kembali ke browser jika ditutup."
      ]
    }
  };

  const CODE_SNIPPETS = {
    mcp: `// Add to Claude Desktop, Cursor, or VS Code MCP config
{
  "mcpServers": {
    "oxyd": {
      "command": "oxyd-cli",
      "args": ["mcp"]
    }
  }
}

// Tools exposed over stdio (opt-in, zero disk-delete permissions):
// list_downloads · get_download · add_download
// pause_download · resume_download · cancel_download · get_stats`,

    remote: `# Control the running Oxyd desktop app over its secured local pipe
oxyd-cli remote list --status active
oxyd-cli remote add https://releases.ubuntu.com/24.04/ubuntu.iso \\
  --connections 16
oxyd-cli remote pause <download-id>
oxyd-cli remote resume <download-id>
oxyd-cli remote stats`,

    standalone: `# Run a standalone multi-connection download straight from the terminal
oxyd-cli download https://example.com/archive.tar.zst \\
  --connections 16 \\
  --output ~/Downloads/archive.tar.zst

# Resume automatically picks up the existing .oxydpart file`
  };

  const state = {
    lang: document.documentElement.lang === "id" ? "id" : "en",
    theme: document.documentElement.dataset.theme === "light" ? "light" : "dark",
    accent: document.documentElement.dataset.accent || "oxide",
    shot: "downloads-dark",
    code: "mcp",
    guide: "chromium",
    os: detectOS(),
    releaseAssets: null
  };

  function detectOS() {
    const ua = (navigator.userAgent || "").toLowerCase();
    const plat = (navigator.platform || "").toLowerCase();
    if (ua.includes("win") || plat.includes("win")) return "windows";
    if (ua.includes("linux") || plat.includes("linux")) return "linux";
    return "other";
  }

  function t(key) {
    return (I18N[state.lang] && I18N[state.lang][key]) || I18N.en[key] || key;
  }

  function renderTextWithCode(el, text) {
    if (!text.includes("`")) {
      el.textContent = text;
      return;
    }
    el.textContent = "";
    text.split("`").forEach((part, idx) => {
      if (idx % 2 === 1) {
        const code = document.createElement("code");
        code.textContent = part;
        el.appendChild(code);
      } else if (part) {
        el.appendChild(document.createTextNode(part));
      }
    });
  }

  function laneColorVar(idx) {
    return `var(--lane-${(idx % 8) + 1})`;
  }

  // Theme & Accent Switching (Live-themes page + interactive Oxyd preview with zero broken images)
  function applyTheme(theme) {
    state.theme = theme === "light" ? "light" : "dark";
    document.documentElement.dataset.theme = state.theme;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute("content", state.theme === "light" ? "#e6eae9" : "#0a0c0c");

    // Gently mirror Main (Dark/Light) in the gallery if user is viewing the main shot.
    if (state.shot === "downloads-dark" && state.theme === "light") {
      renderGallery("downloads-light");
    } else if (state.shot === "downloads-light" && state.theme === "dark") {
      renderGallery("downloads-dark");
    }
    try {
      localStorage.setItem("oxyd.site.theme", state.theme);
    } catch (_) {}
  }

  function applyAccent(accent) {
    if (!/^(oxide|copper|azure|violet|rose|graphite)$/.test(accent)) return;
    state.accent = accent;
    document.documentElement.dataset.accent = accent;
    document.querySelectorAll("[data-set-accent]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.setAccent === accent));
    });
    try {
      localStorage.setItem("oxyd.site.accent", accent);
    } catch (_) {}
  }

  function applyLanguage(lang) {
    state.lang = lang === "id" ? "id" : "en";
    document.documentElement.lang = state.lang;
    const langBtn = document.getElementById("lang-toggle");
    if (langBtn) langBtn.textContent = state.lang.toUpperCase();

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.dataset.i18n;
      if (key) renderTextWithCode(el, t(key));
    });

    updatePrimaryCta();
    renderGallery(state.shot);
    renderGuide(state.guide);
    demoRenderList();
    demoRenderDrawer();
    simUpdateStatusText();
    try {
      localStorage.setItem("oxyd.site.lang", state.lang);
    } catch (_) {}
  }

  function updatePrimaryCta() {
    const primary = document.getElementById("primary-dl");
    const label = document.getElementById("primary-dl-label");
    const finalDl = document.getElementById("final-dl");
    const winCard = document.getElementById("card-windows");
    const linCard = document.getElementById("card-linux");
    const winBadge = document.getElementById("win-badge");
    const linBadge = document.getElementById("lin-badge");
    const shaCode = document.getElementById("sha-code");

    if (state.os === "windows") {
      if (label) label.textContent = t("hero.ctaWin");
      if (finalDl) finalDl.textContent = t("hero.ctaWin");
      if (primary && state.releaseAssets && state.releaseAssets.winExe) primary.href = state.releaseAssets.winExe;
      if (finalDl && state.releaseAssets && state.releaseAssets.winExe) finalDl.href = state.releaseAssets.winExe;
      if (winCard) winCard.classList.add("featured");
      if (linCard) linCard.classList.remove("featured");
      if (winBadge) winBadge.textContent = t("dl.yourSys");
      if (shaCode) {
        shaCode.textContent =
          "Get-FileHash .\\Oxyd-Setup-*.exe -Algorithm SHA256\n# Compare with SHA256SUMS.txt on GitHub Releases";
      }
    } else if (state.os === "linux") {
      if (label) label.textContent = t("hero.ctaLinux");
      if (finalDl) finalDl.textContent = t("hero.ctaLinux");
      if (primary && state.releaseAssets && state.releaseAssets.linAppImage) primary.href = state.releaseAssets.linAppImage;
      if (finalDl && state.releaseAssets && state.releaseAssets.linAppImage) finalDl.href = state.releaseAssets.linAppImage;
      if (linCard) linCard.classList.add("featured");
      if (winCard) winCard.classList.remove("featured");
      if (linBadge) {
        linBadge.textContent = t("dl.yourSys");
        linBadge.classList.add("accent");
      }
      if (shaCode) {
        shaCode.textContent =
          "sha256sum -c SHA256SUMS.txt --ignore-missing\n# Verify your downloaded .deb, .rpm, or AppImage";
      }
    } else {
      if (label) label.textContent = t("hero.cta");
      if (finalDl) finalDl.textContent = t("hero.cta");
      if (winCard) winCard.classList.add("featured");
    }
  }

  // Hydrate GitHub Stars + Latest Release direct assets (cached 5 min in sessionStorage to respect rate limits)
  async function hydrateGitHub() {
    const CACHE_KEY = "oxyd.site.ghCache.v1";
    const applyGhData = (starsCount, tagName, assets) => {
      if (typeof starsCount === "number") {
        const stars = starsCount >= 1000 ? `${(starsCount / 1000).toFixed(1)}k` : String(starsCount);
        const navS = document.getElementById("nav-stars");
        const heroS = document.getElementById("hero-stars");
        if (navS) navS.textContent = stars;
        if (heroS) heroS.textContent = stars;
      }
      if (tagName) {
        const verEl = document.getElementById("latest-ver");
        if (verEl) verEl.textContent = tagName;
      }
      if (assets && typeof assets === "object") {
        state.releaseAssets = assets;
        [
          ["dl-win-exe", assets.winExe],
          ["dl-win-msi", assets.winMsi],
          ["dl-lin-deb", assets.linDeb],
          ["dl-lin-rpm", assets.linRpm],
          ["dl-lin-appimage", assets.linAppImage]
        ].forEach(([id, url]) => {
          const a = document.getElementById(id);
          if (a && url) a.href = url;
        });
        updatePrimaryCta();
      }
    };

    try {
      const raw = sessionStorage.getItem(CACHE_KEY);
      if (raw) {
        const cached = JSON.parse(raw);
        if (cached && Date.now() - cached.ts < 5 * 60 * 1000) {
          applyGhData(cached.stars, cached.tag, cached.assets);
          return;
        }
      }
    } catch (_) {}

    try {
      const [repoRes, relRes] = await Promise.all([
        fetch(`https://api.github.com/repos/${REPO}`, { headers: { Accept: "application/vnd.github+json" } }),
        fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { Accept: "application/vnd.github+json" } })
      ]);

      let starsCount = null;
      let tagName = null;
      let releaseAssets = null;

      if (repoRes.ok) {
        const repoData = await repoRes.json();
        if (repoData && typeof repoData.stargazers_count === "number") {
          starsCount = repoData.stargazers_count;
        }
      }

      if (relRes.ok) {
        const data = await relRes.json();
        if (data && data.tag_name) {
          tagName = data.tag_name;
          const assets = Array.isArray(data.assets) ? data.assets : [];
          const findUrl = (re) => {
            const hit = assets.find((a) => re.test(a.name || ""));
            return hit ? hit.browser_download_url : null;
          };
          releaseAssets = {
            winExe: findUrl(/setup\.exe$/i) || findUrl(/\.exe$/i),
            winMsi: findUrl(/\.msi$/i),
            linDeb: findUrl(/\.deb$/i),
            linRpm: findUrl(/\.rpm$/i),
            linAppImage: findUrl(/\.AppImage$/i)
          };
        }
      }

      applyGhData(starsCount, tagName, releaseAssets);
      if (tagName || starsCount !== null) {
        try {
          sessionStorage.setItem(
            CACHE_KEY,
            JSON.stringify({ ts: Date.now(), stars: starsCount, tag: tagName, assets: releaseAssets })
          );
        } catch (_) {}
      }
    } catch (_) {
      const verEl = document.getElementById("latest-ver");
      if (verEl && !verEl.textContent) verEl.textContent = FALLBACK_VERSION;
    }
  }

  // =========================================================================
  // 1. Live Interactive Oxyd Desktop App Showcase
  // =========================================================================
  const EXTRA_FILES = [
    { name: "Fedora-Workstation-Live-x86_64-42.iso", ext: "ISO", cat: "archive", sizeGb: 2.34, conns: 16, baseSpeed: 44.2 },
    { name: "Llama-3.3-70B-Instruct-Q4_K_M.gguf", ext: "GGUF", cat: "archive", sizeGb: 4.86, conns: 16, baseSpeed: 56.5 },
    { name: "RustConf-2026-Keynote-4K-AV1.mkv", ext: "MKV", cat: "video", sizeGb: 1.42, conns: 8, baseSpeed: 22.8 }
  ];

  const demo = {
    filter: "all",
    search: "",
    selectedId: 1,
    pausedAll: false,
    extraIdx: 0,
    sparkHistory: [42, 58, 64, 72, 68, 84, 91, 88, 96, 94, 95],
    items: [
      {
        id: 1,
        name: "ubuntu-24.04.2-desktop-amd64.iso",
        ext: "ISO",
        cat: "archive",
        sizeGb: 5.72,
        pct: 46.4,
        speed: 52.4,
        baseSpeed: 52.4,
        conns: 16,
        status: "active",
        lanes: [68, 52, 74, 41, 63, 55, 49, 71]
      },
      {
        id: 2,
        name: "Blender-4.3-Studio-Assets.tar.zst",
        ext: "ZST",
        cat: "archive",
        sizeGb: 2.18,
        pct: 71.2,
        speed: 28.1,
        baseSpeed: 28.1,
        conns: 8,
        status: "active",
        lanes: [82, 76, 68, 71, 64, 79, 85, 66]
      },
      {
        id: 3,
        name: "4K HDR Rust Engine Deep Dive [AV1 + .srt].mp4",
        ext: "MP4",
        cat: "video",
        sizeGb: 1.14,
        pct: 33.8,
        speed: 14.3,
        baseSpeed: 14.3,
        conns: 8,
        status: "active",
        lanes: [44, 38, 29, 31, 41, 25, 36, 33]
      },
      {
        id: 4,
        name: "Debian-12.9-DVD-Collection.torrent",
        ext: "TORRENT",
        cat: "torrent",
        sizeGb: 3.84,
        pct: 100,
        speed: 0,
        baseSpeed: 0,
        conns: 8,
        status: "done",
        lanes: [100, 100, 100, 100, 100, 100, 100, 100]
      },
      {
        id: 5,
        name: "Signed-Cloud-Backup-2026.zip",
        ext: "ZIP",
        cat: "archive",
        sizeGb: 1.92,
        pct: 61.5,
        speed: 0,
        baseSpeed: 31.6,
        conns: 8,
        status: "expired",
        lanes: [62, 61, 64, 59, 63, 60, 62, 61]
      }
    ]
  };

  function demoFilteredItems() {
    const q = demo.search.trim().toLowerCase();
    return demo.items.filter((it) => {
      if (demo.filter === "active" && it.status !== "active") return false;
      if (demo.filter === "done" && it.status !== "done") return false;
      if (demo.filter === "paused" && it.status !== "paused" && it.status !== "expired") return false;
      if (demo.filter === "video" && it.cat !== "video") return false;
      if (demo.filter === "torrent" && it.cat !== "torrent") return false;
      if (demo.filter === "archive" && it.cat !== "archive") return false;
      if (q && !it.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }

  function demoUpdateCounts() {
    const cAll = document.getElementById("cnt-all");
    const cAct = document.getElementById("cnt-active");
    const cDone = document.getElementById("cnt-done");
    const cPaused = document.getElementById("cnt-paused");
    const activeCount = demo.items.filter((i) => i.status === "active").length;
    if (cAll) cAll.textContent = String(demo.items.length);
    if (cAct) cAct.textContent = String(activeCount);
    if (cDone) cDone.textContent = String(demo.items.filter((i) => i.status === "done").length);
    if (cPaused) cPaused.textContent = String(demo.items.filter((i) => i.status === "paused" || i.status === "expired").length);
    const miniCnt = document.getElementById("float-mini-count");
    if (miniCnt) miniCnt.textContent = `${activeCount} active`;
  }

  function demoRenderList() {
    const listEl = document.getElementById("demo-list");
    if (!listEl) return;
    const rows = demoFilteredItems();
    listEl.textContent = "";

    rows.forEach((it) => {
      const row = document.createElement("div");
      row.className = it.id === demo.selectedId ? "dl-row selected" : "dl-row";
      row.setAttribute("role", "option");
      row.setAttribute("aria-selected", String(it.id === demo.selectedId));
      row.addEventListener("click", () => {
        demo.selectedId = it.id;
        demoRenderList();
        demoRenderDrawer();
      });

      // Column 1: File name
      const col1 = document.createElement("div");
      col1.className = "dl-name-col";
      const nameDiv = document.createElement("div");
      nameDiv.className = "dl-name";
      const extSpan = document.createElement("span");
      extSpan.className = "dl-ext num";
      extSpan.textContent = it.ext;
      const txt = document.createElement("span");
      txt.textContent = it.name;
      nameDiv.appendChild(extSpan);
      nameDiv.appendChild(txt);

      const sub = document.createElement("div");
      sub.className = "dl-sub num";
      const doneGb = (it.sizeGb * (it.pct / 100)).toFixed(2);
      sub.textContent = `${doneGb} / ${it.sizeGb.toFixed(2)} GB · ${it.conns} conn`;
      col1.appendChild(nameDiv);
      col1.appendChild(sub);

      // Column 2: Multi-colored segment bar
      const col2 = document.createElement("div");
      col2.className = "dl-prog-col";
      const bar = document.createElement("div");
      bar.className = "seg-bar";
      it.lanes.forEach((lp, idx) => {
        const seg = document.createElement("i");
        seg.style.width = `${(lp / it.lanes.length).toFixed(2)}%`;
        seg.style.background = it.status === "done" ? "var(--ok)" : laneColorVar(idx);
        bar.appendChild(seg);
      });
      const pm = document.createElement("div");
      pm.className = "dl-prog-meta num";
      const pmLeft = document.createElement("span");
      pmLeft.textContent = `${it.pct.toFixed(1)}%`;
      const pmRight = document.createElement("span");
      pmRight.textContent = it.status === "active" && it.speed > 0.1
        ? `${Math.max(1, Math.round(((it.sizeGb * (1 - it.pct / 100)) * 1024) / it.speed))}s`
        : it.status === "done" ? "✓" : "—";
      pm.appendChild(pmLeft);
      pm.appendChild(pmRight);
      col2.appendChild(bar);
      col2.appendChild(pm);

      // Column 3: Speed
      const col3 = document.createElement("div");
      col3.className = "dl-speed-col num";
      col3.textContent = it.status === "active" ? `${it.speed.toFixed(1)} MB/s` : "—";

      // Column 4: Status (interactive Refresh link for expired item!)
      const col4 = document.createElement("div");
      col4.className = "dl-status-col";
      if (it.status === "expired") {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "status-chip expired";
        btn.textContent = t("demo.refreshLink");
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          it.status = "active";
          it.speed = it.baseSpeed;
          demo.selectedId = it.id;
          demoUpdateCounts();
          demoRenderList();
          demoRenderDrawer();
        });
        col4.appendChild(btn);
      } else {
        const chip = document.createElement("span");
        chip.className = `status-chip ${it.status}`;
        chip.textContent =
          it.status === "active"
            ? state.lang === "id" ? "Aktif" : "Active"
            : it.status === "done"
            ? state.lang === "id" ? "Selesai" : "Done"
            : state.lang === "id" ? "Dijeda" : "Paused";
        col4.appendChild(chip);
      }

      row.appendChild(col1);
      row.appendChild(col2);
      row.appendChild(col3);
      row.appendChild(col4);
      listEl.appendChild(row);
    });

    demoUpdateCounts();
  }

  function demoRenderDrawer() {
    const it = demo.items.find((x) => x.id === demo.selectedId) || demo.items[0];
    if (!it) return;
    const nameEl = document.getElementById("drawer-name");
    const metaEl = document.getElementById("drawer-meta");
    const lanesEl = document.getElementById("drawer-lanes");
    const actBtn = document.getElementById("drawer-action-btn");

    if (nameEl) nameEl.textContent = it.name;
    if (metaEl) {
      metaEl.textContent =
        it.status === "done"
          ? `${it.sizeGb.toFixed(2)} GB · Verified & saved`
          : it.status === "expired"
          ? "HTTP 403 link expired at 61.5% — click Refresh link to resume from last byte"
          : `${it.conns} parallel connections · ${it.speed.toFixed(1)} MB/s · SQLite WAL`;
    }
    if (actBtn) {
      actBtn.textContent =
        it.status === "active"
          ? state.lang === "id" ? "Jeda" : "Pause"
          : it.status === "done"
          ? state.lang === "id" ? "Ulangi" : "Replay"
          : state.lang === "id" ? "Lanjut" : "Resume";
    }

    if (lanesEl) {
      lanesEl.textContent = "";
      it.lanes.forEach((lp, idx) => {
        const card = document.createElement("div");
        card.className = "mini-lane";
        const top = document.createElement("div");
        top.className = "mini-lane-top num";
        const lId = document.createElement("span");
        lId.textContent = `#${idx + 1}`;
        const lPct = document.createElement("span");
        lPct.textContent = `${Math.round(lp)}%`;
        top.appendChild(lId);
        top.appendChild(lPct);

        const bar = document.createElement("div");
        bar.className = "mini-lane-bar";
        const fill = document.createElement("i");
        fill.style.width = `${Math.min(100, lp).toFixed(1)}%`;
        fill.style.background = it.status === "done" ? "var(--ok)" : laneColorVar(idx);
        bar.appendChild(fill);

        card.appendChild(top);
        card.appendChild(bar);
        lanesEl.appendChild(card);
      });
    }
  }

  function demoTick() {
    let totalSpeed = 0;
    demo.items.forEach((it) => {
      if (it.status !== "active") return;
      const jitter = (Math.random() - 0.48) * 3.8;
      it.speed = Math.max(6, Math.min(it.baseSpeed * 1.32, it.speed * 0.78 + (it.baseSpeed + jitter) * 0.22));
      totalSpeed += it.speed;

      // Advance each lane realistically; loop smoothly back to ~12% when an active demo file reaches 100%
      // so the showcase stays continuously alive without distracting restarts.
      let sum = 0;
      for (let i = 0; i < it.lanes.length; i++) {
        const inc = (it.speed / (it.sizeGb * 180)) * (0.7 + Math.random() * 0.7);
        it.lanes[i] = Math.min(100, it.lanes[i] + inc);
        sum += it.lanes[i];
      }
      it.pct = sum / it.lanes.length;
      if (it.pct >= 99.6) {
        it.pct = 14 + Math.random() * 8;
        it.lanes = it.lanes.map(() => 10 + Math.random() * 14);
      }
    });

    const totalEl = document.getElementById("app-total-speed");
    const miniEl = document.getElementById("float-mini-speed");
    const speedTxt = `${totalSpeed.toFixed(1)} MB/s`;
    if (totalEl) totalEl.textContent = speedTxt;
    if (miniEl) miniEl.textContent = speedTxt;

    // Update sparkline SVG on floating Mini Window
    demo.sparkHistory.push(Math.min(120, Math.max(4, totalSpeed)));
    if (demo.sparkHistory.length > 11) demo.sparkHistory.shift();
    const pts = demo.sparkHistory.map((v, i) => {
      const x = i * 20;
      const y = Math.round(33 - (v / 120) * 28);
      return `${x} ${y}`;
    });
    const lineD = "M" + pts.join(" L");
    const areaD = `${lineD} L200 36 L0 36 Z`;
    const sl = document.getElementById("float-spark-line");
    const sa = document.getElementById("float-spark-area");
    if (sl) sl.setAttribute("d", lineD);
    if (sa) sa.setAttribute("d", areaD);

    demoRenderList();
    demoRenderDrawer();
  }

  // =========================================================================
  // 2. Speed-Aware Dynamic Segment Simulator (#engine)
  // =========================================================================
  const TOTAL_MB = 512;
  const MIN_SPLIT_MB = 6;
  const sim = {
    connCount: 8,
    running: false,
    done: false,
    elapsed: 0,
    splits: 0,
    stalledNoticeUntil: 0,
    rafId: 0,
    lastTs: 0,
    lanes: [],
    completedBlocks: []
  };

  function simBuild(connCount) {
    sim.connCount = connCount;
    sim.elapsed = 0;
    sim.splits = 0;
    sim.done = false;
    sim.running = true;
    sim.stalledNoticeUntil = 0;
    sim.completedBlocks = [];
    sim.lanes = [];

    const chunk = TOTAL_MB / connCount;
    for (let i = 0; i < connCount; i++) {
      const start = i * chunk;
      const end = i === connCount - 1 ? TOTAL_MB : (i + 1) * chunk;
      const base = connCount > 1 && i === Math.floor(connCount / 2) ? 2.3 : 4.8 + Math.random() * 8.2;
      sim.lanes.push({
        id: i + 1,
        color: laneColorVar(i),
        start,
        end,
        cursor: start,
        baseSpeed: base,
        speed: base,
        stalled: false,
        rescuedCount: 0,
        done: false
      });
    }

    document.querySelectorAll("[data-sim-conn]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(Number(btn.dataset.simConn) === connCount));
    });

    simRenderStructure();
    simRenderFrame();
    simUpdateStatusText();

    if (sim.rafId) cancelAnimationFrame(sim.rafId);
    sim.lastTs = performance.now();
    sim.rafId = requestAnimationFrame(simTick);
  }

  function simRenderStructure() {
    const lanesEl = document.getElementById("sim-lanes");
    if (!lanesEl) return;
    lanesEl.textContent = "";

    sim.lanes.forEach((lane) => {
      const row = document.createElement("div");
      row.className = "lane-row";
      row.id = `lane-row-${lane.id}`;

      const top = document.createElement("div");
      top.className = "lane-top";

      const idSpan = document.createElement("span");
      idSpan.className = "lane-id num";
      const dot = document.createElement("span");
      dot.className = "lane-dot";
      dot.style.background = lane.color;
      idSpan.appendChild(dot);
      idSpan.appendChild(document.createTextNode(`#${lane.id}`));

      const badge = document.createElement("span");
      badge.className = "lane-badge hidden";
      badge.id = `lane-badge-${lane.id}`;
      idSpan.appendChild(badge);

      const spd = document.createElement("span");
      spd.className = "num";
      spd.id = `lane-spd-${lane.id}`;
      spd.textContent = "0.0 MB/s";

      top.appendChild(idSpan);
      top.appendChild(spd);

      const track = document.createElement("div");
      track.className = "lane-track";
      const fill = document.createElement("div");
      fill.className = "lane-fill";
      fill.id = `lane-fill-${lane.id}`;
      fill.style.background = lane.color;
      fill.style.width = "0%";
      track.appendChild(fill);

      const meta = document.createElement("div");
      meta.className = "lane-meta num";
      const range = document.createElement("span");
      range.id = `lane-range-${lane.id}`;
      const pct = document.createElement("span");
      pct.id = `lane-pct-${lane.id}`;
      meta.appendChild(range);
      meta.appendChild(pct);

      row.appendChild(top);
      row.appendChild(track);
      row.appendChild(meta);
      lanesEl.appendChild(row);
    });
  }

  function trySplitFor(thief) {
    let best = null;
    let bestScore = -1;
    for (const cand of sim.lanes) {
      if (cand === thief || cand.done) continue;
      const rem = cand.end - cand.cursor;
      if (rem < MIN_SPLIT_MB) continue;
      const effSpeed = cand.stalled ? 0.15 : Math.max(cand.speed, 0.5);
      const eta = rem / effSpeed;
      if (eta > bestScore) {
        bestScore = eta;
        best = cand;
      }
    }
    if (!best) return false;

    const rem = best.end - best.cursor;
    const donorSpeed = best.stalled ? 0.25 : Math.max(best.speed, 0.5);
    const thiefSpeed = Math.max(thief.baseSpeed, 3.5);
    const ratio = best.stalled ? 0.12 : Math.min(0.82, Math.max(0.18, donorSpeed / (donorSpeed + thiefSpeed)));
    const splitPoint = best.cursor + rem * ratio;

    if (thief.cursor > thief.start) {
      sim.completedBlocks.push({ start: thief.start, end: thief.cursor, color: thief.color });
    }

    const stolenEnd = best.end;
    best.end = splitPoint;
    thief.start = splitPoint;
    thief.cursor = splitPoint;
    thief.end = stolenEnd;
    thief.done = false;
    thief.stalled = false;
    thief.speed = thief.baseSpeed;
    thief.rescuedCount += 1;
    sim.splits += 1;
    return true;
  }

  function simStallRandom() {
    if (!sim.running || sim.done) simBuild(sim.connCount);
    let target = null;
    let maxRem = 0;
    for (const lane of sim.lanes) {
      if (lane.done || lane.stalled) continue;
      const rem = lane.end - lane.cursor;
      if (rem > maxRem) {
        maxRem = rem;
        target = lane;
      }
    }
    if (!target) return;
    target.stalled = true;
    target.speed = 0.2;
    sim.stalledNoticeUntil = sim.elapsed + 3.2;
    simUpdateStatusText();
    for (const lane of sim.lanes) {
      if (lane.done) trySplitFor(lane);
    }
  }

  function simUpdateStatusText() {
    const statusEl = document.getElementById("sim-status");
    if (!statusEl) return;
    if (sim.done) statusEl.textContent = t("eng.statusDone");
    else if (sim.stalledNoticeUntil > sim.elapsed) statusEl.textContent = t("eng.statusStall");
    else statusEl.textContent = t("eng.statusRun");
  }

  function simTick(now) {
    const dt = Math.min(0.06, Math.max(0.004, (now - sim.lastTs) / 1000));
    sim.lastTs = now;
    if (!sim.running) return;

    sim.elapsed += dt;
    let allDone = true;

    for (const lane of sim.lanes) {
      if (lane.done) continue;
      if (lane.stalled) {
        lane.speed = 0.15 + Math.random() * 0.15;
      } else {
        const drift = (Math.random() - 0.5) * 0.9;
        lane.speed = Math.max(1.8, Math.min(14.5, lane.speed * 0.92 + (lane.baseSpeed + drift) * 0.08));
      }
      lane.cursor += lane.speed * dt;
      if (lane.cursor >= lane.end) {
        lane.cursor = lane.end;
        lane.done = true;
        lane.stalled = false;
        lane.speed = 0;
        trySplitFor(lane);
      }
      if (!lane.done) allDone = false;
    }

    if (!allDone) {
      for (const lane of sim.lanes) {
        if (lane.done && trySplitFor(lane)) allDone = false;
      }
    }

    if (allDone) {
      sim.done = true;
      sim.running = false;
      simUpdateStatusText();
    } else if (sim.stalledNoticeUntil > 0 && sim.elapsed > sim.stalledNoticeUntil) {
      sim.stalledNoticeUntil = 0;
      simUpdateStatusText();
    }

    simRenderFrame();
    if (sim.running) sim.rafId = requestAnimationFrame(simTick);
  }

  function simRenderFrame() {
    let downloaded = 0;
    let totalSpeed = 0;
    for (const b of sim.completedBlocks) downloaded += b.end - b.start;
    for (const lane of sim.lanes) {
      downloaded += lane.cursor - lane.start;
      if (!lane.done) totalSpeed += lane.speed;
    }

    const pct = Math.min(100, (downloaded / TOTAL_MB) * 100);
    const pctEl = document.getElementById("sim-pct");
    const spdEl = document.getElementById("sim-speed");
    const timeEl = document.getElementById("sim-time");
    const splitsEl = document.getElementById("sim-splits");
    if (pctEl) pctEl.textContent = `${pct.toFixed(1)}%`;
    if (spdEl) spdEl.textContent = `${totalSpeed.toFixed(1)} MB/s`;
    if (timeEl) timeEl.textContent = `${sim.elapsed.toFixed(1)}s`;
    if (splitsEl) splitsEl.textContent = String(sim.splits);

    const mapEl = document.getElementById("sim-map");
    if (mapEl) {
      const frag = document.createDocumentFragment();
      for (const b of sim.completedBlocks) {
        const seg = document.createElement("div");
        seg.className = "map-seg";
        seg.style.left = `${(b.start / TOTAL_MB) * 100}%`;
        seg.style.width = `${((b.end - b.start) / TOTAL_MB) * 100}%`;
        seg.style.backgroundColor = b.color;
        frag.appendChild(seg);
      }
      for (const lane of sim.lanes) {
        const w = lane.cursor - lane.start;
        if (w <= 0.05) continue;
        const seg = document.createElement("div");
        seg.className = lane.stalled ? "map-seg stalled" : "map-seg";
        seg.style.left = `${(lane.start / TOTAL_MB) * 100}%`;
        seg.style.width = `${(w / TOTAL_MB) * 100}%`;
        seg.style.backgroundColor = lane.color;
        frag.appendChild(seg);
      }
      mapEl.textContent = "";
      mapEl.appendChild(frag);
    }

    for (const lane of sim.lanes) {
      const row = document.getElementById(`lane-row-${lane.id}`);
      const spd = document.getElementById(`lane-spd-${lane.id}`);
      const fill = document.getElementById(`lane-fill-${lane.id}`);
      const range = document.getElementById(`lane-range-${lane.id}`);
      const lanePctEl = document.getElementById(`lane-pct-${lane.id}`);
      const badge = document.getElementById(`lane-badge-${lane.id}`);
      if (!row) continue;

      const span = Math.max(0.01, lane.end - lane.start);
      const lpct = Math.min(100, ((lane.cursor - lane.start) / span) * 100);
      row.classList.toggle("is-stalled", lane.stalled);
      row.classList.toggle("is-done", lane.done);
      if (spd) spd.textContent = lane.done ? "0.0 MB/s" : `${lane.speed.toFixed(1)} MB/s`;
      if (fill) fill.style.width = `${lpct.toFixed(1)}%`;
      if (range) range.textContent = `${lane.start.toFixed(0)}–${lane.end.toFixed(0)} MB`;
      if (lanePctEl) lanePctEl.textContent = `${lpct.toFixed(0)}%`;

      if (badge) {
        if (lane.stalled) {
          badge.className = "lane-badge warn";
          badge.textContent = t("eng.laneStalled");
        } else if (lane.done) {
          badge.className = "lane-badge";
          badge.textContent = t("eng.laneDone");
        } else if (lane.rescuedCount > 0) {
          badge.className = "lane-badge";
          badge.textContent = `${t("eng.laneRescued")} ×${lane.rescuedCount}`;
        } else {
          badge.className = "lane-badge hidden";
        }
      }
    }
  }

  // =========================================================================
  // 3. Interactive Video Playlist Picker
  // =========================================================================
  let vidPreset = "4k";
  function updateVideoPicker() {
    const mult = vidPreset === "4k" ? 1 : vidPreset === "1080" ? 0.48 : 0.08;
    const fmt = vidPreset === "4k" ? "MP4 (AV1)" : vidPreset === "1080" ? "MP4 (H.264)" : "MP3 320k";
    const srt = document.getElementById("vid-srt");
    const checks = Array.from(document.querySelectorAll("#vid-items input[type='checkbox']"));
    let count = 0;
    let mb = 0;
    checks.forEach((cb) => {
      if (cb.checked) {
        count += 1;
        mb += Number(cb.dataset.mb || 0) * mult;
      }
    });
    const estEl = document.getElementById("vid-est");
    const sumEl = document.getElementById("vid-summary");
    if (estEl) estEl.textContent = `~${Math.round(mb)} MB`;
    if (sumEl) {
      sumEl.textContent = `${count} of ${checks.length} selected · ${fmt}${srt && srt.checked ? " + .srt" : ""}`;
    }
  }

  // =========================================================================
  // 4. Interactive "Pull the Plug" Crash-Resume Micro-Demo
  // =========================================================================
  let crashBusy = false;
  function runCrashDemo() {
    if (crashBusy) return;
    crashBusy = true;

    const btn = document.getElementById("crash-btn");
    const fill = document.getElementById("crash-fill");
    const mark = document.getElementById("crash-mark");
    const label = document.getElementById("crash-label");
    const pctEl = document.getElementById("crash-pct");
    const meta = document.getElementById("crash-meta");

    if (btn) btn.disabled = true;
    if (fill) {
      fill.className = "crash-fill";
      fill.style.width = "10%";
    }
    if (mark) mark.classList.remove("visible");

    let p = 10;
    const setUI = (val, txt, sub) => {
      if (fill) fill.style.width = `${val}%`;
      if (pctEl) pctEl.textContent = `${val}%`;
      if (label && txt) label.textContent = txt;
      if (meta && sub) meta.textContent = sub;
    };

    setUI(10, state.lang === "id" ? "Mengunduh…" : "Downloading…", "Writing sparse .oxydpart…");

    const phase1 = setInterval(() => {
      p += 9;
      if (p >= 64) {
        p = 64;
        clearInterval(phase1);
        if (fill) fill.classList.add("crashed");
        if (mark) mark.classList.add("visible");
        setUI(
          64,
          state.lang === "id" ? "Listrik padam di 64%!" : "Power lost at 64%!",
          "WAL checkpoint flushed · 0 bytes lost"
        );

        setTimeout(() => {
          if (fill) fill.classList.remove("crashed");
          setUI(
            64,
            state.lang === "id" ? "Melanjutkan dari 64%…" : "Resuming from 64%…",
            "Verified ETag + segment bitmap"
          );

          const phase2 = setInterval(() => {
            p += 9;
            if (p >= 100) {
              p = 100;
              clearInterval(phase2);
              if (fill) fill.classList.add("ok");
              setUI(
                100,
                state.lang === "id" ? "Terputus di 64% · Dilanjutkan ✓" : "Interrupted at 64% · Resumed ✓",
                "SHA-256 clean · Renamed atomically"
              );
              crashBusy = false;
              if (btn) btn.disabled = false;
            } else {
              setUI(p, null, null);
            }
          }, 110);
        }, 1050);
      } else {
        setUI(p, null, null);
      }
    }, 110);
  }

  // =========================================================================
  // 5. 11-Screenshot Interactive Gallery + Preload & Fallback Guard
  // =========================================================================
  function renderGallery(shotId) {
    const idx = Math.max(0, GALLERY_SHOTS.findIndex((s) => s.key === shotId));
    const shot = GALLERY_SHOTS[idx];
    state.shot = shot.key;

    document.querySelectorAll("[data-shot]").forEach((btn) => {
      btn.setAttribute("aria-selected", String(btn.dataset.shot === shot.key));
    });

    const img = document.getElementById("gallery-img");
    const title = document.getElementById("gallery-title");
    const counter = document.getElementById("gallery-counter");
    const cap = document.getElementById("gallery-caption");

    if (img && img.getAttribute("src") !== shot.src) {
      img.src = shot.src;
      img.alt = `Oxyd Download Manager — ${shot.titleEn}`;
    }
    if (title) title.textContent = state.lang === "id" ? shot.titleId : shot.titleEn;
    if (counter) counter.textContent = `${idx + 1} / ${GALLERY_SHOTS.length}`;
    if (cap) cap.textContent = shot[state.lang] || shot.en;
  }

  function renderCode(tabKey) {
    state.code = tabKey;
    document.querySelectorAll("[data-code]").forEach((btn) => {
      btn.setAttribute("aria-selected", String(btn.dataset.code === tabKey));
    });
    const block = document.getElementById("code-block");
    if (block) block.textContent = CODE_SNIPPETS[tabKey] || CODE_SNIPPETS.mcp;
  }

  function renderGuide(tabKey) {
    state.guide = tabKey;
    document.querySelectorAll("[data-guide]").forEach((btn) => {
      btn.setAttribute("aria-selected", String(btn.dataset.guide === tabKey));
    });
    const list = document.getElementById("guide-steps");
    if (!list) return;
    const steps = (GUIDE_STEPS[tabKey] && GUIDE_STEPS[tabKey][state.lang]) || GUIDE_STEPS.chromium.en;
    list.textContent = "";
    steps.forEach((txt) => {
      const li = document.createElement("li");
      li.textContent = txt;
      list.appendChild(li);
    });
  }

  // Scroll-Spy for Floating Pill Nav
  function initScrollSpy() {
    const links = Array.from(document.querySelectorAll("[data-nav-section]"));
    if (!("IntersectionObserver" in window) || !links.length) return;
    const map = new Map();
    links.forEach((a) => {
      const sec = document.getElementById(a.dataset.navSection);
      if (sec) map.set(sec, a);
    });

    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            links.forEach((a) => a.classList.remove("active"));
            const hit = map.get(e.target);
            if (hit) hit.classList.add("active");
          }
        });
      },
      { rootMargin: "-35% 0px -55% 0px", threshold: 0.01 }
    );
    map.forEach((_, sec) => obs.observe(sec));
  }

  // Preload dark/light key screenshots so theme & gallery switches are instant.
  function preloadKeyAssets() {
    ["assets/screenshots/downloads-dark.png", "assets/screenshots/downloads-light.png", "assets/screenshots/batch-dark.png"].forEach(
      (src) => {
        const pre = new Image();
        pre.src = src;
      }
    );
  }

  function init() {
    applyTheme(state.theme);
    applyAccent(state.accent);
    applyLanguage(state.lang);
    renderCode("mcp");
    renderGuide("chromium");
    updateVideoPicker();
    hydrateGitHub();
    initScrollSpy();
    preloadKeyAssets();

    // Prevent broken image icon if a thumbnail swap ever fails offline.
    const galImg = document.getElementById("gallery-img");
    if (galImg) {
      galImg.addEventListener("error", () => {
        if (!galImg.dataset.fallback) {
          galImg.dataset.fallback = "1";
          galImg.src = "assets/screenshots/downloads-dark.png";
        }
      });
    }

    const themeBtn = document.getElementById("theme-toggle");
    if (themeBtn) {
      themeBtn.addEventListener("click", () => applyTheme(state.theme === "dark" ? "light" : "dark"));
    }

    const langBtn = document.getElementById("lang-toggle");
    if (langBtn) {
      langBtn.addEventListener("click", () => applyLanguage(state.lang === "en" ? "id" : "en"));
    }

    document.querySelectorAll("[data-set-accent]").forEach((btn) => {
      btn.addEventListener("click", () => applyAccent(btn.dataset.setAccent));
    });

    // Live Desktop App Controls
    document.querySelectorAll("[data-demo-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        demo.filter = btn.dataset.demoFilter || "all";
        document.querySelectorAll("[data-demo-filter]").forEach((b) => b.classList.toggle("active", b === btn));
        demoRenderList();
      });
    });

    const searchInput = document.getElementById("demo-search");
    if (searchInput) {
      searchInput.addEventListener("input", () => {
        demo.search = searchInput.value;
        demoRenderList();
      });
    }

    const addBtn = document.getElementById("demo-add-btn");
    if (addBtn) {
      addBtn.addEventListener("click", () => {
        const tpl = EXTRA_FILES[demo.extraIdx % EXTRA_FILES.length];
        demo.extraIdx += 1;
        const newId = Date.now();
        demo.items.unshift({
          id: newId,
          name: tpl.name,
          ext: tpl.ext,
          cat: tpl.cat,
          sizeGb: tpl.sizeGb,
          pct: 6.5,
          speed: tpl.baseSpeed,
          baseSpeed: tpl.baseSpeed,
          conns: tpl.conns,
          status: "active",
          lanes: [8, 5, 9, 4, 7, 6, 8, 5]
        });
        if (demo.items.length > 7) demo.items.pop();
        demo.selectedId = newId;
        demo.filter = "all";
        document.querySelectorAll("[data-demo-filter]").forEach((b) => {
          b.classList.toggle("active", b.dataset.demoFilter === "all");
        });
        demoRenderList();
        demoRenderDrawer();
      });
    }

    const pauseAllBtn = document.getElementById("demo-pause-btn");
    if (pauseAllBtn) {
      pauseAllBtn.addEventListener("click", () => {
        demo.pausedAll = !demo.pausedAll;
        demo.items.forEach((it) => {
          if (demo.pausedAll && it.status === "active") {
            it.status = "paused";
            it.speed = 0;
          } else if (!demo.pausedAll && it.status === "paused") {
            it.status = "active";
            it.speed = it.baseSpeed;
          }
        });
        pauseAllBtn.textContent = demo.pausedAll ? t("demo.resumeAll") : t("demo.pauseAll");
        demoRenderList();
        demoRenderDrawer();
      });
    }

    const drawerActBtn = document.getElementById("drawer-action-btn");
    if (drawerActBtn) {
      drawerActBtn.addEventListener("click", () => {
        const it = demo.items.find((x) => x.id === demo.selectedId);
        if (!it) return;
        if (it.status === "active") {
          it.status = "paused";
          it.speed = 0;
        } else if (it.status === "done") {
          it.status = "active";
          it.pct = 12;
          it.speed = 38.4;
          it.baseSpeed = 38.4;
          it.lanes = [14, 11, 13, 9, 12, 15, 10, 12];
        } else {
          it.status = "active";
          it.speed = it.baseSpeed || 32;
        }
        demoRenderList();
        demoRenderDrawer();
      });
    }

    // Bento Grabber / Batch image switcher
    document.querySelectorAll("[data-bento-shot]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.dataset.bentoShot;
        document.querySelectorAll("[data-bento-shot]").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
        const img = document.getElementById("bento-gb-img");
        if (img) {
          img.src = mode === "batch" ? "assets/screenshots/batch-dark.png" : "assets/screenshots/grabber-dark.png";
        }
      });
    });

    // Video playlist picker
    document.querySelectorAll("[data-vid-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        vidPreset = btn.dataset.vidPreset || "4k";
        document.querySelectorAll("[data-vid-preset]").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
        updateVideoPicker();
      });
    });
    document.querySelectorAll("#vid-items input, #vid-srt").forEach((el) => {
      el.addEventListener("change", updateVideoPicker);
    });

    // Pull the plug crash-resume button
    const crashBtn = document.getElementById("crash-btn");
    if (crashBtn) crashBtn.addEventListener("click", runCrashDemo);

    // Gallery thumbnails + keyboard ArrowLeft / ArrowRight support
    const thumbBtns = Array.from(document.querySelectorAll("[data-shot]"));
    thumbBtns.forEach((btn, i) => {
      btn.addEventListener("click", () => renderGallery(btn.dataset.shot));
      btn.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          e.preventDefault();
          const next = thumbBtns[(i + (e.key === "ArrowRight" ? 1 : -1) + thumbBtns.length) % thumbBtns.length];
          next.focus();
          renderGallery(next.dataset.shot);
        }
      });
    });

    // Code tabs & Copy buttons
    document.querySelectorAll("[data-code]").forEach((btn) => {
      btn.addEventListener("click", () => renderCode(btn.dataset.code));
    });

    const wireCopy = (btnId, getText) => {
      const btn = document.getElementById(btnId);
      if (!btn) return;
      btn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(getText());
          btn.textContent = t("cli.copied");
          setTimeout(() => {
            btn.textContent = t("cli.copy");
          }, 1500);
        } catch (_) {}
      });
    };
    wireCopy("copy-code", () => CODE_SNIPPETS[state.code] || "");
    wireCopy("copy-sha", () => (document.getElementById("sha-code") || {}).textContent || "");

    // Setup Guide tabs
    document.querySelectorAll("[data-guide]").forEach((btn) => {
      btn.addEventListener("click", () => renderGuide(btn.dataset.guide));
    });

    // Engine Simulator Controls
    document.querySelectorAll("[data-sim-conn]").forEach((btn) => {
      btn.addEventListener("click", () => simBuild(Number(btn.dataset.simConn) || 8));
    });
    const stallBtn = document.getElementById("sim-stall");
    if (stallBtn) stallBtn.addEventListener("click", simStallRandom);
    const restartBtn = document.getElementById("sim-restart");
    if (restartBtn) restartBtn.addEventListener("click", () => simBuild(sim.connCount));

    // Render initial Live App Showcase + tick every 650ms unless reduced motion is requested
    demoRenderList();
    demoRenderDrawer();
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reducedMotion) {
      setInterval(demoTick, 650);
    }

    // Start Engine Simulator when scrolled into view
    const engineSection = document.getElementById("engine");
    if ("IntersectionObserver" in window && engineSection && !reducedMotion) {
      let started = false;
      const obs = new IntersectionObserver(
        (entries) => {
          if (!started && entries.some((e) => e.isIntersecting)) {
            started = true;
            simBuild(8);
            obs.disconnect();
          }
        },
        { threshold: 0.15 }
      );
      obs.observe(engineSection);
      simBuild(8);
      sim.running = false;
      if (sim.rafId) cancelAnimationFrame(sim.rafId);
    } else {
      simBuild(8);
      if (reducedMotion) {
        sim.running = false;
        if (sim.rafId) cancelAnimationFrame(sim.rafId);
      }
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
