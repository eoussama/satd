import type { TNullable } from "@eoussama/core";

import type { IPart } from "../core/types/part.type.ts";

import { useEffect } from "react";



/**
 * @description
 * Have something of a part of the editor go on for as long as the editor shows, from the moment the part is there: at once where it is by then,
 * and otherwise as it arrives, whoever asked for it
 *
 * @param part - The part
 * @param start - Starts it, and gives what stops it. It is the same function each time.
 */
export function useStartedPart<T>(part: IPart<T>, start: (loaded: T) => () => void): void {
  useEffect(() => {
    let isOver = false;
    let stop: TNullable<() => void> = null;
    const loaded = part.get();

    if (loaded === null) {
      void part.arrival.then((arrived) => {
        stop = isOver ? null : start(arrived);
      });
    }
    else {
      stop = start(loaded);
    }

    return () => {
      isOver = true;
      stop?.();
    };
  }, [part, start]);
}
