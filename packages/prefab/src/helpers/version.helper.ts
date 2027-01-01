import type { TNullable } from "@eoussama/core";
import type { ICopy, IDocument, IGroup, IPalette, IPiece, ITextDraw, IVector2, TOwnField, TPieceSetting } from "@satd/model";

import type { IPrefab, IPrefabMark } from "../types/index.ts";

import { EOwnField, EPieceValue, findPaletteColor, findPieceSetting, isSameNamed, listTakers } from "@satd/model";

import { isReleased, isSameField, isSameValue } from "./field.helper.ts";
import { shiftPart, tidyNumber } from "./place.helper.ts";



/**
 * @description
 * The fields that say where something is and how large, or what those numbers mean. How many lines a text has is among the last:
 * the letters of a copy that is larger or smaller are sized for its box to hold them.
 */
const SHAPE: ReadonlySet<TOwnField> = new Set<TOwnField>([EOwnField.POSITION, EOwnField.LETTER_SIZE, EOwnField.TEXT_SIZE, EOwnField.ALIGNMENT, EOwnField.FONT, EOwnField.TEXT, EOwnField.USE_BOX, EOwnField.PROPORTIONAL]);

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
 * Tell of the settings of a prefab what a copy goes by: which there are, of which kind, what each is kept within, and what takes them. What they are called and in which order
 * they are offered is read off the prefab itself, and what each has is what all has that takes it.
 *
 * @param document - What is in the prefab
 * @returns The same text for two that are alike in that
 */
function describeSettings(document: IDocument): string {
  const { settings } = document;
  const order = ([first = ""]: ReadonlyArray<unknown>, [second = ""]: ReadonlyArray<unknown>): number => String(first).localeCompare(String(second));

  return settings === undefined
    ? ""
    : JSON.stringify([
        settings.map(({ id, kind, max, min }) => [id, kind, min, max]).toSorted(order),
        listTakers(document).map(({ field, id, kind, setting }) => [JSON.stringify([kind, id, field]), setting]).toSorted(order),
      ]);
}

/**
 * @description
 * Read what is ready-made in a prefab
 *
 * @param document - What is in the prefab
 * @returns What each group that is says, by its id
 */
function readPieces(document: Pick<IDocument, "groups">): ReadonlyMap<string, IPiece> {
  return new Map(document.groups.flatMap(({ id, piece }) => piece === undefined ? [] : [[id, piece]]));
}

/**
 * @description
 * Check if what is ready-made in a prefab has the same colors as before, those as well that no part of it has for now: a ring that is empty in the prefab
 * shows its color on a copy that is half full. What a palette does to one is no other color, as with everything else in a prefab.
 *
 * @param before - What was in the prefab
 * @param after - What is in it now
 * @param palettes - The palettes there are, with those that went with the last thing that followed them
 * @returns True if it has, and where one only follows nothing anymore since what it followed is gone, false otherwise
 */
function isSamePainted(before: IDocument, after: IDocument, palettes: ReadonlyArray<IPalette>): boolean {
  const olds = readPieces(before);

  return Array.from(readPieces(after)).every(([id, piece]) => {
    const old = olds.get(id);

    return old === undefined || old === piece || (Object.keys(piece.values) as Array<TPieceSetting>).filter(key => findPieceSetting(piece.kind, key)?.kind === EPieceValue.COLOR).every((key) => {
      const [was, now] = [old.named?.[key], piece.named?.[key]];
      const isSame = old.values[key] === piece.values[key];

      return isSameNamed(was, now) ? now !== undefined || isSame : isSame && now === undefined && was !== undefined && findPaletteColor(palettes, was) === undefined;
    });
  });
}

/**
 * @description
 * Check if what is ready-made in a prefab is laid out from the same, wherever it stands. A larger copy lays it out anew, in which a corner can show
 * that had no room in the prefab.
 *
 * @param before - What was in the prefab
 * @param after - What is in it now
 * @returns True if all of it is, false otherwise
 */
function isSamePieces(before: IDocument, after: IDocument): boolean {
  const [olds, pieces] = [readPieces(before), readPieces(after)];

  return olds.size === pieces.size && Array.from(pieces).every(([id, { isArranged, kind, screen, size, values, version, without }]) => {
    const old = olds.get(id);

    // A color moves nothing.
    return old !== undefined && (old.values === values || Object.entries(values).every(([key, value]) => old.values[key as TPieceSetting] === value || findPieceSetting(kind, key as TPieceSetting)?.kind === EPieceValue.COLOR))
      && old.kind === kind && old.version === version && isSameValue(old.size, size) && isSameValue(old.screen, screen)
      // A corner that was taken out while there is none in the prefab is missing on a copy that is round.
      && old.isArranged === isArranged && isSameValue(old.without, without);
  });
}

