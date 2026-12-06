// Packages store-ready extension archives and the Firefox AMO source bundle into `dist/`.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { collectDirectoryEntries, writeZipFile } from "./zip.mjs";

execFileSync(process.execPath, ["scripts/build.mjs"], { stdio: "inherit" });

const baseManifest = JSON.parse(readFileSync("static/manifest.json", "utf8"));
const version = baseManifest.version_name || baseManifest.version;

// Sanity-check generated manifests before creating store archives.
const storeManifest = JSON.parse(readFileSync("build-store/manifest.json", "utf8"));
if ("key" in storeManifest) {
  throw new Error("build-store/manifest.json must not contain a `key` field");
}
const firefoxManifest = JSON.parse(readFileSync("build-firefox/manifest.json", "utf8"));
if (!firefoxManifest.browser_specific_settings?.gecko?.id) {
  throw new Error("build-firefox/manifest.json is missing gecko.id");
}

const distDir = "dist";
rmSync(distDir, { recursive: true, force: true });
mkdirSync(distDir, { recursive: true });

const archives = [
  [`Oxyd-Extension-${version}.zip`, collectDirectoryEntries("build")],
  [`Oxyd-Extension-Chrome-Store-${version}.zip`, collectDirectoryEntries("build-store")],
  [`Oxyd-Extension-Firefox-AMO-${version}.zip`, collectDirectoryEntries("build-firefox")],
];

// Mozilla AMO requires the exact source code and build instructions when bundled with esbuild.
const sourceEntries = [
  ...collectDirectoryEntries("src", "src"),
  ...collectDirectoryEntries("static", "static"),
  ...collectDirectoryEntries("scripts", "scripts"),
  { name: "package.json", data: readFileSync("package.json") },
  { name: "package-lock.json", data: readFileSync("package-lock.json") },
  { name: "tsconfig.json", data: readFileSync("tsconfig.json") },
  {
    name: "BUILD_INSTRUCTIONS.txt",
    data: Buffer.from(
      [
        "Oxyd Download Manager Firefox Extension — Reproducible Build Instructions",
        "=========================================================================",
        "",
        "Requirements:",
        "- Node.js 22.12+ and npm (tested on Node.js 22 LTS)",
        "",
        "Steps:",
        "  1. Extract this archive.",
        "  2. Run: npm ci",
        "  3. Run: npm run build",
        "",
        "Output:",
        "  The Firefox add-on bundle is written to `build-firefox/` and matches the",
        "  submitted XPI/ZIP contents.",
        "",
      ].join("\n"),
      "utf8",
    ),
  },
];
archives.push([`Oxyd-Extension-Firefox-Source-${version}.zip`, sourceEntries]);

for (const [filename, entries] of archives) {
  const target = path.join(distDir, filename);
  writeZipFile(target, entries);
  console.log(`packaged ${target} (${entries.length} files)`);
}
