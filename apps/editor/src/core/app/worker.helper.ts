import type { TNullable } from "@eoussama/core";

import type { IToastAction } from "../types/toast.type.ts";

import { isNil, tryCatch } from "@eoussama/core";
import { t } from "@satd/language";
import { useAppStore } from "../../state/app.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { HELD_MESSAGE, SERVE_MESSAGE, TAKE_OVER_MESSAGE, UPDATE_LOOK_INTERVAL, WORKER_FILE } from "../consts/worker.const.ts";
import { EOfflineStatus } from "../enums/offline-status.enum.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { keepLanguage } from "../language/keep.helper.ts";
import { hasOnlyHere, keepEveryChange } from "../project/autosave.helper.ts";
import { saveProjectFile, settleFile } from "../project/file.helper.ts";
import { findWork, listLoaded } from "../tabs/work.helper.ts";
import { notify } from "../toast/toast.helper.ts";



/**
 * @description
 * The registration of the editor's worker while it is watched, or null before the browser took it and where it took none
 */
let registration: TNullable<ServiceWorkerRegistration> = null;

/**
 * @description
 * Whether the user asked for the editor to be reloaded into the new version, and the worker that waits was asked to take over.
 * Only then is the page reloaded as a worker takes over: nothing reloads by itself.
 */
let reloading = false;

/**
 * @description
 * Keep everything that was done in every project that is loaded, for the page to go. Where a project can be kept nowhere else than in this window,
 * that is said, with a way to save it to a file.
 *
 * @returns A promise that settles with whether the page can go
 */
async function keepEverything(): Promise<boolean> {
  for (const id of listLoaded()) {
    await keepEveryChange(id);

    if (hasOnlyHere(id)) {
      const what = useTabsStore.getState().tabs.length > 1 ? findWork(id)?.document.history.present.state.name ?? "" : t("app.worker.theProject");

      notify(t("app.satdWasNotReloadedThisBrowserCould", { what }), { tone: EToastTone.ERROR, action: { label: t("app.saveToAFile"), run: () => void saveProjectFile(false, id) } });

      return false;
    }

    if (!await settleFile(id)) {
      return false;
    }
  }

  return true;
}

/**
 * @description
 * Open the editor again with everything kept, in the version it is. A project that can be kept nowhere else has it stay as it is, which is said.
 *
 * @returns A promise that settles with whether the page is being opened again
 */
export async function reloadEditor(): Promise<boolean> {
  const isKept = await keepEverything();

  if (isKept) {
    window.location.reload();
  }

  return isKept;
}

/**
 * @description
 * Reload the editor into the new version that waits, which is the one way a new version takes over while the editor is open.
 *
 * - What the browser has yet to keep of the projects that are open is kept first, and their files are settled, which the user may stop at.
 *   Changes the browser could not keep and no file has would be lost: the editor is not reloaded over them.
 * - The worker that waits is then asked to take over, and the page is reloaded once it has.
 *   It refuses while another window of the editor is open, whose files would go with the old version: that is said, with the way
 *   to ask again once that window is closed, and nothing changes.
 * - With no worker waiting, the page is reloaded as it is.
 *
 * @returns A promise that settles once the worker was asked, the page is being reloaded, or the editor stays as it is
 */
export async function reloadIntoUpdate(): Promise<void> {
  if (!await keepEverything()) {
    return;
  }

  const waiting = registration?.waiting ?? null;

  if (waiting === null) {
    window.location.reload();

    return;
  }

  reloading = true;
  waiting.postMessage(TAKE_OVER_MESSAGE);
}

/**
 * @description
 * What a toast about the new version offers: to reload the editor into it
 */
const RELOAD_ACTION: IToastAction = { label: t("app.worker.reload"), run: () => void reloadIntoUpdate() };

/**
 * @description
 * Have the browser keep the editor itself, so that it opens at once and with no network, and tell the app store how that goes.
 *
 * - The service worker of the build is registered. Only the editor as it is published has one:
 *   the development server serves files that change with every edit.
 * - Once a worker serves the page the browser keeps the editor, which the first time is said in a toast, quietly.
 * - A page the browser loaded past the worker, as it does when the user has it reload everything, asks to be served by it:
 *   a new version waits only for the windows a worker serves, and would take the files of this one with it.
 * - A new version is looked for in the background as the editor opens, and again when its window comes back
 *   after a long time. One that is found is kept beside the one that shows, and waits: that is said once,
 *   in the app store and in a toast that offers to reload. With no network there is nothing to find, and nothing is said.
 * - The page is reloaded when a worker takes over because the user asked for it here, and never otherwise.
 * - A browser that has no service workers, refuses this one, hands back nothing or fails to install the first one
 *   keeps nothing. Only the app store is told: the editor works as a page all the same.
 *
 * @returns Stops the watching
 */
