//! Download manager: queue, task lifecycle, persistence and progress events.

mod ftp;
mod media;
mod tools;
mod torrent;

use std::collections::HashMap;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, AtomicU64, AtomicU8, Ordering};
use std::sync::{Arc, Mutex, RwLock, Weak};
use std::time::{Duration, Instant};

use reqwest::Client;
use tokio::sync::broadcast;
use tokio::task::JoinHandle;
use tokio_util::sync::CancellationToken;

use crate::engine::{run_segments, Job, Shared, Source, WorkerError};
use crate::error::{self, Error, Result};
use crate::events::Event;
use crate::filename::{self, part_path, Category};
use crate::limiter::Limiter;
use crate::probe::{self, ProbeInfo};
use crate::queue::{Queue, MAIN_QUEUE};
use crate::segment::{self, Segment};
use crate::settings::{DuplicatePolicy, Settings};
use crate::store::Store;
use crate::types::{
    now, DownloadInfo, DownloadRecord, DownloadStats, Kind, NewDownload, RequestHeaders, Status,
};
use crate::writer::{self, SharedFile};

const TICK: Duration = Duration::from_millis(250);
const CHECKPOINT_EVERY: u32 = 4; // ticks -> 1 second
const NO_ETA: u64 = u64::MAX;
/// Automatic retries after temporary failures (network down, server overloaded).
const MAX_AUTO_RETRIES: u32 = 30;
const DEFAULT_RETRY_BASE: Duration = Duration::from_secs(30);
const MAX_RETRY_DELAY: Duration = Duration::from_secs(600);
/// Quick retries of the initial request after temporary network errors.
const PROBE_RETRIES: [Duration; 2] = [Duration::from_millis(250), Duration::from_secs(1)];

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
#[repr(u8)]
enum Stop {
    None = 0,
    Pause = 1,
    Cancel = 2,
    Shutdown = 3,
    Remove = 4,
    RemoveWithFile = 5,
}

impl Stop {
    fn from_u8(v: u8) -> Self {
        match v {
            1 => Stop::Pause,
            2 => Stop::Cancel,
            3 => Stop::Shutdown,
            4 => Stop::Remove,
            5 => Stop::RemoveWithFile,
            _ => Stop::None,
        }
    }
}

struct Handle {
    /// Queue the download runs in, for the per-queue concurrency.
    queue: String,
    cancel: CancellationToken,
    stop: Arc<AtomicU8>,
    shared: Arc<Shared>,
    speed: Arc<AtomicU64>,
    eta: Arc<AtomicU64>,
    detail: Arc<Mutex<Option<String>>>,
    join: Option<JoinHandle<()>>,
}

impl Handle {
    fn request_stop(&self, why: Stop) {
        // Keep the strongest reason (remove > cancel > pause).
        self.stop.fetch_max(why as u8, Ordering::SeqCst);
        self.cancel.cancel();
    }
}

#[derive(Debug, Default, Clone, Copy)]
struct AutoRetry {
    attempts: u32,
    /// Unix time of the pending retry.
    at: i64,
    /// Bumped for every scheduled retry so stale timers do nothing.
    generation: u64,
}

enum Outcome {
    Completed(DownloadRecord),
    Stopped(DownloadRecord),
    Failed(DownloadRecord, Error),
}

pub struct Manager {
    store: Store,
    settings: RwLock<Settings>,
    client: RwLock<Client>,
    events: broadcast::Sender<Event>,
    tasks: Mutex<HashMap<String, Handle>>,
    global: Arc<Limiter>,
    ran_any: AtomicBool,
    retries: Mutex<HashMap<String, AutoRetry>>,
    retry_base_ms: AtomicU64,
    shutting_down: AtomicBool,
    /// The queues the user made (the main queue is built from the settings).
    queues: RwLock<Vec<Queue>>,
    /// One shared limiter per queue, created when its first download starts.
    queue_limiters: Mutex<HashMap<String, Arc<Limiter>>>,
    /// The BitTorrent session, started with the first torrent.
    #[cfg(feature = "torrent")]
    torrents: tokio::sync::OnceCell<crate::torrent::Engine>,
    /// Running tool jobs (convert, shrink, ZIP), to cancel them.
    tool_jobs: Mutex<HashMap<String, CancellationToken>>,
    /// One encoder at a time: ffmpeg already uses every core.
    tool_slot: Arc<tokio::sync::Semaphore>,
    /// yt-dlp, ffmpeg and deno for videos from web pages.
    tools: crate::media::Tools,
    /// Pages yt-dlp read recently.
    pages: crate::media::Cache,
    rt: tokio::runtime::Handle,
    me: Weak<Manager>,
}

impl Manager {
    /// Open the manager on the database at `db_path`. Must be called inside a tokio runtime.
    pub async fn open(db_path: &Path) -> Result<Arc<Self>> {
        Self::with_store(Store::open(db_path)?)
    }

    /// Like [`Manager::open`] but every unfinished download is left paused instead of being
    /// resumed automatically (used by the CLI).
    pub async fn open_idle(db_path: &Path) -> Result<Arc<Self>> {
        Self::build(Store::open(db_path)?, false)
    }

    pub fn with_store(store: Store) -> Result<Arc<Self>> {
        Self::build(store, true)
    }

    fn build(store: Store, resume: bool) -> Result<Arc<Self>> {
        let settings = store.load_settings()?.normalized();
        let client = probe::configured_client(settings.proxy.as_deref(), &settings.connection)?;
        let (events, _) = broadcast::channel(1024);
        let global = Arc::new(Limiter::new(settings.speed_limit));
        let rt = tokio::runtime::Handle::current();
        let queues = store.list_queues()?;
        let mgr = Arc::new_cyclic(|me| Manager {
            queues: RwLock::new(queues),
            queue_limiters: Mutex::new(HashMap::new()),
            #[cfg(feature = "torrent")]
            torrents: tokio::sync::OnceCell::new(),
            tool_jobs: Mutex::new(HashMap::new()),
            tool_slot: Arc::new(tokio::sync::Semaphore::new(1)),
            store,
            settings: RwLock::new(settings),
            client: RwLock::new(client),
            events,
            tasks: Mutex::new(HashMap::new()),
            global,
            ran_any: AtomicBool::new(false),
            retries: Mutex::new(HashMap::new()),
            retry_base_ms: AtomicU64::new(DEFAULT_RETRY_BASE.as_millis() as u64),
            shutting_down: AtomicBool::new(false),
            tools: crate::media::Tools::new(crate::paths::data_dir().join("tools")),
            pages: Default::default(),
            rt,
            me: me.clone(),
        });
        mgr.recover(resume)?;
        mgr.schedule();
        Ok(mgr)
    }

    /// Downloads interrupted by a crash or shutdown go back to the queue (or are paused
    /// when `resume` is false).
    fn recover(&self, resume: bool) -> Result<()> {
        for mut r in self.store.list()? {
            // Downloads that failed because the network was down resume after a restart.
            let temporary = r.status == Status::Failed
                && r.error_code
                    .as_deref()
                    .is_some_and(error::is_transient_code);
            if resume && temporary {
                r.status = Status::Queued;
                r.error = None;
                r.error_code = None;
                self.store.update(&r)?;
                continue;
            }
            let interrupted = r.status.is_active() || r.status == Status::Queued;
            if interrupted && (r.status != Status::Queued || !resume) {
                r.status = if resume {
                    Status::Queued
                } else {
                    Status::Paused
                };
                self.store.update(&r)?;
            }
        }
        Ok(())
    }

