import type { TNullable } from "@eoussama/core";

import type { IInstallOffer } from "../types/install.type.ts";

import { tryCatch } from "@eoussama/core";
import { useAppStore } from "../../state/app.state.ts";



/**
 * @description
 * The offer the browser made to install the editor, kept until it is taken up, or null while there is none
 */
let offer: TNullable<IInstallOffer> = null;

/**
 * @description
 * Check if the editor runs in a window of its own, as it does once it is installed, and not in a tab of the browser
 *
 * @returns True if the window is the app's own, false otherwise
 */
export function isStandalone(): boolean {
  return window.matchMedia("(display-mode: standalone)").matches;
}

/**
 * @description
 * Take the browser's offers to install the editor as an app, and tell the app store while there is one to take up.
 * It has to be called before the page has loaded: a browser makes its first offer then, whether something listens or not.
 * The browser is kept from making the offer in its own way: the editor has a command for it.
 * A browser that makes no offer says nothing here, and neither does the editor: nothing can be done about it from the page.
 * An offer made to a window that is the app's own is not one to take up, and the one that was kept is gone once the editor is installed.
 *
 * @returns Stops the watching, and lets go of the offer that was kept
 */
export function watchInstall(): () => void {
  /**
   * @description
   * Keep the offer the browser makes
   *
   * @param event - The offer
   */
  const onOffer = (event: Event): void => {
    event.preventDefault();
    offer = event as IInstallOffer;
    useAppStore.getState().offer(!isStandalone());
  };

  /**
   * @description
   * Let go of the offer once the editor is installed
   */
  const onInstalled = (): void => {
    offer = null;
    useAppStore.getState().offer(false);
  };

  window.addEventListener("beforeinstallprompt", onOffer);
  window.addEventListener("appinstalled", onInstalled);

  return () => {
    window.removeEventListener("beforeinstallprompt", onOffer);
    window.removeEventListener("appinstalled", onInstalled);
    onInstalled();
  };
}

/**
 * @description
 * Take the browser up on its offer to install the editor: the browser asks the user, in a dialog of its own.
 * The offer is gone from then on, whatever the answer. A browser that still has one to make makes it again.
 * With no offer kept nothing happens.
 *
 * @returns A promise that settles once the user was asked
 */
export async function promptInstall(): Promise<void> {
  const kept = offer;

  if (kept === null) {
    return;
  }

  offer = null;
  useAppStore.getState().offer(false);
  await tryCatch<Error, unknown>(async () => kept.prompt());
}
