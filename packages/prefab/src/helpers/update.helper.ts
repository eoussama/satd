import type { TNullable } from "@eoussama/core";
import type { ICopy, IDocument, IGroup, IGroupMember, ITextDraw, TMember } from "@satd/model";

import type { IFollowing, IIdentity, IPrefab, ISettling } from "../types/index.ts";
import type { ICopyParts } from "./copy.helper.ts";
import type { TAstray } from "./member.helper.ts";

import { bringPalettes, EMemberKind, isHolder, readHolders, settleColors, toGroupMember, toMembers, withMembers } from "@satd/model";

import { isCopy, listCopies, readParts } from "./copy.helper.ts";
import { isSameValue } from "./field.helper.ts";
import { giveValues, isSameGiven, toFollowingWithin } from "./given.helper.ts";
import { dropCopies } from "./hold.helper.ts";
import { followMember } from "./member.helper.ts";
import { settlePieces, stretchPieces } from "./piece.helper.ts";
import { placeParts, scaleNumbers, shiftCopies, shiftPart, stretchCopies, toStretch } from "./place.helper.ts";
import { claimSettings, settleSettings } from "./setting.helper.ts";
import { trackCopies } from "./track.helper.ts";



export type { TAstray, TPlaceField } from "./member.helper.ts";



/*
 * How a copy follows its prefab.
 *
 * Everything of the copy is as the prefab has it, but for what is its own. What the prefab has more of comes in, and what it has no longer goes.
 * What was put into the copy and is no part of the prefab stays over what it stood over. The names stay as they are, since a script goes by them:
 * only what comes in is given one.
 * A color of the prefab that follows one of a palette follows it in the copy as well, and is what the palette of that name has in the document.
 * Where the document has no such palette, it comes along.
 *
 * What is followed is the prefab as its settings make it with what the copy was given for them, and as large as the copy is. What is ready-made in there is laid out anew
 * for both, so that its corners are round and its lines even on a larger copy as well.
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
 * Have the document of a prefab be as a copy of it is to have it: with what the copy was given for its settings, where that stands and as large
 *
 * @param prefab - The prefab
 * @param copy - What the group of the copy says
 * @param following - What scales the TextDraws and gives names to the parts that come into what is ready-made
 * @returns The document
 */
export function placePrefab(prefab: IPrefab, copy: Pick<ICopy, "named" | "place" | "scale" | "values">, following: Pick<IFollowing, "nameWithin" | "scale" | "toPrefab">): IDocument {
  const { scale = scaleNumbers, toPrefab } = following;
  const { origin } = prefab;
  const { place, scale: { x, y } } = copy;
  const offset = { x: place.x - origin.x, y: place.y - origin.y };
  const document = giveValues(prefab.document, copy, following);
  const textdraws = placeParts({ ...prefab, document }, copy, scale);

  if ((x === 1 && y === 1) || !document.groups.some(isHolder)) {
    return { ...document, textdraws, groups: shiftCopies(document.groups, offset) };
  }

  // Where the edges of what is ready-made fall on the pixels has a say in its numbers. It is laid out where the prefab is, so that it is the same wherever the copy is moved to.
  const there = { place: origin, scale: copy.scale };
  const [ids, stretch] = [textdraws.map(({ id }) => id), toStretch(prefab, there)];
  const stretched = stretchPieces(stretchCopies({ ...document, textdraws: placeParts({ ...prefab, document }, there, scale) }, ids, stretch), ids, stretch);
  const laid = layHeld(document, stretched, {
    toFollowing: now => toFollowingWithin(following, now),
    toPrefab: (inner, id) => {
      const known = toPrefab?.(inner.prefab);

      // One in another version can have the same in it all the same, as where nothing but settings was added to it since. A copy that is like it is not brought to it for that.
      return known === undefined || (inner.version !== known.version && createUnlikeList(known, following)(prefab.document).has(id)) ? null : known;
    },
  });
  const [holders, plain] = [readHolders(laid.groups), new Map(textdraws.map(textdraw => [textdraw.id, textdraw]))];

  return {
    ...laid,
    textdraws: laid.textdraws.map(textdraw => (holders.has(textdraw.group ?? "") ? undefined : plain.get(textdraw.id)) ?? shiftPart(textdraw, offset)),
    groups: shiftCopies(laid.groups, offset),
  };
}

