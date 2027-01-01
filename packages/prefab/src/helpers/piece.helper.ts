import type { TNullable } from "@eoussama/core";
import type { IDocument, IGroup, IGroupMember, IPalette, IPiece, IPieceShape, ITextDraw, IVector2, TMember, TOwnField, TPieceSetting, TScope } from "@satd/model";
import type { TPieceLetters } from "@satd/piece";

import type { IFollowing, IStretch, TCopyChanged, THandChange } from "../types/index.ts";
import type { TPair } from "./compare.helper.ts";
import type { TPrefabContent } from "./make.helper.ts";

import { CANVAS_HEIGHT, CANVAS_WIDTH, EMemberKind, EOwnField, EPieceSetting, isSameNamed, isTextFont, moveTextDraw, readHolders, toGroupMember, toMembers, withMembers, withNamedSetting } from "@satd/model";
import { countParts, fitPiece, layPiece, readPartSettings, withPieceValue } from "@satd/piece";
import { ECopyChange } from "../enums/index.ts";
import { createArrangement, findChanged } from "./compare.helper.ts";
import { isSameField, isSameValue, withoutOwn } from "./field.helper.ts";
import { followMember } from "./member.helper.ts";
import { stretchPlace, tidyNumber } from "./place.helper.ts";
import { findCommonMove } from "./version.helper.ts";



/*
 * How something ready-made holds together.
 *
 * What it is, where, how large and what it is set to is said by its group, and its TextDraws are what the recipe of its kind makes of that (@satd/piece).
 * Whoever changes it changes the one or the other, and has nothing to know of the two: a field of its settings changes what the group says, and a drag,
 * a color of a palette or a line of the text changes the TextDraws, as they do anywhere. The document is looked at once that is done.
 *
 * - Where the group says something else, its TextDraws are laid out anew.
 * - What was moved as a whole only stands elsewhere.
 * - What all the parts of a setting were given together is what it is set to from then on.
 * - Whatever else is other about a part was changed by hand. It stays as it is however the thing is set and resized, until it is put back.
 * - A part that is gone was taken out and stays away, and parts in another order or in other groups stay where they were put.
 * - A part that is locked stays as it is, and what it would have become is by hand from then on. Where all of them are locked, whatever reaches it was meant
 *   for all of it, as its numbers in the properties are, and it goes along whole.
 * - A color of a palette that changes reaches what is locked as well, here as in everything that follows one: what is made of it is made of the color it is now.
 */

/**
 * @description
 * A group that is something ready-made
 */
export type TPieceGroup = IGroup & Required<Pick<IGroup, "piece">>;

/**
 * @description
 * What is asked for as something ready-made is looked at
 */
export interface IPieceSettling {

  /**
   * @description
   * Makes what gives a part that comes in a name and an id that are free in the document, and takes note of each it gives.
   * It is asked for once for all that comes in with a change, and only where something does.
   */
  readonly toNames: () => Pick<IFollowing, "nameTextDraw">;

  /**
   * @description
   * Tells of a TextDraw, by its id, whether it is to stay as it is. None is unless it is given.
   */
  readonly isLocked?: (id: string) => boolean;
}

/**
 * @description
 * Something ready-made with the parts of it that a document has
 */
interface IStanding {

  /**
   * @description
   * What its group says
   */
  readonly piece: IPiece;

  /**
   * @description
   * Its TextDraws, each by the part it is, in the order of the document
   */
  readonly parts: ReadonlyMap<string, ITextDraw>;
}

/**
 * @description
 * What became of something ready-made as the document was changed
 */
interface IChanged extends IStanding {

  /**
   * @description
   * Whether nothing of what its group says is other but the numbers of colors that follow a palette, which reach what is locked as well
   */
  readonly isRepainted: boolean;
}

/**
 * @description
 * How small something ready-made can be scaled, in canvas units, so that there is always something of it to be made larger again
 */
const SMALLEST = 1 / 16;

/**
 * @description
 * The fields that say how the letters of a text look
 */
const LETTERS: ReadonlyArray<TOwnField> = [EOwnField.FONT, EOwnField.LETTER_SIZE];

/**
 * @description
 * The corner of the canvas, and no way at all
 */
const ORIGIN: IVector2 = { x: 0, y: 0 };

/**
 * @description
 * Check if a group is something ready-made
 *
 * @param group - The group
 * @returns True if it is, false otherwise
 */
export function isPiece(group: IGroup): group is TPieceGroup {
  return group.piece !== undefined;
}

