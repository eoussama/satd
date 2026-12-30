import type { TNullable } from "@eoussama/core";
import type { IDocument, IGroup, ITextDraw, IVector2, TOwnField } from "@satd/model";

import type { IPrefabMark } from "../types/index.ts";

import { EOwnField } from "@satd/model";

import { isSameField, isSameValue } from "./field.helper.ts";
import { shiftPart, tidyNumber } from "./place.helper.ts";



/**
 * @description
 * The fields that say where something is and how large, or what those numbers mean
 */
const SHAPE: ReadonlySet<TOwnField> = new Set<TOwnField>([EOwnField.POSITION, EOwnField.LETTER_SIZE, EOwnField.TEXT_SIZE, EOwnField.ALIGNMENT, EOwnField.FONT]);

/**
 * @description
 * Find the corner of what is in a prefab: where the leftmost and the topmost of its TextDraws are created
 *
 * @param textdraws - The TextDraws
 * @returns The corner, in canvas units
 */
function getCorner(textdraws: ReadonlyArray<ITextDraw>): IVector2 {
  const find = (axis: keyof IVector2): number => textdraws.reduce((least, { position }) => Math.min(least, position[axis]), Infinity);

  return textdraws.length === 0 ? { x: 0, y: 0 } : { x: find("x"), y: find("y") };
}

/**
 * @description
 * Begin to count the versions of a prefab
 *
 * @param document - What is in it
 * @param now - The time, in milliseconds since the first of January 1970
 * @returns What is kept beside it
 */
export function createMark(document: Pick<IDocument, "textdraws">, now: number): IPrefabMark {
  return { version: now, shaped: now, origin: getCorner(document.textdraws) };
}

/**
 * @description
 * Find how far some TextDraws were moved together
 *
 * @param pairs - Each as it was and as it is
 * @returns The distance, in canvas units, or null when they were not all moved by as much, or there are none
 */
export function findCommonMove(pairs: ReadonlyArray<readonly [before: ITextDraw, after: ITextDraw]>): TNullable<IVector2> {
  const [first] = pairs;
  const measure = ([before, after]: readonly [ITextDraw, ITextDraw]): IVector2 => ({ x: after.position.x - before.position.x, y: after.position.y - before.position.y });
  const offset = first === undefined ? null : measure(first);

  return offset !== null && pairs.every(pair => isSameValue(measure(pair), offset)) ? offset : null;
}

/**
 * @description
 * Count on the versions of a prefab once it was changed. A version is only another one where a copy has something to follow:
 * a name is none, nor is moving all of the prefab, which its corner goes along with. One that was emptied is followed by nothing,
 * and is the version it was until there is something in it again.
 *
 * @param mark - What was kept beside it
 * @param before - What was in it
 * @param after - What is in it now
 * @param now - The time, in milliseconds since the first of January 1970
 * @returns What is kept beside it from now on
 */
export function countVersion(mark: IPrefabMark, before: IDocument, after: IDocument, now: number): IPrefabMark {
  const { origin: corner, shaped, version: known } = mark;

  if (after.textdraws.length === 0) {
    return { version: known, shaped, origin: corner };
  }

  const olds = new Map(before.textdraws.map(textdraw => [textdraw.id, textdraw]));
  const pairs = after.textdraws.flatMap((textdraw) => {
    const old = olds.get(textdraw.id);

    return old === undefined ? [] : [[old, textdraw] as const];
  });
  const offset = findCommonMove(pairs) ?? { x: 0, y: 0 };
  const version = Math.max(now, known + 1);

  if (pairs.length === 0) {
    return createMark(after, version);
  }

  const moved = pairs.map(([old, textdraw]) => [shiftPart(old, offset), textdraw] as const);
  const isSame = (fields: ReadonlyArray<TOwnField>): boolean => moved.every(([old, textdraw]) => fields.every(field => isSameField(old, textdraw, field)));
  const place = ({ group, id }: Pick<IGroup, "group" | "id">): string => JSON.stringify([id, group]);
  const isAlike = (first: ReadonlyArray<Pick<IGroup, "group" | "id">>, second: ReadonlyArray<Pick<IGroup, "group" | "id">>): boolean => first.length === second.length && first.every((member, index) => place(member) === place(second[index] ?? member));

  const isWhole = isAlike(before.textdraws, after.textdraws) && isAlike(before.groups, after.groups);
  const isShaped = pairs.length < after.textdraws.length || !isSame([...SHAPE]);
  const origin = offset.x === 0 && offset.y === 0 ? corner : { x: tidyNumber(corner.x + offset.x), y: tidyNumber(corner.y + offset.y) };

  return isWhole && isSame(Object.values(EOwnField)) ? { version: known, shaped, origin } : { version, shaped: isShaped ? version : shaped, origin };
}
