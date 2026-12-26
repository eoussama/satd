import { whenIdle } from "../utils/idle.ts";
import { readEverything } from "./root.helper.ts";
import { prepareItems } from "./search.helper.ts";



/**
 * @description
 * How many items are made ready at a time, which takes a few milliseconds at most
 */
const SLICE = 500;

/**
 * @description
 * Make everything the command menu lists ready to be searched, a little at a time while the browser has nothing else to do,
 * so that the first letter that is typed is answered as quickly as the ones after it. What is ready already costs next to nothing.
 *
 * @returns Gives up on what is not ready yet
 */
export function prepareMenu(): () => void {
  let stop = (): void => {};
  let from = 0;

  /**
   * @description
   * Make some more items ready, and go on as long as there are others
   */
  const next = (): void => {
    const items = readEverything().flat();

    prepareItems(items.slice(from, from + SLICE));
    from += SLICE;

    if (from < items.length) {
      stop = whenIdle(next);
    }
  };

  stop = whenIdle(next);

  return () => stop();
}
