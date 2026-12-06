import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { errorText } from "./i18n.svelte";
import type {
  Category,
  DownloadInfo,
  DownloadStats,
  DuplicatePolicy,
  EngineEvent,
  GrabResult,
  NewDownload,
  PendingAdd,
  PlaylistEntry,
  PlaylistProbe,
  ProbeInfo,
  Queue,
  RefreshResult,
  Settings,
  ToolJob,
  ToolStatus,
  TorrentMeta,
  UpdateInfo,
  UpdateProgress,
  VideoProbe,
} from "./types";

export interface VideoOptions {
  choice: string;
  filename: string | null;
  dir: string | null;
  start: boolean;
}

export interface AppInfo {
  version: string;
  dataDir: string;
  systemLanguage: "id" | "en";
  http3: boolean;
  categoryDirectories: Record<Category, string>;
}

export interface BrowserStatus {
  browser: "chrome" | "edge" | "firefox";
  registration: "registered" | "missing" | "invalid";
  contact: { lastSeen: number; extensionVersion: string | null } | null;
}

export const api = {
  list: () => invoke<DownloadInfo[]>("list_downloads"),
  probe: (url: string) => invoke<ProbeInfo>("probe_url", { url }),
  add: (req: NewDownload) => invoke<DownloadInfo>("add_download", { req }),
  start: (id: string) => invoke<void>("start_download", { id }),
  pause: (id: string) => invoke<void>("pause_download", { id }),
  cancel: (id: string) => invoke<void>("cancel_download", { id }),
  restart: (id: string) => invoke<void>("restart_download", { id }),
  remove: (id: string, deleteFile: boolean) => invoke<void>("remove_download", { id, deleteFile }),
  refreshUrl: (id: string, url: string) => invoke<DownloadInfo>("refresh_url", { id, url }),
  setLimit: (id: string, limit: number | null) => invoke<void>("set_download_limit", { id, limit }),
  move: (id: string, delta: number) => invoke<void>("move_download", { id, delta }),
  pauseAll: () => invoke<void>("pause_all"),
  resumeAll: () => invoke<void>("resume_all"),
  openFile: (id: string) => invoke<void>("open_file", { id }),
  openFolder: (id: string) => invoke<void>("open_folder", { id }),
  copy: (text: string) => invoke<void>("copy_text", { text }),
  clipboardLink: () => invoke<string | null>("clipboard_link"),
  openSettings: () => invoke<void>("open_settings"),
  getSettings: () => invoke<Settings>("get_settings"),
  setSettings: (patch: Partial<Settings>) => invoke<Settings>("set_settings", { patch }),
  pickFolder: (start: string | null) => invoke<string | null>("pick_folder", { start }),
  suggestDir: (filename: string) => invoke<string>("suggest_dir", { filename }),
  pathExists: (dir: string, filename: string) => invoke<boolean>("path_exists", { dir, filename }),
  openProject: () => invoke<void>("open_project"),
  appInfo: () => invoke<AppInfo>("app_info"),
  openReleases: () => invoke<void>("open_releases"),
  openReleaseUrl: (url: string) => invoke<void>("open_release_url", { url }),
  checkUpdate: (manual: boolean) => invoke<UpdateInfo>("check_update", { manual }),
  installUpdate: () => invoke<void>("install_update"),
  openDataDirectory: () => invoke<void>("open_data_directory"),
  browserStatus: () => invoke<BrowserStatus[]>("browser_status"),
  repairBrowser: () => invoke<void>("repair_browser"),
  exportSettings: () => invoke<boolean>("export_settings"),
  importSettings: () => invoke<Settings | null>("import_settings"),
  exportDownloads: () => invoke<boolean>("export_downloads"),
  importDownloads: () => invoke<number | null>("import_downloads"),
  exportDiagnostics: () => invoke<boolean>("export_diagnostics"),
  pending: () => invoke<PendingAdd[]>("pending_downloads"),
  probePending: (key: string) => invoke<ProbeInfo>("probe_pending", { key }),
  confirmPending: (
    key: string,
    options: {
      filename: string | null;
      dir: string | null;
      start: boolean;
      connections: number | null;
      onConflict: DuplicatePolicy | null;
      sizeHint: number | null;
      checksum: string | null;
    },
  ) => invoke<DownloadInfo>("confirm_pending", { key, options }),
  discardPending: (key: string) => invoke<void>("discard_pending", { key }),
  beginRefresh: (id: string) => invoke<string | null>("begin_refresh", { id }),
  cancelRefresh: () => invoke<void>("cancel_refresh"),
  refreshTarget: () => invoke<string | null>("refresh_target"),
  findUnfinished: (filename: string, size: number | null) =>
    invoke<DownloadInfo | null>("find_unfinished", { filename, size }),
  resumePending: (key: string, id: string) => invoke<DownloadInfo>("resume_pending", { key, id }),
  resumeWithUrl: (id: string, url: string) => invoke<DownloadInfo>("resume_with_url", { id, url }),
  clearCompleted: () => invoke<number>("clear_completed"),
  probeVideo: (url: string) => invoke<VideoProbe>("probe_video", { url }),
  confirmVideo: (key: string, options: VideoOptions) =>
    invoke<DownloadInfo>("confirm_video", { key, options }),
  addVideo: (url: string, options: VideoOptions) => invoke<DownloadInfo>("add_video", { url, options }),
  videoFileName: (title: string, container: string) =>
    invoke<string>("video_file_name", { title, container }),
  toolStatus: () => invoke<ToolStatus[]>("tool_status"),
  ensureVideoTools: () => invoke<ToolStatus[]>("ensure_video_tools"),
  updateYtdlp: () => invoke<string | null>("update_ytdlp"),
  listQueues: () => invoke<Queue[]>("list_queues"),
  saveQueue: (queue: Queue) => invoke<Queue>("save_queue", { queue }),
  deleteQueue: (id: string) => invoke<void>("delete_queue", { id }),
  moveToQueue: (ids: string[], queue: string) => invoke<void>("move_to_queue", { ids, queue }),
  grabPage: (url: string, options: { depth: number; sameSite: boolean }) =>
    invoke<GrabResult>("grab_page", { url, options }),
  runTool: (ids: string[], job: ToolJob) => invoke<string>("run_tool", { ids, job }),
  cancelTool: (id: string) => invoke<void>("cancel_tool", { id }),
  pickTorrent: () => invoke<string | null>("pick_torrent"),
  toggleMini: () => invoke<boolean>("toggle_mini"),
  miniOpen: () => invoke<boolean>("mini_open"),
  showMain: () => invoke<void>("show_main_window"),
  showProgress: (id: string) => invoke<void>("show_progress", { id }),
  setPinned: (id: string, pinned: boolean) => invoke<DownloadInfo>("set_pinned", { id, pinned }),
  moveDownloadFolder: (ids: string[]) => invoke<number>("move_download_folder", { ids }),
  getStats: () => invoke<DownloadStats>("get_stats"),
  clearStats: () => invoke<void>("clear_stats"),
  probePlaylist: (url: string) => invoke<PlaylistProbe>("probe_playlist", { url }),
  addPlaylist: (options: {
    title: string;
    entries: PlaylistEntry[];
    preset: string;
    dir: string | null;
    queue: string | null;
    start: boolean;
    subfolder: boolean;
    numbered: boolean;
  }) => invoke<number>("add_playlist", { options }),
  probeTorrent: (url: string) => invoke<TorrentMeta>("probe_torrent", { url }),
  openExternalUrl: (url: string) => invoke<void>("open_external_url", { url }),
};

