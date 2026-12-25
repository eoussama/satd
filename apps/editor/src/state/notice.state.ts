import type { TOutlineReason } from "../core/enums/outline-reason.enum.ts";
import type { INoticeState } from "../core/types/state/notice-state.type.ts";

import { create } from "zustand";
import { NOTICES_STORAGE_KEY } from "../core/consts/storage.const.ts";
import { EOutlineReason } from "../core/enums/outline-reason.enum.ts";
import { readStorage, writeStorage } from "../core/storage/storage.helper.ts";



/**
 * @description
 * Read the notices that were sent away from what the browser kept, which is not trusted:
 * whatever of it is not a reason the stage gives is left out
 *
 * @param value - What the browser kept
 * @returns The reasons whose notice was sent away
 */
function readDismissed(value: unknown): ReadonlySet<TOutlineReason> {
  const reasons: ReadonlyArray<unknown> = Object.values(EOutlineReason);

  return new Set(Array.isArray(value) ? value.filter((reason: unknown): reason is TOutlineReason => reasons.includes(reason)) : []);
}

/**
 * @description
 * State management store for the notices of the stage the user sent away.
 * It starts from what the browser kept, so that a notice says what it has to say once.
 */
export const useNoticeStore = create<INoticeState>((set, get) => ({

  /**
   * @description
   * The reasons whose notice was sent away
   */
  dismissed: readStorage(NOTICES_STORAGE_KEY, readDismissed),

  /**
   * @description
   * Send the notice of a reason away, for good
   *
   * @param reason - The reason the notice tells of
   */
  dismiss(reason: TOutlineReason): void {
    if (get().dismissed.has(reason)) {
      return;
    }

    const dismissed = new Set(get().dismissed).add(reason);

    set({ dismissed });
    get().keep();
  },

  /**
   * @description
   * Take what another window of the editor has just kept of the notices that were sent away
   */
  follow(): void {
    set({ dismissed: readStorage(NOTICES_STORAGE_KEY, readDismissed) });
  },

  /**
   * @description
   * Have the browser keep which notices were sent away, in place of whatever it has
   */
  keep(): void {
    writeStorage(NOTICES_STORAGE_KEY, Array.from(get().dismissed));
  },
}));
