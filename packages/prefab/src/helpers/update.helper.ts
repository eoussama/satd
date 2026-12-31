import type { TNullable } from "@eoussama/core";
import type { ICopy, IDocument, IGroup, IGroupMember, ITextDraw, TMember } from "@satd/model";

import type { IFollowing, IIdentity, IPrefab, TScaler } from "../types/index.ts";
import type { ICopyParts, TCopyGroup } from "./copy.helper.ts";

import { bringPalettes, DEFAULT_TEXTDRAW, EMemberKind, EOwnField, isTextSizePlace, settleColors, toGroupMember, toMembers, withMembers } from "@satd/model";

import { isCopy, listCopies, readParts } from "./copy.helper.ts";
import { isSameField, takeField, takeNumbers } from "./field.helper.ts";
import { toTextDrawPart } from "./make.helper.ts";
import { placeParts, scaleNumbers, tidyNumber } from "./place.helper.ts";



/*
 * How a copy follows its prefab.
 *
 * Everything of the copy is as the prefab has it, but for what is its own. What the prefab has more of comes in, and what it has no longer goes.
 * What was put into the copy and is no part of the prefab stays over what it stood over. The names stay as they are, since a script goes by them:
 * only what comes in is given one.
 * A color of the prefab that follows one of a palette follows it in the copy as well, and is what the palette of that name has in the document.
 * Where the document has no such palette, it comes along.
 */

/**
 * @description
 * A field that says where a TextDraw is or how large
 */
export type TPlaceField = typeof EOwnField.LETTER_SIZE | typeof EOwnField.POSITION | typeof EOwnField.TEXT_SIZE;

/**
 * @description
 * Tells whether a number of a part is to be looked up in the prefab whatever the version of the copy is
 *
 * @param part - The part
 * @param field - The field the number is of
 * @returns True if it is, false for one that is only where the prefab changed such a number since
 */
export type TAstray = (part: string, field: TPlaceField) => boolean;

/**
 * @description
 * Check if a copy is of an older version than the prefab, and can be brought to it. That the two differ in anything is not said by that: `createUnlikeList` tells.
 *
 * @param copy - The copy
 * @param prefab - The prefab
 * @returns True if there is a newer version to follow, false otherwise, as for a copy of a newer version than the prefab is known in
 */
export function isBehind(copy: ICopy, prefab: IPrefab): boolean {
  return copy.version < prefab.version && prefab.document.textdraws.length > 0;
}

/**
 * @description
 * Check if a copy is of a newer version of a prefab than the one that is known, as in a project that comes from somebody who changed the prefab since.
 * Nothing on it can be put back, since what it had is not there.
 *
 * @param copy - The copy
 * @param prefab - The prefab, as it is known
 * @returns True if it is, false otherwise
 */
export function isAhead(copy: ICopy, prefab: IPrefab): boolean {
  return copy.version > prefab.version;
}

/**
 * @description
 * Bring a TextDraw of a copy to what the prefab has, but for what is its own
 *
 * @param from - The TextDraw as the prefab has it, where the copy has it stand and as large
 * @param textdraw - The TextDraw of the copy
 * @param isLaidOut - Tells of a number of where it is and how large whether it is as the version of the prefab the copy was as has it still
 * @returns The TextDraw, which is the very one it was when nothing of it changes
 */
