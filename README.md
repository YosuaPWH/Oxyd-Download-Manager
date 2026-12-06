<p align="center">
  <img src="app/src-tauri/icons/128x128@2x.png" width="104" alt="Oxyd Download Manager">
</p>

<h1 align="center">Oxyd Download Manager</h1>

<p align="center">
  <b>Fast, calm, crash-safe downloads for Windows and Linux.</b><br>
  An open-source Rust + Tauri download manager built for speed, reliability, and low idle overhead.
</p>

<p align="center">
  <a href="https://github.com/YosuaPWH/Oxyd-Download-Manager/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/YosuaPWH/Oxyd-Download-Manager?style=flat-square&color=2aa896"></a>
  <a href="https://github.com/YosuaPWH/Oxyd-Download-Manager/releases"><img alt="Downloads" src="https://img.shields.io/github/downloads/YosuaPWH/Oxyd-Download-Manager/total?style=flat-square&color=3f80e6"></a>
  <a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/license-MIT-2ea043?style=flat-square"></a>
  <img alt="Platforms" src="https://img.shields.io/badge/Windows%20·%20Linux-555?style=flat-square">
  <img alt="Stack" src="https://img.shields.io/badge/Rust%20·%20Tauri%202%20·%20Svelte%205-c8713a?style=flat-square">
</p>

<p align="center">
  <a href="#-download"><b>Download</b></a> ·
  <a href="#-screenshots">Screenshots</a> ·
  <a href="#-browser-extension">Browser&nbsp;extension</a> ·
  <a href="#-cli--ai-agents-mcp">CLI&nbsp;&amp;&nbsp;MCP</a> ·
  <a href="#-build-from-source">Build&nbsp;from&nbsp;source</a> ·
  <a href="PRIVACY.md">Privacy</a>
</p>

<p align="center">
  <img src="docs/images/downloads-dark.png" width="880" alt="Oxyd main window in dark theme with sidebar, virtualized download list, and live per-connection lanes">
</p>

---

Oxyd splits downloads into up to **32 parallel connections** with speed-aware dynamic
rebalancing, checkpoints progress only after bytes reach disk, and picks right back up after
pauses, crashes, lost networks, or expired links. Files from Firefox and Chromium browsers,
web videos and playlists, selective BitTorrent downloads, and FTP transfers all live in one
quiet window.

Free and open source — no ads, no accounts, no telemetry.

## Highlights

