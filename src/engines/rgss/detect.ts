const runtimeFiles = [
  "game.js",
  "game.wasm",
  "urge-helper.js",
  "async_mapping.js",
  "assets/game.ini",
];

export function findRgssEntry(paths: readonly string[]): string | undefined {
  const entries = paths.filter((path) => /(?:^|\/)game\.html$/i.test(path));
  if (!entries.length) return;
  const files = new Set(paths.map((path) => path.toLowerCase()));
  return entries
    .sort(
      (a, b) => a.split("/").length - b.split("/").length || a.localeCompare(b),
    )
    .find((entry) => {
      const root = entry.slice(0, entry.lastIndexOf("/") + 1).toLowerCase();
      return runtimeFiles.every((name) => files.has(root + name));
    });
}

// rgsstools --migrate can replace these files in an existing export.
export function rgssSessionPaths(entryPath: string, ini: string): Set<string> {
  const root = entryPath.slice(0, entryPath.lastIndexOf("/") + 1).toLowerCase();
  let scripts = "Data/Scripts.rxdata";
  let gameSection = false;
  for (const line of ini.split(/\r?\n|\r/)) {
    const section = /^\s*\[([^\]]+)\]/.exec(line);
    if (section) gameSection = section[1].trim().toLowerCase() === "game";
    const match = gameSection && /^\s*Scripts\s*=\s*(.+?)\s*$/i.exec(line);
    if (match) scripts = match[1];
  }
  const path = scripts.replaceAll("\\", "/").replace(/^\.\//, "").toLowerCase();
  return new Set([
    root + "urge-helper.js",
    root + "async_mapping.js",
    root + "assets/" + path,
  ]);
}
