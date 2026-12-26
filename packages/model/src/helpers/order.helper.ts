import type { TNullable } from "@eoussama/core";

import type { IDocument, IGroup, IMemberKey, IMemberPlace, IPicked, ITextDraw, TMember } from "../types/index.ts";

import { MAX_GROUP_DEPTH } from "../consts/index.ts";
import { EMemberKind } from "../enums/index.ts";
import { findPickedMembers, getMemberDepth, toGroupMember, toMembers, withMembers } from "./tree.helper.ts";



/*
 * Putting what stands in a document elsewhere in the drawing order. A group goes as one, with all that is in it.
 *
 * The TextDraws of the two scopes are drawn one scope after the other, so what stands only in one is not in the way of
 * what stands only in the other, and a step goes past what it is drawn with. A group that holds both stands in both orders.
 */

/**
 * @description
 * Rearranges what is right in a group, or outside every group
 *
 * @param members - What stands there
 * @returns What is to stand there
 */
type TArrange = (members: ReadonlyArray<TMember>) => ReadonlyArray<TMember>;

/**
 * @description
 * Check if two things are drawn in the same order: there is a scope both have something in
 *
 * @param first - A group or a TextDraw
 * @param second - Another one
 * @returns True if one of them is over the other, false if neither is ever in the way of the other
 */
function isDrawnWith(first: TMember, second: TMember): boolean {
  return first.scopes.some(scope => second.scopes.includes(scope));
}

/**
 * @description
 * Check if something that stands in a document is what a key names
 *
 * @param member - The group or the TextDraw
 * @param key - The key
 * @returns True if it is, false otherwise
 */
function isNamed(member: TMember, key: IMemberKey): boolean {
  return member.kind === key.kind && (member.kind === EMemberKind.GROUP ? member.group.id : member.textdraw.id) === key.id;
}

/**
 * @description
 * Rearrange what stands in a document and in each of its groups, each group by itself. What is in a group that is picked stays as it is.
 *
 * @param document - The document
 * @param picked - The groups and the TextDraws that are picked
 * @param toArrange - Makes what rearranges a group out of what tells whether something in it is picked
 * @returns The document
 */
function arrange(document: IDocument, picked: IPicked, toArrange: (isPicked: (member: TMember) => boolean) => TArrange): IDocument {
  const members = toMembers(document);
  const found = new Set(findPickedMembers(members, picked));
  const arrangeOne = toArrange(member => found.has(member));

  /**
   * @description
   * Rearrange what stands somewhere, and what is in each group that stands there
   *
   * @param inside - What stands there
   * @returns What is to stand there
   */
  const go = (inside: ReadonlyArray<TMember>): ReadonlyArray<TMember> => {
    const arranged = inside.some(member => found.has(member)) ? arrangeOne(inside) : inside;

    return arranged.map(member => member.kind === EMemberKind.TEXTDRAW || found.has(member) ? member : { ...member, members: go(member.members) });
  };

  return withMembers(document, go(members));
}

/**
 * @description
 * Put what is picked of some things past all the others it is drawn with, in the order it stands in
 *
 * @param members - What stands there, the way it is gone past
 * @param isPicked - Tells whether something is picked
 * @returns The same things, with what is picked past the others
 */
function putPast(members: ReadonlyArray<TMember>, isPicked: (member: TMember) => boolean): Array<TMember> {
  const rest = members.filter(member => !isPicked(member));
  const slots = new Map<number, Array<TMember>>();
  const passed: Array<readonly [member: TMember, slot: number]> = [];

  for (const member of members.filter(isPicked)) {
    // One that stands in both orders can stand further than the last of one scope, and what comes after it is not to go before it.
    const slot = Math.max(rest.findLastIndex(other => isDrawnWith(other, member)) + 1, ...passed.filter(([other]) => isDrawnWith(other, member)).slice(-2).map(([, place]) => place));

    passed.push([member, slot]);
    slots.set(slot, [...slots.get(slot) ?? [], member]);
  }

  return Array.from({ length: rest.length + 1 }, (_, index) => index).flatMap(index => [...slots.get(index) ?? [], ...rest.slice(index, index + 1)]);
}