    pub fn subscribe(&self) -> broadcast::Receiver<Event> {
        self.events.subscribe()
    }

    fn emit(&self, e: Event) {
        let _ = self.events.send(e);
    }

    fn tasks(&self) -> std::sync::MutexGuard<'_, HashMap<String, Handle>> {
        self.tasks.lock().unwrap_or_else(|e| e.into_inner())
    }

    pub fn settings(&self) -> Settings {
        self.settings
            .read()
            .unwrap_or_else(|e| e.into_inner())
            .clone()
    }

    /// Shared HTTP client configured with the user's proxy and connection settings.
    pub fn http_client(&self) -> Client {
        self.client()
    }

    fn client(&self) -> Client {
        self.client
            .read()
            .unwrap_or_else(|e| e.into_inner())
            .clone()
    }

    pub fn set_settings(&self, new: Settings) -> Result<Settings> {
        let new = new.normalized();
        let old = self.settings();
        let client = if old.proxy != new.proxy || old.connection != new.connection {
            Some(probe::configured_client(
                new.proxy.as_deref(),
                &new.connection,
            )?)
        } else {
            None
        };
        self.store.save_settings(&new)?;
        if let Some(client) = client {
            *self.client.write().unwrap_or_else(|e| e.into_inner()) = client;
        }
        self.global.set_rate(new.speed_limit);
        *self.settings.write().unwrap_or_else(|e| e.into_inner()) = new.clone();
        self.schedule();
        Ok(new)
    }

    /// Probe a URL (used by the "New download" dialog).
    pub async fn probe(&self, url: &str, headers: &RequestHeaders) -> Result<ProbeInfo> {
        if url.starts_with("ftp://") {
            return crate::ftp::probe(url).await;
        }
        probe::probe_with_version(
            &self.client(),
            url,
            headers,
            self.settings().connection.http_version,
        )
        .await
    }

    /// Collect the file links of a web page (see [`crate::grabber`]).
    pub async fn grab(
        &self,
        url: &str,
        options: crate::grabber::GrabOptions,
    ) -> Result<crate::grabber::GrabResult> {
        crate::grabber::grab(&self.client(), url, options).await
    }

    fn info(&self, record: DownloadRecord) -> DownloadInfo {
        self.info_with_saved_segments(record, |id| {
            self.store.load_segments(id).unwrap_or_default()
        })
    }

    fn info_with_saved_segments(
        &self,
        record: DownloadRecord,
        saved: impl FnOnce(&str) -> Vec<Segment>,
    ) -> DownloadInfo {
        let tasks = self.tasks();
        match tasks.get(&record.id) {
            Some(h) => {
                let segments = h.shared.snapshot();
                let mut record = record;
                record.downloaded = segment::total_downloaded(&segments);
                let eta = h.eta.load(Ordering::Relaxed);
                DownloadInfo {
                    record,
                    speed: h.speed.load(Ordering::Relaxed),
                    eta: (eta != NO_ETA).then_some(eta),
                    active_connections: h.shared.active_connections.load(Ordering::Relaxed),
                    segments,
                    retry_at: None,
                    detail: h.detail.lock().unwrap_or_else(|e| e.into_inner()).clone(),
                    file_missing: false,
                }
            }
            None => {
                drop(tasks);
                let retry_at = (record.status == Status::Failed)
                    .then(|| self.retries().get(&record.id).map(|r| r.at))
                    .flatten();
                let segments = if record.status.is_finished() {
                    vec![]
                } else {
                    saved(&record.id)
                };
                let file_missing = is_file_missing(&record);
                DownloadInfo {
                    record,
                    speed: 0,
                    eta: None,
                    active_connections: 0,
                    segments,
                    retry_at,
                    detail: None,
                    file_missing,
                }
            }
        }
    }

    pub fn list(&self) -> Result<Vec<DownloadInfo>> {
        let records = self.store.list()?;
        if records.iter().all(|r| r.status.is_finished()) {
            return Ok(records.into_iter().map(|r| self.info(r)).collect());
        }
        let Ok(mut progress) = self.store.load_pending_segments() else {
            return Ok(records.into_iter().map(|r| self.info(r)).collect());
        };
        Ok(records
            .into_iter()
            .map(|record| {
                self.info_with_saved_segments(record, |id| progress.remove(id).unwrap_or_default())
            })
            .collect())
    }

    pub fn get(&self, id: &str) -> Result<DownloadInfo> {
        Ok(self.info(self.record(id)?))
    }

    fn record(&self, id: &str) -> Result<DownloadRecord> {
        self.store
            .get(id)?
            .ok_or_else(|| Error::NotFound(id.to_string()))
    }

    fn save_and_emit(&self, r: &DownloadRecord) -> Result<()> {
        self.store.update(r)?;
        self.emit(Event::Updated {
            download: Box::new(self.info(r.clone())),
        });
        Ok(())
    }

    /// Save a record owned by a running task without clobbering fields the user may have
    /// changed meanwhile, and refresh those fields in `r`.
    fn save_task(&self, r: &mut DownloadRecord, emit: bool) -> Result<()> {
        self.store.update_task(r)?;
        if let Some(fresh) = self.store.get(&r.id)? {
            r.position = fresh.position;
            r.speed_limit = fresh.speed_limit;
        }
        if emit {
            self.emit(Event::Updated {
                download: Box::new(self.info(r.clone())),
            });
        }
        Ok(())
    }

    /// Pick a free destination for `name` in `dir`, honouring the duplicate policy.
    fn resolve_path(&self, dir: &Path, name: &str, policy: DuplicatePolicy, id: &str) -> PathBuf {
        if policy == DuplicatePolicy::Overwrite {
            return dir.join(name);
        }
        let reserved = self.store.reserved_paths(id).unwrap_or_default();
        let taken = |p: &Path| reserved.iter().any(|r| paths_eq(r, p));
        filename::unique_path(dir, name, &taken)
    }

    /// Add a download. It is queued when `new.start`, otherwise added paused.
    pub fn add(&self, new: NewDownload) -> Result<DownloadInfo> {
        self.add_with_date(new, None)
    }

    pub fn download_records(&self) -> Result<Vec<DownloadRecord>> {
        self.store.list()
    }

    /// Restore a history entry without starting it or reusing a path from the backup.
    pub fn add_imported(&self, mut new: NewDownload, created_at: i64) -> Result<DownloadInfo> {
        new.start = false;
        new.on_conflict = Some(DuplicatePolicy::Rename);
        self.add_with_date(new, Some(created_at))
    }

    fn add_with_date(&self, new: NewDownload, created_at: Option<i64>) -> Result<DownloadInfo> {
        let kind = Kind::of(&new.url, new.torrent)?;
        let queue = new
            .queue
            .filter(|q| self.queues().iter().any(|x| &x.id == q))
            .unwrap_or_else(|| MAIN_QUEUE.to_string());
        let s = self.settings();
        let id = uuid::Uuid::new_v4().to_string();
        let filename = new
            .filename
            .as_deref()
            .filter(|n| !n.trim().is_empty())
            .map(filename::sanitize)
            .unwrap_or_default();
        let category = Category::from_name(&filename);
        let mut dir = match new.dir {
            Some(d) if !d.as_os_str().is_empty() => d,
            // A fresh HTTP or FTP download without a name can pick its category after probing.
            _ if s.category_folders
                && filename.is_empty()
                && kind != Kind::Torrent
                && new.media.is_none() =>
            {
                PathBuf::new()
            }
            _ => s.download_directory_for(&filename),
        };
        if new.own_folder && !filename.is_empty() && !dir.as_os_str().is_empty() {
            let folder = Path::new(&filename)
                .file_stem()
                .map(|s| filename::sanitize(&s.to_string_lossy()))
                .filter(|s| !s.is_empty());
            if let Some(folder) = folder {
                dir = dir.join(folder);
            }
        }
        let policy = new.on_conflict.unwrap_or(s.duplicate_policy);
        let save_path = if filename.is_empty() {
            PathBuf::new()
        } else {
            self.resolve_path(&dir, &filename, policy, &id)
        };
        let filename = save_path
            .file_name()
            .map(|n| n.to_string_lossy().into_owned())
            .unwrap_or(filename);
        let source_page = new
            .source_page
            .or_else(|| new.headers.referer.clone())
            .filter(|p| !p.trim().is_empty());
        let ts = now();
        let rec = DownloadRecord {
            id,
            url: new.url,
            final_url: None,
            filename,
            dir,
            save_path,
            total_size: new.size_hint,
            downloaded: 0,
            status: if new.start {
                Status::Queued
            } else {
                Status::Paused
            },
            resumable: false,
            etag: None,
            last_modified: None,
            mime: new.mime,
            headers: new.headers,
            category,
            connections: new
                .connections
                .unwrap_or(s.connections)
                .clamp(1, crate::settings::MAX_CONNECTIONS),
            speed_limit: new.speed_limit.filter(|&l| l > 0),
            checksum: new.checksum.filter(|c| !c.trim().is_empty()),
            error: None,
            error_code: None,
            position: self.store.next_position()?,
            created_at: created_at
                .filter(|date| *date > 0 && *date <= ts)
                .unwrap_or(ts),
            updated_at: ts,
            completed_at: None,
            media: new.media.map(|mut media| {
                media
                    .postprocess
                    .get_or_insert_with(|| s.video.postprocess.clone());
                media
            }),
            queue,
            kind,
            pinned: false,
            source_page,
            torrent_files: new.torrent_files.filter(|f| !f.is_empty()),
        };
        self.store.insert(&rec)?;
        let info = self.info(rec);
        self.emit(Event::Added {
            download: Box::new(info.clone()),
        });
        self.schedule();
        Ok(info)
    }

    fn retries(&self) -> std::sync::MutexGuard<'_, HashMap<String, AutoRetry>> {
        self.retries.lock().unwrap_or_else(|e| e.into_inner())
    }

    /// Forget automatic retry state; the user took over.
    fn clear_retry(&self, id: &str) {
        self.retries().remove(id);
    }

    /// Base delay of automatic retries (doubles per attempt, max 10 minutes).
    #[doc(hidden)]
    pub fn set_retry_base(&self, base: Duration) {
        self.retry_base_ms
            .store(base.as_millis() as u64, Ordering::Relaxed);
    }

    /// Retry `id` later after a temporary failure. Returns false when giving up.
    fn schedule_retry(&self, id: &str) -> bool {
        let base = Duration::from_millis(self.retry_base_ms.load(Ordering::Relaxed));
        let (generation, delay) = {
            let mut retries = self.retries();
            let r = retries.entry(id.to_string()).or_default();
            if r.attempts >= MAX_AUTO_RETRIES {
                return false;
            }
            r.attempts += 1;
            let delay = base
                .saturating_mul(1 << (r.attempts - 1).min(10))
                .min(MAX_RETRY_DELAY);
            r.at = now() + delay.as_secs().max(1) as i64;
            r.generation += 1;
            (r.generation, delay)
        };
        let me = self.me.clone();
        let id = id.to_string();
        self.rt.spawn(async move {
            tokio::time::sleep(delay).await;
            if let Some(m) = me.upgrade() {
                m.fire_retry(&id, generation);
            }
        });
        true
    }

    fn fire_retry(&self, id: &str, generation: u64) {
        let current = self.retries().get(id).map(|r| r.generation);
        if current != Some(generation) {
            return;
        }
        match self.record(id) {
            Ok(r) if r.status == Status::Failed => {
                tracing::info!(id, "retrying after temporary failure");
                if let Err(e) = self.queue(r) {
                    tracing::warn!(id, "automatic retry failed: {e}");
                }
            }
            _ => self.clear_retry(id),
        }
    }

    fn queue(&self, mut r: DownloadRecord) -> Result<()> {
        r.status = Status::Queued;
        r.error = None;
        r.error_code = None;
        self.save_and_emit(&r)?;
        self.schedule();
        Ok(())
    }

    /// Queue a paused, failed or cancelled download (resume).
    pub fn start(&self, id: &str) -> Result<()> {
        self.clear_retry(id);
        let mut r = self.record(id)?;
        match r.status {
            Status::Completed => return Err(Error::InvalidState("already completed".into())),
            Status::Probing | Status::Downloading | Status::Queued => return Ok(()),
            Status::Cancelled => reset_progress(&self.store, &mut r)?,
            Status::Paused | Status::Failed => {}
        }
        r.status = Status::Queued;
        r.error = None;
        r.error_code = None;
        self.save_and_emit(&r)?;
        self.schedule();
        Ok(())
    }

    /// Discard progress and download again from scratch.
    pub fn restart(&self, id: &str) -> Result<()> {
        self.clear_retry(id);
        if self.tasks().contains_key(id) {
            return Err(Error::InvalidState("pause the download first".into()));
        }
        let mut r = self.record(id)?;
        reset_progress(&self.store, &mut r)?;
        r.status = Status::Queued;
        r.error = None;
        r.error_code = None;
        r.completed_at = None;
        self.save_and_emit(&r)?;
        self.schedule();
        Ok(())
    }

    pub fn pause(&self, id: &str) -> Result<()> {
        self.clear_retry(id);
        if let Some(h) = self.tasks().get(id) {
            h.request_stop(Stop::Pause);
            return Ok(());
        }
        let mut r = self.record(id)?;
        if r.status == Status::Queued {
            r.status = Status::Paused;
            self.save_and_emit(&r)?;
        }
        Ok(())
    }

    pub fn pause_all(&self) -> Result<()> {
        let statuses = [
            Status::Queued,
            Status::Probing,
            Status::Downloading,
            Status::Failed,
        ];
        for r in self.store.list_by_status(&statuses)? {
            if matches!(r.status, Status::Queued) || r.status.is_active() {
                self.pause(&r.id)?;
            } else if r.status == Status::Failed {
                // No automatic retries while everything is paused.
                self.clear_retry(&r.id);
            }
        }
        Ok(())
    }

    pub fn resume_all(&self) -> Result<()> {
        for r in self.store.list_by_status(&[Status::Paused])? {
            if r.status == Status::Paused {
                self.start(&r.id)?;
            }
        }
        Ok(())
    }

    pub fn cancel(&self, id: &str) -> Result<()> {
        self.clear_retry(id);
        if let Some(h) = self.tasks().get(id) {
            h.request_stop(Stop::Cancel);
            return Ok(());
        }
        let mut r = self.record(id)?;
        if r.status == Status::Completed {
            return Ok(());
        }
        reset_progress(&self.store, &mut r)?;
        r.status = Status::Cancelled;
        self.save_and_emit(&r)
    }

    /// Remove from the list; `delete_file` also deletes the downloaded file.
    pub fn remove(&self, id: &str, delete_file: bool) -> Result<()> {
        self.clear_retry(id);
        if let Some(h) = self.tasks().get(id) {
            h.request_stop(if delete_file {
                Stop::RemoveWithFile
            } else {
                Stop::Remove
            });
            return Ok(());
        }
        let r = self.record(id)?;
        self.purge(&r, delete_file);
        Ok(())
    }

    /// Remove every non-pinned completed download from the list (files stay on disk).
    /// Returns how many were removed.
    pub fn clear_completed(&self) -> Result<usize> {
        let done: Vec<DownloadRecord> = self
            .store
            .list_by_status(&[Status::Completed])?
            .into_iter()
            .filter(|r| !r.pinned)
            .collect();
        for r in &done {
            self.purge(r, false);
        }
        Ok(done.len())
    }

    /// Pin or unpin a download so "Clear finished" and automatic cleanup leave it in the list.
    pub fn set_pinned(&self, id: &str, pinned: bool) -> Result<DownloadInfo> {
        let _ = self.record(id)?;
        self.store.set_pinned(id, pinned)?;
        let info = self.info(self.record(id)?);
        self.emit(Event::Updated {
            download: Box::new(info.clone()),
        });
        Ok(info)
    }

    /// Move finished downloads' files to `target_dir` and update their persisted paths.
    pub fn move_download_folder(&self, ids: &[String], target_dir: PathBuf) -> Result<u32> {
        std::fs::create_dir_all(&target_dir)?;
        let mut moved = 0u32;
        for id in ids {
            let r = self.record(id)?;
            if r.status != Status::Completed || !r.save_path.exists() {
                continue;
            }
            if r.dir == target_dir {
                continue;
            }
            let dest = filename::unique_path(&target_dir, &r.filename, &|_| false);
            move_entry(&r.save_path, &dest)?;
            self.store.set_location(id, &target_dir, &dest)?;
            let info = self.info(self.record(id)?);
            self.emit(Event::Updated {
                download: Box::new(info),
            });
            moved += 1;
        }
        Ok(moved)
    }

    /// Remove non-pinned completed rows older than `settings.auto_cleanup_days` (files stay).
    pub fn cleanup_old_completed(&self) -> Result<usize> {
        let days = self.settings().auto_cleanup_days;
        if days == 0 {
            return Ok(0);
        }
        let cutoff = now().saturating_sub(i64::from(days) * 86_400);
        let ids = self.store.cleanup_completed_older_than(cutoff)?;
        for id in &ids {
            self.emit(Event::Removed { id: id.clone() });
        }
        Ok(ids.len())
    }

    pub fn stats(&self) -> Result<DownloadStats> {
        self.store.stats(now())
    }

    pub fn clear_stats(&self) -> Result<()> {
        self.store.clear_stats()
    }

    fn purge(&self, r: &DownloadRecord, delete_file: bool) {
        if !r.save_path.as_os_str().is_empty() {
            let _ = std::fs::remove_file(part_path(&r.save_path));
            if r.media.is_some() && r.status != Status::Completed {
                crate::media::cleanup(&r.save_path);
            }
            if delete_file && r.status == Status::Completed {
                // A torrent with several files is a folder.
                if r.kind == Kind::Torrent && r.save_path.is_dir() {
                    let _ = std::fs::remove_dir_all(&r.save_path);
                } else {
                    let _ = std::fs::remove_file(&r.save_path);
                }
            }
        }
        let _ = self.store.delete(&r.id);
        self.emit(Event::Removed { id: r.id.clone() });
    }

    /// Replace an expired link while keeping progress. The new URL must point to a file of
    /// the same size.
    pub async fn refresh_url(&self, id: &str, url: &str) -> Result<DownloadInfo> {
        self.refresh_link(id, url, None).await
    }

    /// Like [`Manager::refresh_url`], also replacing the request headers (fresh cookies and
    /// referer from the browser) when `headers` is given: an expired link usually comes with
    /// an expired session too. A running download (typically still retrying its dead link)
    /// is paused first; progress is kept.
    pub async fn refresh_link(
        &self,
        id: &str,
        url: &str,
        headers: Option<RequestHeaders>,
    ) -> Result<DownloadInfo> {
        if self.tasks().contains_key(id) {
            self.pause(id)?;
            self.wait(id).await?;
        }
        self.clear_retry(id);
        let mut r = self.record(id)?;
        if let Some(h) = headers {
            r.headers = h;
        }
        let info = self.probe(url, &r.headers).await?;
        if r.downloaded > 0 && (r.total_size.is_none() || info.size != r.total_size) {
            return Err(Error::RefreshMismatch {
                old: r.total_size,
                new: info.size,
            });
        }
        r.url = url.to_string();
        r.final_url = Some(info.final_url);
        r.etag = info.etag;
        r.last_modified = info.last_modified;
        r.error = None;
        r.error_code = None;
        if r.status == Status::Failed {
            r.status = Status::Paused;
        }
        self.save_and_emit(&r)?;
        Ok(self.info(r))
    }

    /// The unfinished download that a link with `filename` and `size` most likely continues:
    /// same file name (ignoring a ` (n)` added for duplicates) and, when both are known, the
    /// same size. Running downloads count too: a dead link is usually still being retried
    /// when the user fetches a new one. The one with the most progress wins.
    pub fn find_unfinished(
        &self,
        filename: &str,
        size: Option<u64>,
    ) -> Result<Option<DownloadInfo>> {
        let wanted = base_name_key(&filename::sanitize(filename));
        let best = self
            .store
            .list_by_status(&[
                Status::Paused,
                Status::Failed,
                Status::Queued,
                Status::Probing,
                Status::Downloading,
            ])?
            .into_iter()
            .filter(|r| !r.filename.is_empty() && base_name_key(&r.filename) == wanted)
            .filter(|r| match (r.total_size, size) {
                (Some(a), Some(b)) => a == b,
                _ => true,
            })
            .max_by_key(|r| r.downloaded);
        Ok(best.map(|r| self.info(r)))
    }

    pub fn set_speed_limit(&self, id: &str, limit: Option<u64>) -> Result<()> {
        let limit = limit.filter(|&l| l > 0);
        self.store.set_speed_limit(id, limit)?;
        if let Some(h) = self.tasks().get(id) {
            h.shared.limiter.set_rate(limit);
        }
        let r = self.record(id)?;
        self.emit(Event::Updated {
            download: Box::new(self.info(r)),
        });
        Ok(())
    }

    /// Move a download up (`delta < 0`) or down in the queue.
    pub fn move_item(&self, id: &str, delta: i32) -> Result<()> {
        let list = self.store.list()?;
        let Some(i) = list.iter().position(|r| r.id == id) else {
            return Err(Error::NotFound(id.into()));
        };
        let j = (i as i64 + delta as i64).clamp(0, list.len() as i64 - 1) as usize;
        if i == j {
            return Ok(());
        }
        let mut ids: Vec<&str> = list.iter().map(|r| r.id.as_str()).collect();
        let item = ids.remove(i);
        ids.insert(j, item);
        // Only the items between the old and the new place change position.
        let (lo, hi) = (i.min(j), i.max(j));
        for (pos, id) in ids.iter().enumerate().take(hi + 1).skip(lo) {
            self.store.set_position(id, pos as i64 + 1)?;
            let r = self.record(id)?;
            self.emit(Event::Updated {
                download: Box::new(self.info(r)),
            });
        }
        Ok(())
    }

    /// Wait until download `id` is no longer queued or running.
    pub async fn wait(&self, id: &str) -> Result<DownloadInfo> {
        let mut rx = self.subscribe();
        loop {
            let info = self.get(id)?;
            let running = self.tasks().contains_key(id);
            if !running && info.record.status != Status::Queued {
                return Ok(info);
            }
            match tokio::time::timeout(Duration::from_millis(500), rx.recv()).await {
                Ok(Err(broadcast::error::RecvError::Closed)) => return Ok(info),
                _ => continue,
            }
        }
    }

    /// Stop all tasks, keeping them queued so they resume on the next start.
    pub async fn shutdown(&self) {
        self.shutting_down.store(true, Ordering::SeqCst);
        let joins: Vec<JoinHandle<()>> = {
            let mut tasks = self.tasks();
            tasks
                .values_mut()
                .filter_map(|h| {
                    h.request_stop(Stop::Shutdown);
                    h.join.take()
                })
                .collect()
        };
        for j in joins {
            let _ = tokio::time::timeout(Duration::from_secs(5), j).await;
        }
    }

    /// Every queue, the main one first.
    pub fn queues(&self) -> Vec<Queue> {
        let s = self.settings();
        let mut all = vec![Queue {
            id: MAIN_QUEUE.into(),
            name: String::new(),
            max_active: s.max_active,
            speed_limit: None,
            schedule: s.schedule,
        }];
        all.extend(
            self.queues
                .read()
                .unwrap_or_else(|e| e.into_inner())
                .iter()
                .cloned(),
        );
        all
    }

    /// The limiter shared by the downloads of `queue`; the main queue has none (the global
    /// limit already covers it).
    fn queue_limiter(&self, queues: &[Queue], queue: &str) -> Option<Arc<Limiter>> {
        if queue == MAIN_QUEUE {
            return None;
        }
        let rate = queues.iter().find(|q| q.id == queue)?.speed_limit;
        let mut map = self
            .queue_limiters
            .lock()
            .unwrap_or_else(|e| e.into_inner());
        let limiter = map
            .entry(queue.to_string())
            .or_insert_with(|| Arc::new(Limiter::new(rate)));
        limiter.set_rate(rate);
        Some(limiter.clone())
    }

    fn reload_queues(&self) -> Result<()> {
        let list = self.store.list_queues()?;
        *self.queues.write().unwrap_or_else(|e| e.into_inner()) = list;
        let queues = self.queues();
        // Running downloads feel a changed limit at once.
        for q in &queues {
            self.queue_limiter(&queues, &q.id);
        }
        self.emit(Event::Queues { queues });
        self.schedule();
        Ok(())
    }

    /// Create a queue (empty `id`) or change one. Changing the main queue changes the
    /// matching settings; its name and speed limit are ignored.
    pub fn save_queue(&self, queue: Queue) -> Result<Queue> {
        let mut q = queue.normalized();
        if q.is_main() {
            let mut s = self.settings();
            s.max_active = q.max_active;
            s.schedule = q.schedule;
            self.set_settings(s)?;
            let queues = self.queues();
            self.emit(Event::Queues {
                queues: queues.clone(),
            });
            return Ok(queues.into_iter().next().unwrap_or_default());
        }
        if q.name.is_empty() {
            return Err(Error::InvalidState("a queue needs a name".into()));
        }
        if q.id.is_empty() {
            q.id = uuid::Uuid::new_v4().to_string();
        } else if !self.queues().iter().any(|x| x.id == q.id) {
            return Err(Error::NotFound(q.id));
        }
        self.store.save_queue(&q)?;
        self.reload_queues()?;
        Ok(q)
    }

    /// Delete a queue; its downloads move to the main queue and keep their state.
    pub fn delete_queue(&self, id: &str) -> Result<()> {
        if id == MAIN_QUEUE {
            return Err(Error::InvalidState(
                "the main queue cannot be deleted".into(),
            ));
        }
        let moved: Vec<String> = self
            .store
            .list()?
            .into_iter()
            .filter(|r| r.queue == id)
            .map(|r| r.id)
            .collect();
        self.store.delete_queue(id)?;
        for h in self.tasks().values_mut().filter(|h| h.queue == id) {
            h.queue = MAIN_QUEUE.into();
        }
        self.queue_limiters
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .remove(id);
        for id in &moved {
            self.emit(Event::Updated {
                download: Box::new(self.get(id)?),
            });
        }
        self.reload_queues()
    }

    /// Move downloads to another queue. A running download keeps running and counts
    /// against its new queue from now on.
    pub fn move_to_queue(&self, ids: &[String], queue: &str) -> Result<()> {
        if !self.queues().iter().any(|q| q.id == queue) {
            return Err(Error::NotFound(queue.to_string()));
        }
        for id in ids {
            self.store.set_queue(id, queue)?;
            if let Some(h) = self.tasks().get_mut(id) {
                h.queue = queue.to_string();
            }
            self.emit(Event::Updated {
                download: Box::new(self.get(id)?),
            });
        }
        self.schedule();
        Ok(())
    }

    /// Pause what runs or waits in `queue` and return the ids, for [`Manager::start_queue`].
    pub fn pause_queue(&self, queue: &str) -> Result<Vec<String>> {
        let mut ids = Vec::new();
        for r in
            self.store
                .list_by_status(&[Status::Queued, Status::Probing, Status::Downloading])?
        {
            if r.queue == queue {
                self.pause(&r.id)?;
                ids.push(r.id);
            }
        }
        Ok(ids)
    }

    /// Start the downloads of `queue` that a schedule paused (`paused`) or that were added
    /// for later and never ran. Downloads the user paused by hand stay paused.
    pub fn start_queue(&self, queue: &str, paused: &[String]) -> Result<()> {
        for r in self.store.list_by_status(&[Status::Paused])? {
            if r.queue == queue && (r.downloaded == 0 || paused.contains(&r.id)) {
                self.start(&r.id)?;
            }
        }
        Ok(())
    }

    /// Start queued downloads while there is room.
    pub fn schedule(&self) {
        self.schedule_after(false);
    }

    /// `natural` is true when a download just completed or failed on its own. Only then
    /// may an empty queue count as finished: stopping downloads by hand (pause all,
    /// cancel, remove) must never trigger the after-queue action (sleep/shutdown).
    fn schedule_after(&self, natural: bool) {
        if self.shutting_down.load(Ordering::SeqCst) {
            return;
        }
        let Some(me) = self.me.upgrade() else {
            return;
        };
        let queues = self.queues();
        // A download whose queue is gone runs in the main queue.
        let known = |id: &str| {
            if queues.iter().any(|q| q.id == id) {
                id.to_string()
            } else {
                MAIN_QUEUE.to_string()
            }
        };
        let queued: Vec<DownloadRecord> = match self.store.list_by_status(&[Status::Queued]) {
            Ok(l) => l,
            Err(e) => {
                tracing::error!("listing downloads failed: {e}");
                return;
            }
        };
        let mut tasks = self.tasks();
        let mut running: HashMap<String, usize> = HashMap::new();
        for h in tasks.values() {
            *running.entry(known(&h.queue)).or_default() += 1;
        }
        for rec in queued.iter() {
            if tasks.contains_key(&rec.id) {
                continue;
            }
            let queue = known(&rec.queue);
            let cap = queues
                .iter()
                .find(|q| q.id == queue)
                .map_or(1, |q| q.max_active as usize);
            let busy = running.entry(queue.clone()).or_default();
            if *busy >= cap {
                continue;
            }
            *busy += 1;
            let segments = self.store.load_segments(&rec.id).unwrap_or_default();
            let group = self.queue_limiter(&queues, &queue);
            let shared =
                Arc::new(Shared::new(segments, rec.connections, rec.speed_limit).with_group(group));
            let cancel = CancellationToken::new();
            let stop = Arc::new(AtomicU8::new(0));
            let speed = Arc::new(AtomicU64::new(0));
            let eta = Arc::new(AtomicU64::new(NO_ETA));
            let detail = Arc::new(Mutex::new(None));
            let id = rec.id.clone();
            let key = rec.id.clone();
            let m = me.clone();
            let ctx = TaskCtx {
                shared: shared.clone(),
                cancel: cancel.clone(),
                speed: speed.clone(),
                eta: eta.clone(),
                detail: detail.clone(),
            };
            let rec = rec.clone();
            let join = self.rt.spawn(async move {
                let outcome = m.run_task(rec, ctx).await;
                m.finish(&id, outcome);
            });
            self.ran_any.store(true, Ordering::SeqCst);
            tasks.insert(
                key,
                Handle {
                    queue,
                    cancel,
                    stop,
                    shared,
                    speed,
                    eta,
                    detail,
                    join: Some(join),
                },
            );
        }
        let idle = tasks.is_empty();
        drop(tasks);
        let nothing_queued = queued.is_empty();
        if !natural {
            // Something was stopped by hand: this run of the queue does not count.
            if idle && nothing_queued {
                self.ran_any.store(false, Ordering::SeqCst);
            }
            return;
        }
        if idle && nothing_queued && self.ran_any.swap(false, Ordering::SeqCst) {
            self.emit(Event::QueueFinished);
        }
    }

    fn finish(&self, id: &str, outcome: Outcome) {
        let handle = self.tasks().remove(id);
        let stop = handle
            .map(|h| Stop::from_u8(h.stop.load(Ordering::SeqCst)))
            .unwrap_or(Stop::None);
        let natural =
            stop == Stop::None && matches!(outcome, Outcome::Completed(_) | Outcome::Failed(..));
        let result = match outcome {
            // The user removed the download while it was finishing: honour that.
            Outcome::Completed(r) if matches!(stop, Stop::Remove | Stop::RemoveWithFile) => {
                self.clear_retry(id);
                self.purge(&r, stop == Stop::RemoveWithFile);
                Ok(())
            }
            Outcome::Completed(r) => {
                self.clear_retry(id);
                if self.settings().use_server_time {
                    if let Some(lm) = r.last_modified.as_deref() {
                        apply_server_time(&r.save_path, lm);
                    }
                }
                let _ = self.store.record_stat(
                    r.completed_at.unwrap_or_else(now),
                    r.total_size.unwrap_or(r.downloaded),
                    &r.url,
                    r.category,
                );
                let info = self.info(r);
                self.emit(Event::Completed {
                    download: Box::new(info.clone()),
                });
                self.emit(Event::Updated {
                    download: Box::new(info),
                });
                Ok(())
            }
            Outcome::Stopped(r) | Outcome::Failed(r, _) if stop != Stop::None => {
                self.apply_stop(r, stop)
            }
            Outcome::Stopped(r) => self.apply_stop(r, Stop::Pause),
            Outcome::Failed(mut r, e) => {
                tracing::warn!(id, "download failed: {e}");
                r.status = Status::Failed;
                r.error = Some(e.to_string());
                r.error_code = Some(e.code().to_string());
                if !(e.is_transient() && self.schedule_retry(id)) {
                    self.clear_retry(id);
                }
                let res = self.save_task(&mut r, false);
                let info = self.info(r);
                self.emit(Event::Failed {
                    download: Box::new(info.clone()),
                });
                self.emit(Event::Updated {
                    download: Box::new(info),
                });
                res
            }
        };
        if let Err(e) = result {
            tracing::error!(id, "saving download state failed: {e}");
        }
        self.schedule_after(natural);
    }

    fn apply_stop(&self, mut r: DownloadRecord, stop: Stop) -> Result<()> {
        match stop {
            Stop::Pause | Stop::None => {
                r.status = Status::Paused;
                self.save_task(&mut r, true)
            }
            Stop::Shutdown => {
                r.status = Status::Queued;
                self.save_task(&mut r, false)
            }
            Stop::Cancel => {
                reset_progress(&self.store, &mut r)?;
                r.status = Status::Cancelled;
                self.save_task(&mut r, true)
            }
            Stop::Remove | Stop::RemoveWithFile => {
                self.purge(&r, stop == Stop::RemoveWithFile);
                Ok(())
            }
        }
    }

    async fn run_task(&self, rec: DownloadRecord, ctx: TaskCtx) -> Outcome {
        let id = rec.id.clone();
        let mut rec = rec;
        match self.run_inner(&mut rec, &ctx).await {
            Ok(true) => Outcome::Completed(rec),
            Ok(false) => Outcome::Stopped(rec),
            Err(e) => {
                tracing::debug!(%id, "task ended with error: {e}");
                Outcome::Failed(rec, e)
            }
        }
    }

    /// Returns `Ok(true)` when complete and `Ok(false)` when stopped by the user.
    async fn run_inner(&self, rec: &mut DownloadRecord, ctx: &TaskCtx) -> Result<bool> {
        if rec.media.is_some() {
            return self.run_media(rec, ctx).await;
        }
        if rec.kind == Kind::Ftp {
            return self.run_ftp(rec, ctx).await;
        }
        if rec.kind == Kind::Torrent {
            return self.run_torrent(rec, ctx).await;
        }
        rec.status = Status::Probing;
        rec.error = None;
        rec.error_code = None;
        self.save_task(rec, true)?;

        let client = self.client();
        let http_version = self.settings().connection.http_version;
        let mut segs = ctx.shared.snapshot();
        let part_exists =
            !rec.save_path.as_os_str().is_empty() && part_path(&rec.save_path).exists();
        let mut resuming = part_exists && segment::total_downloaded(&segs) > 0;
        // A fresh download keeps the probe's response open and streams the first
        // segment from it; a resume only needs the validators.
        let (info, mut opened) = tokio::select! {
            _ = ctx.cancel.cancelled() => return Ok(false),
            r = async {
                // A connection reset or a busy server is often gone a moment later: retry
                // quickly before failing (and leaving it to the slower automatic retry).
                let mut attempt = 0;
                loop {
                    let r = if resuming {
                        probe::probe_with_version(&client, &rec.url, &rec.headers, http_version).await.map(|i| (i, None))
                    } else {
                        probe::probe_open_with_version(&client, &rec.url, &rec.headers, http_version).await
                    };
                    match r {
                        Err(e) if e.is_transient() && attempt < PROBE_RETRIES.len() => {
                            tracing::debug!(id = %rec.id, "probe failed, retrying: {e}");
                            tokio::time::sleep(PROBE_RETRIES[attempt]).await;
                            attempt += 1;
                        }
                        r => break r,
                    }
                }
            } => r?,
        };
        if resuming && !(rec.resumable && info.resumable()) {
            tracing::info!(id = %rec.id, "server cannot resume, restarting from zero");
            resuming = false;
        }
        if resuming {
            let changed = info.size != rec.total_size
                || differs(&rec.etag, &info.etag)
                || differs(&rec.last_modified, &info.last_modified);
            if changed {
                return Err(Error::RemoteChanged);
            }
        } else {
            rec.total_size = info.size;
            rec.etag = info.etag.clone();
            rec.last_modified = info.last_modified.clone();
            rec.resumable = info.resumable();
            if rec.mime.is_none() {
                rec.mime = info.mime.clone();
            }
            let s = self.settings();
            if rec.filename.is_empty() {
                rec.filename = info
                    .filename
                    .clone()
                    .unwrap_or_else(|| filename::FALLBACK_NAME.to_string());
                rec.category = Category::from_name(&rec.filename);
            }
            if rec.save_path.as_os_str().is_empty() {
                if rec.dir.as_os_str().is_empty() {
                    rec.dir = s.download_directory_for(&rec.filename);
                }
                rec.save_path =
                    self.resolve_path(&rec.dir, &rec.filename, s.duplicate_policy, &rec.id);
                rec.filename = file_name(&rec.save_path);
            }
            segs = if rec.resumable {
                segment::plan(rec.total_size.unwrap_or(0), rec.connections)
            } else {
                segment::single(rec.total_size)
            };
            if let (Some(need), Some(avail)) = (rec.total_size, writer::available_space(&rec.dir)) {
                if need > avail {
                    return Err(Error::DiskFull {
                        needed: need,
                        available: avail,
                    });
                }
            }
        }
        rec.final_url = Some(info.final_url.clone());

        let part = part_path(&rec.save_path);
        let file = SharedFile::open(&part, rec.total_size, !resuming)?;
        *ctx.shared.segments() = segs.clone();
        self.store.save_progress(&rec.id, &segs)?;
        rec.downloaded = segment::total_downloaded(&segs);
        rec.status = Status::Downloading;
        self.save_task(rec, true)?;

        let ticker_stop = CancellationToken::new();
        let ticker = self.rt.spawn(ticker(
            self.me.clone(),
            rec.id.clone(),
            rec.total_size,
            ctx.clone(),
            file.clone(),
            ticker_stop.clone(),
        ));

        let mut multi = rec.resumable && rec.connections > 1;
        let mut restarts = 0;
        let result: Result<bool> = loop {
            let job = Arc::new(Job {
                http_version,
                client: client.clone(),
                sources: vec![Source {
                    start: 0,
                    url: info.final_url.clone(),
                    // After a redirect to another site the cookies stay behind.
                    headers: rec.headers.for_target(&rec.url, &info.final_url),
                }],
                file: file.clone(),
                shared: ctx.shared.clone(),
                global: self.global.clone(),
                cancel: ctx.cancel.child_token(),
                multi,
                initial: Mutex::new(opened.take()),
            });
            match run_segments(job).await {
                Ok(()) => break Ok(true),
                Err(WorkerError::Cancelled) => break Ok(false),
                Err(WorkerError::RangeUnsupported) if restarts < 3 => {
                    restarts += 1;
                    tracing::info!(id = %rec.id, "range not honoured, single connection");
                    multi = false;
                    rec.resumable = false;
                    *ctx.shared.segments() = segment::single(rec.total_size);
                }
                Err(WorkerError::RangeUnsupported) => break Err(Error::RangeUnsupported),
                Err(WorkerError::Fatal(e)) => break Err(e),
                Err(WorkerError::Yield) => unreachable!("run_segments absorbs yields"),
            }
        };

        ticker_stop.cancel();
        let _ = ticker.await;
        let segs = ctx.shared.snapshot();
        file.sync().await?;
        self.store.save_progress(&rec.id, &segs)?;
        rec.downloaded = segment::total_downloaded(&segs);

        if !result? {
            return Ok(false);
        }
        drop(file);
        self.complete(rec, &part, &ctx.cancel).await
    }

    async fn complete(
        &self,
        rec: &mut DownloadRecord,
        part: &Path,
        cancel: &CancellationToken,
    ) -> Result<bool> {
        if rec.total_size.is_none() {
            rec.total_size = Some(rec.downloaded);
        }
        if rec.total_size != Some(rec.downloaded) {
            return Err(Error::InvalidState(format!(
                "size mismatch: expected {:?}, got {}",
                rec.total_size, rec.downloaded
            )));
        }
        if let Some(spec) = rec.checksum.clone() {
            let p = part.to_path_buf();
            tokio::task::spawn_blocking(move || crate::checksum::verify(&p, &spec))
                .await
                .map_err(|e| Error::InvalidState(e.to_string()))??;
        }
        let settings = self.settings();
        if !crate::scanner::scan(part, &rec.filename, &settings.scanner, cancel).await? {
            return Ok(false);
        }
        let policy = settings.duplicate_policy;
        let mut dest = rec.save_path.clone();
        if dest.exists() && policy != DuplicatePolicy::Overwrite {
            dest = self.resolve_path(&rec.dir, &rec.filename, policy, &rec.id);
        }
        writer::finalize(part);
        std::fs::rename(part, &dest)?;
        rec.save_path = dest;
        rec.filename = file_name(&rec.save_path);
        rec.status = Status::Completed;
        rec.completed_at = Some(now());
        rec.error = None;
        rec.error_code = None;
        // Cookies and auth headers must not stay on disk after completion.
        rec.headers = RequestHeaders::default();
        self.save_task(rec, false)?;
        self.store.clear_segments(&rec.id)?;
        Ok(true)
    }
}