export function watchWorker(): () => void {
  const stops: Array<() => void> = [];
  let watched = import.meta.env.PROD;
  let looked = 0;

  /**
   * @description
   * Listen to something until the watching stops
   *
   * @param target - What is listened to
   * @param type - The kind of event that is listened for
   * @param listener - What is told of each event
   */
  const listen = (target: EventTarget, type: string, listener: (event: Event) => void): void => {
    target.addEventListener(type, listener);
    stops.push(() => target.removeEventListener(type, listener));
  };

  /**
   * @description
   * Say that a new version of the editor waits, once: in the app store, and in a toast that offers to reload into it
   */
  const announce = (): void => {
    if (!useAppStore.getState().update) {
      useAppStore.getState().announce();
      notify(t("app.aNewVersionOfSatdIsReady"), { action: RELOAD_ACTION });
    }
  };

  /**
   * @description
   * Look for a new version of the editor, in the background. The browser tells the registration of one it finds.
   * A look that got no answer does not count: a computer that wakes up has its window back before its network.
   *
   * @param found - The registration of the worker
   * @returns A promise that settles once the server was asked, or could not be
   */
  const look = async (found: ServiceWorkerRegistration): Promise<void> => {
    looked = Date.now();

    const [error] = await tryCatch<Error, unknown>(async () => found.update());

    if (error !== null) {
      looked = 0;
    }
  };

  /**
   * @description
   * Follow a worker that is being installed until it is, or failed to be.
   * One that is installed beside a worker that is there is a new version, which waits.
   * One that fails with none before it leaves the browser with nothing of the editor.
   *
   * @param worker - The worker that is being installed
   * @param found - The registration the worker is part of
   */
  const follow = (worker: ServiceWorker, found: ServiceWorkerRegistration): void => {
    listen(worker, "statechange", () => {
      if (worker.state === "installed" && found.active !== null) {
        announce();
      }

      if (worker.state === "redundant" && found.active === null) {
        useAppStore.getState().report(EOfflineStatus.FAILED);
      }
    });
  };

  /**
   * @description
   * Register the worker, and follow what becomes of it
   *
   * @returns A promise that settles once a worker serves the page, or the worker could not be registered
   */
  const register = async (): Promise<void> => {
    const [error, found] = await tryCatch<Error, TNullable<ServiceWorkerRegistration>>(async () => navigator.serviceWorker.register(`./${WORKER_FILE}`));

    if (!watched) {
      return;
    }

    if (error !== null || isNil(found)) {
      useAppStore.getState().report(EOfflineStatus.FAILED);

      return;
    }

    const first = found.active === null;

    registration = found;

    if (navigator.serviceWorker.controller === null) {
      found.active?.postMessage(SERVE_MESSAGE);
    }

    listen(found, "updatefound", () => {
      if (found.installing !== null) {
        follow(found.installing, found);
      }
    });

    if (found.installing !== null) {
      follow(found.installing, found);
    }

    // A worker that waits behind another as the editor opens is a new version that was found on an earlier visit.
    if (found.waiting !== null && !first) {
      announce();
    }

    // The first worker was fetched this very moment, and there is nothing newer to look for yet.
    if (first) {
      looked = Date.now();
    }
    else {
      void look(found);
    }

    listen(document, "visibilitychange", () => {
      if (document.visibilityState === "visible" && Date.now() - looked >= UPDATE_LOOK_INTERVAL) {
        void look(found);
      }
    });

    // A worker also takes over the first time the editor opens, and when another window had it do so: neither reloads this one.
    listen(navigator.serviceWorker, "controllerchange", () => {
      if (reloading) {
        window.location.reload();
      }
      else {
        void keepLanguage();
      }
    });

    listen(navigator.serviceWorker, "message", (event) => {
      if ((event as MessageEvent).data === HELD_MESSAGE) {
        reloading = false;
        notify(t("app.satdIsOpenInAnotherTabOr"), { tone: EToastTone.ERROR, action: RELOAD_ACTION });
      }
    });

    await navigator.serviceWorker.ready;

    if (watched) {
      useAppStore.getState().report(EOfflineStatus.READY);

      if (first) {
        notify(t("app.satdNowWorksWithNoNetwork"));
      }
    }
  };

  if (watched) {
    void register();
  }

  return () => {
    watched = false;
    registration = null;
    reloading = false;
    stops.forEach(stop => stop());
  };
}
