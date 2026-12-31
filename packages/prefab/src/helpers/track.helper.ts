import type { TNullable } from "@eoussama/core";
import type { ICopy, IDocument, IGroup, IPalette, ITextDraw, TOwnField } from "@satd/model";

import type { TCopyGroup } from "./copy.helper.ts";

import { EOwnField, moveTextDraw, readHolders } from "@satd/model";

import { isCopy, listCopies } from "./copy.helper.ts";
import { isReleased, isSameField, isSameValue } from "./field.helper.ts";
import { tidyNumber } from "./place.helper.ts";
import { findCommonMove } from "./version.helper.ts";



/*
 * What of a copy is its own.
 *
 * A copy is changed by whatever changes a document: a drag, a field of the properties, a line of the text. None of them knows of prefabs.
 * So a change is looked at once it is made, and what differs is noted as the copy's own: it stays as it is when the prefab is followed.
 *
 * - A field of a TextDraw that has another value is its own. A color that follows one of a palette is no other as that changes or goes, but as it is let go of.
 * - What was moved as a whole only stands elsewhere, and so does what is wrapped at a place of the canvas and goes along.
 * - A part that is gone was taken out, and parts in another order or in other groups were arranged.
 * - What itself says how the copy stands to its prefab, as following it does, putting something back and scaling the copy as a whole, is left as it says.
 */

/**
 * @description
 * A TextDraw of a copy as it was and as it is
 */
type TPair = readonly [before: ITextDraw, after: ITextDraw];

/**
 * @description
 * Tells whether the prefab of a copy has a part
 *
 * @param copy - What the copy says of itself
 * @param part - What the copy says something in it is
 * @returns True if it has, or nobody knows, false otherwise
 */
export type TIsPart = (copy: ICopy, part: string) => boolean;

/**
 * @description
 * A copy that was changed
 */
interface ITracked {

  /**
   * @description
   * What its group says of it now
   */
  readonly copy: ICopy;

  /**
   * @description
   * What its group said of it before
   */
  readonly old: ICopy;

  /**
   * @description
   * The id its group had before
   */
  readonly from: string;

  /**
   * @description
   * The TextDraws of it that were there before and still are
   */
  readonly pairs: Array<TPair>;

  /**
   * @description
   * The parts it has now
   */
  readonly parts: Set<string>;
}

/**
 * @description
 * The numbers of a TextDraw that say where it is and how large. Moving and scaling a copy as a whole changes them, and has none of them be its own.
 */
const NUMBERS: ReadonlySet<TOwnField> = new Set<TOwnField>([EOwnField.POSITION, EOwnField.LETTER_SIZE, EOwnField.TEXT_SIZE]);

/**
 * @description
 * Tell where a TextDraw stands in its copy, by the parts the groups around it are
 *
 * @param groups - The groups of the document, by their ids
 * @param textdraw - The TextDraw
 * @returns The groups up to that of the copy, as one text. A group that is no part goes by its id.
 */
function describePlace(groups: ReadonlyMap<string, IGroup>, textdraw: ITextDraw): string {
  const around: Array<readonly [isPart: boolean, id: string]> = [];

  for (let group = groups.get(textdraw.group ?? ""); group !== undefined && !isCopy(group); group = groups.get(group.group ?? "")) {
    around.push(group.part === undefined ? [false, group.id] : [true, group.part]);
  }

  return JSON.stringify(around);
}

/**
 * @description
 * Make what checks if the parts of a copy were put in another order or into other groups. It reads the documents once, however many copies there are.
 *
 * @param before - The document before
 * @param after - The document after
 * @returns Tells of the TextDraws of a copy that are in both, in the order of the document after, whether they were
 */
