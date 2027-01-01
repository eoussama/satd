import type { TNullable } from "@eoussama/core";
import type { ICopy, IDocument, ITextDraw, TOwnField } from "@satd/model";

import type { TPair } from "./compare.helper.ts";
import type { TCopyGroup } from "./copy.helper.ts";

import { EOwnField, readHolders } from "@satd/model";
import { createArrangement, findChanged } from "./compare.helper.ts";

import { isCopy, listCopies } from "./copy.helper.ts";
import { isSameField, isSameValue } from "./field.helper.ts";
import { isSameGiven, takeGiven } from "./given.helper.ts";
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
 * - What everything that takes a setting of the prefab was given alike is what the copy has for that setting, and no change by hand.
 * - Where the copy says in the same step that it was given something else for a setting, as where a text is pasted over another, what the prefab comes to with that
 *   is no change by hand, and all else is.
 * - What itself says how the copy stands to its prefab, as following it does, putting something back and scaling the copy as a whole, is left as it says.
 */

/**
 * @description
 * Tells whether the prefab of a copy has a part
 *
 * @param copy - What the copy says of itself
 * @param part - What the copy says something in it is
 * @param id - The id of the group of the copy
 * @returns True if it has, or nobody knows, false otherwise
 */
export type TIsPart = (copy: ICopy, part: string, id: string) => boolean;

/**
 * @description
 * What is asked for as what was changed on copies is noted
 */
export interface ITracking {

  /**
   * @description
   * Tells of a part something was, as the copy says it, whether the prefab has one by that. One it does not have, as while that is typed over,
   * was none that can be missing. Every one is taken to be in it unless it is given.
   */
  readonly isPart?: TIsPart;

  /**
   * @description
   * Finds the document of the prefab a copy is as, with what the copy was given for its settings, or null where nobody knows it or it has no settings.
   * Nobody does unless it is given. What was changed on everything that takes a setting of it alike is what the copy has for that.
   */
  readonly toDocument?: (copy: ICopy, id: string) => TNullable<IDocument>;

  /**
   * @description
   * Finds the same document with everything in it where the copy is to have it, and as large, for a copy that was given something for a setting in the same step
   * as its TextDraws were changed. What they have from there nobody changed by hand. Nobody knows it unless it is given.
   */
  readonly toPlaced?: (copy: ICopy, id: string) => TNullable<IDocument>;
}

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
 * @param tracking - What tells of the prefabs of the copies
 * @returns The document after with that noted, which is the very one it was when there is nothing to note
 */
export function trackCopies(before: IDocument, after: IDocument, tracking: ITracking = {}): IDocument {
  const { isPart = () => true, toDocument = () => null, toPlaced = () => null } = tracking;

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
    // One that is put back goes to where the prefab has it, and takes the copy nowhere, though it may be all there is of that.
    const isPutBack = edited.some(([textdraw, now]) => textdraw.own?.includes(EOwnField.POSITION) === true && now.own?.includes(EOwnField.POSITION) !== true);
    const offset = isSaid || isPutBack || edited.length === 0 ? null : findCommonMove(pairs);
    const isShifted = offset !== null && !isSameValue(offset, { x: 0, y: 0 });

    const place = isShifted ? { x: tidyNumber(copy.place.x + offset.x), y: tidyNumber(copy.place.y + offset.y) } : copy.place;
    // Whoever has one take a setting from the prefab again brings its TextDraws to that as well.
    const placed = edited.length === 0 || isSameGiven(copy, old) ? null : toPlaced({ ...copy, place }, id);
    const meant = new Map(placed?.textdraws.map(textdraw => [textdraw.id, textdraw]));
    const others = new Map(edited.flatMap((pair) => {
      const [, { own = [], part = "" }] = pair;
      const from = meant.get(part);
      const fields = findChanged(pair, isSaid, after.palettes).filter(field => !(isShifted && field === EOwnField.POSITION) && !own.includes(field) && (from === undefined || !isSameField(pair[1], from, field)));

      return fields.length === 0 ? [] : [[part, fields] as const];
    }));
    const document = others.size === 0 ? null : toDocument(copy, id);
    const [given, byHand] = document === null ? [copy, others] : takeGiven(copy, others, pairs, document);

    for (const [, { id: own, part = "" }] of byHand.size === 0 ? [] : edited) {
      const fields = byHand.get(part);

      if (fields !== undefined) {
        changed.set(own, fields);
      }
    }

    const missing = isMoved ? (gone.get(from) ?? []).filter(part => !parts.has(part) && !copy.without.includes(part) && isPart(copy, part, id)) : [];
    const without = copy.without.some(part => parts.has(part)) || missing.length > 0 ? [...copy.without.filter(part => !parts.has(part)), ...missing] : copy.without;
    const isArranged = copy.isArranged || (!old.isArranged && isRearranged(pairs));

    if (isShifted || given !== copy || without !== copy.without || isArranged !== copy.isArranged) {
      copies.set(id, {
        ...given,
        without,
        isArranged,
        place,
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
