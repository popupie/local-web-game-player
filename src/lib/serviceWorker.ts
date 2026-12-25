const PLAYER_SERVICE_WORKER_VERSION = "player-sw-25";
const serviceWorkerUrl = `/player-sw.js?v=${PLAYER_SERVICE_WORKER_VERSION}`;
const reloadKey = `mz-player-isolation-reload:${PLAYER_SERVICE_WORKER_VERSION}`;
const reloadParam = "__mz_player_isolation";

function isCurrentWorker(worker: ServiceWorker | null): boolean {
  return worker?.scriptURL === new URL(serviceWorkerUrl, location.origin).href;
}

function reloadPlayerOnce(): boolean {
  if (!window.isSecureContext || window.top !== window) return false;
  try {
    if (sessionStorage.getItem(reloadKey)) return false;
    sessionStorage.setItem(reloadKey, "1");
    // Force a fresh navigation through the service worker instead of
    // inheriting the browser's hard-reload/bypass flags.
    const url = new URL(location.href);
    url.searchParams.set(reloadParam, PLAYER_SERVICE_WORKER_VERSION);
    window.location.replace(url.href);
    return true;
  } catch {
    // Storage may be disabled. Avoid an unguarded reload loop.
    return false;
  }
}

async function waitForPlayerController(): Promise<void> {
  const workers = navigator.serviceWorker;
  const current = () => isCurrentWorker(workers.controller);
  if (current()) return;
  await new Promise<void>((resolve, reject) => {
    const finish = () => {
      if (!current()) return;
      clearTimeout(timer);
      workers.removeEventListener("controllerchange", finish);
      resolve();
    };
    const timer = window.setTimeout(() => {
      workers.removeEventListener("controllerchange", finish);
      reject(
        new Error(
          "The game service worker did not take control. Reload the player and try again.",
        ),
      );
    }, 15000);
    workers.addEventListener("controllerchange", finish);
    finish();
  });
}

let registrationPromise:
  | Promise<ServiceWorkerRegistration | undefined>
  | undefined;

export function registerPlayerServiceWorker(): Promise<
  ServiceWorkerRegistration | undefined
> {
  return (registrationPromise ??= initializePlayerServiceWorker().catch(
    (error) => {
      registrationPromise = undefined;
      throw error;
    },
  ));
}

async function initializePlayerServiceWorker(): Promise<
  ServiceWorkerRegistration | undefined
> {
  if (!("serviceWorker" in navigator)) return undefined;
  const workers = navigator.serviceWorker;
  const registration = await workers.register(serviceWorkerUrl, { scope: "/" });

  // A hard refresh may bypass an already activated worker, leaving the app
  // without a controller even on a host whose response is isolated.
  if (
    !isCurrentWorker(workers.controller) &&
    isCurrentWorker(registration.active) &&
    registration.active?.state === "activated" &&
    reloadPlayerOnce()
  )
    return undefined;
  await waitForPlayerController();

  // A static host can lack COOP/COEP on the first navigation. The active
  // worker adds them to the next navigation, so reload once before launching
  // games. The marker prevents a loop on browsers that cannot isolate.
  if (!window.crossOriginIsolated && reloadPlayerOnce()) return undefined;
  if (window.crossOriginIsolated) {
    try {
      sessionStorage.removeItem(reloadKey);
    } catch {}
    const url = new URL(location.href);
    if (url.searchParams.has(reloadParam)) {
      url.searchParams.delete(reloadParam);
      history.replaceState(history.state, "", url.href);
    }
  }
  return registration;
}
