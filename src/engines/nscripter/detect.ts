export function isNscripterGame(paths: string[]): boolean {
  const files = new Set(paths.map((path) => path.toLowerCase()));
  return Array.from(files).some((path) => {
    if (path !== "onsyuri.js" && !path.endsWith("/onsyuri.js")) return false;
    const root = path.slice(0, -"onsyuri.js".length);
    return (
      files.has(`${root}onsyuri.wasm`) && files.has(`${root}onsyuri_index.json`)
    );
  });
}