export function onEngineEvent(cb: (e: EngineEvent) => void): Promise<UnlistenFn> {
  return listen<EngineEvent>("oxyd://event", (e) => cb(e.payload));
}

export function onPending(cb: (p: PendingAdd) => void): Promise<UnlistenFn> {
  return listen<PendingAdd>("oxyd://pending", (e) => cb(e.payload));
}

export function onClipboard(cb: (url: string) => void): Promise<UnlistenFn> {
  return listen<string>("oxyd://clipboard", (e) => cb(e.payload));
}

export function onRefresh(cb: (r: RefreshResult) => void): Promise<UnlistenFn> {
  return listen<RefreshResult>("oxyd://refresh", (e) => cb(e.payload));
}

export function onResync(cb: () => void): Promise<UnlistenFn> {
  return listen("oxyd://resync", () => cb());
}

export function errorMessage(e: unknown): string {
  if (e && typeof e === "object" && "message" in e) {
    const err = e as { code?: string; message: unknown };
    return errorText(err.code) ?? String(err.message);
  }
  return String(e);
}

export function onMiniChanged(cb: (open: boolean) => void): Promise<UnlistenFn> {
  return listen<boolean>("oxyd://mini", (e) => cb(e.payload));
}

export function onSettingsChanged(cb: (settings: Settings) => void): Promise<UnlistenFn> {
  return listen<Settings>("oxyd://settings", (e) => cb(e.payload));
}

export function onUpdateProgress(cb: (progress: UpdateProgress) => void): Promise<UnlistenFn> {
  return listen<UpdateProgress>("oxyd://update", (e) => cb(e.payload));
}
