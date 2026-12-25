// @ts-nocheck

import { TEXT_LOG_DELAY_MS } from "@/player-runtime/bridge/constants";
import { textLogDedupeKey } from "@/shared/text";
import {
  cocosSourceIsVisible,
  createCocosOverlayAdapter,
} from "@/player-runtime/engines/cocos/overlay";
import {
  construct2SourceIsVisible,
  construct2TextSegments,
  createConstruct2OverlayAdapter,
} from "@/player-runtime/engines/construct2/overlay";
import { createRpgMakerOverlay } from "@/player-runtime/engines/rpgmaker_mvmz/overlay";
import { createNscripterOverlayAdapter } from "@/player-runtime/engines/nscripter/overlay";
import { createExportTextOverlayAdapter } from "@/player-runtime/bridge/overlay/exportText";
import {
  createTyranoOverlayAdapter,
  domSourceIsVisible,
  scaledCssLength,
} from "@/player-runtime/engines/tyrano/overlay";
import { createOverlayInputController } from "@/player-runtime/bridge/overlay/inputGuard";
import { createOverlayRenderer } from "@/player-runtime/bridge/overlay/renderer";
import { createOverlayState } from "@/player-runtime/bridge/overlay/state";
import { OVERLAY_STYLES } from "@/player-runtime/bridge/overlay/styles";
import { contractViewModel } from "@/player-runtime/bridge/overlay/text-overlay.mjs";

