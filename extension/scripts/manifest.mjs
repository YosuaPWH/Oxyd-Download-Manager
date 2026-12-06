// Manifest transforms for Chromium unpacked, Chromium store (Chrome Web Store / Edge Add-ons),
// and Firefox AMO targets.

export const FIREFOX_GECKO_ID = "oxyd@yosuapwh.github.io";
export const FIREFOX_MIN_VERSION = "140.0";

export function chromiumUnpackedManifest(base) {
  return structuredClone(base);
}

export function chromiumStoreManifest(base) {
  // Chrome Web Store rejects packages that include a fixed `key` field; the store
  // signs the extension with its own key and assigns a permanent store ID.
  const { key: _key, ...store } = structuredClone(base);
  store.description = "Send downloads and videos from Chromium browsers to Oxyd Download Manager.";
  return store;
}

export function firefoxManifest(base) {
  const { key: _key, minimum_chrome_version: _min, version_name: _vn, ...shared } = structuredClone(base);
  const permissions = Array.isArray(shared.permissions) ? [...shared.permissions] : [];
  if (!permissions.includes("webRequestBlocking")) permissions.push("webRequestBlocking");
  return {
    ...shared,
    description: "Send Firefox downloads and videos to Oxyd Download Manager.",
    background: { scripts: ["background.js"] },
    permissions,
    browser_specific_settings: {
      gecko: {
        id: FIREFOX_GECKO_ID,
        strict_min_version: FIREFOX_MIN_VERSION,
        // Declares to Mozilla AMO that the extension collects no user data.
        data_collection_permissions: {
          required: ["none"],
        },
      },
    },
  };
}
