import type { TNullable } from "@eoussama/core";



/*
 * What only shows is not kept. The command menu shows values on the canvas while they are gone through, in the stores that hold
 * what is set, and puts everything back in the end. The project is not written meanwhile, neither to the browser nor as one that
 * was edited: closing the window on a value that was only looked at leaves the project as it was. Whoever cannot wait for the end,
 * as another window that takes the project over, has everything put back first.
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
