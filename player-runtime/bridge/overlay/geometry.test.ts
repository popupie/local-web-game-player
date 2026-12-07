import { afterEach, describe, expect, it, vi } from "vitest";
import { displayObjectIsVisible } from "./geometry";

describe("RPG Maker Pixi visibility", () => {
  afterEach(() => vi.unstubAllGlobals());

  it.each(["v2.2.9", "2.2.9"])(
    "keeps visible text in Pixi %s containers with renderable=false",
    (version) => {
      vi.stubGlobal("PIXI", { VERSION: version });
      const scene = { visible: true, renderable: false, alpha: 1 };
      const window = { visible: true, renderable: false, alpha: 1, parent: scene };
      const text = { visible: true, renderable: true, alpha: 1, parent: window };

      expect(displayObjectIsVisible(window)).toBe(true);
      expect(displayObjectIsVisible(text)).toBe(true);
      window.visible = false;
      expect(displayObjectIsVisible(text)).toBe(false);
      window.visible = true;
      scene.alpha = 0;
      expect(displayObjectIsVisible(text)).toBe(false);
    },
  );

  it.each([undefined, "4.8.9", "5.3.12"])(
    "honors renderable=false for modern or unknown Pixi versions (%s)",
    (version) => {
      vi.stubGlobal("PIXI", version ? { VERSION: version } : undefined);
      const window = { visible: true, renderable: false, alpha: 1 };
      const text = { visible: true, renderable: true, alpha: 1, parent: window };

      expect(displayObjectIsVisible(text)).toBe(false);
      window.renderable = true;
      text.renderable = false;
      expect(displayObjectIsVisible(text)).toBe(false);
      text.renderable = true;
      expect(displayObjectIsVisible(text)).toBe(true);
    },
  );
});
