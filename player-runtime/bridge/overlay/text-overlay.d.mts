interface PageRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface ContractStyleInput {
  fontFace?: string;
  fontSize?: number;
  lineHeight?: number;
  textAlign?: string;
  fontWeight?: string;
  letterSpacing?: string;
}

interface ContractEntry {
  rect:
    | (PageRect & { fontSize?: number; textRect?: { height: number } })
    | null;
  entry: ContractStyleInput & { text?: string };
}

export function hexColor(value?: unknown): string;
export function fontFamilyWithEmoji(face?: unknown): string;
export function textAlignFor(align?: unknown): "left" | "center" | "right";
export function normalizeOverlayText(text?: unknown): string;
export function unionPageRects(rects: unknown): PageRect | null;
export function buildContractStyle(
  input: ContractStyleInput,
): Record<string, string>;
export function contractViewModel(entries: ContractEntry[] | null): {
  rect: PageRect;
  text: string;
  style: Record<string, string>;
} | null;