#[derive(Clone)]
struct TaskCtx {
    shared: Arc<Shared>,
    cancel: CancellationToken,
    speed: Arc<AtomicU64>,
    eta: Arc<AtomicU64>,
    detail: Arc<Mutex<Option<String>>>,
}

impl TaskCtx {
    /// What the task does besides downloading (`merge`, `metadata`, ...), for the UI.
    #[allow(dead_code)] // only torrents use it, and they are a feature
    fn set_detail(&self, detail: Option<&str>) {
        let mut d = self.detail.lock().unwrap_or_else(|e| e.into_inner());
        if d.as_deref() != detail {
            *d = detail.map(str::to_string);
        }
    }
}

/// Emits progress 4x per second and checkpoints to disk once per second.
/// The segment map is only re-sent when its shape changed or once a second:
/// the table and the detail numbers do not need it, and only the detail
/// panel's segment bar reads it, so sending it on every tick only grows the
/// IPC payload and the UI work for no visible change.
async fn ticker(
    mgr: Weak<Manager>,
    id: String,
    total: Option<u64>,
    ctx: TaskCtx,
    file: SharedFile,
    stop: CancellationToken,
) {
    let mut interval = tokio::time::interval(TICK);
    interval.set_missed_tick_behavior(tokio::time::MissedTickBehavior::Delay);
    let mut last = ctx.shared.downloaded();
    let mut last_t = Instant::now();
    let mut ema = 0.0f64;
    let mut n = 0u32;
    let mut last_shape: Vec<(u64, u64)> = Vec::new();
    loop {
        tokio::select! {
            _ = stop.cancelled() => return,
            _ = interval.tick() => {}
        }
        let Some(mgr) = mgr.upgrade() else { return };
        let segments = ctx.shared.snapshot();
        let done = segment::total_downloaded(&segments);
        let dt = last_t.elapsed().as_secs_f64().max(1e-3);
        let inst = done.saturating_sub(last) as f64 / dt;
        ema = if ema == 0.0 {
            inst
        } else {
            0.3 * inst + 0.7 * ema
        };
        last = done;
        last_t = Instant::now();
        let speed = ema as u64;
        let eta = match (total, speed) {
            (Some(t), s) if s > 0 => Some(t.saturating_sub(done) / s),
            _ => None,
        };
        ctx.speed.store(speed, Ordering::Relaxed);
        ctx.eta.store(eta.unwrap_or(NO_ETA), Ordering::Relaxed);
        n += 1;
        let shape: Vec<(u64, u64)> = segments.iter().map(|s| (s.start, s.end)).collect();
        let shape_changed = shape != last_shape;
        if shape_changed {
            last_shape = shape;
        }
        // First tick after a shape change, plus the once-a-second tick that
        // already checkpoints, carry the map; the other ticks omit it.
        let include_segments = shape_changed || n.is_multiple_of(CHECKPOINT_EVERY);
        mgr.emit(Event::Progress {
            id: id.clone(),
            downloaded: done,
            total,
            speed,
            eta,
            active_connections: ctx.shared.active_connections.load(Ordering::Relaxed),
            segments: include_segments.then(|| segments.clone()),
        });
        if n.is_multiple_of(CHECKPOINT_EVERY) {
            // Flush data before recording progress so the record never runs ahead of disk.
            if file.sync().await.is_ok() {
                if let Err(e) = mgr.store.save_progress(&id, &segments) {
                    tracing::warn!(%id, "checkpoint failed: {e}");
                }
            }
        }
    }
}