function followPart(from: ITextDraw, textdraw: ITextDraw, isLaidOut: (field: TPlaceField) => boolean): ITextDraw {
  const own = new Set(textdraw.own);
  const stays = (field: TPlaceField): boolean => isLaidOut(field) || own.has(field);
  const position = stays(EOwnField.POSITION) ? textdraw.position : from.position;
  // One that is as large as in the prefab is so from where the prefab has it, though it may have stood elsewhere until now.
  const sized = stays(EOwnField.TEXT_SIZE) ? textdraw : from;
  const { group, id, name, part } = textdraw;
  let next: ITextDraw = { ...from, id, name, group, part, ...own.size === 0 ? null : { own: textdraw.own } };

  for (const field of own) {
    next = takeField(next, textdraw, field);
  }

  // Where its lines wrap is as far from where it is as it was where that is set, though only one of the two is its own.
  const isPlace = isTextSizePlace(sized.font, sized.alignment) && isTextSizePlace(next.font, next.alignment) && sized.textSize.x !== DEFAULT_TEXTDRAW.textSize.x;
  const shift = isPlace ? position.x - sized.position.x : 0;

  next = {
    ...takeNumbers(next, textdraw),
    position,
    letterSize: stays(EOwnField.LETTER_SIZE) ? textdraw.letterSize : from.letterSize,
    textSize: shift === 0 ? sized.textSize : { x: tidyNumber(sized.textSize.x + shift), y: sized.textSize.y },
  };

  return Object.values(EOwnField).every(field => isSameField(textdraw, next, field)) ? textdraw : next;
}

/**
 * @description
 * Name something that stands in a copy: by the part it is, or by its id when it is none
 *
 * @param member - The TextDraw or the group
 * @returns A text nothing else in the copy goes by
 */
function toKey(member: TMember): string {
  const { id, part } = member.kind === EMemberKind.GROUP ? member.group : member.textdraw;

  return JSON.stringify([member.kind, part === undefined, part ?? id]);
}

/**
 * @description
 * Put something into a list right after another thing of it, or before all of it
 *
 * @param members - The list
 * @param added - What is put in
 * @param after - What the thing it goes after goes by, or null for before all
 * @returns The list with it
 */
function insertAfter(members: ReadonlyArray<TMember>, added: TMember, after: TNullable<string>): Array<TMember> {
  return members.toSpliced(after === null ? 0 : members.findIndex(member => toKey(member) === after) + 1, 0, added);
}

/**
 * @description
 * List what was put into a copy and is no part of the prefab, of something in it that the prefab no longer has there
 *
 * @param member - What stands in the copy
 * @returns What was put in, each group of it as one
 */
function listAdded(member: TMember): Array<TMember> {
  if (member.kind === EMemberKind.TEXTDRAW) {
    return member.textdraw.part === undefined ? [member] : [];
  }

  return member.group.part === undefined ? [member] : member.members.flatMap(listAdded);
}

/**
 * @description
 * Put what was put into a copy over what it stood over there, in what the prefab has in it now
 *
 * @param now - What the prefab has somewhere in it
 * @param before - What stands there in the copy
 * @returns Both together
 */
function weave(now: ReadonlyArray<TMember>, before: ReadonlyArray<TMember>): ReadonlyArray<TMember> {
  const old = new Map(before.map(member => [toKey(member), member]));
  let woven: ReadonlyArray<TMember> = now.map((member) => {
    const known = old.get(toKey(member));

    return member.kind === EMemberKind.GROUP && known?.kind === EMemberKind.GROUP ? toGroupMember(member.group, weave(member.members, known.members)) : member;
  });
  const keys = new Set(now.map(toKey));
  let last: TNullable<string> = null;

  for (const member of before) {
    const key = toKey(member);

    if (keys.has(key)) {
      last = key;

      continue;
    }

    for (const added of listAdded(member)) {
      woven = insertAfter(woven, added, last);
      last = toKey(added);
    }
  }

  return woven;
}

/**
 * @description
 * What a copy follows, and how
 */
interface IFollow {

  /**
   * @description
   * The prefab
   */
  readonly prefab: IPrefab;

  /**
   * @description
   * What the document has to say to what comes into it
   */
  readonly following: IFollowing;

  /**
   * @description
   * Tells of the numbers of a part that are to be looked up in the prefab, though the copy may be as recent as that
   */
  readonly isAstray: TAstray;
}

/**
 * @description
 * Bring a copy to what its prefab has
 *
 * @param member - The copy, with what stands in it
 * @param copy - What its group says of it, which is what it is brought to
 * @param parts - What of it is a part of the prefab
 * @param follow - What it follows, and how
 * @returns The copy after that
 */
