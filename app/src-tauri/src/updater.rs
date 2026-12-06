//! In-app update checking and signed self-update support.
//!
//! Signed in-app updates via `tauri-plugin-updater` run on self-updatable installs
//! (Windows per-user NSIS and Linux AppImage) when a signing public key is compiled in
//! (`OXYD_UPDATER_PUBKEY`). Machine-wide Windows MSI installs, Linux `.deb`/`.rpm`
//! packages, and unsigned or development builds still check GitHub Releases and link to
//! the release page.

use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use semver::Version;
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Emitter, State};
use tauri_plugin_opener::OpenerExt as _;
use tauri_plugin_updater::{Update, UpdaterExt as _};
use url::Url;

use crate::commands::{CmdError, Res};
use crate::state::AppState;

const REPO_URL_PREFIX: &str = "https://github.com/YosuaPWH/Oxyd-Download-Manager/";
const RELEASES_LATEST_PAGE: &str =
    "https://github.com/YosuaPWH/Oxyd-Download-Manager/releases/latest";
const DEFAULT_UPDATER_ENDPOINT: &str =
    "https://github.com/YosuaPWH/Oxyd-Download-Manager/releases/latest/download/latest.json";
const DEFAULT_RELEASES_API: &str =
    "https://api.github.com/repos/YosuaPWH/Oxyd-Download-Manager/releases/latest";

/// Minimum gap between passive checks triggered when the main window opens.
const AUTO_CHECK_INTERVAL_SECS: i64 = 24 * 60 * 60;
const MAX_NOTES_CHARS: usize = 600;
const REQUEST_TIMEOUT: Duration = Duration::from_secs(15);
const STATE_FILE: &str = "update-check.json";

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum InstallKind {
    /// Windows per-user NSIS or Linux AppImage: safe to replace in place.
    SelfUpdatable,
    /// MSI (Program Files), Linux `.deb`/`.rpm`, or a development build.
    Manual,
}

#[derive(Debug, Clone, Copy, Serialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum UpdateStatus {
    UpToDate,
    Available,
    Skipped,
}

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct UpdateInfo {
    pub status: UpdateStatus,
    pub current_version: String,
    pub latest_version: Option<String>,
    pub notes: Option<String>,
    pub published_at: Option<String>,
    pub release_url: String,
    /// Whether this installation can download and install the update in place.
    pub can_install: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateProgress {
    pub state: &'static str,
    pub downloaded: u64,
    pub total: Option<u64>,
    pub message: Option<String>,
}

#[derive(Default)]
pub struct UpdaterState {
    pending: tokio::sync::Mutex<Option<Update>>,
    installing: AtomicBool,
}

struct InstallGuard<'a>(&'a AtomicBool);
impl Drop for InstallGuard<'_> {
    fn drop(&mut self) {
        self.0.store(false, Ordering::SeqCst);
    }
}

#[derive(Debug, Default, Serialize, Deserialize)]
struct CheckRecord {
    last_checked: i64,
}

#[derive(Debug, Deserialize)]
struct GithubRelease {
    tag_name: String,
    html_url: Option<String>,
    body: Option<String>,
    published_at: Option<String>,
    #[serde(default)]
    draft: bool,
    #[serde(default)]
    prerelease: bool,
}

pub fn updater_pubkey() -> Option<&'static str> {
    option_env!("OXYD_UPDATER_PUBKEY")
        .map(str::trim)
        .filter(|key| !key.is_empty())
}

pub fn detect_install_kind() -> InstallKind {
    if cfg!(debug_assertions) {
        return InstallKind::Manual;
    }
    #[cfg(windows)]
    {
        let Ok(exe) = std::env::current_exe() else {
            return InstallKind::Manual;
        };
        if is_windows_machine_install(&exe) {
            InstallKind::Manual
        } else {
            InstallKind::SelfUpdatable
        }
    }
    #[cfg(target_os = "linux")]
    {
        if std::env::var_os("APPIMAGE").is_some_and(|v| !v.is_empty()) {
            InstallKind::SelfUpdatable
        } else {
            InstallKind::Manual
        }
    }
    #[cfg(not(any(windows, target_os = "linux")))]
    {
        InstallKind::Manual
    }
}

#[cfg(any(windows, test))]
fn is_windows_machine_install(exe: &Path) -> bool {
    let lower = exe.to_string_lossy().to_ascii_lowercase();
    let normalized = lower.replace('/', "\\");
    normalized.contains("\\program files\\") || normalized.contains("\\program files (x86)\\")
}

