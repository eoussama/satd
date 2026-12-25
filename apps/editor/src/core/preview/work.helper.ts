import type { TNullable } from "@eoussama/core";



/**
 * @description
 * One thing to ask of the worker: asks for it, and settles once it is answered
 */
export type TWork = () => Promise<void>;

/**
 * @description
 * What has models to render, with how much that matters
 */
interface ISource {

  /**
   * @description
   * What comes first: the source with the lowest rank that has something is asked
   */
  readonly rank: number;

  /**
   * @description
   * Gives what is most wanted of the source now, or null when it wants nothing
   */
  readonly next: () => TNullable<TWork>;
}

/**
 * @description
 * What has models to render, the one that matters most first
 */
const sources: Array<ISource> = [];

/**
 * @description
 * Whether the worker is rendering a model now
 */
let busy = false;

/**
 * @description
 * Take turns at the worker with models to render. Rendering is work of 10 to 90 thousandths of a second, and the worker
 * answers one request after the other. So one model is asked of it at a time, and what is wanted most is only decided
 * when the one before is done: what nobody wants anymore by then is never asked for, and nothing waits behind it.
 *
 * @param rank - What comes first: the source with the lowest rank that has something is asked
 * @param next - Gives what is most wanted of the source now, or null when it wants nothing
 */
export function offerWork(rank: number, next: () => TNullable<TWork>): void {
  sources.push({ rank, next });
  sources.sort((first, second) => first.rank - second.rank);
}

/**
 * @description
 * Have the worker render what is wanted most, unless it is rendering something already, and go on until nothing is wanted.
 * It is called whenever something new may be wanted.
 */
export function startWork(): void {
  if (busy) {
    return;
  }

  for (const source of sources) {
    const work = source.next();

    if (work !== null) {
      busy = true;

      // What failed is for the source to take note of. The next in line has its turn either way.
      void work().catch(() => {}).then(() => {
        busy = false;
        startWork();
      });

      return;
    }
  }
}
