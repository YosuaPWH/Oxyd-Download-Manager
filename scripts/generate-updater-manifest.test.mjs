import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { buildUpdaterManifest, collectSignedArtifacts } from "./generate-updater-manifest.mjs";

test("builds a Tauri updater manifest from signed Windows and Linux artifacts", () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), "oxyd-updater-"));
  try {
    writeFileSync(path.join(dir, "Oxyd-Setup-0.5.0.exe"), "exe");
    writeFileSync(path.join(dir, "Oxyd-Setup-0.5.0.exe.sig"), "WIN_SIG\n");
    writeFileSync(path.join(dir, "Oxyd-0.5.0-x86_64.AppImage"), "appimage");
    writeFileSync(path.join(dir, "Oxyd-0.5.0-x86_64.AppImage.sig"), "LIN_SIG\n");

    const artifacts = collectSignedArtifacts(dir, "0.5.0");
    assert.equal(artifacts.length, 2);

    const manifest = buildUpdaterManifest({
      version: "0.5.0",
      repo: "YosuaPWH/Oxyd-Download-Manager",
      tag: "v0.5.0",
      notes: "Release notes",
      pubDate: "2026-12-06T00:00:00Z",
      artifacts,
    });
    assert.deepEqual(manifest, {
      version: "0.5.0",
      notes: "Release notes",
      pub_date: "2026-12-06T00:00:00Z",
      platforms: {
        "windows-x86_64": {
          signature: "WIN_SIG",
          url: "https://github.com/YosuaPWH/Oxyd-Download-Manager/releases/download/v0.5.0/Oxyd-Setup-0.5.0.exe",
        },
        "linux-x86_64": {
          signature: "LIN_SIG",
          url: "https://github.com/YosuaPWH/Oxyd-Download-Manager/releases/download/v0.5.0/Oxyd-0.5.0-x86_64.AppImage",
        },
      },
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("returns null when no signed updater artifacts exist", () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), "oxyd-updater-empty-"));
  try {
    writeFileSync(path.join(dir, "Oxyd-Setup-0.5.0.exe"), "exe");
    const artifacts = collectSignedArtifacts(dir, "0.5.0");
    assert.equal(artifacts.length, 0);
    assert.equal(
      buildUpdaterManifest({
        version: "0.5.0",
        repo: "YosuaPWH/Oxyd-Download-Manager",
        tag: "v0.5.0",
        artifacts,
      }),
      null,
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
