// Pure krkrtools text-overlay geometry and style helpers.
//
// These mirror the exact same helpers krkrtools ships in
// src/web/text-overlay.mjs (the same place, same font, same emoji fallback,
// same spacing, same zero-paint contract element) so the RPG MV MZ Browser
// Player shares the one tested source of truth for the overlay contract.
// They are DOM-free so they can be unit-tested in plain Node.

// Full hex color, e.g. 16777215 -> "#ffffff". Unknown values fall back to
// the engine's default text color (white) so a missing layer color never
// hides the text.
export function hexColor(chColor) {
  if (chColor === null || chColor === undefined || chColor === "")
    return "#ffffff";
  const n = Number(chColor);
  if (!Number.isFinite(n)) return "#ffffff";
  const v = Math.max(0, Math.min(0xffffff, Math.round(n)));
  return "#" + v.toString(16).padStart(6, "0");
}

// The game may name a font the browser cannot load (e.g. a Windows face).
// Insert emoji fonts before the generic fallback so emoji always render as
// emoji, exactly as the engine draws them.
export function fontFamilyWithEmoji(face) {
  const trimmed = typeof face === "string" ? face.trim() : "";
  const family = trimmed ? '"' + trimmed.split('"').join('\\"') + '"' : "";
  const emoji = [
    '"Apple Color Emoji"',
    '"Segoe UI Emoji"',
    '"Noto Color Emoji"',
    '"Noto Sans Symbols 2"',
  ];
  return [family, ...emoji, "serif"].filter(Boolean).join(", ");
}

// Engine alignment: -1 = left, 0 = center, 1 = right.
export function textAlignFor(align) {
  const n = Number(align);
  if (n === 0) return "center";
  if (n === 1) return "right";
  return "left";
}

// Normalize CRLF / CR line endings so the contract textContent is stable.
export function normalizeOverlayText(text) {
  return String(text ?? "").replace(/\r\n?/gu, "\n");
}

// Union of already-page-pixel rects (the player's toPageRect output). Returns
// null when there is no usable rect, so the caller never invents a position.
export function unionPageRects(rects) {
  if (!Array.isArray(rects) || !rects.length) return null;
  let left = Infinity,
    top = Infinity,
    right = -Infinity,
    bottom = -Infinity;
  for (const rect of rects) {
    const l = Number(rect?.left),
      t = Number(rect?.top);
    const w = Number(rect?.width),
      h = Number(rect?.height);
    if (
      !Number.isFinite(l) ||
      !Number.isFinite(t) ||
      !Number.isFinite(w) ||
      !Number.isFinite(h)
    )
      continue;
    if (w <= 0 || h <= 0) continue;
    left = Math.min(left, l);
    top = Math.min(top, t);
    right = Math.max(right, l + w);
    bottom = Math.max(bottom, t + h);
  }
  if (
    !Number.isFinite(left) ||
    !Number.isFinite(top) ||
    right <= left ||
    bottom <= top
  )
    return null;
  return { left, top, width: right - left, height: bottom - top };
}

// Compute the zero-paint contract element's computed style from the leading
// text-bearing entry. The contract element paints nothing (opacity:0), so the
// color is intentionally transparent rather than an invented game color.
export function buildContractStyle({
  fontFace,
  fontSize,
  lineHeight,
  textAlign,
  fontWeight,
  letterSpacing,
}) {
  const size = Number(fontSize) > 0 ? Number(fontSize) : 17;
  const line =
    Number(lineHeight) > 0 ? Number(lineHeight) : Math.max(1, size * 1.5);
  return {
    fontFamily: fontFamilyWithEmoji(
      typeof fontFace === "string" ? fontFace.trim() : "",
    ),
    fontSize: `${size}px`,
    lineHeight: `${line}px`,
    fontWeight:
      fontWeight === "700" ||
      fontWeight === "800" ||
      fontWeight === "900" ||
      fontWeight === "bold"
        ? "700"
        : "400",
    letterSpacing: typeof letterSpacing === "string" ? letterSpacing : "0px",
    color: "transparent",
    textAlign: ["left", "center", "right"].includes(textAlign)
      ? textAlign
      : "left",
    whiteSpace: "pre-wrap",
    overflowWrap: "anywhere",
    boxSizing: "border-box",
    opacity: "0",
    pointerEvents: "none",
    userSelect: "none",
  };
}

// Pure view-model for the #krkrtools-text contract element. Given the visible
// overlay entries ({ rect, entry }), returns the exact rect, normalized text
// and computed-style view-model, or null when there is nothing truthful to show.
// This is DOM-free so it can be unit-tested in plain Node.
export function contractViewModel(visibleContract) {
  const entries = Array.isArray(visibleContract) ? visibleContract : [];
  const rects = entries.map((item) => item?.rect).filter(Boolean);
  const rect = unionPageRects(rects);
  const text = normalizeOverlayText(
    entries
      .map((item) => String(item?.entry?.text ?? ""))
      .filter((value) => value.trim())
      .join("\n"),
  );
  if (!rect || !text) return null;
  const lead = entries[0]?.entry || null;
  const leadRect = entries[0]?.rect || rect;
  const lineHeight = leadRect?.textRect?.height ?? rect.height;
  const style = buildContractStyle({
    fontFace: lead?.fontFace,
    fontSize: leadRect?.fontSize ?? rect.fontSize,
    lineHeight,
    textAlign: lead?.textAlign,
    fontWeight: lead?.fontWeight,
    letterSpacing: lead?.letterSpacing,
  });
  return { rect, text, style };
}
