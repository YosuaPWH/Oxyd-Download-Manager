# Privacy Policy — Oxyd Download Manager & Browser Extension

*Last updated: December 6, 2026*

Oxyd Download Manager ("Oxyd") and its companion browser extension for Chrome, Chromium,
Microsoft Edge, and Firefox are designed to work locally on your device. **Oxyd does not
collect, store, sell, or transmit personal data or telemetry to the developer or any third
party.**

## What data the browser extension accesses

The browser extension requests permissions solely to hand off downloads and web videos from
your browser to the local Oxyd desktop application running on your computer via the native
messaging host (`oxyd-bridge`):

- **Download URLs, filenames, MIME types, and file sizes (`downloads`, `webRequest`):**
  Used to decide whether a file matches your capture filters and to transfer the download to
  Oxyd.
- **Cookies and referrer headers (`cookies`, `<all_urls>`):**
  When you initiate a download or video capture on a site that requires a login session, the
  extension reads the cookies for that origin and passes them over a local IPC channel
  (Windows named pipe `\\.\pipe\oxyd` restricted to your user account and SYSTEM, or a
  `0600` Unix domain socket on Linux) to the Oxyd desktop app.
  - Oxyd sends cookies **only** to the origin they belong to; redirects to other domains
    (such as CDNs) receive no cookies or authorization headers.
  - While a download is in progress or paused, cookies are encrypted at rest with Windows
    DPAPI (or stored in a `0600` SQLite database inside a `0700` user directory on Linux).
  - Cookies stored for a download are **permanently deleted** as soon as the download
    completes or is removed.
- **In-page video streams (`webRequest`, content scripts):**
  To display the download button on web videos and list available media streams, the
  extension inspects video elements and media manifest URLs in the active tab. This list is
  kept only in browser session memory and is never sent to external servers.
- **Extension preferences (`storage`, `alarms`):**
  Your capture filters, excluded domains, and overlay preferences are saved locally in your
  browser's extension storage.

## Network connections made by the desktop app

Oxyd connects only to:

1. The servers hosting the files, torrents, FTP paths, or web videos you explicitly choose
   to download.
2. GitHub Releases (`github.com` / `api.github.com`) if you check for app updates or allow
   Oxyd to download/update managed video tools (`yt-dlp`, `ffmpeg`, `deno`), each verified
   against release checksums or updater signatures.

No analytics, crash reporting, advertising SDKs, or remote tracking services are included in
Oxyd or its browser extension.

## Logs

Local log files (`%LOCALAPPDATA%\Oxyd\logs\` on Windows, `~/.local/share/Oxyd/logs/` on
Linux) strip query strings from URLs so signed access tokens are not written to disk.

## Contact

Oxyd Download Manager is open-source software licensed under the MIT License. Questions or
privacy concerns can be reported on the project repository:
https://github.com/YosuaPWH/Oxyd-Download-Manager/issues
