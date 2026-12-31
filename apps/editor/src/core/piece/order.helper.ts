import type { IGroup, ITextDraw } from "@satd/model";

import { readHolders } from "@satd/model";
import { countParts } from "@satd/piece";
import { isPiece } from "@satd/prefab";



/**
 * @description
 * List some TextDraws in the order names that are free are given to them: as they are drawn, but for the parts of what is ready-made, which go by their number.
 * The steps of a ring are drawn from the last to the first.
 *
 * @param textdraws - The TextDraws, in the order they are drawn
 * @param groups - The groups they are in
 * @returns The TextDraws, each part where another of the same thing was
 */
export function listAsNamed(textdraws: ReadonlyArray<ITextDraw>, groups: ReadonlyArray<IGroup>): ReadonlyArray<ITextDraw> {
  const places = new Map<string, Array<number>>(groups.filter(isPiece).map(({ id }) => [id, []]));

  if (places.size === 0) {
    return textdraws;
  }

  const holders = readHolders(groups);
  const listed = [...textdraws];

  for (const [index, { group, part }] of textdraws.entries()) {
    places.get(part === undefined || group === null ? "" : holders.get(group) ?? "")?.push(index);
  }

  for (const held of places.values()) {
    countParts(held, index => textdraws[index]?.part ?? "").forEach((from, index) => {
      const [to, textdraw] = [held[index], textdraws[from]];

      if (to !== undefined && textdraw !== undefined) {
        listed[to] = textdraw;
      }
    });
  }

  return listed;
}
