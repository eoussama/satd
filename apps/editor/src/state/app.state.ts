import type { TOfflineStatus } from "../core/enums/offline-status.enum.ts";
import type { TPersistence } from "../core/enums/persistence.enum.ts";
import type { IAppState } from "../core/types/state/app-state.type.ts";

import { create } from "zustand";
import { EOfflineStatus } from "../core/enums/offline-status.enum.ts";
import { EPersistence } from "../core/enums/persistence.enum.ts";



/**
 * @description
 * State management store for the editor as an app.
 * It starts with nothing known of whether the browser keeps the editor, no new version waiting, and nothing offered:
 * what watches the browser says what it finds.
 */
export const useAppStore = create<IAppState>((set, get) => ({

  /**
   * @description
   * Whether the browser keeps the editor itself
   */
  offline: EOfflineStatus.NONE,

  /**
   * @description
   * Whether a new version of the editor waits
   */
  update: false,

  /**
   * @description
   * Whether the browser offers to install the editor
   */
  installable: false,

  /**
   * @description
   * How long the browser keeps what the editor stores in it
   */
  persistence: EPersistence.UNKNOWN,

  /**
   * @description
   * Say whether the browser keeps the editor itself
   *
   * @param status - Whether it does
   */
  report(status: TOfflineStatus): void {
    if (status !== get().offline) {
      set({ offline: status });
    }
  },

  /**
   * @description
   * Take note that a new version of the editor waits
   */
  announce(): void {
    if (!get().update) {
      set({ update: true });
    }
  },

  /**
   * @description
   * Take note of whether the browser offers to install the editor
   *
   * @param installable - Whether it does
   */
  offer(installable: boolean): void {
    if (installable !== get().installable) {
      set({ installable });
    }
  },

  /**
   * @description
   * Take note of how long the browser keeps what the editor stores
   *
   * @param persistence - How long it does
   */
  persist(persistence: TPersistence): void {
    if (persistence !== get().persistence) {
      set({ persistence });
    }
  },
}));
