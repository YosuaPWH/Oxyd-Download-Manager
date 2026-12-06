//! Shared data types: download records, request headers and progress snapshots.

use std::path::PathBuf;

use serde::{Deserialize, Serialize};

use crate::filename::Category;
use crate::segment::Segment;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Status {
    Queued,
    Probing,
    Downloading,
    Paused,
    Completed,
    Failed,
    Cancelled,
}

impl Status {
    pub fn as_str(self) -> &'static str {
        match self {
            Status::Queued => "queued",
            Status::Probing => "probing",
            Status::Downloading => "downloading",
            Status::Paused => "paused",
            Status::Completed => "completed",
            Status::Failed => "failed",
            Status::Cancelled => "cancelled",
        }
    }

    pub fn parse(s: &str) -> Self {
        match s {
            "queued" => Status::Queued,
            "probing" => Status::Probing,
            "downloading" => Status::Downloading,
            "paused" => Status::Paused,
            "completed" => Status::Completed,
            "cancelled" => Status::Cancelled,
            _ => Status::Failed,
        }
    }

    /// Whether a running task exists for this status.
    pub fn is_active(self) -> bool {
        matches!(self, Status::Probing | Status::Downloading)
    }

    pub fn is_finished(self) -> bool {
        matches!(self, Status::Completed | Status::Cancelled)
    }
}

/// How a download is fetched.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "lowercase")]
pub enum Kind {
    /// HTTP(S), segmented when the server allows it.
    #[default]
    Http,
    /// Plain FTP over one connection, resumed with `REST`.
    Ftp,
    /// A magnet link or `.torrent` file; `url` is the link or the file's path.
    Torrent,
}

impl Kind {
    pub fn as_str(self) -> &'static str {
        match self {
            Kind::Http => "http",
            Kind::Ftp => "ftp",
            Kind::Torrent => "torrent",
        }
    }

    /// The kind of a new download from its address. `torrent` marks a `.torrent` file.
    pub fn of(url: &str, torrent: bool) -> crate::Result<Self> {
        if torrent || url.starts_with("magnet:") {
            return Ok(Kind::Torrent);
        }
        match crate::probe::check_url(url)?.scheme() {
            "ftp" => Ok(Kind::Ftp),
            _ => Ok(Kind::Http),
        }
    }

    pub fn parse(s: &str) -> Self {
        match s {
            "ftp" => Kind::Ftp,
            "torrent" => Kind::Torrent,
            _ => Kind::Http,
        }
    }
}

/// Extra request headers forwarded from the browser.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct RequestHeaders {
    pub cookie: Option<String>,
    pub referer: Option<String>,
    pub user_agent: Option<String>,
    pub authorization: Option<String>,
    pub extra: Vec<(String, String)>,
}

impl RequestHeaders {
    pub fn is_empty(&self) -> bool {
        *self == RequestHeaders::default()
    }

    /// The headers to send to `target`, reached by redirects from `original`. Cookies and
    /// credentials belong to the site they were given for: on another origin (scheme, host
    /// or port) they are left out, as a browser would.
    pub fn for_target(&self, original: &str, target: &str) -> RequestHeaders {
        let origin = |u: &str| {
            reqwest::Url::parse(u).ok().map(|u| {
                (
                    u.scheme().to_string(),
                    u.host_str().map(str::to_ascii_lowercase),
                    u.port_or_known_default(),
                )
            })
        };
        if origin(original).is_some() && origin(original) == origin(target) {
            return self.clone();
        }
        let secret = |name: &str| {
            ["cookie", "authorization", "proxy-authorization"]
                .contains(&name.to_ascii_lowercase().as_str())
        };
        RequestHeaders {
            cookie: None,
            authorization: None,
            referer: self.referer.clone(),
            user_agent: self.user_agent.clone(),
            extra: self
                .extra
                .iter()
                .filter(|(k, _)| !secret(k))
                .cloned()
                .collect(),
        }
    }

    pub(crate) fn apply(&self, mut rb: reqwest::RequestBuilder) -> reqwest::RequestBuilder {
        use reqwest::header;
        if let Some(v) = &self.cookie {
            rb = rb.header(header::COOKIE, v);
        }
        if let Some(v) = &self.referer {
            rb = rb.header(header::REFERER, v);
        }
        if let Some(v) = &self.user_agent {
            rb = rb.header(header::USER_AGENT, v);
        }
        if let Some(v) = &self.authorization {
            rb = rb.header(header::AUTHORIZATION, v);
        }
        for (k, v) in &self.extra {
            rb = rb.header(k.as_str(), v.as_str());
        }
        rb
    }
}

/// A persisted download.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DownloadRecord {
    pub id: String,
    pub url: String,
    pub final_url: Option<String>,
    pub filename: String,
    /// Destination directory.
    pub dir: PathBuf,
    /// Full destination path; empty until the name is known.
    pub save_path: PathBuf,
    pub total_size: Option<u64>,
    pub downloaded: u64,
    pub status: Status,
    pub resumable: bool,
    pub etag: Option<String>,
    pub last_modified: Option<String>,
    pub mime: Option<String>,
    #[serde(skip)]
    pub headers: RequestHeaders,
    pub category: Category,
    pub connections: u32,
    pub speed_limit: Option<u64>,
    /// Optional `algo:hex` checksum verified after completion.
    pub checksum: Option<String>,
    pub error: Option<String>,
    /// Code of `error` (see `Error::code`), e.g. `network` or `link_expired`.
    pub error_code: Option<String>,
    pub position: i64,
    pub created_at: i64,
    pub updated_at: i64,
    pub completed_at: Option<i64>,
    /// Set for a video taken from a web page (YouTube, Instagram, ...): `url` is then the
    /// page, and the streams are found again with yt-dlp each time the download starts.
    pub media: Option<MediaSpec>,
    /// Queue the download waits in (see [`crate::queue`]).
    pub queue: String,
    pub kind: Kind,
    /// Keep in list: skipped by "Clear finished" and automatic cleanup.
    #[serde(default)]
    pub pinned: bool,
    /// Page URL the download originated from (e.g. browser referrer or video page).
    #[serde(default)]
    pub source_page: Option<String>,
    /// Selected file indices for a torrent download; `None` downloads every file.
    #[serde(default)]
    pub torrent_files: Option<Vec<usize>>,
}