fn can_install_in_app() -> bool {
    detect_install_kind() == InstallKind::SelfUpdatable && updater_pubkey().is_some()
}

fn now_unix() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs() as i64)
        .unwrap_or(0)
}

fn state_path(dir: &Path) -> PathBuf {
    dir.join(STATE_FILE)
}

fn should_auto_check(dir: &Path, now: i64) -> bool {
    let Ok(raw) = std::fs::read_to_string(state_path(dir)) else {
        return true;
    };
    let Ok(record) = serde_json::from_str::<CheckRecord>(&raw) else {
        return true;
    };
    now.saturating_sub(record.last_checked) >= AUTO_CHECK_INTERVAL_SECS
}

fn record_check(dir: &Path, now: i64) {
    let path = state_path(dir);
    if let Some(parent) = path.parent() {
        let _ = std::fs::create_dir_all(parent);
    }
    if let Ok(json) = serde_json::to_string(&CheckRecord { last_checked: now }) {
        let _ = std::fs::write(path, json);
    }
}

fn parse_version(raw: &str) -> Option<Version> {
    let trimmed = raw.trim();
    let without_v = trimmed
        .strip_prefix('v')
        .or_else(|| trimmed.strip_prefix('V'))
        .unwrap_or(trimmed);
    Version::parse(without_v).ok()
}

fn is_newer(current: &str, candidate: &str) -> bool {
    let (Some(cur), Some(cand)) = (parse_version(current), parse_version(candidate)) else {
        return false;
    };
    cand > cur
}

fn release_tag_url(version: &str) -> String {
    let clean = version.trim().trim_start_matches(['v', 'V']);
    format!("{REPO_URL_PREFIX}releases/tag/v{clean}")
}

fn valid_release_url(url: &str) -> bool {
    let Ok(parsed) = Url::parse(url) else {
        return false;
    };
    parsed.scheme() == "https"
        && parsed.host_str() == Some("github.com")
        && parsed.as_str().starts_with(REPO_URL_PREFIX)
}

fn sanitize_notes(raw: Option<String>) -> Option<String> {
    let text = raw?.trim().to_owned();
    if text.is_empty() {
        return None;
    }
    let mut chars = text.chars();
    let snippet: String = chars.by_ref().take(MAX_NOTES_CHARS).collect();
    if chars.next().is_some() {
        Some(format!("{}…", snippet.trim_end()))
    } else {
        Some(snippet)
    }
}

fn up_to_date(current: &str) -> UpdateInfo {
    UpdateInfo {
        status: UpdateStatus::UpToDate,
        current_version: current.to_string(),
        latest_version: None,
        notes: None,
        published_at: None,
        release_url: RELEASES_LATEST_PAGE.to_string(),
        can_install: false,
    }
}

fn skipped(current: &str) -> UpdateInfo {
    UpdateInfo {
        status: UpdateStatus::Skipped,
        current_version: current.to_string(),
        latest_version: None,
        notes: None,
        published_at: None,
        release_url: RELEASES_LATEST_PAGE.to_string(),
        can_install: false,
    }
}

fn updater_endpoint() -> Result<Url, CmdError> {
    let raw = std::env::var("OXYD_UPDATE_ENDPOINT")
        .ok()
        .filter(|v| !v.trim().is_empty())
        .unwrap_or_else(|| DEFAULT_UPDATER_ENDPOINT.to_string());
    Url::parse(&raw)
        .map_err(|e| CmdError::other("update", format!("invalid updater endpoint: {e}")))
}

fn releases_api_url() -> String {
    std::env::var("OXYD_RELEASES_API")
        .ok()
        .filter(|v| !v.trim().is_empty())
        .unwrap_or_else(|| DEFAULT_RELEASES_API.to_string())
}

async fn check_signed_updater(
    app: &AppHandle,
    state: &AppState,
    current: &str,
    pubkey: &str,
) -> Result<UpdateInfo, String> {
    let endpoint = updater_endpoint().map_err(|e| format!("{e:?}"))?;
    let mut builder = app
        .updater_builder()
        .pubkey(pubkey)
        .timeout(REQUEST_TIMEOUT)
        .endpoints(vec![endpoint])
        .map_err(|e| e.to_string())?;

    let settings = state.mgr.settings();
    if !settings.connection.direct {
        if let Some(proxy) = settings.proxy.as_deref().and_then(|p| Url::parse(p).ok()) {
            builder = builder.proxy(proxy);
        }
    }

    let updater = builder.build().map_err(|e| e.to_string())?;
    let found = updater.check().await.map_err(|e| e.to_string())?;
    match found {
        Some(update) if is_newer(current, &update.version) => {
            let version = update.version.clone();
            let notes = sanitize_notes(update.body.clone());
            let published_at = update.date.map(|d| d.to_string());
            *state.updater.pending.lock().await = Some(update);
            Ok(UpdateInfo {
                status: UpdateStatus::Available,
                current_version: current.to_string(),
                latest_version: Some(version.clone()),
                notes,
                published_at,
                release_url: release_tag_url(&version),
                can_install: true,
            })
        }
        _ => {
            *state.updater.pending.lock().await = None;
            Ok(up_to_date(current))
        }
    }
}

