import type { TNullable } from "@eoussama/core";
import type { IDocument, IGroup, IPalette, ITextDraw, IVector2, TMember } from "@satd/model";

import type { IDuplication } from "../types/duplication.type.ts";

import { toDerivedId } from "@satd/dsl";
import { changeInside, EMemberKind, listMemberTextDraws, settleGroups, toMembers, withMembers } from "@satd/model";
import { layPieces, readParts, shiftCopies } from "@satd/prefab";
import { DEFAULT_DOCUMENT_NAME, DUPLICATE_OFFSET } from "../consts/document.const.ts";
import { findFreeCopyName } from "../group/name.helper.ts";
import { carryGuides } from "../guide/keep.helper.ts";
import { shiftTextDraw } from "../move/move.helper.ts";
import { settlePalettes } from "../palette/settle.helper.ts";
import { listAsNamed } from "../piece/order.helper.ts";
import { toSettling } from "../prefab/own.helper.ts";
import { findFreeName, nameCopies } from "../textdraw/name.helper.ts";
import { listIds } from "./id.helper.ts";



/**
 * @description
 * Give a document another name. Spaces around the name are dropped, and a name with nothing else in it is no name:
 * the document keeps the one it has.
 *
 * @param document - The document to rename
 * @param name - The new name
 * @returns The renamed document, or the same document when its name does not change
 */
export function renameDocument(document: IDocument, name: string): IDocument {
  const trimmed = name.trim();

  if (trimmed === "" || trimmed === document.name) {
    return document;
  }

  const renamed = { ...document, name: trimmed };

  carryGuides(document, renamed);

  return renamed;
}

/**
 * @description
 * What a document is called that nobody named, with the number that tells it from others that are open
 */
const GIVEN_NAME = new RegExp(`^${DEFAULT_DOCUMENT_NAME}(?: \\d+)?$`);

/**
 * @description
 * Call a document what the text of a screen that comes into it is called, where that is the first thing in it and nobody named it.
 * A name that somebody gave stays.
 *
 * @param document - The document, as it is before the screen is in it
 * @param name - What the text calls its document, or null when it says no name
 * @returns The document under that name, or the same document
 */
export function takeName(document: IDocument, name: TNullable<string>): IDocument {
  const isFree = document.textdraws.length === 0 && GIVEN_NAME.test(document.name);

  return name === null || !isFree || GIVEN_NAME.test(name.trim()) ? document : renameDocument(document, name);
}

/**
 * @description
 * Put something over what stands in a group of a document, or over everything of it
 *
 * @param document - The document
 * @param group - The id of the group, or null for outside of every group
 * @param added - What is put there: TextDraws, and the groups they come in
 * @returns The document with it
 */
function putOnTop(document: IDocument, group: TNullable<string>, added: Pick<IDocument, "groups" | "textdraws">): IDocument {
  return withMembers(document, changeInside(toMembers(document), group, inside => [...inside, ...toMembers(added)]));
}

/**
 * @description
 * Add a TextDraw to a document, after the ones it has, so that it is the last a script creates
 * and the game draws it over the others of its scope. One that goes into a group is over what is in that.
 *
 * @param document - The document to add to
 * @param textdraw - The TextDraw to add, with an id and a name no TextDraw of the document has
 * @param group - The id of the group it goes into, or null for none, which it is unless given
 * @returns The document with the TextDraw at its end, or at that of the group
 */
export function addTextDraw(document: IDocument, textdraw: ITextDraw, group: TNullable<string> = null): IDocument {
  return group === null ? { ...document, textdraws: [...document.textdraws, textdraw] } : putOnTop(document, group, { groups: [], textdraws: [textdraw] });
}

/**
 * @description
 * What groups are called by now, while names are given to new ones
 */
interface IGroupNames {

  /**
   * @description
   * The names that are taken
   */
  readonly names: Set<string>;

  /**
   * @description
   * The ids that are taken
   */
  readonly ids: Set<string>;
}

/**
 * @description
 * List what the groups of a document are called, for names to be given to new ones
 *
 * @param document - The document
 * @returns The names and the ids that are taken
 */
function listGroupNames(document: IDocument): IGroupNames {
  return { names: new Set(document.groups.map(group => group.name)), ids: new Set(document.groups.map(group => group.id)) };
}

/**
 * @description
 * Name some groups as they come into a document that has others, each with the id its name gives there. What makes one a copy of a prefab, a part of one or something ready-made comes along.
 *
 * @param taken - What the groups are called that are there, to which these are added
 * @param groups - The groups, one before those in it
 * @param toName - Makes the name of each, from the names that are taken by then and what it is
 * @returns For each group, by its id, what it is in the document
 */
