import type { TNullable } from "@eoussama/core";
import type { ICopy, IDocument, IGroup, IGroupMember, ITextDraw, TMember } from "@satd/model";

import type { IFollowing, IIdentity, IPrefab, TScaler } from "../types/index.ts";
import type { ICopyParts } from "./copy.helper.ts";
import type { TAstray } from "./member.helper.ts";

import { bringPalettes, EMemberKind, settleColors, toGroupMember, toMembers, withMembers } from "@satd/model";

import { isCopy, listCopies, readParts } from "./copy.helper.ts";
import { followMember } from "./member.helper.ts";



export type { TAstray, TPlaceField } from "./member.helper.ts";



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