fn parse_github_release(current: &str, release: GithubRelease) -> UpdateInfo {
    if release.draft || release.prerelease || !is_newer(current, &release.tag_name) {
        return up_to_date(current);
    }
    let clean_version = release
        .tag_name
        .trim()
        .trim_start_matches(['v', 'V'])
        .to_string();
    let release_url = release
        .html_url
        .filter(|u| valid_release_url(u))
        .unwrap_or_else(|| release_tag_url(&clean_version));
    UpdateInfo {
        status: UpdateStatus::Available,
        current_version: current.to_string(),
        latest_version: Some(clean_version),
        notes: sanitize_notes(release.body),
        published_at: release.published_at,
        release_url,
        can_install: false,
    }
}

async fn check_github_release(state: &AppState, current: &str) -> Res<UpdateInfo> {
    let url = releases_api_url();
    let response = state
        .mgr
        .http_client()
        .get(&url)
        .timeout(REQUEST_TIMEOUT)
        .header("User-Agent", format!("Oxyd/{current}"))
        .header("Accept", "application/vnd.github+json")
        .send()
        .await
        .map_err(|e| CmdError::other("update", format!("update check failed: {e}")))?;

    if !response.status().is_success() {
        return Err(CmdError::other(
            "update",
            format!("release check returned HTTP {}", response.status().as_u16()),
        ));
    }

    let body = response
        .bytes()
        .await
        .map_err(|e| CmdError::other("update", format!("reading release metadata failed: {e}")))?;
    let release: GithubRelease = serde_json::from_slice(&body)
        .map_err(|e| CmdError::other("update", format!("invalid release metadata: {e}")))?;
    Ok(parse_github_release(current, release))
}

#[tauri::command]
pub async fn check_update(
    app: AppHandle,
    state: State<'_, AppState>,
    manual: bool,
) -> Res<UpdateInfo> {
    let current = env!("CARGO_PKG_VERSION");
    let data_dir = oxyd_core::paths::data_dir();
    let now = now_unix();

    if !manual && (!state.mgr.settings().check_updates || !should_auto_check(&data_dir, now)) {
        return Ok(skipped(current));
    }

    if can_install_in_app() {
        if let Some(pubkey) = updater_pubkey() {
            match check_signed_updater(&app, &state, current, pubkey).await {
                Ok(info) => {
                    record_check(&data_dir, now);
                    return Ok(info);
                }
                Err(err) => {
                    // Fall back to GitHub Releases when latest.json is missing or unreachable.
                    tracing::warn!(
                        "signed updater check failed, falling back to releases API: {err}"
                    );
                }
            }
        }
    }

    let info = check_github_release(&state, current).await?;
    record_check(&data_dir, now);
    Ok(info)
}

#[tauri::command]
pub async fn install_update(app: AppHandle, state: State<'_, AppState>) -> Res<()> {
    if state.updater.installing.swap(true, Ordering::SeqCst) {
        return Err(CmdError::other(
            "update",
            "An update is already installing.",
        ));
    }
    let _guard = InstallGuard(&state.updater.installing);

    let Some(update) = state.updater.pending.lock().await.take() else {
        return Err(CmdError::other(
            "update",
            "Check for updates again before installing.",
        ));
    };

    let emit_progress = |progress: UpdateProgress| {
        let _ = app.emit("oxyd://update", progress);
    };
    emit_progress(UpdateProgress {
        state: "downloading",
        downloaded: 0,
        total: None,
        message: None,
    });

    let mut downloaded: u64 = 0;
    let app_for_chunk = app.clone();
    let bytes = match update
        .download(
            move |chunk, total| {
                downloaded = downloaded.saturating_add(chunk as u64);
                let _ = app_for_chunk.emit(
                    "oxyd://update",
                    UpdateProgress {
                        state: "downloading",
                        downloaded,
                        total,
                        message: None,
                    },
                );
            },
            || {},
        )
        .await
    {
        Ok(bytes) => bytes,
        Err(e) => {
            let msg = e.to_string();
            emit_progress(UpdateProgress {
                state: "error",
                downloaded: 0,
                total: None,
                message: Some(msg.clone()),
            });
            return Err(CmdError::other("update", msg));
        }
    };

    emit_progress(UpdateProgress {
        state: "installing",
        downloaded: bytes.len() as u64,
        total: Some(bytes.len() as u64),
        message: None,
    });

    // Flush and checkpoint every active download before the installer replaces the binary.
    state.mgr.shutdown().await;

    if let Err(e) = update.install(bytes) {
        let msg = e.to_string();
        emit_progress(UpdateProgress {
            state: "error",
            downloaded: 0,
            total: None,
            message: Some(msg.clone()),
        });
        return Err(CmdError::other("update", msg));
    }

    app.restart();
}

