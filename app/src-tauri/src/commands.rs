//! Commands invoked by the frontend.

use std::path::PathBuf;

use oxyd_core::filename::{sanitize, Category};
use oxyd_core::grabber::{GrabOptions, GrabResult};
use oxyd_core::media::convert::ToolJob;
use oxyd_core::media::{ChoiceKind, PlaylistEntry, PlaylistProbe, ToolStatus, VideoProbe};
use oxyd_core::{
    DownloadInfo, DownloadStats, DuplicatePolicy, Manager, MediaSpec, NewDownload, ProbeInfo,
    Queue, RequestHeaders, Settings,
};
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Emitter, Manager as _, State};
use tauri_plugin_autostart::ManagerExt as _;
use tauri_plugin_clipboard_manager::ClipboardExt as _;
use tauri_plugin_dialog::DialogExt as _;
use tauri_plugin_opener::OpenerExt as _;

use crate::state::{AppState, PendingAdd, RefreshTarget};

/// Error returned to the frontend.
#[derive(Debug, Serialize)]
pub struct CmdError {
    code: String,
    message: String,
}

impl From<oxyd_core::Error> for CmdError {
    fn from(e: oxyd_core::Error) -> Self {
        CmdError {
            code: e.code().to_string(),
            message: e.to_string(),
        }
    }
}

impl CmdError {
    pub(crate) fn other(code: &str, message: impl ToString) -> Self {
        CmdError {
            code: code.to_string(),
            message: message.to_string(),
        }
    }
}

pub(crate) type Res<T> = Result<T, CmdError>;

#[tauri::command]
pub fn list_downloads(state: State<'_, AppState>) -> Res<Vec<DownloadInfo>> {
    Ok(state.mgr.list()?)
}

#[tauri::command]
pub async fn probe_url(state: State<'_, AppState>, url: String) -> Res<ProbeInfo> {
    Ok(state.mgr.probe(&url, &RequestHeaders::default()).await?)
}

#[tauri::command]
pub fn add_download(state: State<'_, AppState>, req: NewDownload) -> Res<DownloadInfo> {
    Ok(state.mgr.add(req)?)
}

#[tauri::command]
pub fn start_download(state: State<'_, AppState>, id: String) -> Res<()> {
    Ok(state.mgr.start(&id)?)
}

#[tauri::command]
pub fn pause_download(state: State<'_, AppState>, id: String) -> Res<()> {
    Ok(state.mgr.pause(&id)?)
}

#[tauri::command]
pub fn cancel_download(state: State<'_, AppState>, id: String) -> Res<()> {
    Ok(state.mgr.cancel(&id)?)
}

#[tauri::command]
pub fn restart_download(state: State<'_, AppState>, id: String) -> Res<()> {
    Ok(state.mgr.restart(&id)?)
}

#[tauri::command]
pub fn remove_download(state: State<'_, AppState>, id: String, delete_file: bool) -> Res<()> {
    Ok(state.mgr.remove(&id, delete_file)?)
}

#[tauri::command]
pub async fn refresh_url(state: State<'_, AppState>, id: String, url: String) -> Res<DownloadInfo> {
    Ok(state.mgr.refresh_url(&id, &url).await?)
}

#[tauri::command]
pub fn set_download_limit(state: State<'_, AppState>, id: String, limit: Option<u64>) -> Res<()> {
    Ok(state.mgr.set_speed_limit(&id, limit)?)
}

#[tauri::command]
pub fn move_download(state: State<'_, AppState>, id: String, delta: i32) -> Res<()> {
    Ok(state.mgr.move_item(&id, delta)?)
}

#[tauri::command]
pub fn pause_all(state: State<'_, AppState>) -> Res<()> {
    Ok(state.mgr.pause_all()?)
}

#[tauri::command]
pub fn resume_all(state: State<'_, AppState>) -> Res<()> {
    Ok(state.mgr.resume_all()?)
}

