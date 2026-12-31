import type { TNullable } from "@eoussama/core";

import type { TScope } from "../enums/index.ts";
import type { IDocument, IGroup, IGroupMember, IPicked, ITextDraw, TArrange, TMember } from "../types/index.ts";

import { MAX_GROUP_DEPTH } from "../consts/index.ts";
import { EMemberKind, EScope } from "../enums/index.ts";



/*
 * A document as what stands in what, and back.
 *
 * A document holds its TextDraws in one list, and each says which group it is in. These are the rules the two keep:
 *
 * - no group is empty: one goes with the last TextDraw in it,
 * - none is in itself, and none is more than MAX_GROUP_DEPTH deep,
 * - what is in a group stands together in the list, so that it stands together in the drawing order of each scope,
 *   and in the text the document can be written as,
 * - the groups are in the order the first TextDraw of each is made in, one before those in it,
 * - a part of a prefab stands in a copy of that, and once: what is taken out of the copy it was in is a part of nothing,
 *   nor is one that is there a second time. A copy with none of its parts left is a plain group. It is the same with something ready-made and its parts,
 *   and a part is always one of the nearest group around it that is either.
 *
 * What stands in what cannot break any of them. So whatever changes the TextDraws there are, their order or their groups
 * makes the document out of that again, with withMembers, or hands what it made to settleGroups.
 */

/**
 * @description
 * Both scopes, in the order they are drawn
 */
const SCOPES: ReadonlyArray<TScope> = [EScope.GLOBAL, EScope.PLAYER];

/**
 * @description
 * The scopes of a TextDraw, as a list of one: the very same list each time
 */
const SCOPES_OF: Readonly<Record<TScope, ReadonlyArray<TScope>>> = {
  [EScope.GLOBAL]: [EScope.GLOBAL],
  [EScope.PLAYER]: [EScope.PLAYER],
};

/**
 * @description
 * A group while what is in it is found, from the last to the first
 */
interface IFound {

  /**
   * @description
   * The group, or null for what stands in none
   */
  readonly group: TNullable<IGroup>;

  /**
   * @description
   * What is right in it, the last first
   */
  readonly members: Array<IFound | ITextDraw>;
}

/**
 * @description
 * A copy of a prefab, or something ready-made, while what stands in it is written down
 */
interface IHolder {

  /**
   * @description
   * The id of its group
   */
  readonly id: string;

  /**
   * @description
   * The TextDraws of the prefab, or the parts of what is ready-made, that were found in it so far
   */
  readonly textdraws: Set<string>;

  /**
   * @description
   * The groups of the prefab that were found in it so far, each with its place among the groups of the document
   */
  readonly groups: Map<string, number>;
}

/**
 * @description
 * Check if a group knows what is in it by the parts it is made of: a copy of a prefab, or something ready-made
 *
 * @param group - The group
 * @returns True if it is one of the two, false for a plain group
 */
export function isHolder(group: Pick<IGroup, "copy" | "piece">): boolean {
  return group.copy !== undefined || group.piece !== undefined;
}

/**
 * @description
 * Tell which copy of a prefab, or what that is ready-made, is the nearest around what is right in each group
 *
 * @param groups - The groups of a document, one before those in it
 * @returns The id of the group of the one or the other, by the id of each group that is in it or is it itself
 */
export function readHolders(groups: ReadonlyArray<IGroup>): ReadonlyMap<string, string> {
  const holders = new Map<string, string>();

  // A group comes after the one it is in.
  for (const group of groups) {
    const isOne = isHolder(group);
    const holder = isOne ? group.id : holders.get(group.group ?? "");

    if (holder !== undefined && (isOne || group.group !== null)) {
      holders.set(group.id, holder);
    }
  }

  return holders;
}

/**
 * @description
 * Give something the group it stands in now, and have it be a part of a prefab only where it is one
 *
 * @param member - The TextDraw or the group
 * @param group - The id of the group it is in, or null for none
 * @param isPart - Whether it stands in the copy it is a part in
 * @returns It, which is the very one it was where nothing about that changes
 */
function toPlaced<T extends IGroup | ITextDraw>(member: T, group: TNullable<string>, isPart: boolean): T {
  if (isPart || (member.part === undefined && !("own" in member))) {
    return member.group === group ? member : { ...member, group };
  }

  const { own: _own, part: _part, ...loose } = member as T & Partial<Pick<ITextDraw, "own">>;

  return { ...loose, group } as T;
}