/**
 * @description
 * Find what of everything ready-made in a document is a part of it
 *
 * @param document - The document
 * @param holders - What the parts in each group are parts of
 * @param isMeant - Tells by the id of its group what is asked for
 * @returns What its group says and its parts, by the id of the group
 */
function readStanding(document: IDocument, holders: ReadonlyMap<string, string>, isMeant: (id: string) => boolean): ReadonlyMap<string, IStanding> {
  const found = new Map(document.groups.filter(isPiece).filter(({ id }) => isMeant(id)).map(({ id, piece }) => [id, { piece, parts: new Map<string, ITextDraw>() }]));

  for (const textdraw of found.size === 0 ? [] : document.textdraws) {
    if (textdraw.part !== undefined && textdraw.group !== null) {
      found.get(holders.get(textdraw.group) ?? "")?.parts.set(textdraw.part, textdraw);
    }
  }

  return found;
}

/**
 * @description
 * Check if two groups say they are the same: the same thing, as large, at the same place, for the same screen and set to the same
 *
 * @param first - What the one says
 * @param second - What the other says
 * @returns True if they do, false otherwise
 */
function isSameShape(first: IPieceShape, second: IPieceShape): boolean {
  const keys = Object.keys({ ...first.values, ...first.named, ...second.named }) as Array<TPieceSetting>;

  return first === second || (first.kind === second.kind && first.version === second.version
    && isSameValue(first.place, second.place) && isSameValue(first.size, second.size)
    && first.screen.width === second.screen.width && first.screen.height === second.screen.height
    && keys.every(key => first.values[key] === second.values[key] && isSameNamed(first.named?.[key], second.named?.[key])));
}

/**
 * @description
 * Check if nothing of what a group says is other but the numbers of colors that follow the same of a palette as before, which is another one by now
 *
 * @param before - What it said
 * @param after - What it says
 * @returns True if so, false otherwise, as where it says the same
 */
function isRepainted(before: IPieceShape, after: IPieceShape): boolean {
  const followed = (Object.keys(after.named ?? {}) as Array<TPieceSetting>).filter(key => isSameNamed(before.named?.[key], after.named?.[key]));

  return !isSameShape(before, after) && isSameShape({ ...before, values: { ...before.values, ...Object.fromEntries(followed.map(key => [key, after.values[key]])) } }, after);
}

/**
 * @description
 * Have all that comes into a document with one change named by one, which knows what it gave to the first thing as it names what comes into the next
 *
 * @param settling - What gives names, and tells what is locked
 * @returns The same with that
 */
function nameTogether(settling: IPieceSettling): IPieceSettling {
  let names: TNullable<ReturnType<IPieceSettling["toNames"]>> = null;

  return {
    ...settling,
    toNames: () => {
      names ??= settling.toNames();

      return names;
    },
  };
}

/**
 * @description
 * Tell how the letters of the text of something look, as far as they were changed by hand: the text is laid out by what they are.
 * A dot or a corner that somebody made a text of has no say in it.
 *
 * @param piece - What its group says
 * @param parts - Its TextDraws
 * @returns What of it is by hand
 */
function readLetters(piece: IPiece, parts: ReadonlyMap<string, ITextDraw>): Partial<TPieceLetters> {
  const texts = [...parts].filter(([, { font, own }]) => isTextFont(font) && own !== undefined);
  const settings = texts.length === 0 ? null : readPartSettings(piece);
  const text = texts.find(([part]) => settings?.get(part)?.text !== undefined)?.[1];

  return {
    ...text?.own?.includes(EOwnField.FONT) === true ? { font: text.font } : null,
    ...text?.own?.includes(EOwnField.LETTER_SIZE) === true ? { letterSize: text.letterSize } : null,
  };
}

/**
 * @description
 * Tell which parts of something stay as they are though the rest of it changes: those that are locked, unless all of them are
 *
 * @param parts - Its TextDraws
 * @param isLocked - Tells of a TextDraw, by its id, whether it is locked. None is unless it is given.
 * @returns Tells of a TextDraw, by its id, whether it stays
 */
function readKept(parts: ReadonlyMap<string, ITextDraw>, isLocked: IPieceSettling["isLocked"] = () => false): (id: string) => boolean {
  return [...parts.values()].every(({ id }) => isLocked(id)) ? () => false : isLocked;
}

/**
 * @description
 * Set something ready-made to what all the parts of one of its settings were given together, and tell what is other about each part by itself
 *
 * @param piece - What its group says
 * @param changed - What was changed on each of its TextDraws
 * @param parts - Its parts
 * @param isLocked - Tells of a TextDraw whether it stays as it is
 * @returns What its group says then, and the fields of each part that were changed by hand
 */
