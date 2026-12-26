import type { TNullable } from "@eoussama/core";



/*
 * What only shows is not kept. The command menu shows values on the canvas while they are gone through, in the stores that hold
 * what is set, and puts everything back in the end. The project is not written meanwhile, neither to the browser nor as one that
 * was edited: closing the window on a value that was only looked at leaves the project as it was. Nor are the settings, which every window
 * goes by as soon as the browser has them. Whoever cannot wait for the end, as another window that takes the project over
 * or a setting that is changed meanwhile, has everything put back first.
 */

/**
 * @description
 * What puts everything back as it is set, or null while nothing shows that is not set
 */
let putBack: TNullable<() => void> = null;

/**
 * @description
 * Say that values begin to show that are not set, or that everything is about to be put back
 *
 * @param next - What puts everything back, or null once that is done
 */
export function setOnlyShown(next: TNullable<() => void>): void {
  putBack = next;
}

/**
 * @description
 * Check if the stores hold values right now that are only shown, for the project not to be kept with them
 *
 * @returns True if they do, false otherwise
 */
export function hasOnlyShown(): boolean {
  return putBack !== null;
}

/**
 * @description
 * Put everything back as it is set, at once. Without a value that only shows nothing happens.
 */
export function putShownBack(): void {
  putBack?.();
}

/**
 * @description
 * Whether a value is being shown or put back at this very moment
 */
let isShowing = false;

/**
 * @description
 * Change the stores for something that only shows, or to put it back
 *
 * @param change - Changes them
 */
export function showOnly(change: () => void): void {
  isShowing = true;
  change();
  isShowing = false;
}

/**
 * @description
 * Check if the change of a store that is made or told of right now is only of a value being shown or put back:
 * nothing keeps it, and nothing the command menu lists is another for it
 *
 * @returns True if it is, false for every other change
 */
export function isOnlyShown(): boolean {
  return isShowing;
}