function followMember(member: IGroupMember, copy: ICopy, parts: ICopyParts, follow: IFollow): IGroupMember {
  const { following, isAstray, prefab } = follow;
  const { nameGroup, nameTextDraw, scale = scaleNumbers } = following;
  const { document } = prefab;
  const without = new Set(copy.without);
  const isRecent = copy.version >= prefab.shaped;

  const textdraws = new Map(placeParts(prefab, copy, scale).filter(({ id }) => !without.has(id)).map((placed) => {
    const [from, known] = [toTextDrawPart(placed), parts.textdraws.get(placed.id)];

    return [placed.id, known === undefined ? { ...from, ...nameTextDraw(placed.name), group: null } : followPart(from, known, field => isRecent && !isAstray(placed.id, field))];
  }));
  const groups = new Map<string, IGroup>();

  /**
   * @description
   * Take what stands somewhere in the prefab as what stands there in the copy
   *
   * @param members - What stands there in the prefab
   * @returns What stands there in the copy, without the parts that were taken out of it
   */
  const take = (members: ReadonlyArray<TMember>): Array<TMember> => members.flatMap((other): Array<TMember> => {
    if (other.kind === EMemberKind.TEXTDRAW) {
      const textdraw = textdraws.get(other.textdraw.id);

      return textdraw === undefined ? [] : [{ ...other, textdraw }];
    }

    const inside = take(other.members);
    const { id, name } = other.group;
    const group = parts.groups.get(id) ?? groups.get(id) ?? (inside.length === 0 ? null : { ...nameGroup(name), group: null, part: id });

    if (group !== null) {
      groups.set(id, group);
    }

    // One of the copy in which none of its parts are left can still hold what was put into it. It goes with that, or where there is nothing.
    return group === null || (inside.length === 0 && !parts.groups.has(id)) ? [] : [toGroupMember(group, inside)];
  });

  /**
   * @description
   * Take what stands somewhere in a copy that was arranged as it stands there, without what the prefab has no longer
   *
   * @param members - What stands there
   * @returns What stands there from then on
   */
  const keep = (members: ReadonlyArray<TMember>): Array<TMember> => members.flatMap((own): Array<TMember> => {
    if (own.kind === EMemberKind.GROUP) {
      return [isCopy(own.group) ? own : toGroupMember(own.group, keep(own.members))];
    }

    const { part } = own.textdraw;
    const textdraw = part === undefined ? own.textdraw : textdraws.get(part);

    return textdraw === undefined ? [] : [{ ...own, textdraw }];
  });

  const said = { ...copy, name: document.name, version: prefab.version, without: copy.without.filter(part => document.textdraws.some(({ id }) => id === part)) };
  const group: TCopyGroup = { ...member.group, copy: said };

  return toGroupMember(group, copy.isArranged ? bringIn(keep(member.members), document.textdraws.map(({ id }) => id), textdraws, parts) : weave(take(toMembers(document)), member.members));
}

/**
 * @description
 * Put what a prefab has more of into a copy whose parts were arranged: each part over the one the prefab draws right before it, in the group that one is in
 *
 * @param members - What stands in the copy
 * @param order - The parts of the prefab, in its order
 * @param textdraws - The TextDraws of the copy, by the parts they are
 * @param parts - What of the copy was a part of the prefab before
 * @returns What stands in the copy then
 */