function takeSettings(piece: IPiece, changed: ReadonlyMap<string, ReadonlyArray<TOwnField>>, parts: ReadonlyMap<string, ITextDraw>, isLocked: (id: string) => boolean): readonly [piece: IPiece, byHand: ReadonlyMap<string, ReadonlyArray<TOwnField>>] {
  const isMeant = [...changed.values()].some(fields => fields.includes(EOwnField.COLOR) || fields.includes(EOwnField.TEXT));
  const settings = isMeant ? readPartSettings(piece) : new Map<string, Partial<Record<TOwnField, TPieceSetting>>>();
  const taken = new Set<TPieceSetting>();
  let next = piece;

  for (const key of new Set([...settings.values()].flatMap(fields => Object.values(fields)))) {
    // One that has something of its own there already, or is locked, has no say in it.
    const takers = [...parts].flatMap(([part, textdraw]) => (Object.entries(settings.get(part) ?? {}) as Array<[TOwnField, TPieceSetting]>)
      .filter(([field, setting]) => setting === key && textdraw.own?.includes(field) !== true && !isLocked(textdraw.id))
      .map(([field]) => [part, field, textdraw] as const));
    const [first] = takers;

    if (first === undefined || !takers.every(([part, field, textdraw]) => changed.get(part)?.includes(field) === true && isSameField(first[2], textdraw, field))) {
      continue;
    }

    const [, field, { color, named, text }] = first;
    const isColor = field === EOwnField.COLOR;

    taken.add(key);
    next = withNamedSetting({ ...next, values: withPieceValue(next, key, isColor ? color : text) }, key, isColor ? named?.color : undefined);
  }

  const byHand = Array.from(changed, ([part, fields]) => [part, fields.filter((field) => {
    const setting = settings.get(part)?.[field];

    return field !== EOwnField.SCOPE && (setting === undefined || !taken.has(setting));
  })] as const);

  return [next, new Map(byHand.filter(([, fields]) => fields.length > 0))];
}

/**
 * @description
 * Add to what of a TextDraw is by hand
 *
 * @param textdraw - The TextDraw
 * @param fields - What is by hand from now on as well
 * @returns The TextDraw, which is the very one it was where there is nothing to add
 */
function withOwn(textdraw: ITextDraw, fields: ReadonlyArray<TOwnField>): ITextDraw {
  return fields.every(field => textdraw.own?.includes(field)) ? textdraw : { ...textdraw, own: Object.values(EOwnField).filter(field => textdraw.own?.includes(field) === true || fields.includes(field)) };
}

/**
 * @description
 * Lay the TextDraws of something ready-made out by what its group says, but for what is by hand
 *
 * @param member - Its group, with what stands in it
 * @param piece - What its group is to say
 * @param parts - Its parts
 * @param settling - What gives names, and tells what is locked
 * @returns The group with what stands in it then
 */
function layAnew(member: IGroupMember, piece: IPiece, parts: ReadonlyMap<string, ITextDraw>, settling: IPieceSettling): IGroupMember {
  const { isLocked, toNames } = settling;
  const isKept = readKept(parts, isLocked);
  const shape = fitPiece(piece);
  const [first] = parts.values();
  const stays = new Map([...parts].filter(([, { id }]) => isKept(id)));
  const recipe = layPiece(shape, readLetters(shape, parts));
  const wanted = recipe.map((textdraw): ITextDraw => {
    const locked = stays.get(textdraw.id);

    // Which players something is made for is up to whoever made it, and never by hand. What comes in is made for those the rest is.
    return locked === undefined ? { ...textdraw, scope: (parts.get(textdraw.id) ?? first ?? textdraw).scope } : { ...locked, id: textdraw.id };
  });
  let below: TNullable<string> = null;

  // One that is locked stays though there is no such part for now, over what it stood over.
  for (const [part, textdraw] of parts) {
    if (stays.has(part) && !recipe.some(({ id }) => id === part)) {
      wanted.splice(wanted.findIndex(({ id }) => id === below) + 1, 0, { ...textdraw, id: part });
    }

    below = part;
  }

  const known = new Map(parts);

  for (const textdraw of recipe) {
    const locked = stays.get(textdraw.id);

    if (locked !== undefined) {
      known.set(textdraw.id, withOwn(locked, Object.values(EOwnField).filter(field => field !== EOwnField.SCOPE && !isSameField(locked, textdraw, field))));
    }
  }

  // What comes in is named in the order it is counted in, and not in that it is drawn in.
  const coming = countParts(recipe.filter(({ id }) => !known.has(id) && !piece.without.includes(id)), ({ id }) => id);
  const names = coming.length === 0 ? null : toNames();
  const called = new Map(coming.map(({ id, name }) => [id, names?.nameTextDraw(name) ?? { id, name }]));

  const document: IDocument = { version: 1, name: "", textdraws: wanted, groups: [], palettes: [] };

  // It is brought to what the recipe gives as a copy is to its prefab.
  const { members } = followMember(member, { prefab: "", name: "", version: 0, place: ORIGIN, scale: { x: 1, y: 1 }, without: piece.without, isArranged: piece.isArranged }, { textdraws: known, groups: new Map() }, {
    prefab: { id: "", version: 1, shaped: 1, origin: ORIGIN, document },
    placed: document,
    following: {
      nameTextDraw: name => called.get(name) ?? { id: name, name },
      nameGroup: name => ({ id: name, name }),
    },
    isAstray: () => false,
  });
  const { piece: said } = member.group;
  const isSaid = said !== undefined && isSameShape(said, shape) && said.isArranged === shape.isArranged && said.without === shape.without;

  return toGroupMember(isSaid ? member.group : { ...member.group, piece: shape }, members);
}