| | |
|---|---|
| ⚡ **Up to 32 dynamic connections** | Speed-aware segmentation splits the slowest remaining segment when a connection frees up, writing directly into a sparse `.oxydpart` file. |
| 🔁 **Crash-safe resume & link refresh** | Survives pauses, power loss, and restarts. If a download link or login expires, grab a fresh link from the browser and continue from the last byte — like IDM. |
| 🌐 **Chromium & Firefox integration** | Hands downloads and videos from Chrome, Chromium, Edge, Brave, Vivaldi, Thorium, and Firefox 140+ straight to Oxyd via a local native bridge, with automatic browser fallback. |
| 🎬 **Web videos & playlists** | Hover or click on YouTube, Instagram, Facebook, TikTok, X, and [1,800+ yt-dlp sites](https://github.com/yt-dlp/yt-dlp/blob/master/supportedsites.md). Pick quality, preferred codec (`H.264`/`VP9`/`AV1`), MP3/M4A audio, playlists, subtitles (embedded or `.srt`), chapters, and SponsorBlock. |
| 🧲 **BitTorrent & FTP** | Magnet links (with Windows `magnet:` handler), `.torrent` files with **selective file picking** and custom trackers, plus resumable passive `ftp://` links. |
| 🧰 **Built-in file tools** | Right-click finished downloads to **Convert** (`MP4`, `MKV`, `WebM`, `MP3`, `M4A`), **Make smaller** to a target MB size, **ZIP**, or **Extract ZIP** safely in place. |
| 🗂 **Queues, batch & grabber** | Named queues with per-queue concurrency, speed limits, schedules, and after-queue sleep/shutdown; pattern batches (`file[001-100].zip`); page link grabber; pinning (*Keep in list*), *File missing* indicator, and auto-cleanup. |
| 🤖 **CLI & MCP server** | Control the running desktop app from scripts (`oxyd-cli remote`) or AI agents like Claude, Cursor, and VS Code (`oxyd-cli mcp`). Opt-in only, and remote clients can never delete files on disk. |
| 📊 **Statistics & in-app updates** | Local download statistics (today, 7d, 30d chart, top hosts, categories) and passive daily update checks with signed self-updates for Windows NSIS and Linux AppImage. |
| 🎨 **Calm & lightweight** | Translucent dark & light themes, 6 accent colours, 80–200% zoom, mini & progress windows, English and Indonesian UI. Idles at **~21–35 MB RAM and ~0% CPU** in the tray. |

## 📸 Screenshots

> Sample downloads shown below are served by the local `test-server` included in this repository.

| | |
|---|---|
| ![Light theme](docs/images/downloads-light.png) | ![New download dialog](docs/images/add-url-dark.png) |
| **Dark & light themes** — colour only on what moves, figures in JetBrains Mono | **Smart Add URL** — probes range support, checksums, recent folders, and unfinished matches |
| ![Link refresh](docs/images/link-refresh-dark.png) | ![Named queues](docs/images/queue-dark.png) |
| **Refresh expired links** — continue from the last byte with fresh cookies | **Named queues** — independent concurrency, speed caps, and schedules |
| ![Batch download](docs/images/batch-dark.png) | ![Site grabber](docs/images/grabber-dark.png) |
| **Batch patterns** — expand `photo-[001-120].jpg` or paste hundreds of links | **Site grabber** — collect downloadable files from a page grouped by type |
| ![Post-download tools](docs/images/tools-dark.png) | ![Settings window](docs/images/settings-page-dark.png) |
| **File tools** — convert, shrink to target MB, pack or extract ZIP archives | **Searchable Settings** — instant option highlighting, bridge status, statistics, and updates |
| ![Progress window](docs/images/progress-window-dark.png) | ![Mini window](docs/images/mini-window-dark.png) |
| **Progress windows** — resizable, optional background-only mode | **Always-on-top mini window** — live speed and drag-and-drop target |

## ⬇ Download

Grab the installer for your platform from the **[latest release](https://github.com/YosuaPWH/Oxyd-Download-Manager/releases/latest)** (verify with `SHA256SUMS.txt`):

| Platform | Package | Notes |
|---|---|---|
| **Windows 10 / 11** (64-bit) | `Oxyd-Setup-<version>.exe` | Recommended — per-user NSIS install, no admin rights, supports in-app updates |
| **Windows** (IT / all users) | `Oxyd-Setup-<version>.msi` | Machine-wide (`Program Files`) for Group Policy / Intune / `msiexec` |
| **Debian / Ubuntu / Mint** | `Oxyd-<version>-amd64.deb` | Installs app, `/usr/bin/oxyd-bridge`, and system-wide Chromium host registration |
| **Fedora / RHEL / openSUSE** | `Oxyd-<version>-x86_64.rpm` | Same system-wide setup for RPM-based distributions |
| **Any Linux** (64-bit) | `Oxyd-<version>-x86_64.AppImage` | Portable, no installation needed (requires FUSE 2), supports in-app updates |

> **First run on Windows:** installers are not code-signed yet, so Windows SmartScreen may ask
> for confirmation (*More info → Run anyway*). WebView2 is installed automatically if missing.

<details>
<summary><b>Platform installation details & data locations</b></summary>

### Windows
- **Silent install:** `Oxyd-Setup-<version>.exe /S` (NSIS) or `msiexec /i Oxyd-Setup-<version>.msi /qn` (MSI).
- **Pre-releases** (`0.x.y-beta.1`) ship as `.exe` only because MSI requires strictly numeric versions.
- **Native host & magnet handler:** NSIS registers Chrome/Edge native messaging and the `magnet:` URI handler under `HKCU` and cleans them up on uninstall; opening Oxyd once also registers Firefox.

### Linux
```bash
sudo apt install ./Oxyd-<version>-amd64.deb      # Debian, Ubuntu, Mint, Pop!_OS
sudo dnf install ./Oxyd-<version>-x86_64.rpm     # Fedora, RHEL
chmod +x Oxyd-<version>-x86_64.AppImage && ./Oxyd-<version>-x86_64.AppImage
```
- Requires GTK 3 and WebKitGTK 4.1 (Ubuntu 22.04+, Debian 12+, Fedora 38+).
- On plain GNOME, install the *AppIndicator and KStatusNotifierItem Support* extension for the tray icon.
- Open your browser once before starting Oxyd so per-user native messaging manifests can be written. Flatpak and Snap browsers cannot reach native messaging hosts due to browser sandboxing.

### Data locations

| Data | Windows | Linux |
|---|---|---|
| Database & settings | `%LOCALAPPDATA%\Oxyd\oxyd.db` | `~/.local/share/Oxyd/oxyd.db` |
| Logs | `%LOCALAPPDATA%\Oxyd\logs\` | `~/.local/share/Oxyd/logs/` |
| Browser native host | `%LOCALAPPDATA%\Oxyd\native-host\` & `HKCU` | `~/.config/<browser>/NativeMessagingHosts/` & `~/.mozilla/native-messaging-hosts/` |
| Managed media tools | `%LOCALAPPDATA%\Oxyd\tools\` | `~/.local/share/Oxyd/tools/` |

</details>

## 🌐 Browser extension

Oxyd connects to Chromium browsers (Chrome, Edge, Brave, Vivaldi, Thorium) and **Firefox 140+** through its local `oxyd-bridge` native messaging host.

- **Clean handoff:** downloads pause in the browser while Oxyd evaluates them, and resume automatically in the browser if Oxyd is closed or declines. Press **Alt+Shift+O** to let the next download stay in the browser.
- **On-page video button:** click to inspect qualities (never prefetches on hover; omits session cookies on account-locking sites such as Instagram, Facebook, LinkedIn, Threads, Netflix, and Prime Video; stays hidden in fullscreen and on excluded domains).
- **Desktop-managed filters:** enable *Manage capture from Oxyd* in **Settings → Browser & integration** to sync file types, minimum size, MIME filters, excluded domains, and overlay rules across browsers — and check live host status + extension version per browser.

<details>
<summary><b>Installing or packaging the extension</b></summary>

Build and package all targets from the repository root:

```bash
npm ci --prefix extension
npm run package --prefix extension
```

This creates POSIX-path archives in `extension/dist/`:
- **Chrome / Edge / Brave (unpacked):** open `chrome://extensions` or `edge://extensions`, enable *Developer mode*, click *Load unpacked*, and pick `extension/build` (or extract `Oxyd-Extension-<version>.zip`).
- **Firefox 140+ (temporary dev load):** open `about:debugging#/runtime/this-firefox` → *Load Temporary Add-on* → `extension/build-firefox/manifest.json`.
- **Store submissions (Firefox AMO, Edge Add-ons, Chrome Web Store):** see [docs/STORE_PUBLISHING.md](docs/STORE_PUBLISHING.md).

</details>

## 🤖 CLI & AI agents (MCP)

Oxyd ships with `oxyd-cli` for standalone terminal downloads, scripting against the running desktop app, and an **MCP stdio server** for AI agents (Claude, Cursor, VS Code).

```bash
# Standalone CLI download
oxyd-cli download "https://example.org/archive.iso" -c 8

# Control the running desktop app (opt-in: Settings → Advanced → Local CLI & MCP control)
oxyd-cli remote add "https://example.org/archive.iso"
oxyd-cli remote list
oxyd-cli remote limit 2048    # KiB/s (0 lifts the limit)
oxyd-cli remote stats
```

Add Oxyd to your MCP client config (also copyable directly from **Settings → Advanced**):

```json
{
  "mcpServers": {
    "oxyd": {
      "command": "oxyd-cli",
      "args": ["mcp"]
    }
  }
}
```

> Remote CLI and MCP control is **disabled by default** and never deletes files on disk.

## 🧠 Under the hood

- **Speed-aware segmentation:** the initial `Range: bytes=0-` probe becomes segment 0 (small files take a single HTTP request). Idle connections split the slowest remaining segment proportionally by measured speed, and 429/503 responses back off cleanly.
- **Sparse disk writes & WAL checkpoints:** segments write directly to offsets inside a sparse `.oxydpart` file (avoiding NTFS zero-fill stalls). Progress is saved to SQLite only after flushing to disk, and resumes verify size, `ETag`, and `Last-Modified`.
- **On-demand web view:** closing the main window destroys its WebView processes while the Rust engine stays alive in the tray (**~21–35 MB RAM, ~0% idle CPU**; reopening takes ~0.1–0.2 s).
- **Privacy by default:** cookies and auth headers are sent strictly to their origin (stripped on cross-origin redirects), encrypted with Windows DPAPI or stored in a `0600` database inside a `0700` directory on Linux, and deleted as soon as a download completes. Query strings are redacted from logs. See [PRIVACY.md](PRIVACY.md).

```text
crates/oxyd-core      Download engine: probe, segments, limiter, SQLite, queues, media (yt-dlp/ffmpeg), FTP, grabber, torrent
crates/oxyd-cli       Command-line front end, desktop remote control, and MCP stdio server
crates/oxyd-protocol  Framed JSON IPC over secured Windows named pipes and Linux Unix sockets
crates/oxyd-bridge    Browser native messaging host sidecar
app/                  Tauri 2 shell (src-tauri/) and Svelte 5 UI (src/) for main, Settings, mini, and progress windows
extension/            MV3 Chromium + Firefox extensions built from shared TypeScript with esbuild
installer/, scripts/  NSIS hooks, WiX MSI fragment, Windows/Linux package builders, updater manifest generator
test-server/          Configurable local HTTP server for integration tests and throughput benchmarks
```

## 🛠 Build from source

Requires stable **Rust**, **Node.js 22.12+**, and platform build tools (Windows: MSVC toolchain + Visual Studio C++ Build Tools; Linux: `build-essential libwebkit2gtk-4.1-dev libayatana-appindicator3-dev librsvg2-dev patchelf`).

```powershell
# Windows (.exe NSIS + .msi + extension archives)
powershell -ExecutionPolicy Bypass -File .\scripts\build-installer.ps1
```

```bash
# Linux (.deb, .rpm, .AppImage + extension archives)
bash scripts/build-linux.sh
```

<details>
<summary><b>Development commands, environment variables & keyboard shortcuts</b></summary>

### Development & tests
```bash
cargo fmt --all --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace
(cd app && npm ci && npm run check && npm test && npm run build)
(cd extension && npm ci && npm run typecheck && npm test && npm run package)
node --test scripts/generate-updater-manifest.test.mjs

# Run desktop app with hot reload (or UI-only in a browser with a mock backend)
cargo build -p oxyd-bridge
npm run tauri --prefix app -- dev
npm run dev --prefix app
```

### Environment variables
| Variable | Effect |
|---|---|
| `OXYD_DATA_DIR` | Override the data folder |
| `OXYD_LOG=debug` | Raise the log level |
| `OXYD_PIPE` | Custom named pipe (Windows) or Unix socket path (Linux) |
| `OXYD_APP` | Path of the app binary launched by `oxyd-bridge` |
| `OXYD_FFMPEG`, `OXYD_YTDLP`, `OXYD_DENO` | Override managed tool binaries |
| `TAURI_SIGNING_PRIVATE_KEY`, `OXYD_UPDATER_PUBKEY` | Enable signed in-app updater artifacts during release builds |

### Keyboard shortcuts (layout-independent)
| Shortcut | Action |
|---|---|
| `Ctrl+N` / `Ctrl+B` / `Ctrl+G` | Add URL / Batch download / Grab page links |
| `Ctrl+V` | Download URL(s) from clipboard |
| `Ctrl+F` / `Ctrl+I` / `Ctrl+,` | Search / Toggle bottom inspector / Settings |
| `Ctrl+` / `Ctrl-` / `Ctrl+0` | Zoom interface in / out / reset to 100% |
| `Enter` / `Space` / `Delete` | Toggle pause-resume or open file / Remove selected |

</details>

## ❓ FAQ

<details>
<summary><b>Is Oxyd completely free and private?</b></summary>

Yes. Oxyd is MIT-licensed with no ads, accounts, or telemetry. Browser cookies are only passed
locally to Oxyd when a download needs them and are deleted as soon as the download completes.
Full details are in [PRIVACY.md](PRIVACY.md).
</details>

<details>
<summary><b>Why does Windows SmartScreen warn about the installer?</b></summary>

Code-signing certificates are paid, so releases are currently unsigned. You can inspect the
source code, build locally with `scripts/build-installer.ps1`, or verify release files against
`SHA256SUMS.txt`.
</details>

<details>
<summary><b>How do expired links work?</b></summary>

Right-click a stopped or failed download and choose **Get a new link from the browser**. Oxyd
reopens the source page and waits; click the download link once more and Oxyd attaches the new
URL and cookies to the existing download, continuing from the last byte after verifying the size.
</details>

<details>
<summary><b>Do I need to install yt-dlp, ffmpeg, or Deno myself?</b></summary>

No. Oxyd downloads verified copies on demand the first time a video or media tool needs them
(or uses your system's `ffmpeg` on Linux / custom paths in **Settings → Videos from the web**).
</details>

<details>
<summary><b>Does browser integration work with Flatpak or Snap browsers on Linux?</b></summary>

No — Flatpak and Snap browser sandboxes block native messaging hosts. Use a native `.deb`/`.rpm`
browser package for full browser integration.
</details>

## 📚 Documentation & License

- [CLAUDE.md](CLAUDE.md) — design rules, verification commands, and engineering notes
- [docs/IMPROVEMENTS.md](docs/IMPROVEMENTS.md) — measured speed, memory, reliability, and security improvements
- [docs/STORE_PUBLISHING.md](docs/STORE_PUBLISHING.md) — updater signing key setup and extension store submission guide
- [PRIVACY.md](PRIVACY.md) — privacy policy for the desktop app and browser extension
- [docs/PRD.md](docs/PRD.md) & [docs/PLAN.md](docs/PLAN.md) — original product requirements and plan (Indonesian)

Released under the **[MIT License](LICENSE)**.

<sub>Oxyd Download Manager is an independent open-source project and is not affiliated with, endorsed by, or derived from Internet Download Manager (Tonec Inc.).</sub>