function bringIn(members: ReadonlyArray<TMember>, order: ReadonlyArray<string>, textdraws: ReadonlyMap<string, ITextDraw>, parts: ICopyParts): ReadonlyArray<TMember> {
  let [next, last]: [ReadonlyArray<TMember>, TNullable<string>] = [members, null];

  /**
   * @description
   * Put a part in beside another one, wherever that stands
   *
   * @param inside - What stands somewhere in the copy
   * @param added - The part
   * @param after - What the other goes by
   * @returns What stands there then
   */
  const put = (inside: ReadonlyArray<TMember>, added: TMember, after: string): ReadonlyArray<TMember> => inside.some(member => toKey(member) === after)
    ? insertAfter(inside, added, after)
    : inside.map(member => member.kind === EMemberKind.GROUP && !isCopy(member.group) ? toGroupMember(member.group, put(member.members, added, after)) : member);

  for (const part of order) {
    const textdraw = textdraws.get(part);
    const [member] = textdraw === undefined ? [] : toMembers({ groups: [], textdraws: [textdraw] });

    if (member === undefined) {
      continue;
    }

    if (!parts.textdraws.has(part)) {
      next = last === null ? insertAfter(next, member, null) : put(next, member, last);
    }

    last = toKey(member);
  }

  return next;
}

/**
 * @description
 * Check if a copy has the same in it as another state of it: the very same TextDraws, in the same order and in the same groups
 *
 * @param before - The copy, with what stands in it
 * @param after - The copy in the other state
 * @returns True if it has, false otherwise
 */
function isSameInside(before: IGroupMember, after: IGroupMember): boolean {
  return before.members.length === after.members.length && before.members.every((member, index) => {
    const other = after.members[index];

    return member.kind === EMemberKind.TEXTDRAW
      ? other?.kind === EMemberKind.TEXTDRAW && other.textdraw === member.textdraw
      : other?.kind === EMemberKind.GROUP && other.group.id === member.group.id && isSameInside(member, other);
  });
}

/**
 * @description
 * A copy as it was looked at
 */
interface ISeen {

  /**
   * @description
   * All that stood in it
   */
  readonly inside: ReadonlyArray<IGroup | ITextDraw>;

  /**
   * @description
   * Whether it was not as its prefab
   */
  readonly isUnlike: boolean;
}

/**
 * @description
 * List all that stands somewhere, each group right before what is in it
 *
 * @param members - What stands there
 * @returns The TextDraws and the groups. Each says which group it is in, so two that have the same ones have them in the same places.
 */
function listInside(members: ReadonlyArray<TMember>): Array<IGroup | ITextDraw> {
  return members.flatMap(member => member.kind === EMemberKind.TEXTDRAW ? [member.textdraw] : [member.group, ...listInside(member.members)]);
}

/**
 * @description
 * Make what lists the copies of a document that are not as the prefab is now, but for what is their own: those that would change as they are brought to it.
 * A copy of another version need not be one of them. A prefab that is changed and changed back is in a version of its own each time,
 * and the very same prefab can be in another version in another browser. One of the version the prefab is in is as that is.
 *
 * What was found is remembered, for a document and for each copy in it: after a change of one copy that one alone is looked at again,
 * since nothing of a document is ever changed in place.
 *
 * @param prefab - The prefab
 * @param scale - Scales the TextDraws of the prefab to those of a copy that is larger or smaller. The numbers alone are scaled unless it is given.
 * @returns Gives the ids of their groups for a document
 */