/**
 * @description
 * Tell which group each group is in, for groups that may break the rules: one that is in a group there is none of,
 * or that would be in itself, is in none
 *
 * @param groups - The groups
 * @returns For each group, by its id, the id of the one around it
 */
function readParents(groups: ReadonlyArray<IGroup>): ReadonlyMap<string, TNullable<string>> {
  const known = new Set(groups.map(group => group.id));
  const parents = new Map<string, TNullable<string>>();

  for (const { group, id } of groups) {
    let around = group;

    // Every parent that was noted keeps the groups out of a circle, so this comes to an end.
    while (around !== null && around !== id) {
      around = parents.get(around) ?? null;
    }

    parents.set(id, around === id || group === null || !known.has(group) ? null : group);
  }

  return parents;
}

/**
 * @description
 * Take what was found of a group as what stands in it
 *
 * @param found - The TextDraws and the groups, the last first
 * @returns The same in the drawing order
 */
function toOrdered(found: ReadonlyArray<IFound | ITextDraw>): Array<TMember> {
  return found.toReversed().map((entry): TMember => {
    if (!("members" in entry) || entry.group === null) {
      const textdraw = entry as ITextDraw;

      return { kind: EMemberKind.TEXTDRAW, textdraw, scopes: SCOPES_OF[textdraw.scope] };
    }

    return toGroupMember(entry.group, toOrdered(entry.members));
  });
}

/**
 * @description
 * Make a group with what is in it
 *
 * @param group - The group
 * @param members - What is right in it, in the drawing order
 * @returns The group as something that stands in a document
 */
export function toGroupMember(group: IGroup, members: ReadonlyArray<TMember>): IGroupMember {
  const first = members[0]?.scopes ?? [];
  const isMixed = first.length === SCOPES.length || members.some(member => member.scopes.length === SCOPES.length || member.scopes[0] !== first[0]);

  return { kind: EMemberKind.GROUP, group, members, scopes: isMixed ? SCOPES : first };
}

/**
 * @description
 * Tell what stands in a document: its TextDraws outside every group and its outermost groups, each with what is in it.
 * It takes any document, one that breaks the rules of groups as well, and what it gives keeps them:
 * a group stands where the topmost TextDraw in it did, with all the others in it right under that one.
 *
 * @param document - The document
 * @returns What stands in it, in the drawing order
 */
export function toMembers(document: Pick<IDocument, "groups" | "textdraws">): ReadonlyArray<TMember> {
  const { groups, textdraws } = document;

  if (groups.length === 0) {
    return textdraws.map(textdraw => ({ kind: EMemberKind.TEXTDRAW, textdraw, scopes: SCOPES_OF[textdraw.scope] }));
  }

  const known = new Map(groups.map(group => [group.id, group]));
  const parents = readParents(groups);
  const root: IFound = { group: null, members: [] };
  const found = new Map<TNullable<string>, IFound>([[null, root]]);
  const depths = new Map<IFound, number>([[root, 0]]);

  /**
   * @description
   * Find a group, and put it where it stands when it is come to for the first time
   *
   * @param id - The id of the group, or null for none
   * @returns The group, or the nearest around it that is not too deep
   */
  const find = (id: TNullable<string>): IFound => {
    const around: Array<string> = [];

    let current = id;

    while (current !== null && !found.has(current) && known.has(current)) {
      around.unshift(current);
      current = parents.get(current) ?? null;
    }

    let holder = found.get(current) ?? root;
    let depth = depths.get(holder) ?? 0;

    for (const inner of around) {
      const group = known.get(inner);

      if (group !== undefined && depth < MAX_GROUP_DEPTH) {
        const next: IFound = { group, members: [] };

        depth++;
        depths.set(next, depth);
        holder.members.push(next);
        holder = next;
      }

      found.set(inner, holder);
    }

    return holder;
  };

  for (const textdraw of textdraws.toReversed()) {
    (found.get(textdraw.group) ?? find(textdraw.group)).members.push(textdraw);
  }

  return toOrdered(root.members);
}

