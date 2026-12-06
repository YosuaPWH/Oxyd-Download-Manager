import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  chromiumStoreManifest,
  chromiumUnpackedManifest,
  FIREFOX_GECKO_ID,
  firefoxManifest,
} from "../scripts/manifest.mjs";
import { createZipBuffer } from "../scripts/zip.mjs";

const base = JSON.parse(readFileSync(new URL("../static/manifest.json", import.meta.url), "utf8"));

test("unpacked Chromium manifest keeps the fixed development key", () => {
  const unpacked = chromiumUnpackedManifest(base);
  assert.equal(typeof unpacked.key, "string");
  assert.ok(typeof unpacked.key === "string" && unpacked.key.length > 0);
  assert.equal(unpacked.manifest_version, 3);
});

test("Chromium store manifest strips the fixed key for Chrome Web Store and Edge Add-ons", () => {
  const store = chromiumStoreManifest(base);
  assert.equal("key" in store, false);
  assert.equal(store.manifest_version, 3);
  assert.equal(store.minimum_chrome_version, base.minimum_chrome_version);
});

test("Firefox AMO manifest declares Gecko ID, webRequestBlocking and zero data collection", () => {
  const ff = firefoxManifest(base);
  assert.equal("key" in ff, false);
  assert.equal("minimum_chrome_version" in ff, false);
  assert.equal("version_name" in ff, false);
  assert.deepEqual(ff.background, { scripts: ["background.js"] });
  assert.ok(ff.permissions.includes("webRequestBlocking"));
  assert.equal(ff.browser_specific_settings.gecko.id, FIREFOX_GECKO_ID);
  assert.deepEqual(ff.browser_specific_settings.gecko.data_collection_permissions, {
    required: ["none"],
  });
});

test("ZIP writer normalizes Windows separators to POSIX slashes", () => {
  const zip = createZipBuffer([
    { name: "icons\\16x16.png", data: Buffer.from("fake-png") },
    { name: "manifest.json", data: Buffer.from('{"ok":true}') },
  ]);
  assert.equal(zip.readUInt32LE(0), 0x04034b50);
  const asLatin1 = zip.toString("latin1");
  assert.ok(asLatin1.includes("icons/16x16.png"));
  assert.equal(asLatin1.includes("icons\\16x16.png"), false);
});
