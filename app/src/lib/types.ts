export type Status =
  | "queued"
  | "probing"
  | "downloading"
  | "paused"
  | "completed"
  | "failed"
  | "cancelled";

export type Category = "video" | "music" | "image" | "document" | "archive" | "program" | "other";

export interface Segment {
  start: number;
  end: number;
  downloaded: number;
}

export interface DownloadInfo {
  id: string;
  url: string;
  finalUrl: string | null;
  filename: string;
  dir: string;
  savePath: string;
  totalSize: number | null;
  downloaded: number;
  status: Status;
  resumable: boolean;
  etag: string | null;
  lastModified: string | null;
  mime: string | null;
  category: Category;
  connections: number;
  speedLimit: number | null;
  checksum: string | null;
  error: string | null;
  /** Machine readable code of `error`, e.g. "network" or "link_expired". */
  errorCode: string | null;
  position: number;
  createdAt: number;
  updatedAt: number;
  completedAt: number | null;
  speed: number;
  eta: number | null;
  activeConnections: number;
  segments: Segment[];
  /** Unix time of the next automatic retry after a temporary failure. */
  retryAt: number | null;
  /** What a running video download does besides downloading (`page`, `merge`, `tool:yt-dlp:40`). */
  detail: string | null;
  /** Set for a video taken from a web page; `url` is then the page. */
  media: MediaSpec | null;
  /** Id of the queue the download waits in. */
  queue: string;
  kind: Kind;
  pinned?: boolean;
  sourcePage?: string | null;
  torrentFiles?: number[] | null;
  fileMissing?: boolean;
}

export type Kind = "http" | "ftp" | "torrent";

export const MAIN_QUEUE = "main";

export interface Schedule {
  enabled: boolean;
  start: string | null;
  stop: string | null;
  /** 0 = Monday … 6 = Sunday; empty = every day. */
  days: number[];
}

/** A named queue. The main queue has the id "main" and an empty name. */
export interface Queue {
  id: string;
  name: string;
  maxActive: number;
  speedLimit: number | null;
  schedule: Schedule;
}

export interface GrabItem {
  url: string;
  name: string;
  category: Category;
  /** Page the link was found on. */
  page: string;
}

export interface GrabResult {
  items: GrabItem[];
  pages: number;
  skipped: number;
  truncated: boolean;
}

export const CONVERT_FORMATS = ["mp4", "mkv", "webm", "mp3", "m4a"] as const;

export type ToolJob =
  | { type: "convert"; format: (typeof CONVERT_FORMATS)[number] }
  | { type: "shrink"; megabytes: number }
  | { type: "zip"; name: string }
  | { type: "extract" };

/** A tool job as the backend reports it. */
export interface JobStatus {
  id: string;
  kind: "convert" | "shrink" | "zip" | "extract";
  name: string;
  state: "waiting" | "running" | "done" | "failed" | "cancelled";
  progress: number;
  done: number;
  total: number;
  output: string | null;
  error: string | null;
}

export interface MediaSpec {
  format: string;
  height: number | null;
  container: string;
  mp3: boolean;
  streams: number[];
  ytdlp: boolean;
}

export interface VideoChoice {
  /** `137+140`, `18`, `mp3:140` */
  id: string;
  kind: "video" | "audio";
  label: string;
  detail: string;
  size: number | null;
  container: string;
  height: number | null;
}

export interface VideoProbe {
  pageUrl: string;
  title: string;
  duration: number | null;
  uploader: string | null;
  site: string | null;
  live: boolean;
  choices: VideoChoice[];
}

export interface ToolStatus {
  tool: "yt-dlp" | "ffmpeg" | "deno";
  path: string | null;
  version: string | null;
  managed: boolean;
}

export interface ProbeInfo {
  finalUrl: string;
  size: number | null;
  acceptRanges: boolean;
  etag: string | null;
  lastModified: string | null;
  filename: string | null;
  mime: string | null;
}

export type DuplicatePolicy = "rename" | "overwrite" | "ask";
export type AfterQueue = "nothing" | "sleep" | "shutdown";

export interface CaptureSettings {
  enabled: boolean;
  minSize: number;
  extensions: string[];
  mimeTypes: string[];
  excludedDomains: string[];
  videoButton: boolean;
  minVideoDuration: number;
}

