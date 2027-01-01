import type { IDocument, IGroup, IPalette, ITextDraw, TOwnField } from "@satd/model";

import { EOwnField, isHolder, moveTextDraw } from "@satd/model";
import { isReleased, isSameField, listGrounds } from "./field.helper.ts";



/**
 * @description
 * A TextDraw of a copy, or of what is ready-made, as it was and as it is
 */
export type TPair = readonly [before: ITextDraw, after: ITextDraw];

/**
 * @description
 * The numbers of a TextDraw that say where it is and how large. Moving and scaling a copy as a whole changes them, and has none of them be its own.
 */
const NUMBERS: ReadonlySet<TOwnField> = new Set<TOwnField>([EOwnField.POSITION, EOwnField.LETTER_SIZE, EOwnField.TEXT_SIZE]);

/**
 * @description
 * Tell where a TextDraw stands in its copy, or in what is ready-made, by the parts the groups around it are
 *
 * @param groups - The groups of the document, by their ids
 * @param textdraw - The TextDraw
 * @returns The groups up to that of the copy, as one text. A group that is no part goes by its id.
 */
function describePlace(groups: ReadonlyMap<string, IGroup>, textdraw: ITextDraw): string {
  const around: Array<readonly [isPart: boolean, id: string]> = [];

  for (let group = groups.get(textdraw.group ?? ""); group !== undefined && !isHolder(group); group = groups.get(group.group ?? "")) {
    around.push(group.part === undefined ? [false, group.id] : [true, group.part]);
  }

  return JSON.stringify(around);
}

/**
 * @description
 * Make what checks if the parts of a copy, or of what is ready-made, were put in another order or into other groups. It reads the documents once, however many copies there are.
 *
 * @param before - The document before
 * @param after - The document after
 * @returns Tells of the TextDraws of a copy that are in both, in the order of the document after, whether they were
 */
export function createArrangement(before: IDocument, after: IDocument): (pairs: ReadonlyArray<TPair>) => boolean {
  const read = ({ groups }: IDocument): ReadonlyMap<string, IGroup> => new Map(groups.map(group => [group.id, group]));
  const [old, now] = [read(before), read(after)];
  const places = new Map(before.textdraws.map(({ id }, index) => [id, index]));

  return pairs => pairs.some(([textdraw, moved], index) => {
    const last = pairs[index - 1]?.[0];

    return (last !== undefined && (places.get(last.id) ?? 0) > (places.get(textdraw.id) ?? 0)) || describePlace(old, textdraw) !== describePlace(now, moved);
  });
}

/**
 * @description
 * Find the fields of a TextDraw of a copy, or of what is ready-made, that were changed on it
 *
 * @param pair - The TextDraw as it was and as it is
 * @param isWhole - Whether where it is and how large was changed with all of the copy
 * @param palettes - The palettes of the document after
 * @returns The fields
 */
export function findChanged(pair: TPair, isWhole: boolean, palettes: ReadonlyArray<IPalette>): Array<TOwnField> {
  const [before, after] = pair;
  // A place its lines wrap at goes along with it, and is none it was given.
  const moved = before.position === after.position ? before : moveTextDraw(before, { x: after.position.x - before.position.x, y: after.position.y - before.position.y });

  return Object.values(EOwnField).filter((field) => {
    const isGiven = listGrounds(field).some(own => before.own?.includes(own) === true && after.own?.includes(own) !== true);

    return !isGiven && !(isWhole && NUMBERS.has(field)) && !isSameField(field === EOwnField.TEXT_SIZE ? moved : before, after, field) && !isReleased(before, after, field, palettes);
  });
}
