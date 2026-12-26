import { findEntryPath, normalizeStoredPath } from "@/src/lib/paths";

type NscripterMetadata = {
  engine?: string;
  layout?: string;
} | null;

const pathKey = (path: string) => path.normalize("NFC").toLowerCase();

async function assertIndexUrls<T extends { path: string }>(
  files: ReadonlyMap<string, T>,
  root: string,
  readText: (entry: T) => Promise<string>,
  manifestEntry: T,
): Promise<void> {
  const index = JSON.parse(await readText(manifestEntry)) as {
    files?: Array<{ url?: string }>;
  } | null;
  if (!Array.isArray(index?.files))
    throw new Error(
      "This NScripter export has no asset list in onsyuri_index.json.",
    );

  const pathPrefix = "/import/";
  const base = new URL(
    pathPrefix + root.split("/").map(encodeURIComponent).join("/"),
    "https://nscripter.invalid",
  );
  for (const file of index.files) {
    if (typeof file?.url !== "string" || !file.url) continue;
    const url = new URL(file.url, base);
    if (url.origin !== base.origin) continue;
    const path = normalizeStoredPath(
      decodeURIComponent(url.pathname.slice(pathPrefix.length)),
    );
    if (!url.pathname.startsWith(pathPrefix) || !files.has(pathKey(path))) {
      throw new Error(
        `NScripter asset is missing: ${file.url}. For a combined nscriptools export, open the full game folder or ZIP containing both web/ and the original game files.`,
      );
    }
  }
}

export async function findSharedNscripterEntry<T extends { path: string }>(
  entries: readonly T[],
  readText: (entry: T) => Promise<string>,
): Promise<string | undefined> {
  const files = new Map(
    entries.map((entry) => [pathKey(normalizeStoredPath(entry.path)), entry]),
  );

  for (const [path, file] of files) {
    if (!/(?:^|\/)browser-game\.json$/u.test(path)) continue;
    const web = path.slice(0, path.lastIndexOf("/") + 1);
    if (!/(?:^|\/)web\/$/u.test(web)) continue;
    const launcher = files.get(web + "index.html");
    const manifest = files.get(web + "onsyuri_index.json");
    if (
      !launcher ||
      !manifest ||
      !files.has(web + "onsyuri.js") ||
      !files.has(web + "onsyuri.wasm")
    )
      continue;

    let metadata: NscripterMetadata;
    try {
      metadata = JSON.parse(await readText(file)) as NscripterMetadata;
    } catch {
      continue;
    }
    if (metadata?.layout !== "combined") continue;
    if (metadata.engine != null && metadata.engine !== "nscripter") continue;

    const entryPath = normalizeStoredPath(launcher.path);
    const root = entryPath.slice(0, entryPath.lastIndexOf("/") + 1);
    await assertIndexUrls(files, root, readText, manifest);
    return entryPath;
  }
  return undefined;
}

export async function validateNscripterExport<T extends { path: string }>(
  entries: readonly T[],
  readText: (entry: T) => Promise<string>,
): Promise<void> {
  const paths = entries.map((entry) => normalizeStoredPath(entry.path));
  const entryPath = findEntryPath(paths);
  const root = entryPath.slice(0, entryPath.lastIndexOf("/") + 1);
  const files = new Map(
    paths.map((path, index) => [pathKey(path), entries[index]]),
  );
  const manifest = files.get(pathKey(root + "onsyuri_index.json"));
  if (
    !manifest ||
    !files.has(pathKey(root + "onsyuri.js")) ||
    !files.has(pathKey(root + "onsyuri.wasm"))
  )
    return;

  await assertIndexUrls(files, root, readText, manifest);
}
