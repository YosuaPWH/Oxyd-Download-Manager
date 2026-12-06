//! Download engine for Oxyd Download Manager.
//!
//! The [`Manager`] owns the queue and persistence; each download is probed, split into
//! [`Segment`]s and fetched by parallel Range requests written straight to their offsets
//! in a pre-allocated `.oxydpart` file.

pub mod checksum;
mod engine;
pub mod error;
pub mod events;
pub mod filename;
pub mod ftp;
pub mod grabber;
pub mod limiter;
mod manager;
pub mod media;
pub mod paths;
pub mod probe;
pub mod queue;
mod scanner;
pub mod secret;
pub mod segment;
pub mod settings;
pub mod store;
#[cfg(feature = "torrent")]
pub mod torrent;
pub mod types;
pub mod writer;

pub use error::{Error, Result};
pub use events::Event;
pub use filename::Category;
pub use manager::Manager;
pub use probe::ProbeInfo;
pub use queue::{Queue, MAIN_QUEUE};
pub use segment::Segment;
pub use settings::{
    AfterQueue, DuplicatePolicy, PreferredCodec, Schedule, Settings, SubtitleFormat, VideoSettings,
};
pub use types::{
    CategoryStat, DayStat, DownloadInfo, DownloadRecord, DownloadStats, HostStat, Kind, MediaSpec,
    NewDownload, RequestHeaders, Status,
};