/**
 * @description
 * Put other things in the place of groups of a document, wherever they stand. What is in one is done before it.
 *
 * @param members - What stands somewhere
 * @param change - Gives what a group becomes, or null for one that stays as it is
 * @returns What stands there then
 */
function changeGroups(members: ReadonlyArray<TMember>, change: (member: IGroupMember) => TNullable<IGroupMember>): ReadonlyArray<TMember> {
  return members.map((member) => {
    if (member.kind === EMemberKind.TEXTDRAW) {
      return member;
    }

    const inside = changeGroups(member.members, change);
    const own = inside.every((one, index) => one === member.members[index]) ? member : toGroupMember(member.group, inside);

    return change(own) ?? own;
  });
}

/**
 * @description
 * Find what in a document can be other than in the one before it, by what holds it. Nearly all of what a drag leaves alone is the very thing it was.
 *
 * @param before - The document before
 * @param after - The document after
 * @param olds - What the parts in each group were parts of before
 * @param holders - What they are parts of after
 * @returns The ids of the groups that hold it
 */
function findTouched(before: IDocument, after: IDocument, olds: ReadonlyMap<string, string>, holders: ReadonlyMap<string, string>): ReadonlySet<string> {
  const touched = new Set<string>();
  const note = (group: TNullable<string> | undefined, among: ReadonlyMap<string, string>): void => {
    const holder = typeof group === "string" ? among.get(group) : undefined;

    if (holder !== undefined) {
      touched.add(holder);
    }
  };

  for (let index = 0; index < Math.max(before.textdraws.length, after.textdraws.length); index++) {
    const [was, now] = [before.textdraws[index], after.textdraws[index]];

    if (was !== now) {
      note(was?.group, olds);
      note(now?.group, holders);
    }
  }

  after.groups.forEach((group, index) => {
    if (group !== before.groups[index]) {
      note(group.id, holders);
    }
  });

  return touched;
}

/**
 * @description
 * Tell what became of something ready-made once a document was changed
 *
 * @param was - The thing as it was
 * @param now - The thing as it is
 * @param pairs - Its parts that were there before and still are
 * @param document - The document after the change
 * @param isRearranged - Tells of its parts whether they were put in another order or into other groups
 * @param isLocked - Tells of a TextDraw whether it stays as it is
 * @returns What its group is to say, and its parts with what is by hand on each
 */