fn differs(a: &Option<String>, b: &Option<String>) -> bool {
    matches!((a, b), (Some(a), Some(b)) if a != b)
}

pub(super) fn file_name(p: &Path) -> String {
    p.file_name()
        .map(|n| n.to_string_lossy().into_owned())
        .unwrap_or_default()
}

/// Lower-case file name without a ` (n)` duplicate counter: `Setup (2).EXE` -> `setup.exe`.
fn base_name_key(name: &str) -> String {
    let (stem, ext) = filename::split_ext(name);
    let stem = match stem.rsplit_once(" (") {
        Some((head, tail))
            if tail.ends_with(')')
                && tail.len() > 1
                && tail[..tail.len() - 1].bytes().all(|b| b.is_ascii_digit()) =>
        {
            head
        }
        _ => stem,
    };
    format!("{stem}{ext}").to_lowercase()
}

fn paths_eq(a: &Path, b: &Path) -> bool {
    if cfg!(windows) {
        a.to_string_lossy().to_lowercase() == b.to_string_lossy().to_lowercase()
    } else {
        a == b
    }
}

fn reset_progress(store: &Store, r: &mut DownloadRecord) -> Result<()> {
    if !r.save_path.as_os_str().is_empty() {
        let _ = std::fs::remove_file(part_path(&r.save_path));
    }
    if let Some(m) = &mut r.media {
        crate::media::cleanup(&r.save_path);
        // Start over with Oxyd's engine and fresh links.
        m.streams.clear();
        m.ytdlp = false;
    }
    store.clear_segments(&r.id)?;
    r.downloaded = 0;
    r.etag = None;
    r.last_modified = None;
    Ok(())
}

