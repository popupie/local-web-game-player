// @ts-nocheck

import {
  createParentBridge,
  postParent,
} from "@/player-runtime/bridge/parentBridge";
import { createSettingsStore } from "@/player-runtime/bridge/settings";
import { patchLocalStorage } from "@/player-runtime/bridge/storageNamespace";
import { createTextOverlayBridge } from "@/player-runtime/bridge/overlay";
import { createViewportBridge } from "@/player-runtime/bridge/viewport";
import { installRpgMakerEncryptionFallback } from "@/player-runtime/engines/rpgmaker_mvmz/encryption";
import { installConstruct2SaveImportBridge } from "@/player-runtime/engines/construct2/saveImport";
import { trackIndexedDbDatabases } from "@/shared/indexedDbSaveTracking";

(() => {
  const config = window.__MZ_PLAYER_BRIDGE__;
  if (!config || !config.gameId || window.__mzPlayerBridgeInstalled) return;
  window.__mzPlayerBridgeInstalled = true;

  const settings = createSettingsStore(config.settings);
  const postParentMessage = postParent;
  const prefix = `mz-player:${config.gameId}:`;

  if (config.engine === "rgss")
    window.rgsstoolsSaveDatabase = "rgsstools-saves";
  trackIndexedDbDatabases(prefix);
  patchLocalStorage(prefix);
  if (config.engine === "construct-2") {
    installConstruct2SaveImportBridge(config.gameId);
  }

  const overlay = createTextOverlayBridge({
    config,
    postParentMessage,
    settings,
  });
  const viewport = createViewportBridge({
    postParentMessage,
    engine: config.engine,
    scheduleFlush: overlay.scheduleFlush,
  });
  const usesExportOverlay =
    config.engine === "kirikiri" || config.engine === "rgss";
  const parent = createParentBridge({
    engine: config.engine,
    overlayAvailable: () => {
      if (usesExportOverlay) return overlay.exportTextOverlayAvailable();
      if (config.engine === "nscripter")
        return (
          overlay.exportTextOverlayAvailable() ||
          overlay.nscripterTranscriptAvailable()
        );
      return true;
    },
    gameId: config.gameId,
    overlay,
    postParentMessage,
    settings,
    viewport,
  });

  parent.installReservedKeys();
  parent.installMessageBridge();
  parent.installErrorBridge();
  parent.installGameTitleBridge();
  viewport.installViewportBridge();
  installRpgMakerEncryptionFallback();
  overlay.ensureOverlayDom();
  // These engines publish positioned text through their own elements.
  if (usesExportOverlay || config.engine === "nscripter") {
    overlay.installExportTextOverlayHooks();
  }
  if (!usesExportOverlay) {
    // The RPG Maker, Tyrano, Construct 2 / Cocos hooks apply to the remaining
    // engines. The NScripter reader-panel hook stays as the fallback for
    // old-style exports that do not own the contract element; it is gated on
    // the absence of globalThis.nscriptoolsTextContract.
    overlay.installRpgMakerOverlayHooks();
    overlay.installTyranoOverlayHooks();
    overlay.installConstruct2OverlayHooks();
    overlay.installCocosOverlayHooks();
    overlay.installNscripterOverlayHooks();
  }
  overlay.installDictionaryGuardInputHooks();
  overlay.refreshOverlayClasses();
  parent.postStatus();
})();