/**
 * @description
 * Put what is picked of some things one step past the next thing it is drawn with. Several of them step together:
 * one that stands right before another that cannot step on stays where it is.
 *
 * @param members - What stands there, the way it steps
 * @param isPicked - Tells whether something is picked
 * @returns The same things, with what is picked one step on
 */
function stepPast(members: ReadonlyArray<TMember>, isPicked: (member: TMember) => boolean): Array<TMember> {
  const stepped = [...members];

  for (let index = stepped.length - 2; index >= 0; index--) {
    const member = stepped[index];
    const at = member === undefined || !isPicked(member) ? -1 : stepped.findIndex((other, place) => place > index && isDrawnWith(other, member));
    const other = stepped[at];

    if (member === undefined || other === undefined || isPicked(other)) {
      continue;
    }

    // The two change places, unless the other would go past something it is drawn with: then the one steps over it.
    if (stepped.slice(index + 1, at).some(between => isDrawnWith(between, other))) {
      stepped.splice(at, 0, ...stepped.splice(index, 1));
    }
    else {
      stepped[index] = other;
      stepped[at] = member;
    }
  }

  return stepped;
}

/**
 * @description
 * Put what is picked over everything else in the group it is in, or in the document when it is in none
 *
 * @param document - The document
 * @param picked - The groups and the TextDraws to put on top
 * @returns The document, which is the very one it was when they are on top already
 */
export function raiseToTop(document: IDocument, picked: IPicked): IDocument {
  return arrange(document, picked, isPicked => members => putPast(members, isPicked));
}

/**
 * @description
 * Put what is picked under everything else in the group it is in, or in the document when it is in none
 *
 * @param document - The document
 * @param picked - The groups and the TextDraws to put at the bottom
 * @returns The document, which is the very one it was when they are at the bottom already
 */
export function lowerToBottom(document: IDocument, picked: IPicked): IDocument {
  return arrange(document, picked, isPicked => members => putPast(members.toReversed(), isPicked).reverse());
}

/**
 * @description
 * Put what is picked over the next thing above it in the group it is in, or in the document when it is in none
 *
 * @param document - The document
 * @param picked - The groups and the TextDraws to raise
 * @returns The document, which is the very one it was when none of them can go higher
 */
export function raiseMembers(document: IDocument, picked: IPicked): IDocument {
  return arrange(document, picked, isPicked => members => stepPast(members, isPicked));
}

/**
 * @description
 * Put what is picked under the next thing below it in the group it is in, or in the document when it is in none
 *
 * @param document - The document
 * @param picked - The groups and the TextDraws to lower
 * @returns The document, which is the very one it was when none of them can go lower
 */
export function lowerMembers(document: IDocument, picked: IPicked): IDocument {
  return arrange(document, picked, isPicked => members => stepPast(members.toReversed(), isPicked).reverse());
}

/**
 * @description
 * Give a TextDraw or all that is in a group a scope. A group that stands in the scope already keeps those of what is in it.
 *
 * @param member - The TextDraw or the group
 * @param scope - The scope
 * @returns The same thing in that scope
 */
function withScope(member: TMember, scope: IMemberPlace["scope"]): TMember {
  if (member.scopes.includes(scope)) {
    return member;
  }

  return member.kind === EMemberKind.TEXTDRAW
    ? { ...member, textdraw: { ...member.textdraw, scope }, scopes: [scope] }
    : toGroupMember(member.group, member.members.map(inner => withScope(inner, scope)));
}

/**
 * @description
 * Put something in the place of what stands in a group, or outside every group
 *
 * @param members - What stands in the document
 * @param id - The id of the group, or null for what is outside every group
 * @param change - Makes what is to stand there
 * @returns What is to stand in the document
 */
