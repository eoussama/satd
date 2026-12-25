import type { IVector2 } from "@satd/model";

import { DUPLICATE_OFFSET } from "../consts/document.const.ts";



/**
 * @description
 * How near two places are for what is put at one to hide what is at the other, in canvas units
 */
const NEAR = 2;

/**
 * @description
 * How many places lie on a line down and to the right before the next line starts beside it, which keeps what is new in view
 */
const LINE_LENGTH = 12;

/**
 * @description
 * Find how far to move some new TextDraws so that none lands right on one that is there: down and to the right, a step at a time.
 * Where there is one at every step of the way another line of places is tried beside the first.
 * They are all moved by as much, and keep their distance from one another.
 *
 * @param taken - Where the TextDraws that are there are, in canvas units
 * @param places - Where the new ones would go, told the same way
 * @param first - The step to begin with: 0 when they may stay where they would go, 1 when they have to move
 * @returns How far to move them, in canvas units
 */
export function findFreeOffset(taken: ReadonlyArray<IVector2>, places: ReadonlyArray<IVector2>, first: 0 | 1): IVector2 {
  const cells = new Map<string, Array<IVector2>>();
  const toCell = (value: number): number => Math.floor(value / NEAR);

  // Each place is looked for in the cells around it, so that a document of thousands is not gone through for every step.
  for (const place of taken) {
    const key = `${toCell(place.x)} ${toCell(place.y)}`;

    cells.set(key, [...cells.get(key) ?? [], place]);
  }

  const isTaken = ({ x, y }: IVector2): boolean => [-1, 0, 1].some(across => [-1, 0, 1].some((down) => {
    return cells.get(`${toCell(x) + across} ${toCell(y) + down}`)?.some(place => Math.abs(place.x - x) < NEAR && Math.abs(place.y - y) < NEAR) === true;
  }));

  for (let step = first; ; step++) {
    const [line, place] = [Math.floor(step / LINE_LENGTH), step % LINE_LENGTH];
    const offset = { x: DUPLICATE_OFFSET.x * (place + line * 2), y: DUPLICATE_OFFSET.y * place };

    if (!places.some(({ x, y }) => isTaken({ x: x + offset.x, y: y + offset.y }))) {
      return offset;
    }
  }
}