/// True when a completed download's file was moved or deleted while its parent folder
/// still exists (so an unplugged external drive is not falsely marked missing).
fn is_file_missing(r: &DownloadRecord) -> bool {
    r.status == Status::Completed
        && !r.save_path.as_os_str().is_empty()
        && r.save_path.parent().is_some_and(Path::exists)
        && !r.save_path.exists()
}

fn move_entry(src: &Path, dst: &Path) -> std::io::Result<()> {
    match std::fs::rename(src, dst) {
        Ok(()) => Ok(()),
        Err(_) => {
            if src.is_dir() {
                copy_dir_all(src, dst)?;
                std::fs::remove_dir_all(src)?;
            } else {
                std::fs::copy(src, dst)?;
                std::fs::remove_file(src)?;
            }
            Ok(())
        }
    }
}

fn copy_dir_all(src: &Path, dst: &Path) -> std::io::Result<()> {
    std::fs::create_dir_all(dst)?;
    for entry in std::fs::read_dir(src)? {
        let entry = entry?;
        let to = dst.join(entry.file_name());
        if entry.file_type()?.is_dir() {
            copy_dir_all(&entry.path(), &to)?;
        } else {
            std::fs::copy(entry.path(), &to)?;
        }
    }
    Ok(())
}

/// Parse an HTTP `Last-Modified` header (`IMF-fixdate`, e.g. `Sun, 06 Nov 1994 08:49:37 GMT`)
/// into a `SystemTime`.
fn parse_http_date(header: &str) -> Option<std::time::SystemTime> {
    let parts: Vec<&str> = header.split_whitespace().collect();
    // IMF-fixdate: ["Sun,", "06", "Nov", "1994", "08:49:37", "GMT"]
    let (day_str, mon_str, year_str, time_str) = match parts.as_slice() {
        [_, d, m, y, t, "GMT"] => (*d, *m, *y, *t),
        _ => return None,
    };
    let day: i64 = day_str.parse().ok()?;
    let year: i64 = year_str.parse().ok()?;
    let month: i64 = match mon_str {
        "Jan" => 1,
        "Feb" => 2,
        "Mar" => 3,
        "Apr" => 4,
        "May" => 5,
        "Jun" => 6,
        "Jul" => 7,
        "Aug" => 8,
        "Sep" => 9,
        "Oct" => 10,
        "Nov" => 11,
        "Dec" => 12,
        _ => return None,
    };
    let mut hms = time_str.split(':');
    let hour: i64 = hms.next()?.parse().ok()?;
    let min: i64 = hms.next()?.parse().ok()?;
    let sec: i64 = hms.next()?.parse().ok()?;
    if !(1..=31).contains(&day)
        || !(1970..=9999).contains(&year)
        || !(0..24).contains(&hour)
        || !(0..60).contains(&min)
        || !(0..=60).contains(&sec)
    {
        return None;
    }
    // Howard Hinnant's civil-from-days inverse (UTC days since 1970-01-01).
    let y = if month <= 2 { year - 1 } else { year };
    let era = y.div_euclid(400);
    let yoe = y - era * 400;
    let m = month + if month > 2 { -3 } else { 9 };
    let doy = (153 * m + 2) / 5 + day - 1;
    let doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
    let days = era * 146_097 + doe - 719_468;
    let secs = days * 86_400 + hour * 3600 + min * 60 + sec;
    if secs < 0 {
        return None;
    }
    Some(std::time::UNIX_EPOCH + Duration::from_secs(secs as u64))
}