function readChange(was: IStanding, now: IStanding, pairs: ReadonlyArray<TPair>, document: IDocument, isRearranged: boolean, isLocked: (id: string) => boolean): IStanding {
  const { piece, parts } = now;
  const isSame = isSameShape(was.piece, piece);
  const gone = [...was.parts.keys()].filter(part => !parts.has(part) && !piece.without.includes(part));
  // Where it is something else in the same step, as where a text is pasted over another, what it has no longer by that was not taken out by anybody.
  const names = gone.length === 0 || isSame ? null : new Set(layPiece(fitPiece(piece)).map(({ id }) => id));
  const missing = names === null ? gone : gone.filter(part => names.has(part));
  const isBack = piece.without.some(part => parts.has(part));
  const settled: IPiece = {
    ...piece,
    without: missing.length > 0 || isBack ? [...piece.without.filter(part => !parts.has(part)), ...missing] : piece.without,
    isArranged: piece.isArranged || (!was.piece.isArranged && isRearranged),
  };
  // Whoever says how it stands, as scaling it, setting it and putting something back do, is taken at their word.
  const isSaid = !isSame
    || (was.piece.isArranged && !piece.isArranged)
    || was.piece.without.some(part => !piece.without.includes(part))
    || pairs.some(([before, after]) => before.own?.some(field => after.own?.includes(field) !== true) === true);

  if (isSaid) {
    return { piece: settled, parts };
  }

  // What is locked does not go along as the rest is moved.
  const free = pairs.filter(([, { id }]) => !isLocked(id));
  const offset = findCommonMove(free.length === 0 ? pairs : free);
  const isShifted = offset !== null && !isSameValue(offset, ORIGIN);
  const changed = new Map(pairs.flatMap((pair) => {
    const [before, after] = pair;
    const fields = before === after ? [] : findChanged(pair, false, document.palettes).filter(field => !(isShifted && field === EOwnField.POSITION) && after.own?.includes(field) !== true);

    return fields.length === 0 ? [] : [[after.part ?? "", fields] as const];
  }));
  const [set, byHand] = takeSettings(settled, changed, parts, isLocked);

  return {
    piece: isShifted ? { ...set, place: { x: tidyNumber(piece.place.x + offset.x), y: tidyNumber(piece.place.y + offset.y) } } : set,
    parts: byHand.size === 0 ? parts : new Map(Array.from(parts, ([part, textdraw]) => [part, withOwn(textdraw, byHand.get(part) ?? [])])),
  };
}

/**
 * @description
 * Tell what became of everything ready-made in a document that is other since the document was changed
 *
 * @param before - The document before the change
 * @param after - The document after it
 * @param isLocked - Tells of a TextDraw, by its id, whether it is to stay as it is
 * @returns What the group of each is to say, and its parts with what is by hand on each, by the id of the group. What was not there before is not in it.
 */
function readChanges(before: IDocument, after: IDocument, isLocked: IPieceSettling["isLocked"]): ReadonlyMap<string, IChanged> {
  const changes = new Map<string, IChanged>();
  const [olds, holders] = [readHolders(before.groups), readHolders(after.groups)];
  const touched = findTouched(before, after, olds, holders);
  const standing = readStanding(after, holders, id => touched.has(id));

  if (standing.size === 0) {
    return changes;
  }

  const known = new Map(before.textdraws.map(textdraw => [textdraw.id, textdraw]));
  // A group that was given another name goes by another id, and is known by what is in it.
  const homes = new Map(Array.from(standing, ([id, { parts }]) => {
    const old = [...parts.values()].map(textdraw => [textdraw, known.get(textdraw.id)] as const).find(([textdraw, was]) => was !== undefined && was.part === textdraw.part)?.[1];

    return [id, olds.get(old?.group ?? "") ?? id];
  }));
  const was = readStanding(before, olds, id => [...homes.values()].includes(id));
  const isRearranged = createArrangement(before, after);

  for (const [id, now] of standing) {
    const old = was.get(homes.get(id) ?? id);
    const pairs = old === undefined
      ? []
      : [...now.parts].flatMap(([part, textdraw]): Array<TPair> => {
          const other = old.parts.get(part);

          return other === undefined ? [] : [[other, textdraw]];
        });

    if (old === undefined || pairs.length === 0) {
      continue;
    }

    // One that says it is something else, as the text can have it say, is laid out as that. It has none of the parts it had then, nor what was changed on them.
    if (old.piece.kind !== now.piece.kind) {
      changes.set(id, { piece: now.piece, parts: new Map(Array.from(now.parts, ([part, { own: _own, ...textdraw }]) => [part, textdraw])), isRepainted: false });

      continue;
    }

    const isOther = isRearranged(pairs);

    if (isOther || old.piece !== now.piece || old.parts.size !== now.parts.size || pairs.some(([first, second]) => first !== second)) {
      changes.set(id, { ...readChange(old, now, pairs, after, isOther, readKept(now.parts, isLocked)), isRepainted: isRepainted(old.piece, now.piece) });
    }
  }

  return changes;
}

/**
 * @description
 * Check if nothing ready-made in a document can be other than it was in the one before
 *
 * @param before - The document before the change
 * @param after - The document after it
 * @returns True if nothing can, false otherwise
 */
function isUntouched(before: IDocument, after: IDocument): boolean {
  return before === after || !after.groups.some(isPiece) || (before.textdraws === after.textdraws && before.groups === after.groups);
}