function nameGroups(taken: IGroupNames, groups: ReadonlyArray<IGroup>, toName: (taken: ReadonlySet<string>, group: IGroup) => string): ReadonlyMap<string, IGroup> {
  const { ids, names } = taken;
  const named = new Map<string, IGroup>();

  for (const member of groups) {
    const { group, id, name: _name, ...rest } = member;
    const next = { name: toName(names, member), group: group === null ? null : named.get(group)?.id ?? null };
    const added = { ...next, id: toDerivedId(next.name, ids), ...rest };

    names.add(added.name);
    ids.add(added.id);
    named.set(id, added);
  }

  return named;
}

/**
 * @description
 * Add TextDraws from elsewhere to a document, over the others of their scope and in the order they have, with the groups they are in.
 * A name is kept unless the document has it already, as it does when what was copied is put back beside it,
 * and each has the id its name gives. They are in no group of the document, but in those that come with them, unless they are to go into one.
 * A color that follows one of a palette is what that is in the document: gold is gold there. Where the document does not have the palette,
 * it gets the one of the browser, or else the one that comes with them.
 *
 * @param document - The document
 * @param textdraws - The TextDraws, where they go
 * @param groups - The groups they are in, one before those in it, none unless given
 * @param into - The id of the group of the document they go into, or null for none, which it is unless given
 * @param palettes - The palettes that come with them, none unless given
 * @returns The document with them, the id each was given, in the order they were given in, and the ids of the groups that are in no other of those that came with them
 */
export function insertTextDraws(document: IDocument, textdraws: ReadonlyArray<ITextDraw>, groups: ReadonlyArray<IGroup> = [], into: TNullable<string> = null, palettes: ReadonlyArray<IPalette> = []): readonly [document: IDocument, ids: ReadonlyArray<string>, groups: ReadonlyArray<string>] {
  const names = new Set(document.textdraws.map(textdraw => textdraw.name));
  const ids = listIds(document);
  const skips = new Map<string, number>();
  const named = nameGroups(listGroupNames(document), groups, (taken, group) => taken.has(group.name) ? findFreeCopyName(taken, group) : group.name);
  const called = new Map(listAsNamed(textdraws, groups).map((textdraw) => {
    const name = names.has(textdraw.name) ? findFreeName(names, textdraw.name, skips) : textdraw.name;
    const id = toDerivedId(name, ids);

    names.add(name);
    ids.add(id);

    return [textdraw, { id, name }] as const;
  }));
  const added = textdraws.map((textdraw): ITextDraw => ({ ...textdraw, ...called.get(textdraw), group: textdraw.group === null ? null : named.get(textdraw.group)?.id ?? null }));
  const put = settlePalettes(document, putOnTop(document, into, { textdraws: added, groups: [...named.values()] }), palettes);
  const next = layPieces(put, Array.from(named.values(), ({ id }) => id), toSettling(put));

  return [next, added.map(textdraw => textdraw.id), [...named.values()].filter(group => group.group === null).map(group => group.id)];
}

/**
 * @description
 * Remove TextDraws from a document, keeping the others in their order. A group goes with the last TextDraw in it.
 *
 * @param document - The document to remove from
 * @param ids - The ids of the TextDraws to remove
 * @returns The document without them, or the same document when it has none of them
 */
export function removeTextDraws(document: IDocument, ids: ReadonlyArray<string>): IDocument {
  const removed = new Set(ids);
  const textdraws = document.textdraws.filter(textdraw => !removed.has(textdraw.id));

  return textdraws.length === document.textdraws.length ? document : settleGroups({ ...document, textdraws });
}

/**
 * @description
 * Duplicate TextDraws of a document, once or to several places at once. The copies come together, in the order of what they are copies of, right after the last of those:
 * the copy of a card with a box, a picture and a price is a card of its own, in the layers and in the exported code,
 * and is drawn over the card it is a copy of. The copies for the other places come after that, one place after the other.
 * Each copy is under a name of its own and with the id that name gives, and what is copied to one place has the same number.
 * A copy is in the group its original is in, right after the last one that is copied there. A group that is copied as one gives another group beside it.
 *
 * @param document - The document to duplicate in
 * @param ids - The ids of the TextDraws to duplicate
 * @param offsets - How far the copies are from what they are copies of, in canvas units, for each place: once, a little down and to the right, unless given,
 * so that a copy does not hide what it is a copy of
 * @param groups - The ids of the groups that are copied as one, of which the TextDraws are named too, none unless given
 * @returns The document with the copies, their ids and those of what they are copies of, or the same document and no id when it has none of the TextDraws
 */