/**
 * @description
 * Make what tells the numbers of a copy apart that are others once what its group says of it is other: what it was given for a setting moves something,
 * or it is larger, and what is ready-made in it is not just larger with it. All others stay as they are, since whoever scaled the copy worked them out already.
 *
 * @param prefab - The prefab
 * @param before - What the group said
 * @param after - What it says
 * @param following - What the document has to say to what comes into it
 * @returns Tells of a part and a field
 */
export function createAstray(prefab: IPrefab, before: ICopy, after: ICopy, following: IFollowing): TAstray {
  const { named: _named, values: _values, ...rest } = after;
  const { named, values } = before;
  const plain = placeParts({ ...prefab, document: giveValues(prefab.document, { ...rest, ...values === undefined ? null : { values }, ...named === undefined ? null : { named } }, following) }, after, following.scale ?? scaleNumbers);
  const placed = placePrefab(prefab, after, following);
  const [known, meant] = [plain, placed.textdraws].map(textdraws => new Map(textdraws.map(textdraw => [textdraw.id, textdraw])));
  const isScaled = !isSameValue(before.scale, after.scale);
  const holders = isScaled ? readHolders(placed.groups) : new Map<string, string>();

  // What was laid out for the size the copy had is stretched from there, and not from what the prefab has.
  return (part, field) => holders.has(meant?.get(part)?.group ?? "") || !isSameValue(known?.get(part)?.[field], meant?.get(part)?.[field]);
}

/**
 * @description
 * Bring the copies of a document to what they say of themselves, where that is other since the document was changed: what they were given for the settings
 * of their prefab, and how large they are where something ready-made is in them. One that came in is as it came.
 *
 * @param before - The document before
 * @param after - The document after
 * @param settling - What tells which prefab a copy follows, and what the document has to say to what comes into it
 * @returns The document after with that, which is the very one it was where no copy says something else
 */
function settleGiven(before: IDocument, after: IDocument, settling: ISettling): IDocument {
  if (before.groups === after.groups || !after.groups.some(isCopy)) {
    return after;
  }

  const olds = new Map(listCopies(before).map(({ copy, id }) => [id, copy]));
  const meant = new Map<IPrefab, Map<string, ICopy>>();

  /**
   * @description
   * Find what a copy said of itself before that goes by another id by now, as one that was given another name does
   *
   * @param id - The id of its group
   * @returns What that said, or undefined for one that was not there
   */
  const findRenamed = (id: string): ICopy | undefined => {
    const [holders, held] = [readHolders(after.groups), readHolders(before.groups)];
    const known = new Map(before.textdraws.map(textdraw => [textdraw.id, textdraw]));
    const was = after.textdraws.find(({ group, id: own, part }) => part !== undefined && holders.get(group ?? "") === id && known.get(own)?.part === part);

    return was === undefined ? undefined : olds.get(held.get(known.get(was.id)?.group ?? "") ?? "");
  };

  for (const { copy, id } of listCopies(after)) {
    const old = olds.get(id) ?? (copy.values === undefined && isSameValue(copy.scale, { x: 1, y: 1 }) ? undefined : findRenamed(id));
    const isOther = old !== undefined && old !== copy && old.prefab === copy.prefab && (!isSameGiven(old, copy) || !isSameValue(old.scale, copy.scale));
    const prefab = isOther ? settling.toPrefab(copy, id) : null;

    if (old !== undefined && prefab !== null && prefab.document.textdraws.length > 0 && (!isSameGiven(old, copy) || prefab.document.groups.some(isHolder))) {
      meant.set(prefab, (meant.get(prefab) ?? new Map<string, ICopy>()).set(id, old));
    }
  }

  return [...meant].reduce((document, [prefab, copies]) => {
    const following = settling.toFollowing(document);
    const astray = new Map(listCopies(document, prefab.id).flatMap(({ copy, id }) => {
      const old = copies.get(id);

      return old === undefined ? [] : [[id, createAstray(prefab, old, copy, following)] as const];
    }));

    return followPrefab(document, prefab, following, (copy, id) => astray.has(id) ? copy : null, (part, field, id) => astray.get(id)?.(part, field) === true);
  }, after);
}