#[tauri::command]
pub fn open_file(app: AppHandle, state: State<'_, AppState>, id: String) -> Res<()> {
    let info = state.mgr.get(&id)?;
    app.opener()
        .open_path(info.record.save_path.to_string_lossy(), None::<&str>)
        .map_err(|e| CmdError::other("open", e))
}

#[tauri::command]
pub fn open_folder(app: AppHandle, state: State<'_, AppState>, id: String) -> Res<()> {
    let r = state.mgr.get(&id)?.record;
    let result = if r.save_path.exists() {
        app.opener().reveal_item_in_dir(&r.save_path)
    } else {
        app.opener()
            .open_path(r.dir.to_string_lossy(), None::<&str>)
    };
    result.map_err(|e| CmdError::other("open", e))
}

#[tauri::command]
pub fn copy_text(app: AppHandle, text: String) -> Res<()> {
    app.clipboard()
        .write_text(text)
        .map_err(|e| CmdError::other("clipboard", e))
}

/// The clipboard text if it is a single http(s) link; prefills *Add URL*. Only read when the
/// user opens that dialog.
#[tauri::command]
pub fn clipboard_link(app: AppHandle) -> Option<String> {
    as_link(&app.clipboard().read_text().ok()?)
}

fn as_link(text: &str) -> Option<String> {
    let text = text.trim();
    let scheme = ["http://", "https://"].into_iter().find(|s| {
        text.get(..s.len())
            .is_some_and(|p| p.eq_ignore_ascii_case(s))
    })?;
    let ok = text.len() > scheme.len() && text.len() <= 8192 && !text.contains(char::is_whitespace);
    ok.then(|| text.to_string())
}

#[tauri::command]
pub async fn open_settings(app: AppHandle) -> Res<()> {
    static OPENING: tokio::sync::Mutex<()> = tokio::sync::Mutex::const_new(());
    let _guard = OPENING.lock().await;
    crate::open_settings(&app).map_err(|e| CmdError::other("window", e))
}

#[tauri::command]
pub fn get_settings(app: AppHandle, state: State<'_, AppState>) -> Settings {
    let mut settings = state.mgr.settings();
    // Follow the OS startup state so disabling Oxyd in Windows Task Manager is respected.
    if let Ok(enabled) = app.autolaunch().is_enabled() {
        settings.autostart = enabled;
    }
    settings
}

pub(crate) static SETTINGS_WRITES: tokio::sync::Mutex<()> = tokio::sync::Mutex::const_new(());

#[tauri::command]
pub async fn set_settings(
    app: AppHandle,
    state: State<'_, AppState>,
    patch: serde_json::Map<String, serde_json::Value>,
) -> Res<Settings> {
    let _guard = SETTINGS_WRITES.lock().await;
    let old = state.mgr.settings();
    let mut value = serde_json::to_value(&old).map_err(|e| CmdError::other("settings", e))?;
    for (key, field) in patch {
        if let Some(current) = value.get_mut(&key) {
            *current = field;
        }
    }
    let settings = serde_json::from_value(value).map_err(|e| CmdError::other("settings", e))?;
    apply_settings(&app, &state.mgr, &old, settings)
}

pub(crate) fn apply_settings(
    app: &AppHandle,
    mgr: &Manager,
    old: &Settings,
    settings: Settings,
) -> Res<Settings> {
    let new = mgr.set_settings(settings)?;
    if old.language != new.language {
        crate::relabel_tray(app, &new.language);
        if let Some(window) = app.get_webview_window("settings") {
            let _ = window.set_title(crate::i18n::tr(&new.language, "window.settings"));
        }
    }
    if old.autostart != new.autostart {
        let al = app.autolaunch();
        let r = if new.autostart {
            al.enable()
        } else {
            al.disable()
        };
        if let Err(e) = r {
            tracing::warn!("changing autostart failed: {e}");
        }
    }
    let _ = app.emit("oxyd://settings", &new);
    Ok(new)
}