/**
 * @description
 * Have everything ready-made in a document hold together, once the document was changed, whatever changed it: what its group says and what its TextDraws are
 * is brought together again, and what was changed by hand is noted. What was not there before, as something that was pasted, is left as it came.
 *
 * @param before - The document before the change
 * @param after - The document after it
 * @param settling - What gives names, and tells what is locked
 * @returns The document after, which is the very one where nothing of it is other
 */
export function settlePieces(before: IDocument, after: IDocument, settling: IPieceSettling): IDocument {
  const changes = isUntouched(before, after) ? new Map<string, IChanged>() : readChanges(before, after, settling.isLocked);
  const naming = nameTogether(settling);

  return changes.size === 0
    ? after
    : withMembers(after, changeGroups(toMembers(after), (member) => {
        const change = changes.get(member.group.id);

        return change === undefined ? null : layAnew(member, change.piece, change.parts, change.isRepainted ? { toNames: naming.toNames } : naming);
      }));
}

/**
 * @description
 * Have what is ready-made in a document say what became of it, and lay nothing out: every TextDraw stays where it is and as it is
 *
 * @param document - The document
 * @param changes - What the group of each is to say, and its parts with what is by hand on each, by the id of the group
 * @returns The document with that
 */
function withNoted(document: IDocument, changes: ReadonlyMap<string, IStanding>): IDocument {
  const noted = new Map([...changes.values()].flatMap(({ parts }) => [...parts.values()].map(textdraw => [textdraw.id, textdraw] as const)));

  return {
    ...document,
    textdraws: document.textdraws.map(textdraw => noted.get(textdraw.id) ?? textdraw),
    groups: document.groups.map((group) => {
      const change = changes.get(group.id);

      return change === undefined ? group : { ...group, piece: change.piece };
    }),
  };
}

/**
 * @description
 * Have everything ready-made in a document say what was changed on it since the document was changed, and lay nothing out: every TextDraw stays where it is and as it is.
 * It is for what comes to be ready-made right where it stands, which is laid out by where that is on the pixels of the screen once it is changed again, as what is moved is.
 *
 * @param before - The document before the change
 * @param after - The document after it
 * @returns The document after, which is the very one where nothing of it is other
 */
export function notePieces(before: IDocument, after: IDocument): IDocument {
  const changes = isUntouched(before, after) ? new Map<string, IChanged>() : readChanges(before, after, undefined);

  return changes.size === 0
    ? after
    : withNoted(after, new Map(Array.from(changes, ([id, { parts, piece }]) => {
        const laid = new Map(layPiece(fitPiece(piece), readLetters(piece, parts)).map(textdraw => [textdraw.id, textdraw]));

        // A ring that said how full it was has other letters for a text of its own, so those it has are by hand once such a one was typed over in it.
        return [id, { piece, parts: new Map(Array.from(parts, ([part, textdraw]) => {
          const own = laid.get(part);

          return [part, own === undefined ? textdraw : withOwn(textdraw, LETTERS.filter(field => !isSameField(textdraw, own, field)))];
        })) }];
      })));
}

/**
 * @description
 * Tell what something ready-made would be if its TextDraws went by what its group says alone. A place and a size that are less than a pixel of its screen off are those it has:
 * what was moved stands where its edges fall on the pixels otherwise.
 *
 * @param id - The id of its group
 * @param standing - What its group says and its parts
 * @param palettes - The palettes of the document
 * @returns Its TextDraws, each the very one it is where it is so, and those it lacks under ids no document has. What it was moved by as a whole they were not.
 */