/// A video or its audio fetched from a web page.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct MediaSpec {
    /// yt-dlp format ids joined by `+` (`137+140`), or `best`.
    pub format: String,
    /// Height of the chosen video, to find the same quality again when a site changes its
    /// format ids between visits.
    pub height: Option<u32>,
    /// Output container (`mp4`, `webm`, `mkv`, `m4a`, `mp3`, ...).
    pub container: String,
    /// Keep only the audio, converted to MP3.
    pub mp3: bool,
    /// Sizes of the streams being downloaded, in the order they lie in the part file (Oxyd's
    /// own engine). Empty while nothing is on disk or yt-dlp downloads them itself.
    pub streams: Vec<u64>,
    /// yt-dlp downloads this one itself (HLS/DASH fragments, or the engine failed).
    pub ytdlp: bool,
    pub postprocess: Option<crate::settings::VideoPostprocess>,
}

/// Live state of a download shown by the UI.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DownloadInfo {
    #[serde(flatten)]
    pub record: DownloadRecord,
    /// Bytes per second (moving average).
    pub speed: u64,
    /// Seconds left, if known.
    pub eta: Option<u64>,
    pub active_connections: u32,
    pub segments: Vec<Segment>,
    /// Unix time of the next automatic retry after a temporary failure.
    pub retry_at: Option<i64>,
    /// What a running download does besides downloading ("Merging with ffmpeg").
    pub detail: Option<String>,
    /// True when a completed download's file was moved or deleted while its parent folder exists.
    #[serde(default)]
    pub file_missing: bool,
}

/// Request to add a new download.
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct NewDownload {
    pub url: String,
    pub filename: Option<String>,
    pub dir: Option<PathBuf>,
    pub headers: RequestHeaders,
    pub connections: Option<u32>,
    pub speed_limit: Option<u64>,
    pub checksum: Option<String>,
    pub mime: Option<String>,
    pub size_hint: Option<u64>,
    /// Queue immediately; otherwise the download is added paused ("Later").
    pub start: bool,
    /// Overrides the duplicate policy for this download.
    pub on_conflict: Option<crate::settings::DuplicatePolicy>,
    /// A video from the web page at `url` (see [`DownloadRecord::media`]).
    pub media: Option<MediaSpec>,
    /// Queue to add it to; the main queue when missing or unknown.
    pub queue: Option<String>,
    /// `url` is a `.torrent` file (a path or an http link) whose content is wanted.
    pub torrent: bool,
    /// Page URL the download originated from.
    pub source_page: Option<String>,
    /// Selected file indices for a torrent download; `None` downloads every file.
    pub torrent_files: Option<Vec<usize>>,
    /// Save the file inside a subfolder named after its stem (`dir/Name/Name.ext`).
    pub own_folder: bool,
}

#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DayStat {
    /// UTC date string `YYYY-MM-DD`.
    pub day: String,
    pub bytes: u64,
    pub count: u64,
}

#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HostStat {
    pub host: String,
    pub bytes: u64,
    pub count: u64,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CategoryStat {
    pub category: Category,
    pub bytes: u64,
    pub count: u64,
}

#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DownloadStats {
    pub today_bytes: u64,
    pub today_count: u64,
    pub week_bytes: u64,
    pub week_count: u64,
    pub month_bytes: u64,
    pub month_count: u64,
    pub total_bytes: u64,
    pub total_count: u64,
    pub daily: Vec<DayStat>,
    pub top_hosts: Vec<HostStat>,
    pub categories: Vec<CategoryStat>,
}

pub(crate) fn now() -> i64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs() as i64)
        .unwrap_or(0)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn credentials_stay_on_their_origin() {
        let h = RequestHeaders {
            cookie: Some("session=1".into()),
            authorization: Some("Bearer x".into()),
            referer: Some("https://site.example/page".into()),
            user_agent: Some("UA".into()),
            extra: vec![
                ("Cookie".into(), "a=b".into()),
                ("X-Test".into(), "1".into()),
            ],
        };
        let from = "https://site.example/get?id=1";
        assert_eq!(
            h.for_target(from, "https://SITE.example:443/files/a.zip"),
            h
        );
        for other in [
            "https://cdn.example/a.zip",
            "http://site.example/a.zip",
            "https://site.example:8443/a.zip",
            "not a url",
        ] {
            let sent = h.for_target(from, other);
            assert_eq!(sent.cookie, None, "{other}");
            assert_eq!(sent.authorization, None, "{other}");
            assert_eq!(sent.extra, vec![("X-Test".to_string(), "1".to_string())]);
            assert_eq!(sent.referer, h.referer);
        }
    }
}
