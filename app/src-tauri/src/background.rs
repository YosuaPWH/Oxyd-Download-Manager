//! Background loops: event forwarding and notifications, the scheduler and the clipboard
//! monitor.

use std::collections::HashMap;
use std::time::Duration;

use chrono::{Datelike, Local, Timelike};
use oxyd_core::{AfterQueue, Event};
use tauri::{AppHandle, Emitter, Manager as _};
use tauri_plugin_clipboard_manager::ClipboardExt as _;
use tauri_plugin_notification::NotificationExt as _;
use tokio::sync::broadcast::error::RecvError;

use crate::i18n::tr;
use crate::state::AppState;

/// Forward engine events to the frontend and react to completions.
pub fn forward_events(app: &AppHandle) {
    let app = app.clone();
    let mut rx = app.state::<AppState>().mgr.subscribe();
    tauri::async_runtime::spawn(async move {
        loop {
            let ev = match rx.recv().await {
                Ok(ev) => ev,
                Err(RecvError::Lagged(n)) => {
                    tracing::debug!("ui lagged {n} events");
                    let _ = app.emit("oxyd://resync", ());
                    continue;
                }
                Err(RecvError::Closed) => return,
            };
            // Without a window nobody listens: skip serializing every progress tick.
            // The UI loads the full list when the window opens.
            if !app.webview_windows().is_empty() {
                let _ = app.emit("oxyd://event", &ev);
            }
            // Settings used to be cloned (including paths and strings) for
            // every event, including 4-per-second progress ticks, even though
            // only completion, failure and queue-finished need them. Read
            // them only for those events.
            match &ev {
                // A download that starts right away gets its progress window.
                Event::Added { download }
                    if download.record.status == oxyd_core::Status::Queued =>
                {
                    let s = app.state::<AppState>().mgr.settings();
                    if s.progress_window
                        && (!s.progress_window_background_only
                            || app.get_webview_window("main").is_none())
                    {
                        crate::want_progress(&app, &download.record.id);
                    }
                }
                Event::Completed { download } => {
                    let settings = app.state::<AppState>().mgr.settings();
                    if settings.notifications {
                        notify(
                            &app,
                            tr(settings.language.as_str(), "notify.completed"),
                            &download.record.filename,
                        );
                    }
                }
                Event::Failed { download } => {
                    let settings = app.state::<AppState>().mgr.settings();
                    if settings.notifications {
                        notify(
                            &app,
                            tr(settings.language.as_str(), "notify.failed"),
                            &format!(
                                "{}\n{}",
                                download.record.filename,
                                download.record.error.clone().unwrap_or_default()
                            ),
                        );
                    }
                }
                Event::QueueFinished => {
                    let settings = app.state::<AppState>().mgr.settings();
                    after_queue(&app, settings.after_queue, settings.language.as_str());
                }
                _ => {}
            }
        }
    });
}

fn notify(app: &AppHandle, title: &str, body: &str) {
    if let Err(e) = app.notification().builder().title(title).body(body).show() {
        tracing::warn!("notification failed: {e}");
    }
}

#[cfg(windows)]
const SLEEP: &[&str] = &["rundll32.exe", "powrprof.dll,SetSuspendState", "0,1,0"];
// A one minute delay leaves time to abort with `shutdown /a` (Windows) or `shutdown -c`.
#[cfg(windows)]
const SHUTDOWN: &[&str] = &["shutdown", "/s", "/t", "60"];
#[cfg(not(windows))]
const SLEEP: &[&str] = &["systemctl", "suspend"];
#[cfg(not(windows))]
const SHUTDOWN: &[&str] = &["shutdown", "-h", "+1"];

fn after_queue(app: &AppHandle, action: AfterQueue, lang: &str) {
    let (msg, cmd): (&str, &[&str]) = match action {
        AfterQueue::Nothing => return,
        AfterQueue::Sleep => (tr(lang, "notify.sleep"), SLEEP),
        AfterQueue::Shutdown => (tr(lang, "notify.shutdown"), SHUTDOWN),
    };
    notify(app, "Oxyd", msg);
    tracing::info!(?action, "queue finished, running after-queue action");
    if let Err(e) = std::process::Command::new(cmd[0]).args(&cmd[1..]).spawn() {
        tracing::error!("after-queue action failed: {e}");
    }
}