export interface Settings {
  downloadDir: string;
  categoryFolders: boolean;
  categoryPaths: Partial<Record<Category, string>>;
  connections: number;
  maxActive: number;
  speedLimit: number | null;
  duplicatePolicy: DuplicatePolicy;
  confirmNew: boolean;
  capture: CaptureSettings | null;
  autostart: boolean;
  notifications: boolean;
  clipboardMonitor: boolean;
  proxy: string | null;
  connection: {
    connectTimeoutSecs: number;
    readTimeoutSecs: number;
    httpVersion: "auto" | "http1" | "http3";
    userAgent: string;
    proxyBypass: string[];
    direct: boolean;
  };
  theme: "system" | "light" | "dark";
  language: "system" | "id" | "en";
  schedule: Schedule;
  afterQueue: AfterQueue;
  video: {
    ytdlpPath: string;
    ffmpegPath: string;
    autoUpdate: boolean;
    preferredCodec: "auto" | "h264" | "vp9" | "av1";
    postprocess: {
      embedSubtitles: boolean;
      saveSubtitles: boolean;
      subtitleFormat: "srt" | "original";
      subtitleLanguages: string;
      embedMetadata: boolean;
      embedThumbnail: boolean;
      embedChapters: boolean;
      sponsorblock: "off" | "mark" | "remove";
    };
  };
  scanner: { enabled: boolean; extensions: string[] };
  accent: Accent;
  density: "comfortable" | "compact";
  glass: boolean;
  sound: boolean;
  /** Open a progress window for every download that starts right away. */
  progressWindow: boolean;
  progressWindowBackgroundOnly: boolean;
  /** Check GitHub Releases once a day when the main window opens. */
  checkUpdates: boolean;
  autoCleanupDays: number;
  useServerTime: boolean;
  uiZoom: number;
  extraTrackers: string[];
  remoteControl: boolean;
}

export const ACCENTS = ["oxide", "copper", "azure", "violet", "rose", "graphite"] as const;
export type Accent = (typeof ACCENTS)[number];

export interface PendingMatch {
  id: string;
  filename: string;
  downloaded: number;
  totalSize: number | null;
}

export interface PendingAdd {
  key: string;
  url: string;
  filename: string | null;
  size: number | null;
  mime: string | null;
  referrer: string | null;
  source: string | null;
  /** Unfinished download this link probably continues. */
  matched: PendingMatch | null;
  /** A video of a web page waiting for its quality. */
  video: { probe: VideoProbe; choice: string | null } | null;
}

/** Result of giving a waiting download its new link from the browser. */
export interface RefreshResult {
  id: string;
  ok: boolean;
  code: string | null;
  message: string | null;
}

export interface NewDownload {
  url: string;
  filename?: string | null;
  dir?: string | null;
  connections?: number | null;
  speedLimit?: number | null;
  checksum?: string | null;
  sizeHint?: number | null;
  start: boolean;
  onConflict?: DuplicatePolicy | null;
  queue?: string | null;
  /** `url` is a .torrent file (path or link) whose content is wanted. */
  torrent?: boolean;
  sourcePage?: string | null;
  torrentFiles?: number[] | null;
  ownFolder?: boolean;
  headers?: { referer?: string | null };
}

export interface PlaylistEntry {
  id: string;
  title: string;
  url: string;
  duration: number | null;
}

export interface PlaylistProbe {
  pageUrl: string;
  title: string;
  uploader: string | null;
  entries: PlaylistEntry[];
}

export interface TorrentFile {
  index: number;
  name: string;
  size: number;
}

export interface TorrentMeta {
  infoHash: string;
  name: string;
  totalSize: number;
  files: number;
  fileList: TorrentFile[];
}

export interface DayStat {
  day: string;
  bytes: number;
  count: number;
}

export interface HostStat {
  host: string;
  bytes: number;
  count: number;
}

export interface CategoryStat {
  category: Category;
  bytes: number;
  count: number;
}

export interface DownloadStats {
  todayBytes: number;
  todayCount: number;
  weekBytes: number;
  weekCount: number;
  monthBytes: number;
  monthCount: number;
  totalBytes: number;
  totalCount: number;
  daily: DayStat[];
  topHosts: HostStat[];
  categories: CategoryStat[];
}

export type EngineEvent =
  | { type: "added" | "updated" | "completed" | "failed"; download: DownloadInfo }
  | {
      type: "progress";
      id: string;
      downloaded: number;
      total: number | null;
      speed: number;
      eta: number | null;
      activeConnections: number;
      /** Null when the segment map is unchanged since the last tick: keep the previous copy. */
      segments: Segment[] | null;
    }
  | { type: "removed"; id: string }
  | { type: "queues"; queues: Queue[] }
  | { type: "tool"; job: JobStatus }
  | { type: "queueFinished" };

export interface CmdError {
  code: string;
  message: string;
}

export interface UpdateInfo {
  status: "up_to_date" | "available" | "skipped";
  currentVersion: string;
  latestVersion: string | null;
  notes: string | null;
  publishedAt: string | null;
  releaseUrl: string;
  canInstall: boolean;
}

export interface UpdateProgress {
  state: "downloading" | "installing" | "error";
  downloaded: number;
  total: number | null;
  message: string | null;
}
