import type { TNullable } from "@eoussama/core";

import { useEffect } from "react";

import { PALETTES_PART } from "../core/consts/part.const.ts";



/**
 * @description
 * Keep the palettes of the browser and the projects that are open one for as long as the editor shows, whatever tab or window changes them.
 * What does it is loaded ahead once the editor shows. It is used once, at the top of the editor.
 */
export function usePalettes(): void {
  useEffect(() => {
    let isOver = false;
    let stop: TNullable<() => void> = null;

    void PALETTES_PART.arrival.then(({ watchPalettes }) => {
      stop = isOver ? null : watchPalettes();
    });

    return () => {
      isOver = true;
      stop?.();
    };
  }, []);
}