/// Start and stop every queue at its configured times.
pub fn scheduler(app: &AppHandle) {
    let app = app.clone();
    tauri::async_runtime::spawn(async move {
        // Per queue and action: the minute it last fired, so it fires once.
        let mut last_fired: HashMap<(String, &'static str), (i32, u32)> = HashMap::new();
        // Downloads a schedule paused; only these (and never-started ones) resume.
        let mut paused_by_schedule: HashMap<String, Vec<String>> = HashMap::new();
        let mut tick = tokio::time::interval(Duration::from_secs(15));
        loop {
            tick.tick().await;
            let state = app.state::<AppState>();
            let now = Local::now();
            let hm = format!("{:02}:{:02}", now.hour(), now.minute());
            let minute = (
                now.year(),
                now.ordinal() * 1440 + now.hour() * 60 + now.minute(),
            );
            for queue in state.mgr.queues() {
                let s = &queue.schedule;
                if !s.enabled {
                    continue;
                }
                // Only the start looks at the day: a stop after midnight must still end
                // what the day before started.
                let start_today = s.runs_on(now.weekday().num_days_from_monday());
                for (when, what) in [(&s.start, "start"), (&s.stop, "stop")] {
                    let key = (queue.id.clone(), what);
                    if when.as_deref() != Some(hm.as_str())
                        || (what == "start" && !start_today)
                        || last_fired.get(&key) == Some(&minute)
                    {
                        continue;
                    }
                    last_fired.insert(key, minute);
                    tracing::info!(queue = %queue.id, what, "schedule fired");
                    let r = if what == "start" {
                        let paused = paused_by_schedule.remove(&queue.id).unwrap_or_default();
                        state.mgr.start_queue(&queue.id, &paused)
                    } else {
                        state.mgr.pause_queue(&queue.id).map(|ids| {
                            paused_by_schedule
                                .entry(queue.id.clone())
                                .or_default()
                                .extend(ids)
                        })
                    };
                    if let Err(e) = r {
                        tracing::warn!("schedule action failed: {e}");
                    }
                }
            }
        }
    });
}

/// Open the progress windows that were asked for (see `AppState::progress_wanted`).
///
/// Opening is retried every two seconds: a window that could not be created (the app was
/// still starting, the main thread was busy) is not lost. A window the user closed is not
/// reopened, because its entry left the list the moment the window existed.
pub fn progress_windows(app: &AppHandle) {
    const MAX_ATTEMPTS: u8 = 15;
    let app = app.clone();
    tauri::async_runtime::spawn(async move {
        let mut tick = tokio::time::interval(Duration::from_secs(2));
        tick.set_missed_tick_behavior(tokio::time::MissedTickBehavior::Delay);
        loop {
            let state = app.state::<AppState>();
            let empty = state
                .progress_wanted
                .lock()
                .unwrap_or_else(|e| e.into_inner())
                .is_empty();
            if empty {
                // Nothing to open: sleep until a download asks for its window.
                state.progress_wake.notified().await;
                continue;
            }
            let wanted: Vec<(String, u8)> = state
                .progress_wanted
                .lock()
                .unwrap_or_else(|e| e.into_inner())
                .clone();
            let mut open = app
                .webview_windows()
                .keys()
                .filter(|l| l.starts_with("progress-"))
                .count();
            let mut done: Vec<String> = Vec::new();
            for (id, attempts) in &wanted {
                let exists = app.get_webview_window(&crate::progress_label(id)).is_some();
                let info = state.mgr.get(id).ok();
                let alive = info.as_ref().is_some_and(|d| {
                    d.record.status == oxyd_core::Status::Queued || d.record.status.is_active()
                });
                if exists || !alive || *attempts >= MAX_ATTEMPTS {
                    done.push(id.clone());
                    continue;
                }
                if open >= crate::MAX_PROGRESS_WINDOWS {
                    // Shown in the list only; asking by hand still opens its window.
                    done.push(id.clone());
                    continue;
                }
                open += 1;
                let (handle, id, title) = (
                    app.clone(),
                    id.clone(),
                    info.map(|d| d.record.filename).unwrap_or_default(),
                );
                let _ = app.run_on_main_thread(move || {
                    if let Err(e) = crate::open_progress(&handle, &id, &title) {
                        tracing::warn!("cannot open the progress window, will retry: {e}");
                    }
                });
            }
            {
                let mut list = state
                    .progress_wanted
                    .lock()
                    .unwrap_or_else(|e| e.into_inner());
                list.retain(|(id, _)| !done.contains(id));
                for (_, attempts) in list.iter_mut() {
                    *attempts += 1;
                }
            }
            tick.tick().await;
        }
    });
}

/// Offer downloads for file links copied to the clipboard.
pub fn clipboard_monitor(app: &AppHandle) {
    let app = app.clone();
    tauri::async_runtime::spawn(async move {
        let mut last: Option<String> = None;
        let mut tick = tokio::time::interval(Duration::from_secs(1));
        loop {
            tick.tick().await;
            if !app.state::<AppState>().mgr.settings().clipboard_monitor {
                last = None;
                continue;
            }
            let Ok(text) = app.clipboard().read_text() else {
                continue;
            };
            let text = text.trim().to_string();
            let first = last.is_none();
            if last.as_deref() == Some(text.as_str()) {
                continue;
            }
            last = Some(text.clone());
            // Ignore whatever was on the clipboard when monitoring started.
            if !first && looks_like_file_url(&text) {
                let _ = app.emit("oxyd://clipboard", text);
            }
        }
    });
}

/// Periodically remove old non-pinned completed rows when `auto_cleanup_days > 0`.
/// First run waits a minute after startup, then once a day (0% CPU while idle).
pub fn auto_cleanup(app: &AppHandle) {
    let app = app.clone();
    tauri::async_runtime::spawn(async move {
        tokio::time::sleep(Duration::from_secs(60)).await;
        loop {
            if let Ok(removed) = app.state::<AppState>().mgr.cleanup_old_completed() {
                if removed > 0 {
                    tracing::info!(
                        removed,
                        "automatic history cleanup removed old completed rows"
                    );
                }
            }
            tokio::time::sleep(Duration::from_secs(24 * 60 * 60)).await;
        }
    });
}

fn looks_like_file_url(text: &str) -> bool {
    let lower = text.to_ascii_lowercase();
    if text.contains(char::is_whitespace)
        || !(lower.starts_with("http://") || lower.starts_with("https://"))
    {
        return false;
    }
    oxyd_core::filename::from_url(text)
        .map(|n| oxyd_core::Category::from_name(&n) != oxyd_core::Category::Other)
        .unwrap_or(false)
}

#[cfg(test)]
mod tests {
    #[test]
    fn detects_file_urls() {
        assert!(super::looks_like_file_url("https://x.org/a/setup.exe"));
        assert!(super::looks_like_file_url("http://x.org/v.mp4?sig=1"));
        assert!(!super::looks_like_file_url("https://x.org/page.html"));
        assert!(!super::looks_like_file_url("see https://x.org/a.zip"));
        assert!(!super::looks_like_file_url("ftp://x.org/a.zip"));
    }
}
