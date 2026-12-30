import type { IWheelTurn } from "../core/types/wheel.type.ts";



/**
 * @description
 * How many pixels Firefox counts for a line of the page, with the letters of the editor
 */
const LINE_PIXELS = 19;

/**
 * @description
 * Turn a mouse wheel as Firefox tells of it: in lines to whoever asks for the unit before asking how far,
 * and in pixels, as many as it scrolls a page by, to whoever asks how far first. What it said once it stays with.
 *
 * @param lines - How many lines the wheel turned by, which are six for a notch unless the system was told otherwise
 * @returns The turn, down
 */
export function turnInFirefox(lines: number = 6): IWheelTurn {
  let isLines: boolean | null = null;

  return {
    deltaX: 0,
    get deltaY() {
      isLines ??= false;

      return isLines ? lines : lines * LINE_PIXELS;
    },
    get deltaMode() {
      isLines ??= true;

      return isLines ? 1 : 0;
    },
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
  };
}
