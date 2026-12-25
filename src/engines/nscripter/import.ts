import { findEntryPath, normalizeStoredPath } from "@/src/lib/paths";

export async function validateNscripterExport<T extends { path: string }>(
  entries: T[],
  readText: (entry: T) => Promise<string>,
): Promise<void> {
  const paths = entries.map((entry) => normalizeStoredPath(entry.path));
  const entryPath = findEntryPath(paths);
  const root = entryPath.slice(0, entryPath.lastIndexOf("/") + 1);
  const key = (path: string) => path.normalize("NFC").toLowerCase();
  const available = new Set(paths.map(key));
  if (
    !["onsyuri.js", "onsyuri.wasm", "onsyuri_index.json"].every((name) =>
      available.has(key(root + name)),
    )
  )
    return;

  const manifest = entries.find(
    (entry) =>
      key(normalizeStoredPath(entry.path)) === key(root + "onsyuri_index.json"),
  )!;
  const index = JSON.parse(await readText(manifest)) as {
    files?: Array<{ url?: string }>;
  };
  if (!Array.isArray(index.files))
    throw new Error(
      "This NScripter export has no asset list in onsyuri_index.json.",
    );

  const base = new URL(root, "https://nscripter.invalid/import/");
  for (const file of index.files) {
    if (typeof file?.url !== "string" || !file.url) continue;
    const url = new URL(file.url, base);
    if (url.origin !== base.origin) continue;
    const path = decodeURIComponent(url.pathname.slice("/import/".length));
    if (!url.pathname.startsWith("/import/") || !available.has(key(path))) {
      throw new Error(
        `NScripter asset is missing: ${file.url}. For a combined nscriptools export, open the full game folder or ZIP containing both web/ and the original game files.`,
      );
    }
  }
}
