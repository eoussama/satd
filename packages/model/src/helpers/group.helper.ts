import type { TNullable } from "@eoussama/core";

import type { TScope } from "../enums/index.ts";
import type { IDocument, IGroup, IPicked, TMember } from "../types/index.ts";

import { MAX_GROUP_DEPTH } from "../consts/index.ts";
import { EMemberKind, EScope } from "../enums/index.ts";
import { changeInside, findPickedMembers, getGroupDepth, getMemberDepth, toGroupMember, toMembers, withMembers } from "./tree.helper.ts";



/**
 * @description
 * List the groups around something, by the group it says it is in
 *
 * @param document - The document
 * @param group - The id of the group it is in, or null when it is in none
 * @returns The ids of the groups, the outermost first, that group the last of them
 */
export function listGroupsAround(document: Pick<IDocument, "groups">, group: TNullable<string>): Array<string> {
  const around: Array<string> = [];
  let current = group === null ? undefined : document.groups.find(({ id }) => id === group);

  while (current !== undefined && !around.includes(current.id)) {
    const { group: outer, id } = current;

    around.unshift(id);
    current = outer === null ? undefined : document.groups.find(other => other.id === outer);
  }

  return around;
}

/**
 * @description
 * List the TextDraws that are in a group at any depth
 *
 * @param document - The document
 * @param groups - The ids of the groups
 * @returns The ids of the TextDraws in any of them, in the order of the document
 */
export function listGroupTextDraws(document: Pick<IDocument, "groups" | "textdraws">, groups: Iterable<string>): Array<string> {
  const inside = new Set(groups);

  // A group comes after the one it is in.
  for (const { group, id } of inside.size === 0 ? [] : document.groups) {
    if (group !== null && inside.has(group)) {
      inside.add(id);
    }
  }

  return inside.size === 0 ? [] : document.textdraws.filter(({ group }) => group !== null && inside.has(group)).map(({ id }) => id);
}

/**
 * @description
 * Tell where the TextDraws of something stand in the order of the document
 *
 * @param member - A group or a TextDraw
 * @param scope - The scope to look at
 * @param order - The place of each TextDraw in the document, by its id
 * @returns The place of its topmost TextDraw in that scope, or -1 when it has none there
 */
function getTop(member: TMember, scope: TScope, order: ReadonlyMap<string, number>): number {
  if (!member.scopes.includes(scope)) {
    return -1;
  }

  return member.kind === EMemberKind.TEXTDRAW ? order.get(member.textdraw.id) ?? -1 : Math.max(...member.members.map(inner => getTop(inner, scope, order)));
}

/**
 * @description
 * Find where several things that become one stand among what they stood among: in each scope right where the topmost of them stood there.
 * Where that cannot be, as another group holds the two scopes the other way around, it is where the topmost of all stood.
 *
 * @param inside - What stands where the topmost of them stood, them included
 * @param moved - The things, in the drawing order
 * @param topmost - The topmost of them
 * @param order - The place of each TextDraw in the document, by its id
 * @returns What stands under them and what stands over them, each in its order
 */
function splitAround(inside: ReadonlyArray<TMember>, moved: ReadonlyArray<TMember>, topmost: TMember, order: ReadonlyMap<string, number>): readonly [under: Array<TMember>, over: Array<TMember>] {
  const taken = new Set(moved);
  const rest = inside.filter(member => !taken.has(member));
  const start = inside.slice(0, inside.indexOf(topmost)).filter(member => !taken.has(member)).length;
  const tops = new Map(Object.values(EScope).map(scope => [scope, Math.max(...moved.map(member => getTop(member, scope, order)))]));

  /**
   * @description
   * Find what has to stand on one side of them, with what that is drawn with and passes on its way there
   *
   * @param members - What stands there, from the side that is looked for the furthest
   * @param isBeyond - Tells from the places of the topmost of something and of the topmost of them, in one scope, whether it has to stand there
   * @returns What has to stand there
   */
  const findSide = (members: ReadonlyArray<TMember>, isBeyond: (own: number, top: number) => boolean): ReadonlySet<TMember> => {
    const scopes = new Set<TScope>();

    return new Set(members.filter((member) => {
      const isThere = member.scopes.some((scope) => {
        const top = tops.get(scope) ?? -1;

        return scopes.has(scope) || (top !== -1 && isBeyond(getTop(member, scope, order), top));
      });

      member.scopes.filter(() => isThere).forEach(scope => scopes.add(scope));

      return isThere;
    }));
  };

  // What the topmost of a scope is taken out of stands under it, unless something else in there stood higher.
  const below = findSide(rest.toReversed(), (own, top) => own <= top);
  const above = findSide(rest, (own, top) => own > top);
  const isAtOdds = rest.some(member => below.has(member) && above.has(member));
  const isUnder = (member: TMember, index: number): boolean => isAtOdds ? index < start : below.has(member) || (index < start && !above.has(member));

  return [rest.filter(isUnder), rest.filter((member, index) => !isUnder(member, index))];
}