export function createUnlikeList(prefab: IPrefab, scale?: TScaler): (document: IDocument) => ReadonlySet<string> {
  // What comes in makes a copy another one whatever it goes by.
  const give = (name: string): IIdentity => ({ id: name, name });
  const following: IFollowing = { nameTextDraw: give, nameGroup: give, ...scale === undefined ? null : { scale } };
  const found = new WeakMap<IDocument, ReadonlySet<string>>();
  const seen = new WeakMap<IGroup, ISeen>();

  /**
   * @description
   * Check if a copy is not as the prefab
   *
   * @param member - The copy, with what stands in it
   * @param copy - What its group says of it
   * @param parts - What of it is a part of the prefab
   * @returns True if it would change as it is brought to it, false otherwise
   */
  const isUnlike = (member: IGroupMember, copy: ICopy, parts: ICopyParts): boolean => {
    const inside = listInside(member.members);
    const known = seen.get(member.group);

    if (known?.inside.length === inside.length && inside.every((one, index) => one === known.inside[index])) {
      return known.isUnlike;
    }

    // Where the parts of one of a later version are is looked up, since the prefab does not say when it was changed after it.
    const isAstray = isAhead(copy, prefab);
    const after = followMember(member, copy, parts, { following, isAstray: () => isAstray, prefab });
    const isOther = after.group.copy?.without.length !== copy.without.length || !isSameInside(member, after);

    seen.set(member.group, { inside, isUnlike: isOther });

    return isOther;
  };

  /**
   * @description
   * Look at the copies of a document. One can stand in a copy of another.
   *
   * @param document - The document
   * @returns The ids of the groups of those that are not as the prefab
   */
  const look = (document: IDocument): ReadonlySet<string> => {
    const others = new Set(listCopies(document, prefab.id).filter(({ copy }) => copy.version !== prefab.version).map(({ id }) => id));
    const parts = others.size === 0 ? null : readParts(document);
    const list = (members: ReadonlyArray<TMember>): Array<string> => members.flatMap((member) => {
      if (member.kind === EMemberKind.TEXTDRAW) {
        return [];
      }

      const { group } = member;
      const known = parts?.get(group.id);
      const isOne = known !== undefined && isCopy(group) && others.has(group.id) && isUnlike(member, group.copy, known);

      return [...isOne ? [group.id] : [], ...list(member.members)];
    });

    return new Set(parts === null ? [] : list(toMembers(document)));
  };

  return (document) => {
    const unlike = found.get(document) ?? look(document);

    found.set(document, unlike);

    return unlike;
  };
}

/**
 * @description
 * Bring copies of a document to their prefab, each with what is its own as it is
 *
 * @param document - The document
 * @param prefab - The prefab
 * @param following - What the document has to say to what comes into it
 * @param toFollow - Tells of a copy, and of the id of its group, what it says of itself as it is brought to the prefab, or null for one that is left as it is
 * @param isAstray - Tells of the numbers of a part that are to be looked up in the prefab, though the copy may be as recent as that. None are unless given.
 * @returns The document, which is the very one it was when none is brought to it
 */
export function followPrefab(document: IDocument, prefab: IPrefab, following: IFollowing, toFollow: (copy: ICopy, id: string) => TNullable<ICopy>, isAstray: TAstray = () => false): IDocument {
  const parts = readParts(document);
  let isFollowed = false;

  /**
   * @description
   * Bring the copies to the prefab that stand somewhere. One can stand in a copy of another.
   *
   * @param members - What stands there
   * @returns What stands there then
   */
  const follow = (members: ReadonlyArray<TMember>): ReadonlyArray<TMember> => members.map((member) => {
    if (member.kind === EMemberKind.TEXTDRAW) {
      return member;
    }

    const { group } = member;
    const own = toGroupMember(group, follow(member.members));
    const copy = isCopy(group) && group.copy.prefab === prefab.id ? toFollow(group.copy, group.id) : null;
    const known = parts.get(group.id);

    if (copy === null || known === undefined) {
      return own;
    }

    isFollowed = true;

    return followMember(own, copy, known, { following, isAstray, prefab });
  });

  const members = prefab.document.textdraws.length === 0 ? [] : follow(toMembers(document));

  return isFollowed ? settleColors(document, bringPalettes(withMembers(document, members), [...following.palettes ?? [], ...prefab.document.palettes])) : document;
}

/**
 * @description
 * Bring every copy of a document to its prefab that is behind
 *
 * @param document - The document
 * @param prefab - The prefab
 * @param following - What the document has to say to what comes into it
 * @param isMeant - Tells of a copy that is behind, and of the id of its group, whether it is brought to it. Every one is unless given.
 * @returns The document, which is the very one it was when none is
 */
export function updateCopies(document: IDocument, prefab: IPrefab, following: IFollowing, isMeant: (copy: ICopy, id: string) => boolean = () => true): IDocument {
  return followPrefab(document, prefab, following, (copy, id) => isBehind(copy, prefab) && isMeant(copy, id) ? copy : null);
}
