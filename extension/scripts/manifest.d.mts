export declare const FIREFOX_GECKO_ID: string;
export declare const FIREFOX_MIN_VERSION: string;
export declare function chromiumUnpackedManifest(base: Record<string, unknown>): Record<string, unknown>;
export declare function chromiumStoreManifest(base: Record<string, unknown>): Record<string, unknown>;
export declare function firefoxManifest(base: Record<string, unknown>): Record<string, unknown> & {
  background: { scripts: string[] };
  permissions: string[];
  browser_specific_settings: {
    gecko: {
      id: string;
      strict_min_version: string;
      data_collection_permissions: { required: string[] };
    };
  };
};
