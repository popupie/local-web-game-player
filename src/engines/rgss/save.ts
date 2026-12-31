import type { IndexedDbWrite } from "@/src/lib/saveTypes";

export const RGSS_SAVE_DATABASE = "rgsstools-saves";

export function isRgssSavePath(path: unknown): path is string {
  if (
    typeof path !== "string" ||
    !/\.(?:rxdata|rvdata2?|sav|png)$/iu.test(path)
  )
    return false;
  const parts = path.split("/");
  if (
    parts.some(
      (part) => !part || part.startsWith(".") || /[\\:\x00-\x1f]/u.test(part),
    )
  )
    return false;
  return parts.length === 1
    ? /^(?:sav|autosave|quicksave|global|config)/iu.test(path)
    : /^(?:UserData|Saves?)$/iu.test(parts[0]);
}

export function rgssSaveWrite(path: string, bytes: Uint8Array): IndexedDbWrite {
  if (!isRgssSavePath(path))
    throw new Error("Unsupported RGSS save path: " + path);
  return {
    database: RGSS_SAVE_DATABASE,
    store: "files",
    key: path,
    value: bytes,
  };
}
