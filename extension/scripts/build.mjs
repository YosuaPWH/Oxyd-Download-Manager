// Bundles Chromium (unpacked + store) and Firefox extensions side by side.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import * as esbuild from "esbuild";
import { chromiumStoreManifest, chromiumUnpackedManifest, firefoxManifest } from "./manifest.mjs";

const watch = process.argv.includes("--watch");
const manifest = JSON.parse(readFileSync("static/manifest.json", "utf8"));

const targets = [
  { outdir: "build", target: "chrome116", firefox: false, transform: chromiumUnpackedManifest },
  { outdir: "build-store", target: "chrome116", firefox: false, transform: chromiumStoreManifest },
  { outdir: "build-firefox", target: "firefox140", firefox: true, transform: firefoxManifest },
];

const builds = [];
for (const { outdir, target, firefox, transform } of targets) {
  rmSync(outdir, { recursive: true, force: true });
  mkdirSync(outdir, { recursive: true });
  cpSync("static", outdir, { recursive: true });
  cpSync("src/popup/popup.html", `${outdir}/popup.html`);
  cpSync("src/popup/popup.css", `${outdir}/popup.css`);

  writeFileSync(`${outdir}/manifest.json`, JSON.stringify(transform(manifest), null, 2) + "\n");

  const common = { outdir, bundle: true, target, logLevel: "info" };
  builds.push(
    { ...common, entryPoints: { background: "src/background.ts" }, format: firefox ? "iife" : "esm" },
    { ...common, entryPoints: { content: "src/content.ts", popup: "src/popup/popup.ts" }, format: "iife" },
  );
}

if (watch) {
  for (const options of builds) await (await esbuild.context(options)).watch();
} else {
  await Promise.all(builds.map((options) => esbuild.build(options)));
}