/**
 * @description
 * Check if the copies of other prefabs that are in a prefab are as the same versions of those, as large and with the same given to them. A larger copy of the prefab
 * lays out anew what is ready-made in there, which can be another than it was with nothing in the prefab to tell it by.
 *
 * @param before - What was in the prefab
 * @param after - What is in it now
 * @returns True if all of them are, false otherwise
 */
function isSameCopies(before: IDocument, after: IDocument): boolean {
  const read = ({ groups }: IDocument): ReadonlyMap<string, ICopy> => new Map(groups.flatMap(({ copy, id }) => copy === undefined ? [] : [[id, copy]]));
  const [olds, copies] = [read(before), read(after)];

  return olds.size === copies.size && Array.from(copies).every(([id, { named = {}, prefab, scale, values = {}, version, without }]) => {
    const old = olds.get(id);
    const { named: links = {}, values: given = {} } = old ?? {};

    return old !== undefined && old.prefab === prefab && old.version === version && isSameValue(old.scale, scale) && isSameValue(old.without, without)
      // What a palette does to a color is none of it, as with everything else in a prefab.
      && Object.keys({ ...given, ...values }).every(key => isSameNamed(links[key], named[key]) && (named[key] !== undefined || given[key] === values[key]));
  });
}

/**
 * @description
 * Count on the versions of a prefab once it was changed. A version is only another one where a copy has something to follow:
 * a name is none, that of a setting among them, nor is moving all of the prefab, which its corner goes along with, nor what a palette does to its colors, since the copies follow
 * the palette themselves. One that was emptied is followed by nothing,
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
  // A palette goes with the last thing that follows it. One that is gone does not say that a color was taken out of it, and what followed it may have been let go of.
  const palettes = [...after.palettes, ...before.palettes.filter(({ id }) => after.palettes.every(palette => palette.id !== id))];
  const isSame = (fields: ReadonlyArray<TOwnField>): boolean => moved.every(([old, textdraw]) => fields.every(field => isSameField(old, textdraw, field) || isReleased(old, textdraw, field, palettes)));
  const place = ({ group, id }: Pick<IGroup, "group" | "id">): string => JSON.stringify([id, group]);
  const isAlike = (first: ReadonlyArray<Pick<IGroup, "group" | "id">>, second: ReadonlyArray<Pick<IGroup, "group" | "id">>): boolean => first.length === second.length && first.every((member, index) => place(member) === place(second[index] ?? member));

  const isWhole = isAlike(before.textdraws, after.textdraws) && isAlike(before.groups, after.groups);
  // What a copy was given for a setting can move things in it as another thing takes that, or none does anymore.
  const isSet = describeSettings(before) !== describeSettings(after) || !isSamePieces(before, after) || !isSameCopies(before, after);
  const isShaped = pairs.length < after.textdraws.length || isSet || !isSame([...SHAPE]);
  const origin = offset.x === 0 && offset.y === 0 ? corner : { x: tidyNumber(corner.x + offset.x), y: tidyNumber(corner.y + offset.y) };

  return isWhole && !isSet && isSame(Object.values(EOwnField)) && isSamePainted(before, after, palettes) ? { version: known, shaped, origin } : { version, shaped: isShaped ? version : shaped, origin };
}

/**
 * @description
 * Count on the versions of a prefab once it is another one, which is no change of the one that is known: one that came from elsewhere, or one that comes back.
 * It keeps the version it is in where that is the later one, since what is a copy of it elsewhere says that version. One that is older is another version
 * from then on, for the copies of the one that is known to go along with it. Its corner is where it has it, whatever was moved by whom.
 *
 * @param known - The prefab as it was known
 * @param given - The one that takes its place
 * @param now - The time, in milliseconds since the first of January 1970
 * @returns What is kept beside it from now on
 */
export function countTaken(known: Omit<IPrefab, "id">, given: Omit<IPrefab, "id">, now: number): IPrefabMark {
  const counted = countVersion(known, known.document, given.document, now);
  // Each part of it can be as far from the corner as before, and the corner somewhere else in it: a copy stands elsewhere then.
  const isMoved = !isSameValue(counted.origin, given.origin);
  const version = given.version > known.version ? given.version : isMoved ? Math.max(now, known.version + 1) : counted.version;

  // Neither of the two says when the other had its places changed.
  return { version, shaped: isMoved || counted.shaped > known.shaped ? version : Math.max(known.shaped, given.shaped), origin: given.origin };
}