#[tauri::command]
pub fn open_release_url(app: AppHandle, url: String) -> Res<()> {
    let target = if valid_release_url(&url) {
        url
    } else {
        RELEASES_LATEST_PAGE.to_string()
    };
    app.opener()
        .open_url(target, None::<&str>)
        .map_err(|e| CmdError::other("open", e))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn semver_comparison() {
        assert!(is_newer("0.4.0", "0.4.1"));
        assert!(is_newer("0.4.0", "v0.5.0"));
        assert!(is_newer("0.4.0-beta.1", "0.4.0"));
        assert!(!is_newer("0.4.0", "0.4.0"));
        assert!(!is_newer("0.4.0", "v0.4.0"));
        assert!(!is_newer("0.4.1", "0.4.0"));
        assert!(!is_newer("0.4.0", "not-a-version"));
    }

    #[test]
    fn detects_windows_machine_install_paths() {
        assert!(is_windows_machine_install(Path::new(
            r"C:\Program Files\Oxyd Download Manager\Oxyd.exe"
        )));
        assert!(is_windows_machine_install(Path::new(
            r"C:\Program Files (x86)\Oxyd\Oxyd.exe"
        )));
        assert!(!is_windows_machine_install(Path::new(
            r"C:\Users\Alice\AppData\Local\Oxyd Download Manager\Oxyd.exe"
        )));
    }

    #[test]
    fn release_url_only_allows_oxyd_github_repo() {
        assert!(valid_release_url(
            "https://github.com/YosuaPWH/Oxyd-Download-Manager/releases/tag/v0.5.0"
        ));
        assert!(!valid_release_url(
            "http://github.com/YosuaPWH/Oxyd-Download-Manager/releases/tag/v0.5.0"
        ));
        assert!(!valid_release_url("https://evil.example/Oxyd"));
        assert!(!valid_release_url("javascript:alert(1)"));
    }

    #[test]
    fn parses_github_release_and_truncates_notes() {
        let long_body = "a".repeat(MAX_NOTES_CHARS + 50);
        let release = GithubRelease {
            tag_name: "v0.5.0".into(),
            html_url: Some(
                "https://github.com/YosuaPWH/Oxyd-Download-Manager/releases/tag/v0.5.0".into(),
            ),
            body: Some(long_body),
            published_at: Some("2026-12-06T00:00:00Z".into()),
            draft: false,
            prerelease: false,
        };
        let info = parse_github_release("0.4.0", release);
        assert_eq!(info.status, UpdateStatus::Available);
        assert_eq!(info.latest_version.as_deref(), Some("0.5.0"));
        assert!(!info.can_install);
        assert!(info.notes.as_deref().unwrap().ends_with('…'));

        let prerelease = GithubRelease {
            tag_name: "v0.5.0-beta.1".into(),
            html_url: None,
            body: None,
            published_at: None,
            draft: false,
            prerelease: true,
        };
        assert_eq!(
            parse_github_release("0.4.0", prerelease).status,
            UpdateStatus::UpToDate
        );
    }

    #[test]
    fn auto_check_respects_daily_interval() {
        let dir = tempfile::tempdir().unwrap();
        let t0 = 1_700_000_000;
        assert!(should_auto_check(dir.path(), t0));
        record_check(dir.path(), t0);
        assert!(!should_auto_check(dir.path(), t0 + 3600));
        assert!(!should_auto_check(
            dir.path(),
            t0 + AUTO_CHECK_INTERVAL_SECS - 1
        ));
        assert!(should_auto_check(dir.path(), t0 + AUTO_CHECK_INTERVAL_SECS));
    }
}
