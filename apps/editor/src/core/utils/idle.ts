/**
 * @description
 * How long something waits at most for the browser to have nothing else to do, in milliseconds
 */
const IDLE_TIMEOUT = 5000;

/**
 * @description
 * How long it waits in a browser that does not tell when it has nothing else to do, in milliseconds
 */
const IDLE_WAIT = 1000;

/**
 * @description
 * Do something once the browser has nothing else to do, such as loading what is likely to be opened
 *
 * @param work - What to do
 * @returns Gives up on it, unless it was done already
 */
export function whenIdle(work: () => void): () => void {
  if (typeof requestIdleCallback === "function") {
    const handle = requestIdleCallback(work, { timeout: IDLE_TIMEOUT });

    return () => cancelIdleCallback(handle);
  }

  const timer = setTimeout(work, IDLE_WAIT);

  return () => clearTimeout(timer);
}