/**
 * @description
 * Find the topmost of several things: the last that is drawn, which is one of the per-player scope when any stands there
 *
 * @param members - The things, in the order of the document
 * @returns The topmost of them, or undefined when there are none
 */
function findTopmost(members: ReadonlyArray<TMember>): TMember | undefined {
  return members.findLast(member => member.scopes.includes(EScope.PLAYER)) ?? members.at(-1);
}

/**
 * @description
 * Check if what is picked can be held together in a new group: there is something, and groups do not come to stand deeper
 * in one another than they can
 *
 * @param document - The document
 * @param picked - The groups and the TextDraws
 * @returns True if groupMembers makes a group of them, false if it leaves the document as it is
 */
export function canGroup(document: IDocument, picked: IPicked): boolean {
  const moved = findPickedMembers(toMembers(document), picked);
  const topmost = findTopmost(moved);

  return topmost !== undefined && (getGroupDepth(document, getGroupOf(topmost)) ?? 0) + 1 + getMemberDepth(moved) <= MAX_GROUP_DEPTH;
}

/**
 * @description
 * Tell which group something is in
 *
 * @param member - A group or a TextDraw
 * @returns The id of the group it is in, or null when it is in none
 */
function getGroupOf(member: TMember): TNullable<string> {
  return member.kind === EMemberKind.GROUP ? member.group.group : member.textdraw.group;
}

/**
 * @description
 * Hold what is picked together in a new group, which stands where the topmost of it stood: in the group that one is in, and right under
 * what was over it. What was apart comes together there, in its order, and nothing else changes its place among the others.
 *
 * @param document - The document
 * @param picked - The groups and the TextDraws to hold together
 * @param init - The id of the new group, which no group of the document has, and its name
 * @returns The document, which is the very one it was when canGroup says that it cannot be done
 */
export function groupMembers(document: IDocument, picked: IPicked, init: Pick<IGroup, "id" | "name">): IDocument {
  const members = toMembers(document);
  const moved = findPickedMembers(members, picked);
  const topmost = findTopmost(moved);

  if (topmost === undefined || !canGroup(document, picked)) {
    return document;
  }

  const around = getGroupOf(topmost);
  const order = new Map(document.textdraws.map((textdraw, index) => [textdraw.id, index]));
  const taken = new Set(moved);

  const placed = changeInside(members, around, (inside) => {
    const [under, over] = splitAround(inside, moved, topmost, order);

    return [...under, toGroupMember({ ...init, group: around }, moved), ...over];
  });

  /**
   * @description
   * Take what was picked out of the groups it was in, and leave the new group alone, which holds the same things
   *
   * @param inside - What stands somewhere
   * @returns What is left there
   */
  const clear = (inside: ReadonlyArray<TMember>): ReadonlyArray<TMember> => inside.filter(member => !taken.has(member)).map((member) => {
    return member.kind === EMemberKind.TEXTDRAW || member.group.id === init.id ? member : { ...member, members: clear(member.members) };
  });

  return withMembers(document, clear(placed));
}

/**
 * @description
 * Take groups apart: what is right in each stands where the group stood, in the group around it, and nothing moves in the drawing order
 *
 * @param document - The document
 * @param ids - The ids of the groups. The groups in them stay whole, unless they are named too.
 * @returns The document, which is the very one it was when it has none of the groups
 */
export function ungroupMembers(document: IDocument, ids: ReadonlyArray<string>): IDocument {
  const apart = new Set(ids);

  /**
   * @description
   * Take the groups apart that stand somewhere, and those in the ones that stay whole
   *
   * @param inside - What stands there
   * @returns What stands there then
   */
  const open = (inside: ReadonlyArray<TMember>): ReadonlyArray<TMember> => inside.flatMap((member) => {
    if (member.kind === EMemberKind.TEXTDRAW) {
      return [member];
    }

    return apart.has(member.group.id) ? open(member.members) : [{ ...member, members: open(member.members) }];
  });

  return document.groups.some(group => apart.has(group.id)) ? withMembers(document, open(toMembers(document))) : document;
}

/**
 * @description
 * Give a group another name, and the id that goes with it. What is in the group goes by that id then.
 *
 * @param document - The document
 * @param id - The id of the group
 * @param next - Its new name, and its new id, which no other group of the document has
 * @returns The document, which is the very one it was when it has no such group or nothing about it changes
 */
export function renameGroup(document: IDocument, id: string, next: Pick<IGroup, "id" | "name">): IDocument {
  const known = document.groups.find(group => group.id === id);

  if (known === undefined || (known.id === next.id && known.name === next.name)) {
    return document;
  }

  const follow = <T extends { readonly group: TNullable<string> }>(member: T): T => member.group === id && next.id !== id ? { ...member, group: next.id } : member;

  return {
    ...document,
    textdraws: next.id === id ? document.textdraws : document.textdraws.map(follow),
    groups: document.groups.map(group => group === known ? { ...group, ...next } : follow(group)),
  };
}
