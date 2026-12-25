import type { TNullable } from "@eoussama/core";

import { isNil, tryCatch } from "@eoussama/core";
import { useAppStore } from "../../state/app.state.ts";
import { UPDATE_LOOK_INTERVAL, WORKER_FILE } from "../consts/worker.const.ts";
import { EOfflineStatus } from "../enums/offline-status.enum.ts";
import { notify } from "../toast/toast.helper.ts";



/**
 * @description
 * Have the browser keep the editor itself, so that it opens at once and with no network, and tell the app store how that goes.
 *
 * - The service worker of the build is registered. Only the editor as it is published has one:
 *   the development server serves files that change with every edit.
 * - Once a worker serves the page the browser keeps the editor, which the first time is said in a toast, quietly.
 * - A new version is looked for in the background as the editor opens, and again when its window comes back
 *   after a long time. One that is found is kept beside the one that shows, and the app store is told that it waits.
 *   With no network there is nothing to find, and nothing is said.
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
   * Look for a new version of the editor, in the background. The browser tells the registration of one it finds.
   *
   * @param registration - The registration of the worker
   */
  const look = (registration: ServiceWorkerRegistration): void => {
    looked = Date.now();
    void tryCatch<Error, unknown>(async () => registration.update());
  };

  /**
   * @description
   * Follow a worker that is being installed until it is, or failed to be.
   * One that is installed beside a worker that is there is a new version, which waits.
   * One that fails with none before it leaves the browser with nothing of the editor.
   *
   * @param worker - The worker that is being installed
   * @param registration - The registration the worker is part of
   */
  const follow = (worker: ServiceWorker, registration: ServiceWorkerRegistration): void => {
    listen(worker, "statechange", () => {
      if (worker.state === "installed" && registration.active !== null) {
        useAppStore.getState().announce();
      }

      if (worker.state === "redundant" && registration.active === null) {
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
    const [error, registration] = await tryCatch<Error, TNullable<ServiceWorkerRegistration>>(async () => navigator.serviceWorker.register(`./${WORKER_FILE}`));

    if (!watched) {
      return;
    }

    if (error !== null || isNil(registration)) {
      useAppStore.getState().report(EOfflineStatus.FAILED);

      return;
    }

    const first = registration.active === null;

    listen(registration, "updatefound", () => {
      if (registration.installing !== null) {
        follow(registration.installing, registration);
      }
    });

    if (registration.installing !== null) {
      follow(registration.installing, registration);
    }

    // A worker that waits behind another as the editor opens is a new version that was found on an earlier visit.
    if (registration.waiting !== null && !first) {
      useAppStore.getState().announce();
    }

    // The first worker was fetched this very moment, and there is nothing newer to look for yet.
    if (first) {
      looked = Date.now();
    }
    else {
      look(registration);
    }

    listen(document, "visibilitychange", () => {
      if (document.visibilityState === "visible" && Date.now() - looked >= UPDATE_LOOK_INTERVAL) {
        look(registration);
      }
    });

    await navigator.serviceWorker.ready;

    if (watched) {
      useAppStore.getState().report(EOfflineStatus.READY);

      if (first) {
        notify("SATD now works with no network");
      }
    }
  };

  if (watched) {
    void register();
  }

  return () => {
    watched = false;
    stops.forEach(stop => stop());
  };
}
