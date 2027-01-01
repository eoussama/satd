import type { TNullable } from "@eoussama/core";
import type { ICopy, IDocument, IGroup, IGroupMember, ITextDraw, TMember, TOwnField } from "@satd/model";

import type { IFollowing, IPrefab } from "../types/index.ts";
import type { ICopyParts, TCopyGroup } from "./copy.helper.ts";

import { DEFAULT_TEXTDRAW, EMemberKind, EOwnField, isHolder, isTextSizePlace, toGroupMember, toMembers } from "@satd/model";
import { toTextDrawPart } from "./copy.helper.ts";
import { isSameField, isSameValue, takeField, takeNumbers } from "./field.helper.ts";
import { tidyNumber } from "./place.helper.ts";
import { keepGiven } from "./setting.helper.ts";



/*
 * How what stands in a group is brought to what it is made after: a copy to its prefab, and what is ready-made to what its recipe gives.
 *
 * What is its own stays, what there is more of comes in, and what there is no longer goes. What was put into it and is no part of it stays over what it stood over.
 */

/**
 * @description
 * What of a TextDraw is more than one value
 */
const KEPT = ["position", "letterSize", "textSize", "preview"] as const satisfies ReadonlyArray<keyof ITextDraw>;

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
  // What takes a setting of the prefab it stands in, as a part of something else there, has that as its own.
  const links = Object.entries(textdraw.settings ?? {}).filter(([field]) => own.has(field as TOwnField));
  let next: ITextDraw = { ...from, id, name, group, part, ...own.size === 0 ? null : { own: textdraw.own }, ...links.length === 0 ? null : { settings: Object.fromEntries(links) } };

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

  if (links.length === Object.keys(textdraw.settings ?? {}).length && Object.values(EOwnField).every(field => isSameField(textdraw, next, field))) {
    return textdraw;
  }

  // What stays as it was is the very thing it was, for whoever asks whether two TextDraws are alike.
  return KEPT.reduce((kept, field) => isSameValue(textdraw[field], kept[field]) ? { ...kept, [field]: textdraw[field] } : kept, next);
}

/**
 * @description
 * Have what is a copy of another prefab in a copy, or something ready-made, be no part of it. What was made a prefab of its own in there was one until then,
 * and says so still where an earlier version of the editor made it.
 *
 * @param members - What stands in the copy
 * @returns The same with that
 */
function freeHolders(members: ReadonlyArray<TMember>): ReadonlyArray<TMember> {
  return members.map((member) => {
    if (member.kind === EMemberKind.TEXTDRAW) {
      return member;
    }

    const { group, members: inside } = member;

    if (!isHolder(group)) {
      return toGroupMember(group, freeHolders(inside));
    }

    const { part: _part, ...own } = group;

    return group.part === undefined ? member : toGroupMember(own, inside);
  });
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
 * @returns What was put in, each group of it as one. The parts that stand in such a group are where the prefab has them, and one with nothing else in it is gone.
 */
function listAdded(member: TMember): Array<TMember> {
  if (member.kind === EMemberKind.TEXTDRAW) {
    return member.textdraw.part === undefined ? [member] : [];
  }

  const { group, members } = member;

  // What is in a copy of another prefab, or in something ready-made, is a part of that.
  if (group.part === undefined && isHolder(group)) {
    return [member];
  }

  const inside = members.flatMap(listAdded);

  return group.part !== undefined || inside.length === 0 ? inside : [toGroupMember(group, inside)];
}

/**
 * @description
 * List the parts of the prefab that something in a copy is or holds, but for what stands in another copy in there or in something ready-made, which is a part of that
 *
 * @param member - What stands in the copy
 * @returns What each of its TextDraws that is a part goes by
 */
function listParts(member: TMember): Array<string> {
  if (member.kind === EMemberKind.TEXTDRAW) {
    return member.textdraw.part === undefined ? [] : [toKey(member)];
  }

  return isHolder(member.group) ? [] : member.members.flatMap(listParts);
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

    // What somebody put in a group together with parts stood over those.
    if (member.kind === EMemberKind.GROUP && member.group.part === undefined) {
      last = listParts(member).findLast(part => keys.has(part)) ?? last;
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
export interface IFollow {

  /**
   * @description
   * The prefab
   */
  readonly prefab: IPrefab;

  /**
   * @description
   * The document of the prefab as the copy is to have it: with what that was given for its settings, where it stands and as large
   */
  readonly placed: IDocument;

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
export function followMember(member: IGroupMember, copy: ICopy, parts: ICopyParts, follow: IFollow): IGroupMember {
  const { following: { nameGroup, nameTextDraw }, isAstray, placed: document, prefab } = follow;
  const without = new Set(copy.without);
  const isRecent = copy.version >= prefab.shaped;

  const textdraws = new Map(document.textdraws.filter(({ id }) => !without.has(id)).map((placed) => {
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
      return [isHolder(own.group) ? own : toGroupMember(own.group, keep(own.members))];
    }

    const { part } = own.textdraw;
    const textdraw = part === undefined ? own.textdraw : textdraws.get(part);

    return textdraw === undefined ? [] : [{ ...own, textdraw }];
  });

  const said = keepGiven({ ...copy, name: prefab.document.name, version: prefab.version, without: copy.without.filter(part => document.textdraws.some(({ id }) => id === part)) }, prefab.document);
  const group: TCopyGroup = { ...member.group, copy: said };

  const own = freeHolders(member.members);

  return toGroupMember(group, copy.isArranged ? bringIn(keep(own), document.textdraws.map(({ id }) => id), textdraws, parts) : weave(take(toMembers(document)), own));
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
    : inside.map(member => member.kind === EMemberKind.GROUP && !isHolder(member.group) ? toGroupMember(member.group, put(member.members, added, after)) : member);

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