function toLaid(id: string, standing: IStanding, palettes: ReadonlyArray<IPalette>): Array<ITextDraw> {
  const { parts, piece } = standing;
  const pixel = { x: CANVAS_WIDTH / piece.screen.width, y: CANVAS_HEIGHT / piece.screen.height };
  const isNear = (first: IVector2, second: IVector2): boolean => Math.abs(first.x - second.x) < pixel.x && Math.abs(first.y - second.y) < pixel.y;
  const measure = (from: IVector2, to: IVector2): IVector2 => ({ x: to.x - from.x, y: to.y - from.y });
  const recipe = layPiece(fitPiece(piece), readLetters(piece, parts));

  const offsets = recipe.flatMap((textdraw) => {
    const part = parts.get(textdraw.id);

    return part === undefined || part.own?.includes(EOwnField.POSITION) === true ? [] : [measure(textdraw.position, part.position)];
  });

  const [first = ORIGIN] = offsets;
  const offset = offsets.every(other => isNear(other, first)) && !isNear(first, ORIGIN) ? first : ORIGIN;

  return recipe.filter(textdraw => !piece.without.includes(textdraw.id)).map((textdraw): ITextDraw => {
    const part = parts.get(textdraw.id);

    if (part === undefined) {
      return { ...textdraw, id: JSON.stringify([id, textdraw.id]), group: id, part: textdraw.id };
    }

    const { group, name, own, scope } = part;
    const moved = moveTextDraw(textdraw, offset);
    const back = moveTextDraw(part, measure(offset, ORIGIN));

    const was: ITextDraw = {
      ...textdraw,
      ...own === undefined ? null : { own },
      id: part.id,
      name,
      group,
      scope,
      part: textdraw.id,
      position: isNear(moved.position, part.position) ? back.position : textdraw.position,
      textSize: isNear(moved.textSize, part.textSize) ? back.textSize : textdraw.textSize,
    };

    return findChanged([was, part], false, palettes).every(field => own?.includes(field)) ? part : was;
  });
}

/**
 * @description
 * Have what is ready-made in a document that somebody wrote go by what its TextDraws say. One who writes a screen as text, or has a chat do it, gives a button another color
 * where each of its TextDraws says its own, and leaves the line that says what all of it is set to. What they say otherwise than that line is taken as changed on them:
 * it is what the thing is set to where all of a setting say so, and by hand where one does. Every TextDraw stays as it is written, but for a ring that said how full it was
 * and has words by now: those have other letters, and it is laid out as where they are typed over in it.
 *
 * @param document - The document
 * @param isMeant - Tells by the id of its group what is looked at, which is everything ready-made unless it is given
 * @returns The document, which is the very one it was where all of it goes together
 */
export function claimPieces(document: IDocument, isMeant: (id: string) => boolean = () => true): IDocument {
  const standing = readStanding(document, readHolders(document.groups), isMeant);
  const laid = new Map(Array.from(standing, ([id, known]) => known.parts.size === 0 ? [] : toLaid(id, known, document.palettes)).flat().map(textdraw => [textdraw.id, textdraw]));

  if (laid.size === 0) {
    return document;
  }

  const ids = new Set(document.textdraws.map(({ id }) => id));
  const lacking = Array.from(laid.values()).filter(({ id }) => !ids.has(id));

  const before = { ...document, textdraws: [...document.textdraws.map(textdraw => laid.get(textdraw.id) ?? textdraw), ...lacking] };
  const changes = readChanges(before, document, undefined);
  const worded = [...changes].flatMap(([id, { piece }]) => piece.values[EPieceSetting.TEXT_KIND] === standing.get(id)?.piece.values[EPieceSetting.TEXT_KIND] ? [] : [id]);

  // Nothing comes in with that, and nothing needs a name: what is not written is noted to be taken out.
  return changes.size === 0 ? document : layPieces(withNoted(document, changes), worded, { toNames: () => ({ nameTextDraw: name => ({ id: name, name }) }) });
}

/**
 * @description
 * Lay some of what is ready-made in a document out anew, as what was just put elsewhere: where its edges fall on the pixels of the screen is another place then
 *
 * @param document - The document
 * @param groups - The ids of the groups. One that is nothing ready-made is passed over.
 * @param settling - What gives names, and tells what is locked
 * @returns The document
 */
export function layPieces(document: IDocument, groups: Iterable<string>, settling: IPieceSettling): IDocument {
  const meant = new Set(groups);
  const standing = readStanding(document, readHolders(document.groups), id => meant.has(id));
  const naming = nameTogether(settling);

  return standing.size === 0
    ? document
    : withMembers(document, changeGroups(toMembers(document), (member) => {
        const known = standing.get(member.group.id);

        return known === undefined ? null : layAnew(member, known.piece, known.parts, naming);
      }));
}

/**
 * @description
 * Make something ready-made, to be put into a document: a group with its TextDraws in it. Whoever puts it in gives everything a name and an id that are free there.
 *
 * @param shape - What it is laid out from
 * @param name - What the group is called
 * @param scope - Which players its TextDraws are made for
 * @returns The TextDraws, the group, and no palettes
 */
export function createPieceContent(shape: IPieceShape, name: string, scope: TScope): TPrefabContent {
  const fitted = fitPiece(shape);

  return {
    textdraws: layPiece(fitted).map(textdraw => ({ ...textdraw, group: name, part: textdraw.id, scope })),
    groups: [{ id: name, name, group: null, piece: { ...fitted, without: [], isArranged: false } }],
    palettes: [],
  };
}

