import type { IRect, ISize } from "@satd/viewport";



/**
 * @description
 * What of a canvas has words on it already, for no others to be written over them
 */
export interface ITaken {

  /**
   * @description
   * Start over with nothing taken, on a canvas of a size
   *
   * @param size - The size of the canvas, in device pixels
   * @param cell - How large the squares are that are told apart, in device pixels
   */
  readonly clear: (size: ISize, cell: number) => void;

  /**
   * @description
   * Take a place for some words
   *
   * @param rect - The place, in device pixels
   */
  readonly take: (rect: IRect) => void;

  /**
   * @description
   * Check if there are words at a place
   *
   * @param rect - The place, in device pixels
   * @returns True if a part of it is taken, false otherwise
   */
  readonly isTaken: (rect: IRect) => boolean;
}

/**
 * @description
 * Create what tells where a canvas has words. It keeps a map of small squares, each taken or not, and writes over it with each frame:
 * a screen of thousands of TextDraws has it asked thousands of times for each. What reaches less than half a square into another place
 * does not count, so words can stand close to one another.
 *
 * @returns The map, which has no size until it is cleared
 */
export function createTaken(): ITaken {
  let cells = new Uint8Array(0);
  let cell = 1;
  let columns = 0;
  let rows = 0;

  /**
   * @description
   * Go through the squares a place is on, row by row
   *
   * @param rect - The place, in device pixels
   * @param visit - Called with where the squares of a row start and end, until it says that it has seen enough
   */
  const go = (rect: IRect, visit: (start: number, end: number) => boolean): void => {
    const toSpan = (start: number, size: number, most: number): readonly [from: number, to: number] => {
      const from = Math.round(start / cell);

      return [Math.max(0, from), Math.min(most, Math.max(from + 1, Math.round((start + size) / cell)))];
    };

    const [left, right] = toSpan(rect.x, rect.width, columns);
    const [top, bottom] = toSpan(rect.y, rect.height, rows);

    if (left >= right) {
      return;
    }

    for (let row = top; row < bottom; row++) {
      if (visit(row * columns + left, row * columns + right)) {
        return;
      }
    }
  };

  return {
    clear(size: ISize, side: number): void {
      cell = Math.max(1, side);
      columns = Math.ceil(size.width / cell);
      rows = Math.ceil(size.height / cell);

      if (cells.length === columns * rows) {
        cells.fill(0);
      }
      else {
        cells = new Uint8Array(columns * rows);
      }
    },

    take(rect: IRect): void {
      go(rect, (start, end) => {
        cells.fill(1, start, end);

        return false;
      });
    },

    isTaken(rect: IRect): boolean {
      let found = false;

      go(rect, (start, end) => {
        for (let index = start; index < end && !found; index++) {
          found = cells[index] === 1;
        }

        return found;
      });

      return found;
    },
  };
}
