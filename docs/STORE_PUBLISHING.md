# Publishing Guide: Auto-Updater & Browser Extension Stores

This guide covers signing Oxyd releases for in-app updates and publishing the browser
extension to **Mozilla Add-ons (Firefox AMO)**, **Microsoft Edge Add-ons**, and the **Chrome
Web Store**.

---

## 1. Setting up the In-App Auto-Updater

Oxyd checks GitHub Releases for new versions in **Settings → About** (and passively once per
day when the main window opens, if enabled).

- **Windows per-user NSIS (`.exe`)** and **Linux `.AppImage`** can download and install
  updates in place once releases are signed with a Tauri updater keypair.
- **Windows `.msi` (Program Files)**, **Linux `.deb`/`.rpm`**, and unsigned builds check
  GitHub Releases and link directly to the release page.

### Step 1: Generate a signing keypair (one-time)

Run once on your local machine (do **not** commit the private key to Git):

```bash
cd app
npx tauri signer generate -w ~/.tauri/oxyd.key
```

This prints a **public key** and writes the **private key** to `~/.tauri/oxyd.key` (plus a
`.pub` file).

### Step 2: Configure build environment / GitHub Secrets

Set these three values in GitHub Repository → **Settings → Secrets and variables → Actions**
(or in your local shell before running `scripts/build-installer.ps1` / `scripts/build-linux.sh`):

| Variable / Secret | Value |
|---|---|
| `TAURI_SIGNING_PRIVATE_KEY` | Contents (or path) of `~/.tauri/oxyd.key` |
| `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` | Password chosen when generating the key (leave empty if none) |
| `OXYD_UPDATER_PUBKEY` | The generated public key string (embedded into the app binary at compile time) |

When `TAURI_SIGNING_PRIVATE_KEY` is present:

1. `scripts/build-installer.ps1` and `scripts/build-linux.sh` automatically pass
   `app/src-tauri/tauri.updater.json` (`createUpdaterArtifacts: true`), producing `.sig`
   files next to the NSIS `.exe` and `.AppImage`.
2. Generate `latest.json` from the release output folder (done automatically in
   `.github/workflows/build.yml` on tag pushes):

```bash
node scripts/generate-updater-manifest.mjs \
  --dir out \
  --version 0.4.1 \
  --repo YosuaPWH/Oxyd-Download-Manager \
  --tag v0.4.1 \
  --out out/latest.json
```

3. Upload `latest.json` alongside the installers and `.sig` files to the GitHub Release.

---

## 2. Packaging the Browser Extensions

From the repository root:

```bash
npm ci --prefix extension
npm run package --prefix extension
```

This creates four POSIX-path ZIP archives in `extension/dist/`:

| Archive | Purpose |
|---|---|
| `Oxyd-Extension-Firefox-AMO-<version>.zip` | Upload to Mozilla Add-ons (AMO) |
| `Oxyd-Extension-Firefox-Source-<version>.zip` | Source archive required by AMO reviewers (contains `src/`, `static/`, `scripts/`, lockfile, and `BUILD_INSTRUCTIONS.txt`) |
| `Oxyd-Extension-Chrome-Store-<version>.zip` | Upload to Chrome Web Store and Microsoft Edge Add-ons (`key` field stripped) |
| `Oxyd-Extension-<version>.zip` | Unpacked Chromium build with fixed dev `key` for manual *Load unpacked* |

---

## 3. Submitting to Firefox AMO (Free, recommended first)

1. Sign in to https://addons.mozilla.org/developers/ and choose **Submit a New Add-on**.
   - Choose **On this site** (listed in AMO) or **On your own** (self-distributed signed
     `.xpi` you can attach to GitHub Releases).
2. Upload `extension/dist/Oxyd-Extension-Firefox-AMO-<version>.zip`.
3. When asked **"Do You Need to Submit Source Code?"**, choose **Yes** (because the JS is
   bundled with `esbuild`) and upload `extension/dist/Oxyd-Extension-Firefox-Source-<version>.zip`.
4. The Gecko ID is already fixed to `oxyd@yosuapwh.github.io`, which already matches
   `FIREFOX_EXTENSION_ID` in `crates/oxyd-protocol/src/lib.rs`, so native messaging works
   immediately once signed — no desktop app ID update is needed.
5. Set the Privacy Policy URL to:
   `https://github.com/YosuaPWH/Oxyd-Download-Manager/blob/main/PRIVACY.md`

---

## 4. Submitting to Microsoft Edge Add-ons (Free) & Chrome Web Store (\$5 one-time)

1. Upload `extension/dist/Oxyd-Extension-Chrome-Store-<version>.zip` (this build strips the
   development `"key"` field that Chrome Web Store rejects).
2. Set the Privacy Policy URL to:
   `https://github.com/YosuaPWH/Oxyd-Download-Manager/blob/main/PRIVACY.md`
3. Fill in the **Permission Justifications** (copy-ready):

| Permission | Justification |
|---|---|
| **Single purpose** | Hand off browser file downloads and web videos to the local Oxyd Download Manager desktop application. |
| `downloads` | Detect initiated browser downloads matching the user's file-type and minimum-size filters, pause them for handoff to Oxyd, and resume them in the browser if Oxyd is closed or declines. |
| `nativeMessaging` | Communicate exclusively with the local `com.oxyd.bridge` native messaging host installed by Oxyd Download Manager. |
| `cookies` | Pass origin-scoped cookies to the local Oxyd app so downloads from sites requiring a login session succeed. Cookies are never sent to third-party servers. |
| `contextMenus` | Add "Download with Oxyd" and "Download video with Oxyd" items to the browser context menu. |
| `storage` | Persist user capture settings, excluded domains, and video overlay preferences locally. |
| `alarms` | Automatically expire the temporary "skip next download" (`Alt+Shift+O`) badge state in the MV3 service worker. |
| `webRequest` | Detect downloadable attachments and in-page video/audio/HLS/DASH streams for the video download button. |
| `<all_urls>` | Required so the user can download files, refresh expired links, and capture videos from any website they visit. |

4. **Important — Register the Store Extension IDs in the desktop app:**
   After your first submission to Chrome Web Store and/or Edge Add-ons, copy the permanent
   32-character Extension ID assigned by each store and add it to **both**:
   - `EXTENSION_IDS` in `crates/oxyd-protocol/src/lib.rs`
   - `allowed_origins` in `installer/native-host/com.oxyd.bridge.json.template`

   (Keep the development ID `gnihamodjbioaennpopmldmjdecbmfpl` in the list so unpacked
   development builds keep working. Running `cargo test -p oxyd-protocol` verifies that both
   files stay in sync.)