/**
 * @description
 * Lay out anew what in a document is made after something and says something else of itself since the document was changed: a copy of a prefab that was given
 * something else for its settings or is larger, and what is ready-made. In a prefab everything that takes a setting has the value of that then.
 * What was changed on a copy is not noted with that: no more than this is asked for where nobody changed one, as where a palette has other colors.
 *
 * @param before - The document before the change
 * @param after - The document after it
 * @param settling - What is asked for with that
 * @returns The document after, which is the very one it was where nothing of it is other
 */
export function layHeld(before: IDocument, after: IDocument, settling: ISettling): IDocument {
  const { isLocked = () => false, toFollowing } = settling;

  if (before === after) {
    return after;
  }

  const settle = (from: IDocument, to: IDocument): IDocument => settlePieces(from, to, { toNames: () => toFollowing(to), isLocked });
  const laid = settle(before, settleGiven(before, claimSettings(after), settling));
  const set = settleSettings(before, laid);

  // What gave a setting its value can be one part of something ready-made, and what has it then another.
  return set === laid ? laid : settle(laid, set);
}

/**
 * @description
 * Bring a document to the rules of everything in it that is made after something, once it was changed, whatever changed it: what was changed on a copy of a prefab
 * is its own from then on, or what it has for a setting where all that takes that was given the same. All else is as for what is laid out anew.
 *
 * @param before - The document before the change
 * @param after - The document after it
 * @param settling - What is asked for with that
 * @returns The document after, which is the very one it was where nothing of it is other
 */
export function settleHeld(before: IDocument, after: IDocument, settling: ISettling): IDocument {
  const { isPart = () => true, isStanding = () => true, toFollowing, toPrefab } = settling;

  if (before === after) {
    return after;
  }

  const claimed = claimSettings(after);
  const nameWithin: IFollowing["nameWithin"] = inner => toFollowingWithin(toFollowing(claimed), inner);
  const toDocument = (copy: ICopy, id: string): TNullable<IDocument> => {
    const prefab = toPrefab(copy, id);

    return prefab?.document.settings === undefined ? null : giveValues(prefab.document, copy, { nameWithin });
  };
  const toPlaced = (copy: ICopy, id: string): TNullable<IDocument> => {
    const prefab = toPrefab(copy, id);

    return prefab === null ? null : placePrefab(prefab, copy, toFollowing(claimed));
  };
  // A corner that is only on the copy, which is rounder or larger than the prefab, is one of its parts as well.
  const isPartThere = (copy: ICopy, part: string, id: string): boolean => isPart(copy, part) || toPlaced(copy, id)?.textdraws.some(textdraw => textdraw.id === part) === true;
  const tracked = claimed.groups.some(isCopy) ? dropCopies(trackCopies(before, claimed, { isPart: isPartThere, toDocument, toPlaced }), copy => !isStanding(copy)) : claimed;

  return layHeld(before, tracked, settling);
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
 * @param within - What scales the TextDraws of the prefab to those of a copy that is larger or smaller, and what gives names in it.
 * The numbers alone are scaled unless it is given.
 * @returns Gives the ids of their groups for a document
 */
export function createUnlikeList(prefab: IPrefab, within: Pick<IFollowing, "nameWithin" | "scale" | "toPrefab"> = {}): (document: IDocument) => ReadonlySet<string> {
  // What comes in makes a copy another one whatever it goes by.
  const give = (name: string): IIdentity => ({ id: name, name });
  const following: IFollowing = { nameTextDraw: give, nameGroup: give, ...within };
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
    const after = followMember(member, copy, parts, { following, isAstray: () => isAstray, placed: placePrefab(prefab, copy, following), prefab });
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
 * @param isAstray - Tells of the numbers of a part that are to be looked up in the prefab, though the copy may be as recent as that, by the part, the field
 * and the id of the group of the copy. None are unless given.
 * @returns The document, which is the very one it was when none is brought to it
 */
export function followPrefab(document: IDocument, prefab: IPrefab, following: IFollowing, toFollow: (copy: ICopy, id: string) => TNullable<ICopy>, isAstray: (...of: [...Parameters<TAstray>, id: string]) => boolean = () => false): IDocument {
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

    return followMember(own, copy, known, { following, isAstray: (part, field) => isAstray(part, field, group.id), placed: placePrefab(prefab, copy, following), prefab });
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