/**
 * @description
 * Give a document other contents: what stands in it, in the drawing order. This is the one way to change which TextDraws there are,
 * their order and their groups, and whatever is given keeps the rules of groups once it is a document.
 * A group with nothing in it is left out, and what leaves a copy of a prefab is no part of it anymore.
 * Everything that stays as it was is the very thing it was, the document included.
 *
 * @param document - The document
 * @param members - What is to stand in it
 * @returns The document with that in it
 */
export function withMembers(document: IDocument, members: ReadonlyArray<TMember>): IDocument {
  const textdraws: Array<ITextDraw> = [];
  const groups: Array<IGroup> = [];
  const known = new Set(document.groups.map(group => group.id));
  const holders = readHolders(document.groups);

  /**
   * @description
   * Check if something is a part of the prefab the copy around it is of. One that comes from another document has it from there.
   *
   * @param member - The TextDraw or the group
   * @param holder - The nearest copy around where it stands now, or null for none
   * @param found - The parts of its kind that were found in the copy so far
   * @returns True if it is, false otherwise
   */
  const isPart = (member: IGroup | ITextDraw, holder: IHolder, found: Pick<ReadonlySet<string>, "has">): boolean => {
    const { group, part } = member;

    return part !== undefined && !found.has(part) && (group === null || !known.has(group) || holders.get(group) === holder.id);
  };

  /**
   * @description
   * Take in a TextDraw where it stands
   *
   * @param textdraw - The TextDraw
   * @param id - The id of the group it stands in, or null outside every group
   * @param holder - The nearest copy of a prefab around it, or null for none
   */
  const add = (textdraw: ITextDraw, id: TNullable<string>, holder: TNullable<IHolder>): void => {
    const isIn = holder !== null && isPart(textdraw, holder, holder.textdraws);

    if (isIn) {
      holder.textdraws.add(textdraw.part ?? "");
    }

    textdraws.push(toPlaced(textdraw, id, isIn));
  };

  /**
   * @description
   * Write down what stands in a group, each with the group it is in
   *
   * @param inside - What stands there
   * @param id - The id of the group, or null outside every group
   * @param holder - The nearest copy of a prefab around it, or null for none
   */
  const write = (inside: ReadonlyArray<TMember>, id: TNullable<string>, holder: TNullable<IHolder>): void => {
    for (const member of inside) {
      if (member.kind === EMemberKind.TEXTDRAW) {
        add(member.textdraw, id, holder);

        continue;
      }

      const [place, count] = [groups.length, textdraws.length];
      const isIn = holder !== null && isPart(member.group, holder, holder.groups);
      const group = toPlaced(member.group, id, isIn);
      const own = !isHolder(group) ? holder : { id: group.id, textdraws: new Set<string>(), groups: new Map<string, number>() };

      if (isIn) {
        holder.groups.set(group.part ?? "", place);
      }

      groups.push(group);
      write(member.members, group.id, own);

      if (textdraws.length === count) {
        groups.splice(place);

        if (isIn) {
          holder.groups.delete(group.part ?? "");
        }
      }
      else if (isHolder(group) && own?.textdraws.size === 0) {
        const { copy: _copy, piece: _piece, ...plain } = group;

        groups[place] = plain;

        // Nor are the groups in it parts of anything then.
        for (const index of own.groups.values()) {
          const { part: _part, ...loose } = groups[index] ?? plain;

          groups[index] = loose;
        }
      }
    }
  };

  write(members, null, null);

  const isSame = <T>(first: ReadonlyArray<T>, second: ReadonlyArray<T>): boolean => first.length === second.length && first.every((value, index) => value === second[index]);
  const kept = { textdraws: isSame(textdraws, document.textdraws) ? document.textdraws : textdraws, groups: isSame(groups, document.groups) ? document.groups : groups };

  return kept.textdraws === document.textdraws && kept.groups === document.groups ? document : { ...document, ...kept };
}

/**
 * @description
 * Bring a document whose TextDraws or groups were changed to the rules of groups: a group that lost its last TextDraw goes,
 * a TextDraw that is in a group there is none of is in none, and what was put apart is brought together where the topmost of it stands
 *
 * @param document - The document
 * @returns The document, which is the very one it was when it keeps the rules already
 */