function changeInside(members: ReadonlyArray<TMember>, id: TNullable<string>, change: TArrange): ReadonlyArray<TMember> {
  if (id === null) {
    return change(members);
  }

  return members.map((member) => {
    if (member.kind === EMemberKind.TEXTDRAW) {
      return member;
    }

    return { ...member, members: member.group.id === id ? change(member.members) : changeInside(member.members, id, change) };
  });
}

/**
 * @description
 * Take some things out of what stands in a document
 *
 * @param members - What stands in the document
 * @param taken - The things
 * @returns What is left, groups that have nothing left in them included
 */
function takeOut(members: ReadonlyArray<TMember>, taken: ReadonlySet<TMember>): Array<TMember> {
  return members.filter(member => !taken.has(member)).map(member => member.kind === EMemberKind.TEXTDRAW ? member : { ...member, members: takeOut(member.members, taken) });
}

/**
 * @description
 * Tell how deep a group is
 *
 * @param document - The document
 * @param id - The id of the group, or null for none
 * @returns How many groups are around what is right in it, itself included, or null when the document has no such group
 */
function getDepth(document: IDocument, id: TNullable<string>): TNullable<number> {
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

/**
 * @description
 * Put what is picked at a place in the drawing order, all of it together and in the order it stands in. It takes the scope of the place,
 * but for a group that stands in that scope already, which keeps what is in it as it is.
 * Nothing is put into a group that goes with it, nor deeper than groups go.
 *
 * @param document - The document
 * @param picked - The groups and the TextDraws to put there
 * @param place - The place
 * @returns The document, which is the very one it was when they are there already or cannot go there
 */
export function moveMembers(document: IDocument, picked: IPicked, place: IMemberPlace): IDocument {
  const { above, group, scope } = place;
  const members = toMembers(document);
  const moved = findPickedMembers(members, picked);
  const depth = getDepth(document, group);
  const isWithin = (inside: ReadonlyArray<TMember>): boolean => inside.some(member => member.kind === EMemberKind.GROUP && (member.group.id === group || isWithin(member.members)));

  if (moved.length === 0 || depth === null || isWithin(moved) || depth + getMemberDepth(moved) > MAX_GROUP_DEPTH) {
    return document;
  }

  const put: TArrange = (inside) => {
    const over = above === null ? -1 : inside.findIndex(member => isNamed(member, above));
    const first = inside.findIndex(member => member.scopes.includes(scope));

    return inside.toSpliced(over !== -1 ? over + 1 : first !== -1 ? first : inside.length, 0, ...moved.map(member => withScope(member, scope)));
  };

  return withMembers(document, changeInside(takeOut(members, new Set(moved)), group, put));
}

/**
 * @description
 * Tell where a TextDraw stands in the order the scopes are drawn in, for the first and the last of a group in a scope to be told
 *
 * @param member - The group or the TextDraw
 * @param scope - The scope
 * @param order - The place of each TextDraw in the document
 * @returns The places of its first and of its last TextDraw in that scope, or null when it has none there
 */
function getReach(member: TMember, scope: IMemberPlace["scope"], order: ReadonlyMap<string, number>): TNullable<readonly [first: number, last: number]> {
  if (member.kind === EMemberKind.TEXTDRAW) {
    const place = order.get(member.textdraw.id) ?? 0;

    return member.textdraw.scope === scope ? [place, place] : null;
  }

  const reaches = member.members.map(inner => getReach(inner, scope, order)).filter(reach => reach !== null);

  return reaches.length === 0 ? null : [reaches[0]?.[0] ?? 0, reaches.at(-1)?.[1] ?? 0];
}

/**
 * @description
 * Find where several things that become one stand among what they stood among: in each scope right where the topmost of them stood there.
 * Where that cannot be, as another group holds the two scopes the other way around, it is where the topmost of all stood.
 *
 * @param inside - What stands where the topmost of them stood, them included
 * @param moved - The things, in the drawing order
 * @param topmost - The topmost of them
 * @param order - The place of each TextDraw in the document
 * @returns What stands under them and what stands over them, each in its order
 */
export function splitAround(inside: ReadonlyArray<TMember>, moved: ReadonlyArray<TMember>, topmost: TMember, order: ReadonlyMap<string, number>): readonly [under: Array<TMember>, over: Array<TMember>] {
  const taken = new Set(moved);
  const rest = inside.filter(member => !taken.has(member));
  const start = inside.slice(0, inside.indexOf(topmost)).filter(member => !taken.has(member)).length;
  const tops = new Map(moved.flatMap(member => member.scopes).map(scope => [scope, Math.max(...moved.map(member => getReach(member, scope, order)?.[1] ?? -1))]));
  const [below, above] = [new Set<TMember>(), new Set<TMember>()];

  // What has to stand under or over them takes along what it is drawn over or under itself.
  for (const member of rest.toReversed()) {
    const isUnder = member.scopes.some(scope => (getReach(member, scope, order)?.[0] ?? 0) < (tops.get(scope) ?? -1));

    if (isUnder || [...below].some(other => isDrawnWith(other, member))) {
      below.add(member);
    }
  }

  for (const member of rest) {
    const isOver = member.scopes.some(scope => (getReach(member, scope, order)?.[0] ?? 0) > (tops.get(scope) ?? Number.POSITIVE_INFINITY));

    if (isOver || [...above].some(other => isDrawnWith(other, member))) {
      above.add(member);
    }
  }

  const isAtOdds = rest.some(member => below.has(member) && above.has(member));
  const isUnder = (member: TMember, index: number): boolean => isAtOdds ? index < start : below.has(member) || (index < start && !above.has(member));

  return [rest.filter(isUnder), rest.filter((member, index) => !isUnder(member, index))];
}

/**
 * @description
 * Hold what is picked together in a new group, which stands where the topmost of it stood: in the group that one is in, and right under
 * what was over it. What was apart comes together there, in its order, and nothing else changes its place among the others.
 *
 * @param document - The document
 * @param picked - The groups and the TextDraws to hold together
 * @param init - The id of the new group, which no group of the document has, and its name
 * @returns The document, which is the very one it was when nothing is picked or groups would stand deeper in one another than they can
 */
export function groupMembers(document: IDocument, picked: IPicked, init: Pick<IGroup, "id" | "name">): IDocument {
  const members = toMembers(document);
  const moved = findPickedMembers(members, picked);
  const topmost = moved.findLast(member => member.scopes.includes(1)) ?? moved.at(-1);

  if (topmost === undefined) {
    return document;
  }

  const around = topmost.kind === EMemberKind.GROUP ? topmost.group.group : topmost.textdraw.group;
  const order = new Map(document.textdraws.map((textdraw: ITextDraw, index) => [textdraw.id, index]));
  const taken = new Set(moved);

  if ((getDepth(document, around) ?? 0) + 1 + getMemberDepth(moved) > MAX_GROUP_DEPTH) {
    return document;
  }

  const placed = changeInside(members, around, (inside) => {
    const [under, over] = splitAround(inside, moved, topmost, order);

    return [...takeOut(under, taken), toGroupMember({ ...init, group: around }, moved), ...takeOut(over, taken)];
  });

  // What was picked in other groups is taken out of them. The new group holds the same things, and is left alone.
  const clear = (inside: ReadonlyArray<TMember>): ReadonlyArray<TMember> => inside.flatMap((member) => {
    if (member.kind === EMemberKind.GROUP && member.group.id === init.id) {
      return [member];
    }

    return taken.has(member) ? [] : [member.kind === EMemberKind.TEXTDRAW ? member : { ...member, members: clear(member.members) }];
  });

  return withMembers(document, clear(placed));
}
