import { normalizeStoredPath } from "@/src/lib/paths";

type KiriKiriMetadata = {
  format?: string;
  layout?: string;
  data?: { root?: string };
} | null;

// Combined exports keep the desktop archives in place and bundle the merged
// payload inside the web folder, at gamedata/<revision>/. These are detected
// by their layout, not by a sibling data/ folder.
const SELF_CONTAINED_ROOT = /^gamedata\/[a-f0-9]{24}\/$/u;

export async function findSharedKirikiriEntry<T extends { path: string }>(
  entries: readonly T[],
  readText: (entry: T) => Promise<string>,
): Promise<string | undefined> {
  const files = new Map(
    entries.map((entry) => [normalizeStoredPath(entry.path), entry]),
  );
  for (const [path, file] of files) {
    if (!/(?:^|\/)browser-game\.json$/u.test(path)) continue;
    const web = path.slice(0, path.lastIndexOf("/") + 1);
    if (!files.has(web + "krkrz.js") || !files.has(web + "krkrz.wasm"))
      continue;
    let metadata: KiriKiriMetadata;
    try {
      metadata = JSON.parse(await readText(file)) as KiriKiriMetadata;
    } catch {
      continue;
    }
    if (
      metadata?.format !== "krkrtools-web-export" ||
      metadata.layout !== "combined"
    )
      continue;

    const root = metadata.data?.root;
    const selfContained =
      typeof root === "string" && SELF_CONTAINED_ROOT.test(root);
    if (root !== "../data/" && !selfContained) continue;

    const entry = web + "index.html";
    const manifestFile = files.get(web + "asset_manifest.json");
    const game = web.split("/").slice(0, -2).join("/");
    const data =
      root === "../data/" ? (game ? game + "/data/" : "data/") : web + root;
    if (
      !/(?:^|\/)web\/$/u.test(web) ||
      !files.has(entry) ||
      !manifestFile ||
      !files.has(data + "krkrz_files.json")
    ) {
      throw new Error(
        selfContained
          ? "Open the whole KiriKiri export folder or ZIP containing the web/ export."
          : "Open the whole KiriKiri game folder or ZIP containing both web/ and data/.",
      );
    }
    const manifest = JSON.parse(await readText(manifestFile)) as {
      root?: string;
      files?: Array<{ path?: string; browserPath?: string }>;
    } | null;
    if (manifest?.root !== root || !Array.isArray(manifest.files))
      throw new Error("This KiriKiri export has an invalid asset manifest.");
    for (const asset of manifest.files) {
      const assetPath = asset?.browserPath ?? asset?.path;
      if (
        typeof assetPath !== "string" ||
        assetPath !== normalizeStoredPath(assetPath) ||
        !files.has(data + assetPath)
      )
        throw new Error(
          `KiriKiri asset missing from ${root === "../data/" ? "data/" : root}: ${assetPath ?? "(invalid asset path)"}`,
        );
    }
    return entry;
  }
  return undefined;
}