export function createTextOverlayBridge({
  config,
  postParentMessage,
  settings,
}) {
  // KAG3/XP3 exports ship their own zero-paint #krkrtools-text contract
  // element and controls; the player observes it and renders the visible
  // overlay itself, never owning the contract element or the game hooks.
  const isKirikiri = config.engine === "kirikiri";
  const overlayState = createOverlayState();
  const {
    clearGuardState,
    dictionaryGuardActive,
    focusGameTarget,
    installDictionaryGuardInputHooks,
    installOverlayFocusReturn,
  } = createOverlayInputController({
    overlayState,
    postParentMessage,
    settings,
  });
  const {
    entryIsVisible,
    ownerBelongsToScene,
    refreshRpgMakerFontMetrics,
    scheduleFlush,
  } = createOverlayRenderer({
    cocosSourceIsVisible,
    construct2SourceIsVisible,
    construct2TextSegments,
    domSourceIsVisible,
    ensureOverlayDom,
    overlayIsActive,
    overlayState,
    removeEntry,
    scaledCssLength,
    onFlush: isKirikiri ? undefined : updateContractElement,
  });
  const { install: installRpgMakerOverlayHooks } = createRpgMakerOverlay({
    entryIsVisible,
    overlayIsActive,
    overlayState,
    ownerBelongsToScene,
    refreshRpgMakerFontMetrics,
    removeEntry,
    scheduleFlush,
    upsertEntry,
  });
  const { install: installCocosOverlayHooks } = createCocosOverlayAdapter({
    domSourceId,
    ensureOverlayDom,
    overlayIsActive,
    overlayState,
    removeEntry,
    scheduleFlush,
    upsertEntry,
  });
  const { install: installConstruct2OverlayHooks } =
    createConstruct2OverlayAdapter({
      domSourceId,
      overlayIsActive,
      overlayState,
      removeEntry,
      upsertEntry,
    });
  const {
    install: installTyranoOverlayHooks,
    scheduleScan: scheduleTyranoScan,
  } = createTyranoOverlayAdapter({
    domSourceId,
    overlayIsActive,
    overlayState,
    removeEntry,
    scheduleFlush,
    upsertEntry,
  });
  const {
    install: installNscripterOverlayHooks,
    refresh: refreshNscripterOverlay,
    available: nscripterTranscriptAvailable,
  } = createNscripterOverlayAdapter({
    config,
    ensureOverlayDom,
    overlayIsActive,
    overlayState,
    postParentMessage,
    onReady: announceTextOverlay,
  });
  const {
    install: installExportTextOverlayHooks,
    available: exportTextOverlayAvailable,
    scheduleScan: scheduleExportTextScan,
  } = createExportTextOverlayAdapter({
    engine: config.engine,
    onReady: announceTextOverlay,
    overlayIsActive,
    overlayState,
    removeEntry,
    upsertEntry,
  });

  function announceTextOverlay() {
    postParentMessage({
      type: "overlay-availability",
      gameId: config.gameId,
      available: true,
    });
  }

  function ensureOverlayDom() {
    if (!overlayState.style) {
      overlayState.style = document.createElement("style");
      overlayState.style.textContent = OVERLAY_STYLES;
      document.documentElement.appendChild(overlayState.style);
    }

    if (!overlayState.root) {
      overlayState.root = document.createElement("div");
      overlayState.root.id = "mz-player-text-overlay";
      document.documentElement.appendChild(overlayState.root);
      installOverlayFocusReturn();
    }

    // The KAG3/XP3 export owns its own zero-paint #krkrtools-text element;
    // the player never creates a competing contract element for it. NScripter
    // exports with the text hook own theirs too (globalThis.nscriptoolsTextContract),
    // so the player must not create a competing one either; the export-text
    // adapter observes the export's element instead.
    if (
      !isKirikiri &&
      config.engine !== "nscripter" &&
      !overlayState.contractElement
    ) {
      overlayState.contractElement = document.createElement("div");
      overlayState.contractElement.id = "krkrtools-text";
      overlayState.contractElement.setAttribute("aria-hidden", "true");
      overlayState.contractElement.setAttribute("data-krkrtools-contract", "1");
      document.documentElement.appendChild(overlayState.contractElement);
    }
  }

  // Zero-paint contract element: the same exact-place #krkrtools-text signal
  // krkrtools exposes for KAG3/XP3 games, rendered here for the player's own
  // visible overlay. It paints nothing (opacity:0, pointer-events:none) so the
  // visible overlay is the only glyph source; the contract stays readable for
  // hosts and readers to force-hide and read rect/textContent/style.
  function updateContractElement(visibleContract) {
    const contract = overlayState.contractElement;
    if (!contract) return;
    const view = contractViewModel(visibleContract);
    if (!view) {
      contract.classList.remove("krkrtools-text-active");
      contract.style.display = "none";
      contract.textContent = "";
      return;
    }
    const { rect, text, style } = view;
    contract.style.left = `${Math.round(rect.left * 2) / 2}px`;
    contract.style.top = `${Math.round(rect.top * 2) / 2}px`;
    contract.style.width = `${Math.max(1, Math.round(rect.width * 2) / 2)}px`;
    contract.style.height = `${Math.max(1, Math.round(rect.height * 2) / 2)}px`;
    contract.style.fontFamily = style.fontFamily;
    contract.style.fontSize = style.fontSize;
    contract.style.lineHeight = style.lineHeight;
    contract.style.fontWeight = style.fontWeight;
    contract.style.letterSpacing = style.letterSpacing;
    contract.style.color = style.color;
    contract.style.textAlign = style.textAlign;
    contract.style.whiteSpace = style.whiteSpace;
    contract.style.overflowWrap = style.overflowWrap;
    contract.style.boxSizing = style.boxSizing;
    contract.style.opacity = style.opacity;
    contract.style.pointerEvents = style.pointerEvents;
    contract.style.userSelect = style.userSelect;
    if (contract.textContent !== text) contract.textContent = text;
    contract.setAttribute("aria-hidden", "true");
    contract.classList.add("krkrtools-text-active");
    contract.style.display = "block";
  }

  function refreshOverlayClasses() {
    ensureOverlayDom();
    const active = overlayIsActive();
    overlayState.root.classList.toggle("mz-player-text-overlay-active", active);
    overlayState.root.classList.toggle(
      "mz-player-text-overlay-readable",
      settings.readableOverlay,
    );
    overlayState.root.classList.toggle(
      "mz-player-text-overlay-reader",
      settings.readerMode,
    );
    if (!active) {
      clearOverlayEntries();
      clearGuardState();
    }
    scheduleTyranoScan();
    refreshNscripterOverlay();
    scheduleExportTextScan();
    scheduleFlush();
  }

  function overlayIsActive() {
    return (
      settings.overlayEnabled || settings.readableOverlay || settings.readerMode
    );
  }

  function domSourceId(source) {
    let id = overlayState.domSourceIds.get(source);
    if (!id) {
      id = overlayState.nextDomSourceId++;
      overlayState.domSourceIds.set(source, id);
    }
    return id;
  }

  function removeEntry(key, entry) {
    if (entry) forgetLineGroupsForEntry(key);
    if (entry.element) entry.element.remove();
    overlayState.entries.delete(key);
  }

  function forgetLineGroupsForEntry(entryKey) {
    for (const [key, group] of overlayState.lineGroups) {
      if (group.entryKey === entryKey) overlayState.lineGroups.delete(key);
    }
  }

  function clearOverlayEntries() {
    if (overlayState.root) overlayState.root.replaceChildren();
    overlayState.entries.clear();
    overlayState.lineGroups.clear();
    for (const timer of overlayState.textLogTimers.values())
      window.clearTimeout(timer);
    overlayState.textLogTimers.clear();
    overlayState.textLogValues.clear();
    overlayState.raf = 0;
  }

  function upsertEntry(key, next) {
    const current = overlayState.entries.get(key) || {};
    const textChanged = current.text !== next.text;
    const logTextChanged = current.logText !== next.logText;
    Object.assign(current, next);
    overlayState.entries.set(key, current);
    if (textChanged || logTextChanged) scheduleTextLog(key, current);
    scheduleFlush();
  }

  function scheduleTextLog(key, entry) {
    if (entry.skipTextLog) return;
    if (!entryIsLoggable(entry)) return;
    const text = String(entry.logText ?? entry.text ?? "");
    const dedupeKey = textLogDedupeKey(text);
    if (!dedupeKey) return;

    replaceTextLogTimer(key, () => {
      overlayState.textLogTimers.delete(key);
      if (overlayState.textLogValues.get(key) === dedupeKey) return;
      overlayState.textLogValues.set(key, dedupeKey);
      postParentMessage({
        type: "text-log",
        gameId: config.gameId,
        text,
        at: Date.now(),
      });
    });
  }

  function replaceTextLogTimer(key, callback) {
    const existing = overlayState.textLogTimers.get(key);
    if (existing) window.clearTimeout(existing);
    const timer = window.setTimeout(callback, TEXT_LOG_DELAY_MS);
    overlayState.textLogTimers.set(key, timer);
  }

  function entryIsLoggable(entry) {
    if (entry?.domSource || entry?.constructSource || entry?.cocosSource)
      return true;
    const name = entry?.owner?.constructor?.name || "";
    return /^(Window_Message|Window_ChoiceList|Window_NameBox|Window_ScrollText)$/.test(
      name,
    );
  }

  return {
    clearGuardState,
    dictionaryGuardActive,
    ensureOverlayDom,
    exportTextOverlayAvailable,
    nscripterTranscriptAvailable,
    focusGameTarget,
    installExportTextOverlayHooks,
    installDictionaryGuardInputHooks,
    installConstruct2OverlayHooks,
    installCocosOverlayHooks,
    installNscripterOverlayHooks,
    installRpgMakerOverlayHooks,
    installTyranoOverlayHooks,
    refreshOverlayClasses,
    scheduleFlush,
  };
}
