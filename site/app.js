/* Oxyd Download Manager — Landing Page Interactions
   Zero-dependency JS: theme/accent/EN-ID switching, GitHub Release hydration,
   speed-aware dynamic segment simulator, gallery viewer, and CLI/MCP code tabs. */

(function () {
  "use strict";

  const REPO = "YosuaPWH/Oxyd-Download-Manager";
  const FALLBACK_VERSION = "v0.4.0";
  const RELEASES_PAGE = `https://github.com/${REPO}/releases/latest`;

  const I18N = {
    en: {
      "nav.engine": "Engine",
      "nav.features": "Features",
      "nav.screenshots": "Screenshots",
      "nav.cli": "CLI & MCP",
      "nav.download": "Download",
      "nav.faq": "FAQ",
      "nav.get": "Get Oxyd",

      "hero.platforms": "Windows & Linux",
      "hero.oss": "MIT Open Source · Zero Telemetry",
      "hero.title": "Fast, calm, crash-safe downloads.",
      "hero.subtitle":
        "Oxyd splits files across up to 32 dynamically rebalanced connections, flushes every byte safely to disk, refreshes expired browser links, and handles web videos, playlists, selective BitTorrent, and FTP — all while idling at 21 MB in your tray.",
      "hero.cta": "Download Oxyd",
      "hero.ctaWin": "Download for Windows",
      "hero.ctaLinux": "Download for Linux",
      "hero.explore": "Try the live segment engine",
      "hero.meta": "Free forever · No ads, no accounts · Windows 10/11 & 64-bit Linux",
      "hero.accents": "Preview Oxyd's 6 accents:",

      "stat.conn": "Parallel dynamic connections per file",
      "stat.ram": "Tray memory at ~0% idle CPU",
      "stat.sites": "Supported video & playlist sites",
      "stat.zero": "Ads, trackers, or required accounts",

      "eng.kicker": "Live Engine Simulation",
      "eng.title": "See speed-aware segmentation in action",
      "eng.sub":
        "When a connection finishes early, Oxyd splits the slowest remaining segment proportionally by measured speed — eliminating the slow-socket tail that leaves ordinary downloaders waiting at 98%.",
      "eng.browser": "Browser",
      "eng.oxyd8": "Oxyd (Default)",
      "eng.oxyd16": "Oxyd Turbo",
      "eng.stall": "Stall a socket",
      "eng.restart": "Run 512 MB transfer",
      "eng.elapsed": "Time",
      "eng.splits": "Splits",
      "eng.foot1": "Sparse .oxydpart writes directly to final offsets — no slow file assembly at 100%.",
      "eng.statusRun": "Simulating per-socket throttled CDN (varying socket throughput)",
      "eng.statusStall": "Socket stalled — fast lanes are splitting its remaining bytes",
      "eng.statusDone": "Transfer complete — all segments verified and atomically renamed",
      "eng.laneStalled": "Stalled",
      "eng.laneRescued": "Split",
      "eng.laneDone": "Done",

      "feat.kicker": "Built for real-world downloads",
      "feat.title": "Everything you expect from IDM — modernized in Rust",
      "feat.sub":
        "Designed around three rules: never lose or corrupt a download, keep the binary and idle memory small, and keep everything inside one calm window.",

      "f1.title": "Chromium & Firefox integration + expired link refresh",
      "f1.body":
        "Works with Chrome, Edge, Brave, Vivaldi, Thorium, and Firefox 140+. Downloads pause cleanly in the browser while Oxyd evaluates them and fall back automatically if Oxyd is closed. When a signed link expires mid-download, refresh it from the browser and continue from the exact last byte.",
      "f2.title": "Web videos, playlists & subtitles",
      "f2.body":
        "Grab single videos or full playlists from YouTube, Instagram, X, TikTok, and 1,800+ sites. Choose quality, preferred codec (H.264, VP9, AV1), MP3/M4A audio, embedded or standalone .srt subtitles, chapters, and SponsorBlock.",
      "f3.title": "Selective BitTorrent & resumable FTP",
      "f3.body":
        "Inspect magnet links and .torrent files to pick only the files you need, add custom trackers, and register Oxyd as your Windows magnet handler. Passive FTP transfers resume cleanly with REST.",
      "f4.title": "Built-in file tools",
      "f4.body":
        "Right-click finished downloads to convert (MP4, MKV, WebM, MP3, M4A), shrink videos to an exact MB target for Discord or email, pack files into a ZIP, or safely extract ZIP archives in place.",
      "f5.title": "Named queues, batch patterns, site grabber & statistics",
      "f5.body":
        "Create queues like \"Night\" with independent concurrency, speed caps, weekday schedules, and sleep/shutdown actions. Expand ranges like `photo-[001-120].jpg`, grab all linked files from a web page, pin favorites, track missing files, and view 30-day download statistics.",

      "gal.kicker": "Interface Tour",
      "gal.title": "One calm window. Colour only on what moves.",
      "gal.sub":
        "Public Sans for interface clarity, JetBrains Mono for aligned speeds and sizes, 80–200% zoom, and full English & Indonesian localization.",
      "gal.tab.main": "Main Window",
      "gal.tab.add": "Add URL",
      "gal.tab.refresh": "Link Refresh",
      "gal.tab.queue": "Queues",
      "gal.tab.batch": "Batch",
      "gal.tab.grabber": "Site Grabber",
      "gal.tab.tools": "File Tools",
      "gal.tab.settings": "Settings",
      "gal.tab.mini": "Progress & Mini",

      "cli.kicker": "Automation & AI Agents",
      "cli.title": "Scriptable CLI & native MCP server",
      "cli.sub":
        "Run standalone downloads from the terminal, control the running Oxyd desktop app over its secured local pipe, or let Claude, Cursor, and VS Code queue and monitor downloads via Model Context Protocol.",
      "cli.b1": "Off by default — opt in under Settings → Advanced → Local CLI & MCP control.",
      "cli.b2": "Protected by Windows owner/SYSTEM pipe DACLs and Unix 0600 sockets.",
      "cli.b3": "Safe for agents: remote commands can never delete files on disk.",
      "cli.copy": "Copy",
      "cli.copied": "Copied",

      "dl.kicker": "Install Oxyd",
      "dl.title": "Ready for Windows and Linux",
      "dl.sub":
        "Download from GitHub Releases and verify every package against `SHA256SUMS.txt`. Per-user Windows NSIS and Linux AppImage support in-app updates.",
      "dl.rec": "Recommended",
      "dl.winDesc":
        "Per-user NSIS installer needs no admin rights, registers Chrome/Edge native messaging and magnet links, and updates in place.",
      "dl.winNote": "Unsigned open-source build — if SmartScreen appears, choose More info → Run anyway.",
      "dl.linDesc":
        "Native packages for Debian, Ubuntu, Mint, Fedora, and openSUSE — or a single portable AppImage for any 64-bit distribution.",
      "dl.linNote":
        "Use native .deb/.rpm browsers for native messaging (Flatpak/Snap sandboxes block local bridges).",
      "dl.extTitle": "Companion browser extension (Chrome, Edge, Brave, Vivaldi, Firefox 140+)",
      "dl.extDesc":
        "Included in every release with store-ready Chrome/Edge and Firefox AMO archives. Checks live bridge status and version per browser inside Settings.",
      "dl.extGuide": "Extension setup",
      "dl.allAssets": "All release files",

      "faq.title": "Common questions",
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
      "faq.q5": "Why does Windows SmartScreen show a warning?",
      "faq.a5":
        "Authenticode code-signing certificates are paid, so releases are currently unsigned. You can inspect every line of code on GitHub, verify packages against SHA256SUMS.txt, or build from source in one PowerShell command.",

      "foot.tag": "Fast, calm, crash-safe downloads for Windows and Linux. Released under the MIT License.",
      "foot.releases": "Releases",
      "foot.privacy": "Privacy Policy",
      "foot.notes": "Architecture Notes",
      "foot.issues": "Issues",
      "foot.disclaimer":
        "Oxyd Download Manager is an independent open-source project and is not affiliated with, endorsed by, or derived from Internet Download Manager (Tonec Inc.)."
    },

    id: {
      "nav.engine": "Mesin",
      "nav.features": "Fitur",
      "nav.screenshots": "Tangkapan Layar",
      "nav.cli": "CLI & MCP",
      "nav.download": "Unduh",
      "nav.faq": "FAQ",
      "nav.get": "Unduh Oxyd",

      "hero.platforms": "Windows & Linux",
      "hero.oss": "Open Source MIT · Tanpa Telemetri",
      "hero.title": "Unduhan cepat, tenang, dan aman dari crash.",
      "hero.subtitle":
        "Oxyd membagi file hingga 32 koneksi paralel yang diseimbangkan secara dinamis, menyimpan tiap byte dengan aman ke disk, menyegarkan tautan kedaluwarsa dari browser, serta mendukung video web, playlist, BitTorrent selektif, dan FTP — hanya 21 MB RAM di system tray.",
      "hero.cta": "Unduh Oxyd",
      "hero.ctaWin": "Unduh untuk Windows",
      "hero.ctaLinux": "Unduh untuk Linux",
      "hero.explore": "Coba simulasi mesin segmen",
      "hero.meta": "Gratis selamanya · Tanpa iklan & akun · Windows 10/11 & Linux 64-bit",
      "hero.accents": "Coba 6 warna aksen Oxyd:",

      "stat.conn": "Koneksi paralel dinamis per file",
      "stat.ram": "Memori tray di ~0% CPU saat idle",
      "stat.sites": "Situs video & playlist yang didukung",
      "stat.zero": "Iklan, pelacak, atau kewajiban akun",

      "eng.kicker": "Simulasi Mesin Langsung",
      "eng.title": "Lihat segmentasi berbasis kecepatan secara langsung",
      "eng.sub":
        "Saat satu koneksi selesai lebih dulu, Oxyd membelah segmen paling lambat secara proporsional berdasarkan kecepatan nyata — menghilangkan ekor soket lambat yang sering membuat unduhan tersangkut di 98%.",
      "eng.browser": "Browser",
      "eng.oxyd8": "Oxyd (Bawaan)",
      "eng.oxyd16": "Oxyd Turbo",
      "eng.stall": "Macetkan 1 soket",
      "eng.restart": "Jalankan transfer 512 MB",
      "eng.elapsed": "Waktu",
      "eng.splits": "Belahan",
      "eng.foot1": "File sparse .oxydpart ditulis langsung ke offset akhir — tanpa penggabungan lambat di 100%.",
      "eng.statusRun": "Simulasi CDN terbatas per soket (kecepatan tiap jalur berubah-ubah)",
      "eng.statusStall": "Soket melambat — jalur cepat langsung mengambil alih sisa byte-nya",
      "eng.statusDone": "Transfer selesai — semua segmen terverifikasi dan diganti nama secara atomik",
      "eng.laneStalled": "Macet",
      "eng.laneRescued": "Bantu",
      "eng.laneDone": "Selesai",

      "feat.kicker": "Dibuat untuk unduhan dunia nyata",
      "feat.title": "Semua yang Anda harapkan dari IDM — modern dengan Rust",
      "feat.sub":
        "Dirancang dengan tiga prinsip: jangan pernah menghilangkan atau merusak file unduhan, jaga ukuran aplikasi dan memori idle tetap kecil, dan hadirkan semuanya dalam satu jendela yang tenang.",

      "f1.title": "Integrasi Chromium & Firefox + penyegaran tautan kedaluwarsa",
      "f1.body":
        "Bekerja di Chrome, Edge, Brave, Vivaldi, Thorium, dan Firefox 140+. Unduhan dijeda rapi di browser saat Oxyd mengevaluasinya dan otomatis kembali ke browser jika Oxyd ditutup. Saat tautan kedaluwarsa di tengah jalan, ambil tautan baru dari browser dan lanjutkan dari byte terakhir.",
      "f2.title": "Video web, playlist & subtitle",
      "f2.body":
        "Unduh video tunggal atau seluruh playlist dari YouTube, Instagram, X, TikTok, dan 1.800+ situs. Pilih resolusi, codec pilihan (H.264, VP9, AV1), audio MP3/M4A, subtitle tertanam atau file .srt, chapter, dan SponsorBlock.",
      "f3.title": "BitTorrent selektif & FTP dapat dilanjutkan",
      "f3.body":
        "Periksa magnet link dan file .torrent untuk memilih hanya file yang dibutuhkan, tambahkan tracker kustom, dan daftarkan Oxyd sebagai handler magnet di Windows. Transfer FTP pasif dapat dilanjutkan dengan REST.",
      "f4.title": "Alat file bawaan",
      "f4.body":
        "Klik kanan unduhan selesai untuk mengonversi (MP4, MKV, WebM, MP3, M4A), mengecilkan video ke target ukuran MB untuk Discord atau email, mengemas ke ZIP, atau mengekstrak arsip ZIP dengan aman.",
      "f5.title": "Antrean terjadwal, pola batch, site grabber & statistik",
      "f5.body":
        "Buat antrean seperti \"Malam\" dengan batas koneksi, batas kecepatan, jadwal hari, dan aksi sleep/shutdown. Kembangkan pola seperti `photo-[001-120].jpg`, ambil semua tautan file dari halaman web, sematkan file penting, lacak file hilang, dan lihat statistik 30 hari.",

      "gal.kicker": "Tur Antarmuka",
      "gal.title": "Satu jendela tenang. Warna hanya pada yang bergerak.",
      "gal.sub":
        "Public Sans untuk keterbacaan antarmuka, JetBrains Mono untuk angka kecepatan yang sejajar, zoom 80–200%, serta bahasa Inggris & Indonesia penuh.",
      "gal.tab.main": "Jendela Utama",
      "gal.tab.add": "Tambah URL",
      "gal.tab.refresh": "Segarkan Tautan",
      "gal.tab.queue": "Antrean",
      "gal.tab.batch": "Batch",
      "gal.tab.grabber": "Site Grabber",
      "gal.tab.tools": "Alat File",
      "gal.tab.settings": "Pengaturan",
      "gal.tab.mini": "Progres & Mini",

      "cli.kicker": "Otomasi & Agen AI",
      "cli.title": "CLI skrip & server MCP bawaan",
      "cli.sub":
        "Jalankan unduhan mandiri dari terminal, kendalikan aplikasi desktop Oxyd lewat pipe lokal yang aman, atau biarkan Claude, Cursor, dan VS Code mengantrekan serta memantau unduhan lewat Model Context Protocol.",
      "cli.b1": "Nonaktif secara bawaan — aktifkan di Pengaturan → Lanjutan → Kontrol CLI & MCP lokal.",
      "cli.b2": "Dilindungi oleh DACL pipe pemilik/SYSTEM di Windows dan soket 0600 di Unix.",
      "cli.b3": "Aman untuk agen AI: perintah jarak jauh tidak pernah bisa menghapus file di disk.",
      "cli.copy": "Salin",
      "cli.copied": "Tersalin",

      "dl.kicker": "Pasang Oxyd",
      "dl.title": "Siap untuk Windows dan Linux",
      "dl.sub":
        "Unduh dari GitHub Releases dan verifikasi tiap paket dengan `SHA256SUMS.txt`. Installer NSIS Windows per-pengguna dan AppImage Linux mendukung pembaruan langsung di aplikasi.",
      "dl.rec": "Disarankan",
      "dl.winDesc":
        "Installer NSIS per-pengguna tanpa hak admin, otomatis mendaftarkan native messaging Chrome/Edge dan tautan magnet, serta mendukung pembaruan langsung.",
      "dl.winNote": "Build open-source tanpa sertifikat berbayar — jika SmartScreen muncul, pilih More info → Run anyway.",
      "dl.linDesc":
        "Paket native untuk Debian, Ubuntu, Mint, Fedora, dan openSUSE — atau satu AppImage portabel untuk distro 64-bit mana pun.",
      "dl.linNote":
        "Gunakan browser native .deb/.rpm untuk native messaging (sandbox Flatpak/Snap memblokir bridge lokal).",
      "dl.extTitle": "Ekstensi browser pendamping (Chrome, Edge, Brave, Vivaldi, Firefox 140+)",
      "dl.extDesc":
        "Disertakan di tiap rilis bersama paket siap-toko Chrome/Edge dan Firefox AMO. Memeriksa status bridge dan versi per browser langsung di Pengaturan.",
      "dl.extGuide": "Panduan ekstensi",
      "dl.allAssets": "Semua file rilis",

      "faq.title": "Pertanyaan umum",
      "faq.q1": "Apakah Oxyd benar-benar gratis dan menjaga privasi?",
      "faq.a1":
        "Ya. Oxyd dirilis dengan Lisensi MIT tanpa iklan, tanpa akun, dan tanpa telemetri. Cookie sesi hanya dibaca saat dibutuhkan untuk unduhan terautentikasi, dienkripsi DPAPI di Windows (database 0600 di Linux), tidak pernah diteruskan saat redirect, dan langsung dihapus begitu unduhan selesai.",
      "faq.q2": "Bagaimana Oxyd melanjutkan tautan unduhan yang kedaluwarsa?",
      "faq.a2":
        "Klik kanan unduhan yang dijeda atau gagal lalu pilih \"Ambil tautan baru dari browser\". Oxyd membuka halaman sumber dan menunggu; klik ulang tautan unduhannya dan Oxyd memasangkan URL serta cookie baru ke unduhan yang ada untuk melanjutkan dari byte terakhir.",
      "faq.q3": "Kenapa memori di tray hanya ~21 MB padahal memakai Tauri?",
      "faq.a3":
        "Menutup jendela utama Oxyd menghancurkan proses WebView sepenuhnya sementara mesin unduhan Rust murni tetap berjalan di system tray. Membuka jendela kembali hanya butuh sekitar 0,1–0,2 detik.",
      "faq.q4": "Apakah saya harus memasang yt-dlp, ffmpeg, atau Deno secara manual?",
      "faq.a4":
        "Tidak. Oxyd mengunduh salinan terverifikasi checksum secara otomatis saat pertama kali Anda mengunduh video web atau memakai alat media, dan menjaga yt-dlp tetap mutakhir secara otomatis.",
      "faq.q5": "Mengapa Windows SmartScreen menampilkan peringatan?",
      "faq.a5":
        "Sertifikat code-signing Authenticode berbayar, jadi rilis saat ini belum ditandatangani. Anda bisa memeriksa seluruh kode sumber di GitHub, memverifikasi paket dengan SHA256SUMS.txt, atau membangun dari sumber dengan satu perintah PowerShell.",

      "foot.tag": "Unduhan cepat, tenang, dan aman dari crash untuk Windows dan Linux. Lisensi MIT.",
      "foot.releases": "Rilis",
      "foot.privacy": "Kebijakan Privasi",
      "foot.notes": "Catatan Arsitektur",
      "foot.issues": "Laporan Masalah",
      "foot.disclaimer":
        "Oxyd Download Manager adalah proyek open-source independen dan tidak berafiliasi dengan, didukung oleh, atau berasal dari Internet Download Manager (Tonec Inc.)."
    }
  };

  const GALLERY_SHOTS = {
    downloads: {
      imgDark: "assets/screenshots/downloads-dark.png",
      imgLight: "assets/screenshots/downloads-light.png",
      en: "Virtualized download list, sidebar categories & queues, and one live copper-to-patina lane per connection.",
      id: "Daftar unduhan tervirtualisasi, kategori & antrean di sidebar, serta satu jalur warna langsung per koneksi."
    },
    "add-url": {
      img: "assets/screenshots/add-url-dark.png",
      en: "Smart Add URL dialog detects file metadata, web video qualities, playlists, subtitles, and torrent contents.",
      id: "Dialog Tambah URL otomatis mendeteksi metadata file, kualitas video web, playlist, subtitle, dan isi torrent."
    },
    "link-refresh": {
      img: "assets/screenshots/link-refresh-dark.png",
      en: "Expired link recovery re-attaches a fresh browser URL and session cookies to continue from the exact last byte.",
      id: "Pemulihan tautan kedaluwarsa memasangkan URL dan cookie baru dari browser untuk lanjut dari byte terakhir."
    },
    queue: {
      img: "assets/screenshots/queue-dark.png",
      en: "Named queues with independent concurrency, speed caps, weekday schedules, and post-queue sleep or shutdown.",
      id: "Antrean bernama dengan batas koneksi, batas kecepatan, jadwal harian, dan aksi sleep/shutdown setelah selesai."
    },
    batch: {
      img: "assets/screenshots/batch-dark.png",
      en: "Batch URL expander previews numeric and alphabetic ranges like photo-[001-120].jpg before queueing.",
      id: "Pembuat batch URL menampilkan pratinjau rentang angka/huruf seperti photo-[001-120].jpg sebelum diantrekan."
    },
    grabber: {
      img: "assets/screenshots/grabber-dark.png",
      en: "Site Grabber scans any web page and lets you filter linked archives, videos, images, or documents to download.",
      id: "Site Grabber memindai halaman web dan menyaring tautan arsip, video, gambar, atau dokumen untuk diunduh."
    },
    tools: {
      img: "assets/screenshots/tools-dark.png",
      en: "Built-in File Tools convert formats, shrink videos to exact MB targets, create ZIPs, or extract archives safely.",
      id: "Alat File bawaan mengonversi format, mengecilkan video ke target MB, membuat ZIP, atau mengekstrak arsip dengan aman."
    },
    settings: {
      img: "assets/screenshots/settings-page-dark.png",
      en: "Full theme & 6-accent studio, browser extension health checker, in-app updater, proxy chip, and 30-day statistics.",
      id: "Pengaturan tema & 6 aksen warna, status ekstensi browser, pembaruan dalam aplikasi, proxy cepat, dan statistik 30 hari."
    },
    mini: {
      pair: true,
      en: "IDM-style per-download Progress Window and compact always-on-top Mini Window with live speed sparkline.",
      id: "Jendela Progres bergaya IDM per unduhan dan Jendela Mini always-on-top lengkap dengan grafik kecepatan."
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
oxyd-cli remote add https://releases.ubuntu.com/24.04/ubuntu-24.04.iso --connections 16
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
    shot: "downloads",
    code: "mcp",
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

  // Safely render strings that contain `inline code` markers using DOM nodes.
  function renderTextWithCode(el, text) {
    if (!text.includes("`")) {
      el.textContent = text;
      return;
    }
    el.textContent = "";
    const parts = text.split("`");
    parts.forEach((part, idx) => {
      if (idx % 2 === 1) {
        const code = document.createElement("code");
        code.textContent = part;
        el.appendChild(code);
      } else if (part) {
        el.appendChild(document.createTextNode(part));
      }
    });
  }

  function applyTheme(theme) {
    state.theme = theme === "light" ? "light" : "dark";
    document.documentElement.dataset.theme = state.theme;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute("content", state.theme === "light" ? "#e6eae9" : "#0a0c0c");

    const heroShot = document.getElementById("hero-shot");
    if (heroShot) {
      heroShot.src =
        state.theme === "light"
          ? "assets/screenshots/downloads-light.png"
          : "assets/screenshots/downloads-dark.png";
    }
    if (state.shot === "downloads") {
      renderGallery("downloads");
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
    simUpdateStatusText();
    try {
      localStorage.setItem("oxyd.site.lang", state.lang);
    } catch (_) {}
  }

  function updatePrimaryCta() {
    const cta = document.getElementById("primary-dl");
    const label = document.getElementById("primary-dl-label");
    if (!cta || !label) return;

    if (state.os === "windows") {
      label.textContent = t("hero.ctaWin");
      if (state.releaseAssets && state.releaseAssets.winExe) {
        cta.href = state.releaseAssets.winExe;
      }
    } else if (state.os === "linux") {
      label.textContent = t("hero.ctaLinux");
      if (state.releaseAssets && state.releaseAssets.linAppImage) {
        cta.href = state.releaseAssets.linAppImage;
      }
    } else {
      label.textContent = t("hero.cta");
      cta.href = "#download";
    }
  }

  // Hydrate latest version and direct package URLs from GitHub Releases.
  async function hydrateLatestRelease() {
    try {
      const res = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
        headers: { Accept: "application/vnd.github+json" }
      });
      if (!res.ok) return;
      const data = await res.json();
      if (!data || !data.tag_name) return;

      const verEl = document.getElementById("latest-ver");
      if (verEl) verEl.textContent = data.tag_name;
      const badge = document.getElementById("release-badge");
      if (badge && data.html_url) badge.href = data.html_url;

      const assets = Array.isArray(data.assets) ? data.assets : [];
      const findUrl = (re) => {
        const hit = assets.find((a) => re.test(a.name || ""));
        return hit ? hit.browser_download_url : null;
      };

      state.releaseAssets = {
        winExe: findUrl(/setup\.exe$/i) || findUrl(/\.exe$/i),
        winMsi: findUrl(/\.msi$/i),
        linDeb: findUrl(/\.deb$/i),
        linRpm: findUrl(/\.rpm$/i),
        linAppImage: findUrl(/\.AppImage$/i)
      };

      const map = [
        ["dl-win-exe", state.releaseAssets.winExe],
        ["dl-win-msi", state.releaseAssets.winMsi],
        ["dl-lin-deb", state.releaseAssets.linDeb],
        ["dl-lin-rpm", state.releaseAssets.linRpm],
        ["dl-lin-appimage", state.releaseAssets.linAppImage]
      ];
      map.forEach(([id, url]) => {
        const a = document.getElementById(id);
        if (a && url) a.href = url;
      });

      updatePrimaryCta();
    } catch (_) {
      const verEl = document.getElementById("latest-ver");
      if (verEl && !verEl.textContent) verEl.textContent = FALLBACK_VERSION;
    }
  }

  // Screenshot Gallery
  function renderGallery(shotKey) {
    const shot = GALLERY_SHOTS[shotKey] || GALLERY_SHOTS.downloads;
    state.shot = shotKey;

    document.querySelectorAll("[data-shot]").forEach((btn) => {
      btn.setAttribute("aria-selected", String(btn.dataset.shot === shotKey));
    });

    const single = document.getElementById("gallery-single");
    const pair = document.getElementById("gallery-pair");
    const img = document.getElementById("gallery-img");
    const cap = document.getElementById("gallery-caption");

    if (shot.pair) {
      single.classList.add("hidden");
      pair.classList.remove("hidden");
    } else {
      pair.classList.add("hidden");
      single.classList.remove("hidden");
      img.src =
        shotKey === "downloads"
          ? state.theme === "light"
            ? shot.imgLight
            : shot.imgDark
          : shot.img;
      img.alt = `Oxyd Download Manager — ${shotKey}`;
    }

    if (cap) cap.textContent = shot[state.lang] || shot.en;
  }

  // CLI & MCP Code Tabs
  function renderCode(tabKey) {
    state.code = tabKey;
    document.querySelectorAll("[data-code]").forEach((btn) => {
      btn.setAttribute("aria-selected", String(btn.dataset.code === tabKey));
    });
    const block = document.getElementById("code-block");
    if (block) block.textContent = CODE_SNIPPETS[tabKey] || CODE_SNIPPETS.mcp;
  }

  // =========================================================================
  // Interactive Speed-Aware Dynamic Segment Simulator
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

  function laneColorVar(index) {
    return `var(--lane-${(index % 8) + 1})`;
  }

  function randomBaseSpeed() {
    // Realistic per-socket throughput spread so speed-aware splitting triggers organically.
    return 4.5 + Math.random() * 8.5;
  }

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
      // Intentionally give one socket a slower base rate on multi-conn runs so rebalancing shines.
      const base = connCount > 1 && i === Math.floor(connCount / 2) ? 2.4 : randomBaseSpeed();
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

  // Pick the donor lane with the largest estimated remaining time and split proportionally by speed.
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
    // Donor keeps proportional share; stalled donors yield 88% of remaining bytes immediately.
    const ratio = best.stalled
      ? 0.12
      : Math.min(0.82, Math.max(0.18, donorSpeed / (donorSpeed + thiefSpeed)));
    const splitPoint = best.cursor + rem * ratio;

    // Preserve the thief's already-finished segment on the file map before reassigning it.
    if (thief.cursor > thief.start) {
      sim.completedBlocks.push({
        start: thief.start,
        end: thief.cursor,
        color: thief.color
      });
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
    if (!sim.running || sim.done) {
      simBuild(sim.connCount);
    }
    // Stall the non-stalled active lane with the largest remaining bytes.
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

    // Any already-idle lane immediately jumps in to split the stalled segment.
    for (const lane of sim.lanes) {
      if (lane.done) {
        trySplitFor(lane);
      }
    }
  }

  function simUpdateStatusText() {
    const statusEl = document.getElementById("sim-status");
    if (!statusEl) return;
    if (sim.done) {
      statusEl.textContent = t("eng.statusDone");
    } else if (sim.stalledNoticeUntil > sim.elapsed) {
      statusEl.textContent = t("eng.statusStall");
    } else {
      statusEl.textContent = t("eng.statusRun");
    }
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
        // Gentle throughput drift so speeds look authentic.
        const drift = (Math.random() - 0.5) * 0.9;
        lane.speed = Math.max(1.8, Math.min(14.5, lane.speed * 0.92 + (lane.baseSpeed + drift) * 0.08));
      }

      lane.cursor += lane.speed * dt;
      if (lane.cursor >= lane.end) {
        lane.cursor = lane.end;
        lane.done = true;
        lane.stalled = false;
        lane.speed = 0;
        if (!trySplitFor(lane)) {
          // Remain done
        }
      }
      if (!lane.done) allDone = false;
    }

    // Second pass in case a lane finished earlier in the loop while another still had splittable bytes.
    if (!allDone) {
      for (const lane of sim.lanes) {
        if (lane.done && trySplitFor(lane)) {
          allDone = false;
        }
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

    if (sim.running) {
      sim.rafId = requestAnimationFrame(simTick);
    }
  }

  function simRenderFrame() {
    let downloaded = 0;
    let totalSpeed = 0;

    for (const b of sim.completedBlocks) {
      downloaded += b.end - b.start;
    }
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

    // Update file byte-range map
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

    // Update individual lane rows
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

  // Wire UI Events
  function init() {
    applyTheme(state.theme);
    applyAccent(state.accent);
    applyLanguage(state.lang);
    renderCode("mcp");
    hydrateLatestRelease();

    const themeBtn = document.getElementById("theme-toggle");
    if (themeBtn) {
      themeBtn.addEventListener("click", () => {
        applyTheme(state.theme === "dark" ? "light" : "dark");
      });
    }

    const langBtn = document.getElementById("lang-toggle");
    if (langBtn) {
      langBtn.addEventListener("click", () => {
        applyLanguage(state.lang === "en" ? "id" : "en");
      });
    }

    document.querySelectorAll("[data-set-accent]").forEach((btn) => {
      btn.addEventListener("click", () => applyAccent(btn.dataset.setAccent));
    });

    document.querySelectorAll("[data-shot]").forEach((btn) => {
      btn.addEventListener("click", () => renderGallery(btn.dataset.shot));
    });

    document.querySelectorAll("[data-code]").forEach((btn) => {
      btn.addEventListener("click", () => renderCode(btn.dataset.code));
    });

    const copyBtn = document.getElementById("copy-code");
    if (copyBtn) {
      copyBtn.addEventListener("click", async () => {
        const text = CODE_SNIPPETS[state.code] || "";
        try {
          await navigator.clipboard.writeText(text);
          copyBtn.textContent = t("cli.copied");
          setTimeout(() => {
            copyBtn.textContent = t("cli.copy");
          }, 1600);
        } catch (_) {}
      });
    }

    document.querySelectorAll("[data-sim-conn]").forEach((btn) => {
      btn.addEventListener("click", () => simBuild(Number(btn.dataset.simConn) || 8));
    });

    const stallBtn = document.getElementById("sim-stall");
    if (stallBtn) stallBtn.addEventListener("click", simStallRandom);

    const restartBtn = document.getElementById("sim-restart");
    if (restartBtn) restartBtn.addEventListener("click", () => simBuild(sim.connCount));

    // Render initial simulator state immediately, then start animating when visible
    // (or immediately if reduced motion is not set and IntersectionObserver is unavailable).
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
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
      // Pre-populate structure so the card has full height before scrolling into view.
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
