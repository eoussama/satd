import { IDLE_LIMIT, IDLE_WAIT } from "../consts/loading.const.ts";



/**
 * @description
 * Do something once the browser has nothing else to do, such as loading what is likely to be opened.
 * One that does not tell of such a moment, as Safari, is given a little while.
 *
 * @param work - What to do
 * @returns Gives up on it, unless it was done already
 */
export function whenIdle(work: () => void): () => void {
  if (typeof requestIdleCallback === "function") {
    const handle = requestIdleCallback(work, { timeout: IDLE_LIMIT });

    return () => cancelIdleCallback(handle);
  }

  const timer = setTimeout(work, IDLE_WAIT);

  return () => clearTimeout(timer);
}
