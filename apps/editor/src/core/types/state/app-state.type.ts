import type { TOfflineStatus } from "../../enums/offline-status.enum.ts";



/**
 * @description
 * The state of the editor as an app: whether the browser keeps it to open with no network, whether a new version of it waits,
 * and whether the browser offers to install it. It is for the session, and nothing of it is kept.
 */
export interface IAppState {

  /**
   * @description
   * Whether the browser keeps the editor itself, so that it opens with no network
   */
  offline: TOfflineStatus;

  /**
   * @description
   * Whether a new version of the editor is kept beside the one that shows, and waits for the editor to be reloaded
   */
  update: boolean;

  /**
   * @description
   * Whether the browser offers to install the editor as an app from the page. It does not where it has no such offer,
   * and no longer does once the editor is installed.
   */
  installable: boolean;

  /**
   * @description
   * Say whether the browser keeps the editor itself
   *
   * @param status - Whether it does
   */
  report: (status: TOfflineStatus) => void;

  /**
   * @description
   * Take note that a new version of the editor waits
   */
  announce: () => void;

  /**
   * @description
   * Take note of whether the browser offers to install the editor
   *
   * @param installable - Whether it does
   */
  offer: (installable: boolean) => void;
}
