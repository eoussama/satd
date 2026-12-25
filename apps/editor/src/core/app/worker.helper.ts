import type { TNullable } from "@eoussama/core";

import { isNil, tryCatch } from "@eoussama/core";
import { useAppStore } from "../../state/app.state.ts";
import { WORKER_FILE } from "../consts/worker.const.ts";
import { EOfflineStatus } from "../enums/offline-status.enum.ts";
import { notify } from "../toast/toast.helper.ts";



/**
 * @description
 * Have the browser keep the editor itself, so that it opens at once and with no network, and tell the app store how that goes.
 *
 * - The service worker of the build is registered. Only the editor as it is published has one:
 *   the development server serves files that change with every edit.
 * - Once a worker serves the page the browser keeps the editor, which the first time is said in a toast, quietly.
 * - A browser that has no service workers, refuses this one, hands back nothing or fails to install the first one
 *   keeps nothing. Only the app store is told: the editor works as a page all the same.
 *
 * @returns Stops the watching
 */
export function watchWorker(): () => void {
  const stops: Array<() => void> = [];
  let watched = import.meta.env.PROD;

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
   * Follow a worker that is being installed until it is, or failed to be.
   * One that fails with none before it leaves the browser with nothing of the editor.
   *
   * @param worker - The worker that is being installed
   * @param registration - The registration the worker is part of
   */
  const follow = (worker: ServiceWorker, registration: ServiceWorkerRegistration): void => {
    listen(worker, "statechange", () => {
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