function createArrangement(before: IDocument, after: IDocument): (pairs: ReadonlyArray<TPair>) => boolean {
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
 * Find the fields of a TextDraw of a copy that were changed on it
 *
 * @param pair - The TextDraw as it was and as it is
 * @param isWhole - Whether where it is and how large was changed with all of the copy
 * @param palettes - The palettes of the document after
 * @returns The fields
 */
function findChanged(pair: TPair, isWhole: boolean, palettes: ReadonlyArray<IPalette>): Array<TOwnField> {
  const [before, after] = pair;
  // A place its lines wrap at goes along with it, and is none it was given.
  const moved = before.position === after.position ? before : moveTextDraw(before, { x: after.position.x - before.position.x, y: after.position.y - before.position.y });

  return Object.values(EOwnField).filter((field) => {
    const isGiven = before.own?.includes(field) === true && after.own?.includes(field) !== true;

    return !isGiven && !(isWhole && NUMBERS.has(field)) && !isSameField(field === EOwnField.TEXT_SIZE ? moved : before, after, field) && !isReleased(before, after, field, palettes);
  });
}

/**
 * @description
 * Find the copies of a document that were there before the document changed, with their TextDraws as they were and as they are
 *
 * @param before - The document before
 * @param after - The document after
 * @returns Each of them, by the id of its group now. One that is new is not in it, nor is one that was brought to another version meanwhile.
 */
function findTracked(before: IDocument, after: IDocument): ReadonlyMap<string, ITracked> {
  const [olds, holders] = [readHolders(before.groups), readHolders(after.groups)];
  const known = new Map(before.textdraws.map(textdraw => [textdraw.id, textdraw]));
  const read = (document: IDocument): ReadonlyMap<string, TCopyGroup> => new Map(listCopies(document).map(group => [group.id, group]));
  const [old, now] = [read(before), read(after)];
  const tracked = new Map<string, TNullable<ITracked>>();
  let parts: TNullable<ReadonlyMap<string, ITextDraw>> = null;

  /**
   * @description
   * Find the TextDraw that was a part of a copy before. Only one that goes by another id by now is looked for, which none is while something is dragged.
   *
   * @param holder - The id of the group of the copy
   * @param part - The part
   * @returns The TextDraw, or undefined when the copy did not have it
   */
  const findPart = (holder: string, part: string): ITextDraw | undefined => {
    parts ??= new Map(before.textdraws.map(textdraw => [JSON.stringify([olds.get(textdraw.group ?? ""), textdraw.part]), textdraw]));

    return parts.get(JSON.stringify([holder, part]));
  };

  for (const textdraw of after.textdraws) {
    const holder = now.get(holders.get(textdraw.group ?? "") ?? "");

    if (holder === undefined || textdraw.part === undefined) {
      continue;
    }

    const own = known.get(textdraw.id);
    // One that was given another name goes by another id, and is the part it was.
    const was = own?.part === textdraw.part ? own : findPart(holder.id, textdraw.part);
    const from = olds.get(was?.group ?? "");

    if (!tracked.has(holder.id)) {
      const group = old.get(from ?? holder.id);

      tracked.set(holder.id, group === undefined || group.copy.prefab !== holder.copy.prefab || group.copy.version !== holder.copy.version
        ? null
        : { copy: holder.copy, old: group.copy, from: group.id, pairs: [], parts: new Set() });
    }

    const found = tracked.get(holder.id) ?? null;

    found?.parts.add(textdraw.part);

    if (was !== undefined && from === found?.from) {
      found?.pairs.push([was, textdraw]);
    }
  }

  return new Map(Array.from(tracked).flatMap(([id, found]) => found === null ? [] : [[id, found] as const]));
}

/**
 * @description
 * Note what of the copies of a document is their own, once the document was changed
 *
 * @param before - The document before
 * @param after - The document after
 * @param isPart - Tells of a part something was, as the copy says it, whether the prefab has one by that. One it does not have, as while that is typed over,
 * was none that can be missing. Every one is taken to be in it unless given.
 * @returns The document after with that noted, which is the very one it was when there is nothing to note
 */
export function trackCopies(before: IDocument, after: IDocument, isPart: TIsPart = () => true): IDocument {
  if (before === after || !after.groups.some(isCopy) || (before.textdraws === after.textdraws && before.groups === after.groups)) {
    return after;
  }

  const isMoved = before.textdraws.length !== after.textdraws.length || before.groups !== after.groups
    || after.textdraws.some(({ group, id, part }, index) => before.textdraws[index]?.id !== id || before.textdraws[index].group !== group || before.textdraws[index].part !== part);
  const changed = new Map<string, ReadonlyArray<TOwnField>>();
  const copies = new Map<string, ICopy>();
  const gone = new Map<string, Array<string>>();
  const isRearranged = isMoved ? createArrangement(before, after) : () => false;

  if (isMoved) {
    const olds = readHolders(before.groups);

    for (const { group, part } of before.textdraws) {
      const holder = olds.get(group ?? "");

      if (holder !== undefined && part !== undefined) {
        const known = gone.get(holder) ?? [];

        known.push(part);
        gone.set(holder, known);
      }
    }
  }

  for (const [id, { copy, from, old, pairs, parts }] of findTracked(before, after)) {
    const edited = pairs.filter(([textdraw, now]) => textdraw !== now);
    const isSaid = !isSameValue(copy.place, old.place) || !isSameValue(copy.scale, old.scale);
    const offset = isSaid || edited.length === 0 ? null : findCommonMove(pairs);
    const isShifted = offset !== null && !isSameValue(offset, { x: 0, y: 0 });

    for (const pair of edited) {
      const fields = findChanged(pair, isSaid, after.palettes).filter(field => !(isShifted && field === EOwnField.POSITION) && pair[1].own?.includes(field) !== true);

      if (fields.length > 0) {
        changed.set(pair[1].id, fields);
      }
    }

    const missing = isMoved ? (gone.get(from) ?? []).filter(part => !parts.has(part) && !copy.without.includes(part) && isPart(copy, part)) : [];
    const without = copy.without.some(part => parts.has(part)) || missing.length > 0 ? [...copy.without.filter(part => !parts.has(part)), ...missing] : copy.without;
    const isArranged = copy.isArranged || (!old.isArranged && isRearranged(pairs));

    if (isShifted || without !== copy.without || isArranged !== copy.isArranged) {
      copies.set(id, {
        ...copy,
        without,
        isArranged,
        place: isShifted ? { x: tidyNumber(copy.place.x + offset.x), y: tidyNumber(copy.place.y + offset.y) } : copy.place,
      });
    }
  }

  return changed.size === 0 && copies.size === 0
    ? after
    : {
        ...after,
        textdraws: changed.size === 0
          ? after.textdraws
          : after.textdraws.map((textdraw) => {
              const fields = changed.get(textdraw.id);

              return fields === undefined ? textdraw : { ...textdraw, own: Object.values(EOwnField).filter(field => textdraw.own?.includes(field) === true || fields.includes(field)) };
            }),
        groups: copies.size === 0
          ? after.groups
          : after.groups.map((group) => {
              const copy = copies.get(group.id);

              return copy === undefined ? group : { ...group, copy };
            }),
      };
}