export function duplicateTextDraws(document: IDocument, ids: ReadonlyArray<string>, offsets: ReadonlyArray<IVector2> = [DUPLICATE_OFFSET], groups: ReadonlyArray<string> = []): IDuplication {
  const duplicated = new Set(ids);
  const whole = new Set(groups);
  const taken = listIds(document);
  const originals = document.textdraws.filter(textdraw => duplicated.has(textdraw.id));
  const listed = listAsNamed(originals, document.groups);
  const names = nameCopies(new Set(document.textdraws.map(textdraw => textdraw.name)), listed.map(textdraw => textdraw.name), offsets.length);

  const places = offsets.map((offset, place) => new Map(listed.map((textdraw, index) => {
    const name = names[place]?.[index] ?? textdraw.name;
    // Which group it is in is said by where it is put. A group that is copied as one has it as the part of a prefab it is.
    const copy = { ...shiftTextDraw(textdraw, offset), id: toDerivedId(name, taken), name, group: null };

    taken.add(copy.id);

    return [textdraw.id, copy];
  })));

  const members = toMembers(document);
  const found: Array<IGroup> = [];

  /**
   * @description
   * Check if something is copied by itself: a TextDraw that is named, or a group that is copied as one and has any of them in it
   *
   * @param member - The TextDraw or the group
   * @returns True if a copy of it goes beside it, false otherwise
   */
  const isCopied = (member: TMember): boolean => member.kind === EMemberKind.TEXTDRAW
    ? duplicated.has(member.textdraw.id)
    : whole.has(member.group.id) && listMemberTextDraws(member.members).some(textdraw => duplicated.has(textdraw.id));

  /**
   * @description
   * List the groups that are copied, one before those in it
   *
   * @param inside - What stands somewhere
   * @param isWithin - Whether it stands in a group that is copied
   */
  const listCopied = (inside: ReadonlyArray<TMember>, isWithin: boolean): void => {
    for (const member of inside) {
      if (member.kind === EMemberKind.GROUP) {
        const isOne = isWithin || isCopied(member);

        if (isOne) {
          found.push(isWithin ? member.group : { ...member.group, group: null });
        }

        listCopied(member.members, isOne);
      }
    }
  };

  listCopied(members, false);

  const parts = readParts(document);
  const held = found.map((group) => {
    // What stays behind of a copy of a prefab or of something ready-made, as what is hidden, was taken out of the copy that is made of it.
    const missing = Array.from(parts.get(group.id)?.textdraws ?? []).filter(([, { id }]) => !duplicated.has(id)).map(([part]) => part);

    if (missing.length === 0) {
      return group;
    }

    const leave = <T extends { readonly without: ReadonlyArray<string> }>(said: T): T => ({ ...said, without: [...said.without, ...missing] });

    return { ...group, ...group.copy === undefined ? null : { copy: leave(group.copy) }, ...group.piece === undefined ? null : { piece: leave(group.piece) } };
  });
  const called = listGroupNames(document);
  const last = new Map<string, string>();
  const named = offsets.map(offset => nameGroups(called, shiftCopies(held, offset), (known, group) => {
    // The numbers up to that of the copy before are taken, so the search goes on from there.
    const name = findFreeCopyName(known, { ...group, name: last.get(group.id) ?? group.name });

    last.set(group.id, name);

    return name;
  }));

  /**
   * @description
   * Copy what is copied of some things to one of the places, and leave out the rest. A group with nothing in it is left out of the document.
   *
   * @param inside - The things
   * @param place - Which of the places
   * @returns The copies
   */
  const copy = (inside: ReadonlyArray<TMember>, place: number): Array<TMember> => inside.flatMap((member): Array<TMember> => {
    if (member.kind === EMemberKind.TEXTDRAW) {
      const textdraw = places[place]?.get(member.textdraw.id);

      return textdraw === undefined ? [] : [{ ...member, textdraw }];
    }

    const group = named[place]?.get(member.group.id);

    return group === undefined ? [] : [{ ...member, group, members: copy(member.members, place) }];
  });

  /**
   * @description
   * Put the copies in beside what they are copies of
   *
   * @param inside - What stands somewhere
   * @returns What is to stand there
   */
  const put = (inside: ReadonlyArray<TMember>): ReadonlyArray<TMember> => {
    const copied = new Set(inside.filter(isCopied));
    const kept = inside.map(member => member.kind === EMemberKind.TEXTDRAW || copied.has(member) ? member : { ...member, members: put(member.members) });

    return kept.toSpliced(inside.findLastIndex(member => copied.has(member)) + 1, 0, ...offsets.flatMap((_, place) => copy([...copied], place)));
  };

  const copied = originals.length === 0 || offsets.length === 0 ? document : withMembers(document, put(members));
  const next = layPieces(copied, named.flatMap(copies => Array.from(copies.values(), ({ id }) => id)), toSettling(copied));
  const sources = new Map(places.flatMap(copies => Array.from(copies, ([source, { id }]) => [id, source])));
  const made = next.textdraws.filter(textdraw => sources.has(textdraw.id)).map(textdraw => textdraw.id);

  return {
    document: next,
    copies: made,
    sources: made.flatMap(id => sources.get(id) ?? []),
    groups: named.flatMap(copies => found.filter(group => group.group === null).flatMap(group => copies.get(group.id)?.id ?? [])),
  };
}