#[tauri::command]
pub async fn pick_folder(app: AppHandle, start: Option<PathBuf>) -> Res<Option<PathBuf>> {
    let mut dialog = app.dialog().file();
    if let Some(dir) = start.filter(|d| d.exists()) {
        dialog = dialog.set_directory(dir);
    }
    let picked = tauri::async_runtime::spawn_blocking(move || dialog.blocking_pick_folder())
        .await
        .map_err(|e| CmdError::other("dialog", e))?;
    Ok(picked.and_then(|p| p.into_path().ok()))
}

/// Folder suggested for a file name (honours "folder per category").
#[tauri::command]
pub fn suggest_dir(state: State<'_, AppState>, filename: String) -> PathBuf {
    state.mgr.settings().download_directory_for(&filename)
}

#[tauri::command]
pub fn path_exists(dir: PathBuf, filename: String) -> bool {
    let p = dir.join(sanitize(&filename));
    p.exists() || oxyd_core::filename::part_path(&p).exists()
}

#[tauri::command]
pub fn open_project(app: AppHandle) -> Res<()> {
    app.opener()
        .open_url(
            "https://github.com/YosuaPWH/Oxyd-Download-Manager",
            None::<&str>,
        )
        .map_err(|e| CmdError::other("open", e))
}

#[tauri::command]
pub fn open_releases(app: AppHandle) -> Res<()> {
    app.opener()
        .open_url(
            "https://github.com/YosuaPWH/Oxyd-Download-Manager/releases",
            None::<&str>,
        )
        .map_err(|e| CmdError::other("open", e))
}

