//! Settings backups chosen through native file dialogs.

use std::io::{Read, Write};

use oxyd_core::Settings;
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, State};
use tauri_plugin_dialog::DialogExt as _;

use crate::commands::{apply_settings, CmdError, Res, SETTINGS_WRITES};
use crate::state::AppState;

const FORMAT: &str = "oxyd-settings-v1";
const MAX_BYTES: usize = 1024 * 1024;

#[derive(Serialize, Deserialize)]
struct Backup {
    format: String,
    settings: Settings,
}

#[tauri::command]
pub async fn export_settings(app: AppHandle, state: State<'_, AppState>) -> Res<bool> {
    let dialog = app
        .dialog()
        .file()
        .add_filter("JSON", &["json"])
        .set_file_name("oxyd-settings.json");
    let backup = Backup {
        format: FORMAT.into(),
        settings: state.mgr.settings(),
    };

    tauri::async_runtime::spawn_blocking(move || {
        let Some(path) = dialog.blocking_save_file() else {
            return Ok(false);
        };
        let path = path.into_path().map_err(backup_error)?;
        let parent = path
            .parent()
            .ok_or_else(|| backup_error("Missing destination folder"))?;
        let mut file = tempfile::NamedTempFile::new_in(parent).map_err(backup_error)?;
        serde_json::to_writer_pretty(&mut file, &backup).map_err(backup_error)?;
        file.write_all(b"\n").map_err(backup_error)?;
        file.as_file().sync_all().map_err(backup_error)?;
        file.persist(path).map_err(backup_error)?;
        Ok(true)
    })
    .await
    .map_err(backup_error)?
}

#[tauri::command]
pub async fn import_settings(app: AppHandle, state: State<'_, AppState>) -> Res<Option<Settings>> {
    let dialog = app.dialog().file().add_filter("JSON", &["json"]);
    let settings = tauri::async_runtime::spawn_blocking(move || -> Res<Option<Settings>> {
        let Some(path) = dialog.blocking_pick_file() else {
            return Ok(None);
        };
        let path = path.into_path().map_err(backup_error)?;
        let mut input = Vec::new();
        std::fs::File::open(path)
            .map_err(backup_error)?
            .take((MAX_BYTES + 1) as u64)
            .read_to_end(&mut input)
            .map_err(backup_error)?;
        if input.len() > MAX_BYTES {
            return Err(backup_error("The settings backup exceeds 1 MB"));
        }
        let backup: Backup = serde_json::from_slice(&input).map_err(backup_error)?;
        if backup.format != FORMAT {
            return Err(backup_error("Unsupported settings backup format"));
        }
        Ok(Some(backup.settings))
    })
    .await
    .map_err(backup_error)??;

    let Some(mut settings) = settings else {
        return Ok(None);
    };
    let _guard = SETTINGS_WRITES.lock().await;
    let old = state.mgr.settings();
    sanitize_imported_settings(&mut settings, &old);
    apply_settings(&app, &state.mgr, &old, settings).map(Some)
}

/// Never let an imported settings file redirect Oxyd to arbitrary executables.
fn sanitize_imported_settings(imported: &mut Settings, current: &Settings) {
    imported.video.ytdlp_path = current.video.ytdlp_path.clone();
    imported.video.ffmpeg_path = current.video.ffmpeg_path.clone();
}

fn backup_error(error: impl ToString) -> CmdError {
    CmdError::other("settings_backup", error)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn imported_settings_cannot_override_tool_executables() {
        let mut current = Settings::default();
        current.video.ytdlp_path = "/usr/bin/yt-dlp".into();
        current.video.ffmpeg_path = String::new();

        let mut imported = Settings {
            connections: 16,
            ..Default::default()
        };
        imported.video.ytdlp_path = r"C:\Temp\evil.exe".into();
        imported.video.ffmpeg_path = r"C:\Temp\evil-ffmpeg.exe".into();

        sanitize_imported_settings(&mut imported, &current);
        assert_eq!(imported.connections, 16);
        assert_eq!(imported.video.ytdlp_path, "/usr/bin/yt-dlp");
        assert_eq!(imported.video.ffmpeg_path, "");
    }
}
