import type { TNullable } from "@eoussama/core";

import { useToolStore } from "../../state/tool.state.ts";
import { DISTANCES_PART } from "../consts/part.const.ts";



/**
 * @description
 * Have distances show while Alt is held, from when what measures them is there. It is loaded ahead with the other parts of the editor,
 * and asked for as Alt is held where it is not there by then. Whatever keeps it away is said by nothing: the next time Alt is held asks again.
 *
 * @returns Stops the measuring
 */
export function keepDistances(): () => void {
  let stop: TNullable<() => void> = null;
  let isOver = false;

  const unsubscribe = useToolStore.subscribe(({ isMeasuring }, before) => isMeasuring && !before.isMeasuring && DISTANCES_PART.get() === null && void DISTANCES_PART.load());

  void DISTANCES_PART.arrival.then(({ trackDistances }) => {
    stop = isOver ? null : trackDistances();
  });

  return () => {
    isOver = true;
    unsubscribe();
    stop?.();
  };
}