export function settleGroups(document: IDocument): IDocument {
  return document.groups.length === 0 && document.textdraws.every(textdraw => textdraw.group === null && textdraw.part === undefined) ? document : withMembers(document, toMembers(document));
}

/**
 * @description
 * Find what is picked, each as one: a group with all that is in it, and a TextDraw that is in no group that is picked
 *
 * @param members - What stands in the document
 * @param picked - The groups and the TextDraws that are picked
 * @returns Each of them, in the drawing order
 */
export function findPickedMembers(members: ReadonlyArray<TMember>, picked: IPicked): Array<TMember> {
  const [groups, textdraws] = [new Set(picked.groups), new Set(picked.textdraws)];

  /**
   * @description
   * Find what is picked of what stands in a group
   *
   * @param inside - What stands there
   * @returns Each of them, in the drawing order
   */
  const find = (inside: ReadonlyArray<TMember>): Array<TMember> => inside.flatMap((member) => {
    if (member.kind === EMemberKind.TEXTDRAW) {
      return textdraws.has(member.textdraw.id) ? [member] : [];
    }

    return groups.has(member.group.id) ? [member] : find(member.members);
  });

  return find(members);
}

/**
 * @description
 * List the TextDraws of what stands somewhere, at any depth
 *
 * @param members - What stands there
 * @returns The TextDraws, in the drawing order
 */
export function listMemberTextDraws(members: ReadonlyArray<TMember>): Array<ITextDraw> {
  return members.flatMap(member => member.kind === EMemberKind.TEXTDRAW ? [member.textdraw] : listMemberTextDraws(member.members));
}

/**
 * @description
 * Tell how deep the groups among what stands somewhere go
 *
 * @param members - What stands there
 * @returns How many groups stand in one another at most, none when there is no group
 */
export function getMemberDepth(members: ReadonlyArray<TMember>): number {
  return members.reduce((deepest, member) => member.kind === EMemberKind.TEXTDRAW ? deepest : Math.max(deepest, 1 + getMemberDepth(member.members)), 0);
}

/**
 * @description
 * Check if two things are drawn in the same order: there is a scope both have something in
 *
 * @param first - A group or a TextDraw
 * @param second - Another one
 * @returns True if one of them is over the other, false if neither is ever in the way of the other
 */
export function isDrawnWith(first: TMember, second: TMember): boolean {
  return first.scopes.some(scope => second.scopes.includes(scope));
}

/**
 * @description
 * Take some things out of what stands in a document
 *
 * @param members - What stands in the document
 * @param taken - The things
 * @returns What is left, groups that have nothing left in them included
 */
export function takeOut(members: ReadonlyArray<TMember>, taken: ReadonlySet<TMember>): Array<TMember> {
  return members.filter(member => !taken.has(member)).map(member => member.kind === EMemberKind.TEXTDRAW ? member : { ...member, members: takeOut(member.members, taken) });
}

/**
 * @description
 * Put something in the place of what stands in a group, or outside every group. What has nothing to do with it is the very thing it was.
 *
 * @param members - What stands in the document
 * @param id - The id of the group, or null for what is outside every group
 * @param change - Makes what is to stand there
 * @returns What is to stand in the document
 */
export function changeInside(members: ReadonlyArray<TMember>, id: TNullable<string>, change: TArrange): ReadonlyArray<TMember> {
  if (id === null) {
    return change(members);
  }

  const changed = members.map((member) => {
    if (member.kind === EMemberKind.TEXTDRAW) {
      return member;
    }

    const inside = member.group.id === id ? change(member.members) : changeInside(member.members, id, change);

    return inside === member.members ? member : { ...member, members: inside };
  });

  return changed.every((member, index) => member === members[index]) ? members : changed;
}

/**
 * @description
 * Tell how deep a group is
 *
 * @param document - The document
 * @param id - The id of the group, or null for none
 * @returns How many groups are around what is right in it, itself included, or null when the document has no such group
 */
export function getGroupDepth(document: IDocument, id: TNullable<string>): TNullable<number> {
  const groups = new Map(document.groups.map(group => [group.id, group]));
  let depth = 0;

  for (let current = id; current !== null; current = groups.get(current)?.group ?? null) {
    if (!groups.has(current)) {
      return null;
    }

    depth++;
  }

  return depth;
}
