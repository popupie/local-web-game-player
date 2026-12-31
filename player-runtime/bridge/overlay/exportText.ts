// @ts-nocheck

// Read the export's positioned text contract. Older exports publish one
// rectangle; newer exports also publish the native line/layer rectangles.
export function createExportTextOverlayAdapter({
  engine,
  onReady,
  overlayIsActive,
  overlayState,
  removeEntry,
  upsertEntry,
}) {
  let source = null;
  let frame = 0;
  let installed = false;
  const prefix = engine + ":message:";
  const isNscripter = engine === "nscripter";
  const isRgss = engine === "rgss";
  const selector = isRgss
    ? "#rgsstools-text"
    : isNscripter
      ? "#nscriptools-text, #krkrtools-text"
      : "#krkrtools-text";

  function scheduleScan() {
    if (frame || !source) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      scan();
    });
  }

  function sourceEntries(text) {
    const layout = isRgss
      ? source.dataset.rgsstoolsEntries
      : (source.dataset.nscriptoolsEntries ?? source.dataset.krkrtoolsEntries);
    if (layout !== undefined) {
      try {
        const entries = JSON.parse(layout);
        if (Array.isArray(entries)) return entries;
      } catch {}
    }
    const rect = source.getBoundingClientRect();
    if (!rect.width || !rect.height) return [];
    return [{ text, rect, style: getComputedStyle(source) }];
  }

  function scan() {
    if (!overlayIsActive()) return;
    const text = String(source?.textContent || "").replace(/\r\n?/gu, "\n");
    const canvas = document.querySelector("#canvas, canvas");
    const retained = new Set();
    const showingHistory =
      (source.dataset.nscriptoolsHistory ?? source.dataset.krkrtoolsHistory) ===
      "true";
    if (text.trim() && canvas) {
      for (const [index, item] of sourceEntries(text).entries()) {
        if (!item?.text || !item.rect || !item.style) continue;
        const { rect, style } = item;
        if (
          ![rect.left, rect.top, rect.width, rect.height].every(
            Number.isFinite,
          ) ||
          rect.width <= 0 ||
          rect.height <= 0
        )
          continue;
        const key = prefix + index;
        const padding = String(style.padding || "0px").split(/\s+/);
        retained.add(key);
        upsertEntry(key, {
          domSource: canvas,
          domRect: rect,
          text: item.text,
          logText: text,
          skipTextLog: showingHistory || retained.size !== 1,
          exportText: true,
          nativeLine: Boolean(item.nativeLine),
          inkBounds: item.inkBounds === true,
          fontSize: Number.parseFloat(style.fontSize) || 17,
          fontFace: style.fontFamily || "system-ui",
          fontStyle: style.fontStyle,
          fontWeight: style.fontWeight,
          lineHeightCss: style.lineHeight,
          letterSpacing: style.letterSpacing,
          textAlign: style.textAlign,
          writingMode: style.writingMode,
          whiteSpace: style.whiteSpace || "pre-wrap",
          overflowWrap: style.overflowWrap || "anywhere",
          paddingTop: style.paddingTop || padding[0],
          paddingRight: style.paddingRight || padding[1] || padding[0],
          paddingBottom: style.paddingBottom || padding[2] || padding[0],
          paddingLeft:
            style.paddingLeft || padding[3] || padding[1] || padding[0],
        });
      }
    }
    for (const [key, entry] of overlayState.entries) {
      if (key.startsWith(prefix) && !retained.has(key)) removeEntry(key, entry);
    }
  }

  function install() {
    if (installed) return;
    installed = true;
    if (isRgss) window.rgsstoolsTextHost = true;
    if (isNscripter) window.nscriptoolsTextHost = true;
    const style = document.createElement("style");
    style.textContent =
      selector +
      "{opacity:0!important;pointer-events:none!important;user-select:none!important}";
    document.documentElement.appendChild(style);
    const attach = () => {
      source = document.querySelector(selector);
      if (!source) return false;
      if (isNscripter) window.nscriptoolsTextContract = true;
      source.setAttribute("aria-hidden", "true");
      observer.disconnect();
      observer.observe(source, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: [
          "style",
          "class",
          "hidden",
          "data-rgsstools-entries",
          "data-nscriptools-entries",
          "data-nscriptools-history",
          "data-krkrtools-entries",
          "data-krkrtools-history",
        ],
      });
      const resize = new ResizeObserver(scheduleScan);
      resize.observe(source);
      window.addEventListener("resize", scheduleScan);
      onReady?.();
      scheduleScan();
      return true;
    };
    const observer = new MutationObserver(() =>
      source ? scheduleScan() : attach(),
    );
    if (!attach())
      observer.observe(document.documentElement, {
        childList: true,
        subtree: true,
      });
  }

  return { install, scheduleScan, available: () => Boolean(source) };
}
