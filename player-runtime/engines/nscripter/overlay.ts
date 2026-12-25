interface TextRecord {
  text: string;
  label?: string;
}

interface NscripterWindow extends Window {
  nscriptoolsText?: () => TextRecord[];
  nscriptertoolsText?: () => TextRecord[];
  nscriptoolsTextContract?: boolean;
}

interface OverlayOptions {
  config: { gameId: string; engine?: string; nscripterTextHook?: boolean };
  ensureOverlayDom(): void;
  overlayIsActive(): boolean;
  onReady(): void;
  overlayState: { root: HTMLElement | null };
  postParentMessage(message: {
    type: "text-log";
    gameId: string;
    text: string;
    at: number;
  }): void;
}

export function createNscripterOverlayAdapter({
  config,
  ensureOverlayDom,
  overlayIsActive,
  onReady,
  overlayState,
  postParentMessage,
}: OverlayOptions) {
  const supported =
    config.engine === "nscripter" && config.nscripterTextHook === true;
  let installed = false;
  let latestText = "";
  let lastLoggedText = "";
  let element: HTMLDivElement | null = null;

  function transcriptReader() {
    const source = window as NscripterWindow;
    return source.nscriptoolsText ?? source.nscriptertoolsText;
  }

  function available() {
    return supported && typeof transcriptReader() === "function";
  }

  function refresh() {
    if (
      !supported ||
      !overlayIsActive() ||
      (window as NscripterWindow).nscriptoolsTextContract
    )
      return;
    if (!latestText) {
      const records = transcriptReader()?.();
      if (Array.isArray(records)) latestText = recordText(records.at(-1));
    }
    if (!latestText) return;

    if (latestText !== lastLoggedText) {
      lastLoggedText = latestText;
      postParentMessage({
        type: "text-log",
        gameId: config.gameId,
        text: latestText,
        at: Date.now(),
      });
    }

    const canvas = document.querySelector("canvas");
    const rect = canvas?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) {
      element?.remove();
      return;
    }
    ensureOverlayDom();
    if (!element || element.parentElement !== overlayState.root) {
      element = document.createElement("div");
      element.className =
        "mz-player-text-overlay-entry mz-player-text-overlay-entry-nscripter";
      overlayState.root?.appendChild(element);
    }
    element.textContent = latestText;
    element.dataset.gameText = latestText;
    element.setAttribute("aria-label", latestText);
    // The transcript hook has no glyph coordinates. Use a reader panel over the canvas.
    element.style.left = `${rect.left + rect.width * 0.04}px`;
    element.style.bottom = `${window.innerHeight - rect.bottom + rect.height * 0.04}px`;
    element.style.width = `${rect.width * 0.92}px`;
    element.style.maxHeight = `${rect.height * 0.4}px`;
    element.style.fontSize = `${Math.max(12, Math.min(28, rect.width / 32))}px`;
  }

  function install() {
    if (!supported || installed) return;
    installed = true;
    window.addEventListener("nscriptertext", (event) => {
      const text = recordText((event as CustomEvent<unknown>).detail);
      if (!text) return;
      latestText = text;
      refresh();
    });
    window.addEventListener("resize", refresh);
    const observeCanvas = () => {
      const canvas = document.querySelector("canvas");
      if (canvas) new ResizeObserver(refresh).observe(canvas);
      if (available()) onReady();
      refresh();
    };
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", observeCanvas, {
        once: true,
      });
    } else {
      observeCanvas();
    }
  }

  return { install, refresh, available };
}

function recordText(record: unknown): string {
  if (!record || typeof record !== "object" || !("text" in record)) return "";
  return typeof record.text === "string" ? record.text.trim() : "";
}
