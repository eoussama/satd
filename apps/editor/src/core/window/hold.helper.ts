import type { TNullable } from "@eoussama/core";

import { deferred, tryCatch } from "@eoussama/core";
import { PROJECT_LOCK_PREFIX } from "../consts/window.const.ts";



/*
 * One window edits a project at a time, so that neither of two writes over what the other did.
 *
 * The window that edits a project holds a lock of the browser under the id of the project. The browser gives it to one window alone,
 * and takes it back by itself when the window is closed or breaks down, so that no project stays locked by a window that is gone.
 * Another window can take the lock over, which the one that had it is told.
 * In a browser without locks every window holds what it asks for. What keeps two of them apart then is the time a project was kept at,
 * which is looked at as it is written.
 */

/**
 * @description
 * What gives back the lock of each project this window holds, by the id of the project
 */
const holds = new Map<string, () => void>();

/**
 * @description
 * What is told of a project another window took over, or null while nothing listens
 */
let onLost: TNullable<(id: string) => void> = null;

/**
 * @description
 * How a window asks for a project
 */
export interface IHoldOptions {

  /**
   * @description
   * How long to wait for another window to let go of it, in milliseconds. Nothing is waited for unless given.
   */
  readonly wait?: number;

  /**
   * @description
   * Whether to take it over from the window that has it, which it is not unless given
   */
  readonly steal?: boolean;
}

/**
 * @description
 * Check if this window is the one that edits a project
 *
 * @param id - The id of the project
 * @returns True if it holds the project, false otherwise
 */
export function isHeld(id: string): boolean {
  return holds.has(id);
}

/**
 * @description
 * Give a project back, for another window to edit
 *
 * @param id - The id of the project
 */
export function releaseProject(id: string): void {
  holds.get(id)?.();
  holds.delete(id);
}

/**
 * @description
 * Give back every project this window holds but one, as it leaves the others for it
 *
 * @param id - The id of the project to go on holding
 */
export function releaseOthers(id: string): void {
  Array.from(holds.keys()).filter(other => other !== id).forEach(releaseProject);
}

/**
 * @description
 * Hold a project, so that no other window edits it. A project this window holds already is held on.
 *
 * @param id - The id of the project
 * @param options - Whether to wait for another window to let go of it, or to take it over, neither unless given
 * @returns A promise that settles with whether this window holds the project, which it does not when another one has it
 */
export async function holdProject(id: string, options: IHoldOptions = {}): Promise<boolean> {
  const { wait = 0, steal = false } = options;
  const locks = (navigator as Partial<Navigator>).locks;

  if (holds.has(id) && !steal) {
    return true;
  }

  // What this window has it need not take from itself.
  releaseProject(id);

  if (locks === undefined) {
    holds.set(id, () => {});

    return true;
  }

  const asked = deferred<boolean>();
  const held = deferred();
  const release = (): void => held.resolve();

  /**
   * @description
   * Hold on to the project once the browser gives it, for as long as this window does not give it back
   *
   * @param lock - The lock, or null when another window has it
   * @returns A promise that settles once the project is given back, which is what lets go of the lock
   */
  const onGiven = async (lock: TNullable<Lock>): Promise<void> => {
    if (lock === null) {
      asked.resolve(false);

      return;
    }

    holds.set(id, release);
    asked.resolve(true);

    await held.promise;
  };

  const how: LockOptions = steal ? { steal } : wait > 0 ? { signal: AbortSignal.timeout(wait) } : { ifAvailable: true };

  void tryCatch<Error, unknown>(async () => locks.request(`${PROJECT_LOCK_PREFIX}${id}`, how, onGiven)).then(([error]) => {
    if (error === null) {
      return;
    }

    // The lock was given and is gone: another window took the project over.
    if (holds.get(id) === release) {
      holds.delete(id);
      onLost?.(id);
    }

    // A wait that came to its end means that another window has the project. A browser that refuses to lock anything keeps no one from it.
    asked.resolve(error.name !== "TimeoutError" && error.name !== "AbortError");
  });

  return asked.promise;
}

/**
 * @description
 * List the projects other windows hold. In a browser that locks nothing there are none to tell of.
 *
 * @returns A promise that settles with their ids
 */
export async function listHeldElsewhere(): Promise<ReadonlySet<string>> {
  const locks = (navigator as Partial<Navigator>).locks;
  const [, snapshot] = locks === undefined ? [null, null] : await tryCatch<Error, LockManagerSnapshot>(async () => locks.query());
  const names = (snapshot?.held ?? []).map(({ name = "" }) => name).filter(name => name.startsWith(PROJECT_LOCK_PREFIX));

  return new Set(names.map(name => name.slice(PROJECT_LOCK_PREFIX.length)).filter(id => !isHeld(id)));
}

/**
 * @description
 * Listen for a project this window holds being taken over by another
 *
 * @param listener - Told of the id of the project
 * @returns Stops the listening
 */
export function watchLosses(listener: (id: string) => void): () => void {
  onLost = listener;

  return () => {
    onLost = null;
  };
}