fn apply_server_time(path: &Path, last_modified: &str) {
    let Some(mtime) = parse_http_date(last_modified) else {
        return;
    };
    if let Ok(file) = std::fs::OpenOptions::new().write(true).open(path) {
        let _ = file.set_modified(mtime);
    }
}

#[allow(dead_code)]
fn _assert_send_sync() {
    fn is<T: Send + Sync>() {}
    is::<Manager>();
    is::<Segment>();
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn base_name_key_ignores_duplicate_counter() {
        assert_eq!(super::base_name_key("Setup (2).EXE"), "setup.exe");
        assert_eq!(super::base_name_key("a.tar (1).gz"), "a.tar.gz");
        assert_eq!(super::base_name_key("data (1).tar.gz"), "data.tar.gz");
        assert_eq!(
            super::base_name_key("notes (draft).txt"),
            "notes (draft).txt"
        );
        assert_eq!(super::base_name_key("x ().zip"), "x ().zip");
    }

    #[test]
    fn parses_imf_fixdate_timestamps() {
        let t = parse_http_date("Sun, 06 Nov 1994 08:49:37 GMT").unwrap();
        let secs = t.duration_since(std::time::UNIX_EPOCH).unwrap().as_secs();
        assert_eq!(secs, 784_111_777);
        assert!(parse_http_date("not a date").is_none());
    }
}
