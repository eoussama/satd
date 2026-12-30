import type { TScope } from "../enums/index.ts";
import type { IDocument, IMemberKey, IMemberPlace, IPicked, TArrange, TMember } from "../types/index.ts";

import { MAX_GROUP_DEPTH } from "../consts/index.ts";
import { EMemberKind } from "../enums/index.ts";
import { changeInside, findPickedMembers, getGroupDepth, getMemberDepth, isDrawnWith, takeOut, toGroupMember, toMembers, withMembers } from "./tree.helper.ts";



/*
 * Putting what stands in a document elsewhere in the drawing order. A group goes as one, with all that is in it.
 *
 * The TextDraws of the two scopes are drawn one scope after the other, so what stands only in one is not in the way of
 * what stands only in the other, and a step goes past what it is drawn with. A group that holds both stands in both orders.
 */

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
  const ends = new Map<TScope, number>(rest.flatMap((member, index) => member.scopes.map(scope => [scope, index + 1] as const)));
  const slots = new Map<number, Array<TMember>>();

  for (const member of members.filter(isPicked)) {
    const slot = Math.max(...member.scopes.map(scope => ends.get(scope) ?? 0));

    // One that stands in both orders can go further than the last of one of them, and what comes after it is not to go before it.
    member.scopes.forEach(scope => ends.set(scope, slot));
    slots.set(slot, [...slots.get(slot) ?? [], member]);
  }

  return Array.from({ length: rest.length + 1 }, (_, index) => [...slots.get(index) ?? [], ...rest.slice(index, index + 1)]).flat();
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

  for (const [index, member] of [...members.entries()].reverse()) {
    let at = index + 1;

    while (at < stepped.length && !isDrawnWith(stepped[at] ?? member, member)) {
      at++;
    }

    const next = stepped[at];

    if (!isPicked(member) || next === undefined || isPicked(next)) {
      continue;
    }

    // The two change places, unless the next would go past something it is drawn with itself: then the one steps over it.
    if (stepped.slice(index + 1, at).some(between => isDrawnWith(between, next))) {
      stepped.splice(at, 0, ...stepped.splice(index, 1));
    }
    else {
      stepped[index] = next;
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
function withScope(member: TMember, scope: TScope): TMember {
  if (member.scopes.includes(scope)) {
    return member;
  }

  return member.kind === EMemberKind.TEXTDRAW
    ? { ...member, textdraw: { ...member.textdraw, scope }, scopes: [scope] }
    : toGroupMember(member.group, member.members.map(inner => withScope(inner, scope)));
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
  const depth = getGroupDepth(document, group);
  const isWithin = (inside: ReadonlyArray<TMember>): boolean => inside.some(member => member.kind === EMemberKind.GROUP && (member.group.id === group || isWithin(member.members)));

  if (moved.length === 0 || depth === null || isWithin(moved) || depth + getMemberDepth(moved) > MAX_GROUP_DEPTH) {
    return document;
  }

  const put: TArrange = (inside) => {
    const over = above === null ? -1 : inside.findIndex(member => isNamed(member, above) && member.scopes.includes(scope));
    const first = inside.findIndex(member => member.scopes.includes(scope));

    return inside.toSpliced(over !== -1 ? over + 1 : first !== -1 ? first : inside.length, 0, ...moved.map(member => withScope(member, scope)));
  };

  return withMembers(document, changeInside(takeOut(members, new Set(moved)), group, put));
}

