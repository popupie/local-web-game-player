export function isKirikiriGame(paths: string[]): boolean {
  const hasPath = (name: string) =>
    paths.some((path) => path === name || path.endsWith(`/${name}`));
  return hasPath("krkrz.data") || hasPath("lib/kag3.mjs");
}
