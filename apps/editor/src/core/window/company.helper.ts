import type { TNullable } from "@eoussama/core";

import { deferred, tryCatch } from "@eoussama/core";
import { CLEANING_LOCK, CLEANING_WAIT, WINDOW_LOCK } from "../consts/window.const.ts";



/**
 * @description
 * Lets this window go uncounted again, once it is counted among the open ones, or null before
 */
let leave: TNullable<() => void> = null;

/**
 * @description
 * Be counted among the windows of the editor that are open, until this one is closed. A window that is cleaning the storage
 * is waited for first, for a moment: it looked at what the windows use before this one was there. One that takes longer finds this one
 * counted before it lets go of anything.
 *
 * @returns A promise that settles once this window is counted, and nothing is being cleaned
 */
export async function joinWindows(): Promise<void> {
  const locks = (navigator as Partial<Navigator>).locks;

  if (locks === undefined || leave !== null) {
    return;
  }

  const counted = deferred();
  const open = deferred();

  leave = () => open.resolve();

  void tryCatch<Error, unknown>(async () => locks.request(WINDOW_LOCK, { mode: "shared" }, async () => {
    counted.resolve();

    await open.promise;
  })).then(() => counted.resolve());

  await counted.promise;
  await tryCatch<Error, unknown>(async () => locks.request(CLEANING_LOCK, { mode: "shared", signal: AbortSignal.timeout(CLEANING_WAIT) }, async () => {}));
}

/**
 * @description
 * No longer be counted among the open windows, as when this one is closed
 */
export function leaveWindows(): void {
  leave?.();
  leave = null;
}

/**
 * @description
 * Check if this window is the only one of the editor that is open
 *
 * @returns A promise that settles with whether it is, which it is not known to be in a browser that cannot count its windows
 */
export async function isAlone(): Promise<boolean> {
  const locks = (navigator as Partial<Navigator>).locks;
  const [, snapshot] = locks === undefined ? [null, null] : await tryCatch<Error, LockManagerSnapshot>(async () => locks.query());

  return leave !== null && snapshot?.held?.filter(({ name }) => name === WINDOW_LOCK).length === 1;
}

/**
 * @description
 * Do something that only a window that is alone may do, such as taking what nothing uses out of the storage: what the others
 * can still undo is known to them alone. A window that opens meanwhile waits for it. In a browser that cannot count its windows
 * none is known to be alone, and nothing is done.
 *
 * @param work - What to do
 * @returns A promise that settles with what the work came to, or with null when this window is not alone
 */
export async function doAlone<T>(work: () => Promise<T>): Promise<TNullable<T>> {
  const locks = (navigator as Partial<Navigator>).locks;

  if (locks === undefined) {
    return null;
  }

  const [, result] = await tryCatch<Error, TNullable<T>>(async () =>
    locks.request(CLEANING_LOCK, { ifAvailable: true }, async lock => lock !== null && await isAlone() ? work() : null));

  return result ?? null;
}
