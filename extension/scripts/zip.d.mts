export interface ZipEntry {
  name: string;
  data: Buffer | Uint8Array | string;
}
export declare function createZipBuffer(entries: ZipEntry[]): Buffer;
export declare function collectDirectoryEntries(dir: string, prefix?: string): ZipEntry[];
export declare function writeZipFile(outFile: string, entries: ZipEntry[]): void;
