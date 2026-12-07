import { afterEach, describe, expect, it, vi } from "vitest";
import { createOverlayRenderer } from "./renderer";
import { createOverlayState } from "./state";

describe("RPG Maker opening windows", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("keeps choices drawn during opening and removes them when closed", () => {
    const scene = {};
    let opening = true;
    const owner = {
      parent: scene,
      isClosed: () => true,
      isOpening: () => opening,
    };
    const entry = { owner, text: "ボイス無し" };
    const overlayState = createOverlayState();
    overlayState.entries.set("choice", entry);
    const removeEntry = vi.fn();
    let flush = () => {};
    vi.stubGlobal("window", { SceneManager: { _scene: scene } });
    vi.stubGlobal("requestAnimationFrame", (callback: () => void) => {
      flush = callback;
      return 1;
    });
    const renderer = createOverlayRenderer({
      cocosSourceIsVisible: vi.fn(),
      construct2SourceIsVisible: vi.fn(),
      construct2TextSegments: vi.fn(),
      domSourceIsVisible: vi.fn(),
      scaledCssLength: vi.fn(),
      overlayState,
      overlayIsActive: () => true,
      ensureOverlayDom() {},
      removeEntry,
    });

    renderer.scheduleFlush();
    flush();
    expect(removeEntry).not.toHaveBeenCalled();

    // Scene changes must not retain text from a window that is still opening.
    vi.stubGlobal("window", { SceneManager: { _scene: {} } });
    renderer.scheduleFlush();
    flush();
    expect(removeEntry).toHaveBeenCalledWith("choice", entry);
    removeEntry.mockClear();

    vi.stubGlobal("window", { SceneManager: { _scene: scene } });
    opening = false;
    renderer.scheduleFlush();
    flush();
    expect(removeEntry).toHaveBeenCalledWith("choice", entry);
  });
});