#[tauri::command]
pub fn open_data_directory(app: AppHandle) -> Res<()> {
    app.opener()
        .open_path(oxyd_core::paths::data_dir().to_string_lossy(), None::<&str>)
        .map_err(|e| CmdError::other("open", e))
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BrowserStatus {
    browser: oxyd_protocol::Browser,
    registration: crate::native_host::Registration,
    contact: Option<crate::state::BrowserContact>,
}

#[tauri::command]
pub fn browser_status(state: State<'_, AppState>) -> Vec<BrowserStatus> {
    use oxyd_protocol::Browser;
    let contacts = state.browser_contacts.lock().ok().map(|c| c.clone());
    [Browser::Chrome, Browser::Edge, Browser::Firefox]
        .into_iter()
        .map(|browser| BrowserStatus {
            browser,
            registration: crate::native_host::registration(browser),
            contact: contacts.as_ref().and_then(|c| c.get(&browser).cloned()),
        })
        .collect()
}

#[tauri::command]
pub async fn repair_browser() -> Res<()> {
    let manifests = tauri::async_runtime::spawn_blocking(crate::native_host::repair)
        .await
        .map_err(|e| CmdError::other("browser", e))?
        .map_err(|e| CmdError::other("browser", e))?;
    if manifests.is_empty() {
        return Err(CmdError::other(
            "browser",
            "Open Chrome, Edge or Firefox once, then try again.",
        ));
    }
    Ok(())
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppInfo {
    version: &'static str,
    data_dir: PathBuf,
    system_language: &'static str,
    http3: bool,
    category_directories: std::collections::BTreeMap<&'static str, &'static str>,
}

#[tauri::command]
pub fn app_info() -> AppInfo {
    AppInfo {
        version: env!("CARGO_PKG_VERSION"),
        data_dir: oxyd_core::paths::data_dir(),
        system_language: crate::i18n::system_language(),
        http3: cfg!(feature = "http3"),
        category_directories: Category::ALL
            .into_iter()
            .map(|category| (category.as_str(), category.folder()))
            .collect(),
    }
}

#[tauri::command]
pub fn pending_downloads(state: State<'_, AppState>) -> Vec<PendingAdd> {
    state.pending().clone()
}

#[tauri::command]
pub async fn probe_pending(state: State<'_, AppState>, key: String) -> Res<ProbeInfo> {
    let p = state
        .find_pending(&key)
        .ok_or_else(|| CmdError::other("missing", "link no longer pending"))?;
    Ok(state.mgr.probe(&p.url, &p.headers).await?)
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ConfirmOptions {
    filename: Option<String>,
    dir: Option<PathBuf>,
    start: bool,
    connections: Option<u32>,
    on_conflict: Option<DuplicatePolicy>,
    size_hint: Option<u64>,
    checksum: Option<String>,
}

#[tauri::command]
pub fn confirm_pending(
    state: State<'_, AppState>,
    key: String,
    options: ConfirmOptions,
) -> Res<DownloadInfo> {
    let p = state
        .take_pending(&key)
        .ok_or_else(|| CmdError::other("missing", "link no longer pending"))?;
    Ok(state.mgr.add(NewDownload {
        url: p.url,
        filename: options.filename.or(p.filename),
        dir: options.dir,
        headers: p.headers,
        connections: options.connections,
        mime: p.mime,
        size_hint: options.size_hint.or(p.size),
        start: options.start,
        on_conflict: options.on_conflict,
        checksum: options.checksum,
        ..Default::default()
    })?)
}

#[tauri::command]
pub fn discard_pending(state: State<'_, AppState>, key: String) {
    state.take_pending(&key);
}

/// Wait for the next link from the browser and use it for download `id` (IDM's "refresh
/// download address"). Opens the page the download came from, when known.
#[tauri::command]
pub fn begin_refresh(
    app: AppHandle,
    state: State<'_, AppState>,
    id: String,
) -> Res<Option<String>> {
    let d = state.mgr.get(&id)?;
    if d.record.status == oxyd_core::Status::Completed {
        return Err(CmdError::other("invalid_state", "already completed"));
    }
    state.set_refresh(Some(RefreshTarget {
        id,
        since: std::time::Instant::now(),
    }));
    let page = d
        .record
        .headers
        .referer
        .filter(|r| r.starts_with("http://") || r.starts_with("https://"));
    if let Some(url) = &page {
        if let Err(e) = app.opener().open_url(url, None::<&str>) {
            tracing::warn!("cannot open the download page: {e}");
        }
    }
    Ok(page)
}

#[tauri::command]
pub fn cancel_refresh(state: State<'_, AppState>) {
    state.set_refresh(None);
}

/// The download currently waiting for a new link.
#[tauri::command]
pub fn refresh_target(state: State<'_, AppState>) -> Option<String> {
    state.refresh_target()
}

#[tauri::command]
pub fn find_unfinished(
    state: State<'_, AppState>,
    filename: String,
    size: Option<u64>,
) -> Res<Option<DownloadInfo>> {
    Ok(state.mgr.find_unfinished(&filename, size)?)
}

/// Continue download `id` with the pending browser link (and its cookies).
#[tauri::command]
pub async fn resume_pending(
    state: State<'_, AppState>,
    key: String,
    id: String,
) -> Res<DownloadInfo> {
    let p = state
        .take_pending(&key)
        .ok_or_else(|| CmdError::other("missing", "link no longer pending"))?;
    match state
        .mgr
        .refresh_link(&id, &p.url, Some(p.headers.clone()))
        .await
    {
        Ok(_) => {
            state.mgr.start(&id)?;
            Ok(state.mgr.get(&id)?)
        }
        Err(e) => {
            // Keep the link so the user can still download it as a new file.
            state.pending().insert(0, p);
            Err(e.into())
        }
    }
}

/// Continue download `id` with a URL typed in the New download dialog.
#[tauri::command]
pub async fn resume_with_url(
    state: State<'_, AppState>,
    id: String,
    url: String,
) -> Res<DownloadInfo> {
    state.mgr.refresh_url(&id, &url).await?;
    state.mgr.start(&id)?;
    Ok(state.mgr.get(&id)?)
}

#[tauri::command]
pub fn clear_completed(state: State<'_, AppState>) -> Res<usize> {
    Ok(state.mgr.clear_completed()?)
}

/// Add the video of `probe` in quality `choice_id` (or `best`).
pub fn add_video_download(
    mgr: &Manager,
    probe: &VideoProbe,
    choice_id: &str,
    filename: Option<String>,
    dir: Option<PathBuf>,
    headers: RequestHeaders,
    start: bool,
) -> oxyd_core::Result<DownloadInfo> {
    let choice = probe
        .choices
        .iter()
        .find(|c| c.id == choice_id)
        .or_else(|| {
            (choice_id == "best")
                .then(|| probe.choices.iter().find(|c| c.kind == ChoiceKind::Video))
                .flatten()
        })
        .ok_or_else(|| oxyd_core::Error::Video("this quality is not offered".into()))?;
    let filename = filename
        .filter(|f| !f.trim().is_empty())
        .unwrap_or_else(|| oxyd_core::media::file_name(&probe.title, &choice.container));
    mgr.add(NewDownload {
        url: probe.page_url.clone(),
        filename: Some(filename),
        dir,
        headers,
        size_hint: choice.size,
        start,
        media: Some(MediaSpec {
            format: choice.id.clone(),
            height: choice.height,
            container: choice.container.clone(),
            mp3: choice.container == "mp3",
            ..Default::default()
        }),
        ..Default::default()
    })
}

/// The videos of a page typed in *Add URL*.
#[tauri::command]
pub async fn probe_video(state: State<'_, AppState>, url: String) -> Res<VideoProbe> {
    Ok(state
        .mgr
        .probe_video(url.trim(), &RequestHeaders::default())
        .await?)
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct VideoOptions {
    choice: String,
    filename: Option<String>,
    dir: Option<PathBuf>,
    start: bool,
}

/// Download the video waiting in the "Download video" dialog.
#[tauri::command]
pub fn confirm_video(
    state: State<'_, AppState>,
    key: String,
    options: VideoOptions,
) -> Res<DownloadInfo> {
    let p = state
        .find_pending(&key)
        .ok_or_else(|| CmdError::other("missing", "link no longer pending"))?;
    let video = p
        .video
        .as_ref()
        .ok_or_else(|| CmdError::other("invalid_state", "not a video"))?;
    let info = add_video_download(
        &state.mgr,
        &video.probe,
        &options.choice,
        options.filename,
        options.dir,
        p.headers.clone(),
        options.start,
    )?;
    state.take_pending(&key);
    Ok(info)
}

/// Download the video of a page typed in *Add URL* (read again from the recent cache).
#[tauri::command]
pub async fn add_video(
    state: State<'_, AppState>,
    url: String,
    options: VideoOptions,
) -> Res<DownloadInfo> {
    let headers = RequestHeaders::default();
    let probe = state.mgr.probe_video(url.trim(), &headers).await?;
    Ok(add_video_download(
        &state.mgr,
        &probe,
        &options.choice,
        options.filename,
        options.dir,
        headers,
        options.start,
    )?)
}

/// File name for a video titled `title` saved as `container`.
#[tauri::command]
pub fn video_file_name(title: String, container: String) -> String {
    oxyd_core::media::file_name(&title, &container)
}

#[tauri::command]
pub fn tool_status(state: State<'_, AppState>) -> Vec<ToolStatus> {
    state.mgr.tool_status()
}

#[tauri::command]
pub async fn ensure_video_tools(state: State<'_, AppState>) -> Res<Vec<ToolStatus>> {
    Ok(state.mgr.ensure_video_tools().await?)
}

/// Install or update yt-dlp now; the new version when it changed.
#[tauri::command]
pub async fn update_ytdlp(state: State<'_, AppState>) -> Res<Option<String>> {
    Ok(state.mgr.update_ytdlp().await?)
}

#[cfg(test)]
mod tests {
    #[test]
    fn takes_only_single_web_links() {
        use super::as_link;
        assert_eq!(
            as_link("  https://x.org/a.zip\n").as_deref(),
            Some("https://x.org/a.zip")
        );
        assert!(as_link("HTTP://x.org/get?id=1").is_some());
        assert!(as_link("https://").is_none());
        assert!(as_link("ftp://x.org/a.zip").is_none());
        assert!(as_link("see https://x.org/a.zip").is_none());
        assert!(as_link("https://x.org/a.zip https://x.org/b.zip").is_none());
        assert!(as_link("héllo").is_none());
        assert!(as_link("").is_none());
    }
}

#[tauri::command]
pub fn list_queues(state: State<'_, AppState>) -> Vec<Queue> {
    state.mgr.queues()
}

/// Create a queue (empty id) or change one.
#[tauri::command]
pub async fn save_queue(app: AppHandle, state: State<'_, AppState>, queue: Queue) -> Res<Queue> {
    if queue.is_main() {
        let _guard = SETTINGS_WRITES.lock().await;
        let queue = state.mgr.save_queue(queue)?;
        let _ = app.emit("oxyd://settings", state.mgr.settings());
        return Ok(queue);
    }
    Ok(state.mgr.save_queue(queue)?)
}

#[tauri::command]
pub fn delete_queue(state: State<'_, AppState>, id: String) -> Res<()> {
    Ok(state.mgr.delete_queue(&id)?)
}

#[tauri::command]
pub fn move_to_queue(state: State<'_, AppState>, ids: Vec<String>, queue: String) -> Res<()> {
    Ok(state.mgr.move_to_queue(&ids, &queue)?)
}

/// List the file links of a web page (site grabber).
#[tauri::command]
pub async fn grab_page(
    state: State<'_, AppState>,
    url: String,
    options: GrabOptions,
) -> Res<GrabResult> {
    Ok(state.mgr.grab(&url, options).await?)
}

/// Start a tool job (convert, shrink, ZIP) on finished downloads; returns the job's id.
#[tauri::command]
pub fn run_tool(state: State<'_, AppState>, ids: Vec<String>, job: ToolJob) -> Res<String> {
    Ok(state.mgr.run_tool(&ids, job)?)
}

#[tauri::command]
pub fn cancel_tool(state: State<'_, AppState>, id: String) {
    state.mgr.cancel_tool(&id);
}

/// Let the user choose a `.torrent` file.
#[tauri::command]
pub async fn pick_torrent(app: AppHandle) -> Res<Option<PathBuf>> {
    let dialog = app.dialog().file().add_filter("BitTorrent", &["torrent"]);
    let picked = tauri::async_runtime::spawn_blocking(move || dialog.blocking_pick_file())
        .await
        .map_err(|e| CmdError::other("dialog", e))?;
    Ok(picked.and_then(|p| p.into_path().ok()))
}

/// Open or close the mini window; returns whether it is open now.
#[tauri::command]
pub async fn toggle_mini(app: AppHandle) -> Res<bool> {
    // Creating a WebView2 window from a synchronous command can stall Windows.
    let open = crate::toggle_mini(&app).map_err(|e| CmdError::other("window", e))?;
    let _ = app.emit("oxyd://mini", open);
    Ok(open)
}

#[tauri::command]
pub fn mini_open(app: AppHandle) -> bool {
    app.get_webview_window(crate::MINI).is_some()
}

/// Open the progress window of a download, or bring it to the front.
#[tauri::command]
pub fn show_progress(app: AppHandle, state: State<'_, AppState>, id: String) -> Res<()> {
    let title = state.mgr.get(&id)?.record.filename;
    crate::open_progress(&app, &id, &title).map_err(|e| CmdError::other("window", e))
}

#[tauri::command]
pub fn set_pinned(state: State<'_, AppState>, id: String, pinned: bool) -> Res<DownloadInfo> {
    Ok(state.mgr.set_pinned(&id, pinned)?)
}

#[tauri::command]
pub async fn move_download_folder(
    app: AppHandle,
    state: State<'_, AppState>,
    ids: Vec<String>,
) -> Res<u32> {
    let dialog = app.dialog().file();
    let picked = tauri::async_runtime::spawn_blocking(move || dialog.blocking_pick_folder())
        .await
        .map_err(|e| CmdError::other("dialog", e))?;
    let Some(target) = picked.and_then(|p| p.into_path().ok()) else {
        return Ok(0);
    };
    let mgr = state.mgr.clone();
    tauri::async_runtime::spawn_blocking(move || mgr.move_download_folder(&ids, target))
        .await
        .map_err(|e| CmdError::other("io", e))?
        .map_err(Into::into)
}

#[tauri::command]
pub fn get_stats(state: State<'_, AppState>) -> Res<DownloadStats> {
    Ok(state.mgr.stats()?)
}

#[tauri::command]
pub fn clear_stats(state: State<'_, AppState>) -> Res<()> {
    Ok(state.mgr.clear_stats()?)
}

#[tauri::command]
pub async fn probe_playlist(state: State<'_, AppState>, url: String) -> Res<PlaylistProbe> {
    Ok(state
        .mgr
        .probe_playlist(&url, &RequestHeaders::default())
        .await?)
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlaylistAddOptions {
    pub title: String,
    pub entries: Vec<PlaylistEntry>,
    /// `best`, `1080`, `720`, `480`, `360`, `audio`, or `mp3`.
    pub preset: String,
    pub dir: Option<PathBuf>,
    pub queue: Option<String>,
    pub start: bool,
    pub subfolder: bool,
    pub numbered: bool,
}

#[tauri::command]
pub fn add_playlist(state: State<'_, AppState>, options: PlaylistAddOptions) -> Res<u32> {
    let base_dir = options
        .dir
        .filter(|d| !d.as_os_str().is_empty())
        .unwrap_or_else(|| state.mgr.settings().download_dir);
    let target_dir = if options.subfolder {
        let sub = sanitize(&options.title);
        if sub.is_empty() {
            base_dir
        } else {
            base_dir.join(sub)
        }
    } else {
        base_dir
    };
    let (format, height, container, mp3) = match options.preset.as_str() {
        "mp3" => ("mp3".to_string(), None, "mp3".to_string(), true),
        "audio" => ("audio".to_string(), None, "m4a".to_string(), false),
        "1080" => ("max:1080".to_string(), Some(1080), "mp4".to_string(), false),
        "720" => ("max:720".to_string(), Some(720), "mp4".to_string(), false),
        "480" => ("max:480".to_string(), Some(480), "mp4".to_string(), false),
        "360" => ("max:360".to_string(), Some(360), "mp4".to_string(), false),
        _ => ("best".to_string(), None, "mp4".to_string(), false),
    };
    let width = options.entries.len().to_string().len().max(2);
    let mut added = 0u32;
    for (idx, entry) in options.entries.into_iter().enumerate() {
        let title = if options.numbered {
            format!("{:0width$} - {}", idx + 1, entry.title, width = width)
        } else {
            entry.title
        };
        let filename = oxyd_core::media::file_name(&title, &container);
        state.mgr.add(NewDownload {
            url: entry.url.clone(),
            filename: Some(filename),
            dir: Some(target_dir.clone()),
            queue: options.queue.clone(),
            start: options.start,
            source_page: Some(entry.url),
            media: Some(MediaSpec {
                format: format.clone(),
                height,
                container: container.clone(),
                mp3,
                ..Default::default()
            }),
            ..Default::default()
        })?;
        added += 1;
    }
    Ok(added)
}

#[tauri::command]
pub async fn probe_torrent(
    state: State<'_, AppState>,
    url: String,
) -> Res<oxyd_core::torrent::Meta> {
    Ok(state.mgr.probe_torrent(&url).await?)
}

/// Open an external http(s) URL such as a download's source page in the default browser.
#[tauri::command]
pub fn open_external_url(app: AppHandle, url: String) -> Res<()> {
    let trimmed = url.trim();
    let lower = trimmed.to_ascii_lowercase();
    if !(lower.starts_with("http://") || lower.starts_with("https://")) {
        return Err(CmdError::other("open", "Only http(s) links can be opened."));
    }
    app.opener()
        .open_url(trimmed, None::<&str>)
        .map_err(|e| CmdError::other("open", e))
}

/// Bring the main window to the front (from the mini window).
#[tauri::command]
pub fn show_main_window(app: AppHandle) {
    crate::show_main(&app);
}
