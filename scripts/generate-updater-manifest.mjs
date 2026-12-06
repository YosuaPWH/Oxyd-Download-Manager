// Generates Tauri v2's `latest.json` updater manifest from signed release artifacts.
//
// Usage:
//   node scripts/generate-updater-manifest.mjs \
//     --dir out \
//     --version 0.4.0 \
//     --repo YosuaPWH/Oxyd-Download-Manager \
//     --tag v0.4.0 \
//     --out out/latest.json
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export function buildUpdaterManifest({ version, repo, tag, notes = "", pubDate, artifacts }) {
  const platforms = {};
  for (const { target, filename, signature } of artifacts) {
    const trimmed = signature.trim();
    if (!trimmed) continue;
    platforms[target] = {
      signature: trimmed,
      url: `https://github.com/${repo}/releases/download/${tag}/${filename}`,
    };
  }
  if (!Object.keys(platforms).length) return null;
  return {
    version,
    notes,
    pub_date: pubDate ?? new Date().toISOString(),
    platforms,
  };
}

export function collectSignedArtifacts(dir, version) {
  const candidates = [
    { target: "windows-x86_64", filename: `Oxyd-Setup-${version}.exe` },
    { target: "linux-x86_64", filename: `Oxyd-${version}-x86_64.AppImage` },
  ];
  const found = [];
  for (const candidate of candidates) {
    const binPath = path.join(dir, candidate.filename);
    const sigPath = `${binPath}.sig`;
    if (existsSync(binPath) && existsSync(sigPath)) {
      found.push({
        target: candidate.target,
        filename: candidate.filename,
        signature: readFileSync(sigPath, "utf8"),
      });
    }
  }
  return found;
}

function parseArgs(argv) {
  const opts = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith("--") && i + 1 < argv.length) {
      opts[arg.slice(2)] = argv[++i];
    }
  }
  return opts;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const opts = parseArgs(process.argv.slice(2));
  const dir = opts.dir ?? "out";
  const version = opts.version;
  const repo = opts.repo ?? "YosuaPWH/Oxyd-Download-Manager";
  const tag = opts.tag ?? `v${version}`;
  const outFile = opts.out ?? path.join(dir, "latest.json");
  const notes = opts.notes ?? `Oxyd Download Manager ${tag}`;

  if (!version) {
    console.error("Missing required --version argument");
    process.exit(1);
  }

  const artifacts = collectSignedArtifacts(dir, version);
  const manifest = buildUpdaterManifest({ version, repo, tag, notes, artifacts });
  if (!manifest) {
    console.log("No signed updater artifacts (*.sig) found; skipping latest.json generation.");
    process.exit(0);
  }
  writeFileSync(outFile, JSON.stringify(manifest, null, 2) + "\n");
  console.log(`wrote ${outFile} (${Object.keys(manifest.platforms).join(", ")})`);
}