/**
 * @description
 * List what was changed by hand on something ready-made: all of it that does not go by what it is set to
 *
 * @param document - The document
 * @param group - The id of its group
 * @returns The changes, part by part in the drawing order, and then what is of the whole. There are none for a group that is nothing ready-made.
 */
export function listByHand(document: IDocument, group: string): Array<THandChange> {
  const known = readStanding(document, readHolders(document.groups), id => id === group).get(group);

  if (known === undefined) {
    return [];
  }

  const { parts, piece: { isArranged, without } } = known;
  const names = new Set(without.length === 0 ? [] : layPiece(known.piece).map(({ id }) => id));

  return [
    ...[...parts].flatMap(([part, { own = [] }]) => own.map((field): THandChange => ({ kind: ECopyChange.FIELD, part, field }))),
    // One that was taken out and that it would not have now anyway is no change that is seen.
    ...without.filter(part => names.has(part)).map((part): THandChange => ({ kind: ECopyChange.WITHOUT, part })),
    ...isArranged ? [{ kind: ECopyChange.ORDER } as const] : [],
  ];
}

/**
 * @description
 * Take back what was changed by hand on something ready-made. The document is to be settled with that, as every change of one is, which lays it out anew.
 *
 * @param document - The document
 * @param group - The id of its group
 * @param changes - What is taken back
 * @returns The document
 */
export function putPieceBack(document: IDocument, group: string, changes: ReadonlyArray<TCopyChanged>): IDocument {
  const known = readStanding(document, readHolders(document.groups), id => id === group).get(group);

  if (known === undefined || changes.length === 0) {
    return document;
  }

  const isMeant = (id: string, field: TOwnField): boolean => changes.some(change => change.kind === ECopyChange.FIELD && change.field === field && known.parts.get(change.part)?.id === id);
  const back = new Set(changes.flatMap(change => change.kind === ECopyChange.WITHOUT ? [change.part] : []));
  const ids = new Set([...known.parts.values()].map(({ id }) => id));

  return {
    ...document,
    textdraws: document.textdraws.map(textdraw => ids.has(textdraw.id) ? withoutOwn(textdraw, field => isMeant(textdraw.id, field)) : textdraw),
    groups: document.groups.map(other => other.id !== group
      ? other
      : {
          ...other,
          piece: {
            ...known.piece,
            without: known.piece.without.filter(part => !back.has(part)),
            isArranged: known.piece.isArranged && !changes.some(({ kind }) => kind === ECopyChange.ORDER),
          },
        }),
  };
}

/**
 * @description
 * Note on what is ready-made that it was scaled as a whole, once its TextDraws were. Settled with that, it is laid out anew: its corners are as round
 * as they were, its lines as thick and its letters as large. One of which only some parts were scaled has those by hand.
 *
 * @param document - The document, with the TextDraws scaled
 * @param ids - The ids of the TextDraws that were scaled
 * @param stretch - How they were
 * @param isLocked - Tells of a TextDraw whether it stays as it is, and so has no say in whether all of the thing was scaled
 * @returns The document, which is the very one it was when nothing ready-made was scaled whole
 */
export function stretchPieces(document: IDocument, ids: ReadonlyArray<string>, stretch: IStretch, isLocked: (id: string) => boolean = () => false): IDocument {
  if (!document.groups.some(isPiece) || (stretch.x === null && stretch.y === null)) {
    return document;
  }

  const scaled = new Set(ids);
  const whole = new Set(Array.from(readStanding(document, readHolders(document.groups), () => true)).filter(([, { parts }]) => {
    const free = [...parts.values()].filter(({ id }) => scaled.has(id) || !isLocked(id));

    return free.length > 0 && free.every(({ id }) => scaled.has(id));
  }).map(([id]) => id));
  const on = (axis: "x" | "y", { place, size }: IPiece): readonly [place: number, size: number] => {
    const along = stretch[axis];

    return along === null ? [place[axis], size[axis]] : [tidyNumber(stretchPlace(place[axis], along)), Math.max(SMALLEST, tidyNumber(size[axis] * along.factor))];
  };

  return whole.size === 0
    ? document
    : {
        ...document,
        groups: document.groups.map((group) => {
          if (!isPiece(group) || !whole.has(group.id)) {
            return group;
          }

          const [[x, width], [y, height]] = [on("x", group.piece), on("y", group.piece)];

          return { ...group, piece: { ...group.piece, place: { x, y }, size: { x: width, y: height } } };
        }),
      };
}
