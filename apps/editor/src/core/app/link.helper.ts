import type { TNullable } from "@eoussama/core";

import { t } from "@satd/language";
import { dismissToast, notify } from "../toast/toast.helper.ts";



/**
 * @description
 * The toast that last said there is no network, whichever page was asked for, or null before the first
 */
let said: TNullable<string> = null;

/**
 * @description
 * Check if a page on the web can be opened now, and say in a toast why not when there is no network: a tab that fails to load says less.
 * Asked again it says so again, in place of the toast that did and not beside it.
 *
 * @returns True if there is a network to open it with, false otherwise
 */
export function hasNetwork(): boolean {
  if (navigator.onLine) {
    return true;
  }

  if (said !== null) {
    dismissToast(said);
  }

  said = notify(t("app.thisOpensOnTheWebAndThere"));

  return false;
}

/**
 * @description
 * Open a page on the web in a tab of its own, as a click on a link to it does, unless there is no network
 *
 * @param url - Where the page is
 * @returns True if it was opened, false where there is no network
 */
export function openPage(url: string): boolean {
  const isReachable = hasNetwork();

  if (isReachable) {
    window.open(url, "_blank", "noreferrer");
  }

  return isReachable;
}
