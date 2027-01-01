import type { TNullable } from "@eoussama/core";

import type { IUses } from "../types/cleaning.type.ts";

import { CLEANING_DELAY, CLEANING_START } from "../consts/cleaning.const.ts";
import { CLEANING_PART } from "../consts/part.const.ts";
import { holdUses } from "./uses.helper.ts";



/*
 * When the storage is cleaned. What cleans it is sweep.helper.ts, which the editor is not loaded with.
 */

/**
 * @description
 * Waits for the cleaning that is due, or null while none is
 */
let timer: TNullable<ReturnType<typeof setTimeout>> = null;

/**
 * @description
 * How many things are being taken in that are kept before anything is known to use them
 */
let pauses = 0;

/**
 * @description
 * Keep the storage from being cleaned while something is taken in that is kept before the project knows of it,
 * as the files of a custom model are
 *
 * @returns Lets it be cleaned again, which is then due: what was taken in may have taken the place of something
 */
export function pauseCleaning(): () => void {
  pauses++;

  return () => {
    pauses--;
    cleanSoon();
  };
}

/**
 * @description
 * Tell whether something is being taken in the storage is not to be cleaned under
 *
 * @returns True if it is, false otherwise
 */
export function isCleaningPaused(): boolean {
  return pauses > 0;
}

/**
 * @description
 * Clean the storage in a while, once nothing more was let go of meanwhile. What does it is loaded for that, and where it cannot be
 * the storage is cleaned another time: nobody waits for it.
 *
 * @param delay - How long to wait, in milliseconds
 */
export function cleanSoon(delay: number = CLEANING_DELAY): void {
  if (timer !== null) {
    clearTimeout(timer);
  }

  timer = setTimeout(() => {
    timer = null;
    void CLEANING_PART.load().then(async ([, cleaner]) => cleaner?.cleanStorage());
  }, delay);
}

/**
 * @description
 * Count something as used until it can no longer be brought back, and have the storage cleaned then
 *
 * @param uses - What it uses
 * @returns Lets go of it, once it can no longer be brought back
 */
export function holdUntilGone(uses: IUses): () => void {
  const release = holdUses(uses);

  return () => {
    release();
    cleanSoon();
  };
}

/**
 * @description
 * Clean the storage a while after the editor opened, for whatever was left behind on an earlier visit:
 * a window that was closed before an undo ran out, or while another one was open
 *
 * @returns Gives up on the cleaning that is due
 */
export function watchLeftovers(): () => void {
  cleanSoon(CLEANING_START);

  return () => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  };
}
