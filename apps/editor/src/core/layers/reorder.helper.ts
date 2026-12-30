import type { TNullable } from "@eoussama/core";
import type { IDocument, IMemberKey, TMember, TScope } from "@satd/model";

import type { IDropPlace, TLayerRow } from "../types/layer.type.ts";

import { EMemberKind, findPickedMembers, getMemberDepth, MAX_GROUP_DEPTH, toMembers } from "@satd/model";
import { LAYER_SCROLL_EDGE, LAYER_SCROLL_MOST, LAYER_SCROLL_RAMP, LAYER_SCROLL_SPEED } from "../consts/layers.const.ts";
import { isSameUnit, toGroupUnit, toPicked, toTextDrawUnit, toUnitText } from "../group/unit.helper.ts";
import { readRowKey } from "./rows.helper.ts";



/**
 * @description
 * Give TextDraws a scope. Each keeps its place in the order of the document, which is its place among those of its new scope,
 * and the group it is in, which can hold TextDraws of both.
 *
 * @param document - The document to change
 * @param ids - The ids of the TextDraws
 * @param scope - The scope they are to have
 * @returns The changed document, or the same document when they all have the scope already
 */
export function setScope(document: IDocument, ids: ReadonlyArray<string>, scope: TScope): IDocument {
  const picked = new Set(ids);

  const textdraws = document.textdraws.map(textdraw => picked.has(textdraw.id) && textdraw.scope !== scope ? { ...textdraw, scope } : textdraw);

  return textdraws.every((textdraw, index) => textdraw === document.textdraws[index]) ? document : { ...document, textdraws };
}

/**
 * @description
 * Where the pointer of a drag is over the list of layers
 */
export interface IDragPoint {

  /**
   * @description
   * How far down the list it is, in rows from the top
   */
  readonly row: number;

  /**
   * @description
   * How far across the list it is, in steps of what a row is indented by for each group it is in
   */
  readonly level: number;
}

/**
 * @description
 * How much of the height of the row of a closed group, over and under its middle, takes what is dragged into the group.
 * Over and under that it goes between the rows.
 */
const INTO = 0.25;

/**
 * @description
 * What is left of the rows of the list while some of them are dragged: every row but those, with the group each stands in
 */
interface IStill {

  /**
   * @description
   * Which row of the list it is
   */
  readonly index: number;

  /**
   * @description
   * The row
   */
  readonly row: TLayerRow;

  /**
   * @description
   * The id of the group it is right in, or null when it is in none
   */
  readonly group: TNullable<string>;
}

/**
 * @description
 * List the rows that stay where they are while some are dragged: those of nothing that is dragged, and of nothing in a group that is
 *
 * @param rows - The rows of the list, from the top
 * @param dragged - What is dragged
 * @returns The rows that stay
 */
function listStill(rows: ReadonlyArray<TLayerRow>, dragged: ReadonlySet<string>): Array<IStill> {
  const around: Array<TNullable<string>> = [];
  let hidden = Number.POSITIVE_INFINITY;

  return rows.flatMap((row, index): Array<IStill> => {
    if (row.type === "scope") {
      hidden = Number.POSITIVE_INFINITY;

      return [{ index, row, group: null }];
    }

    if (row.type === "group") {
      around[row.depth] = row.group.id;
    }

    if (row.depth > hidden) {
      return [];
    }

    hidden = dragged.has(toUnitText(readRowKey(row.key))) ? row.depth : Number.POSITIVE_INFINITY;

    return hidden === row.depth ? [] : [{ index, row, group: row.depth === 0 ? null : around[row.depth - 1] ?? null }];
  });
}

/**
 * @description
 * List what stands right in a group in a scope, as the list of layers has it, without what is dragged
 *
 * @param document - The document
 * @param group - The id of the group, or null for what is in none
 * @param scope - The scope
 * @param dragged - What is dragged, nothing unless given
 * @returns The groups and the TextDraws, the one drawn over the others first
 */
export function listSiblings(document: IDocument, group: TNullable<string>, scope: TScope, dragged: ReadonlySet<string> = new Set()): Array<IMemberKey> {
  const find = (members: ReadonlyArray<TMember>): ReadonlyArray<TMember> => members.flatMap(member => member.kind === EMemberKind.TEXTDRAW ? [] : member.group.id === group ? member.members : find(member.members));
  const members = toMembers(document);

  return (group === null ? members : find(members))
    .filter(member => member.scopes.includes(scope))
    .map(member => member.kind === EMemberKind.GROUP ? toGroupUnit(member.group.id) : toTextDrawUnit(member.textdraw.id))
    .filter(unit => !dragged.has(toUnitText(unit)))
    .reverse();
}

/**
 * @description
 * Find where a drag over the list of layers would drop what it carries, from where the pointer is.
 *
 * - Over the middle of the row of a closed group it goes into that group, over all that is in it.
 * - Anywhere else it goes into the gap between two rows the pointer is nearest to, over the row under the gap. A gap belongs to the scope of the row over it,
 *   so the gap right under the head of a scope is the top of that scope, and the gap before the head of the next is its bottom.
 *   The gap over the first head is the top of its scope too.
 * - The gap under the last row of a group is both the bottom of that group and the place right under it: how far across the pointer is tells which,
 *   as far as there are groups around the row over the gap.
 *
 * While the list shows only some, as while something is searched for, it lands where it is seen to: between the two rows it is dropped between, whatever lies there
 * that the list does not show. That is right over the row under the gap, and where there is none, right under the last one over it, and not under all of the group.
 * A drop that would leave the rows that show in the order they are in moves nothing then, since it could only move past what does not show.
 *
 * @param document - The document
 * @param rows - The rows of the list, from the top
 * @param units - What is dragged
 * @param point - Where the pointer is
 * @param isPart - Whether the list shows only some of the document, which it does not unless given
 * @returns Where it would go, with the gap or the row to show that at, or null where it cannot go: the list has no row, groups would stand deeper in one another
 * than they can, or it would stay where it is
 */
export function findDropPlace(document: IDocument, rows: ReadonlyArray<TLayerRow>, units: ReadonlyArray<IMemberKey>, point: IDragPoint, isPart: boolean = false): TNullable<IDropPlace> {
  const dragged = new Set(units.map(toUnitText));
  const still = listStill(rows, dragged);
  const room = MAX_GROUP_DEPTH - getMemberDepth(findPickedMembers(toMembers(document), toPicked(units)));
  const pointed = still.find(({ index }) => index === Math.floor(point.row))?.row;

  if (pointed?.type === "group" && !pointed.isOpen && Math.abs(point.row % 1 - 0.5) <= INTO) {
    const { depth, group: { id }, key, scope } = pointed;
    const [top = null] = listSiblings(document, id, scope, dragged);

    return depth + 1 > room ? null : { target: { scope, group: id, above: top }, gap: Math.floor(point.row) + 1, depth: depth + 1, into: key };
  }

  const gap = Math.min(rows.length, Math.max(1, Math.round(point.row)));
  const at = still.findLastIndex(({ index }) => index < gap);
  const over = still[at]?.row;

  if (over === undefined) {
    return null;
  }

  const next = still[at + 1];
  const under = next?.row.type === "scope" ? undefined : next;
  const underDepth = under === undefined || under.row.type === "scope" ? 0 : under.row.depth;
  const deepest = over.type === "scope" ? 0 : over.type === "group" && over.isOpen ? over.depth + 1 : over.depth;
  const depth = Math.max(underDepth, Math.min(deepest, Math.floor(point.level)));

  // The group it goes in is the nearest over the gap that is one step less deep, the row right over the gap included.
  const holder = depth === 0 ? undefined : still.slice(0, at + 1).findLast(({ row }) => row.type === "group" && row.depth === depth - 1)?.row;
  const group = holder?.type === "group" ? holder.group.id : null;
  const isUnder = under !== undefined && underDepth === depth;
  const target = { scope: over.scope, group, above: isUnder && under.row.type !== "scope" ? readRowKey(under.row.key) : null };
  const place = { target, gap, depth, into: null };

  if (depth > room) {
    return null;
  }

  if (!isPart) {
    return place;
  }

  const isSibling = (entry: IStill): boolean => entry.row.type !== "scope" && entry.row.scope === over.scope && entry.group === group && entry.row.depth === depth;
  const shown = listStill(rows, new Set()).filter(isSibling);
  const [before, after] = [still.slice(0, at + 1).filter(isSibling), still.slice(at + 1).filter(isSibling)];
  const carried = shown.filter(entry => !still.some(({ index }) => index === entry.index));
  const landed = [...before, ...carried, ...after].map(({ index }) => index);

  if (carried.length === units.length && landed.every((index, order) => index === shown[order]?.index)) {
    return null;
  }

  if (target.above !== null) {
    return place;
  }

  const siblings = listSiblings(document, group, over.scope, dragged);
  const last = before.at(-1)?.row;
  const [below = null] = siblings.slice(last === undefined || last.type === "scope" ? 0 : siblings.findIndex(unit => isSameUnit(unit, readRowKey(last.key))) + 1);

  return { ...place, target: { ...target, above: below } };
}

/**
 * @description
 * Tell how fast the list of layers scrolls under a drag, so that a row can be carried further than the list shows.
 * It scrolls while the pointer is near its top or its bottom, whether the pointer moves or rests there:
 * slowly where the pointer has just come near, faster the nearer it is to the edge and past it,
 * and faster again the longer it stays, up to a most.
 * A list too short to have a middle between its two edges does not scroll.
 *
 * @param pointer - Where the pointer is down the window, in CSS pixels
 * @param top - Where the list starts down the window
 * @param bottom - Where the list ends down the window
 * @param held - How long the pointer has been near that edge, in milliseconds
 * @returns How fast to scroll, in CSS pixels a second: below zero toward the top, above toward the bottom, and zero for not at all
 */
export function getDragScrollSpeed(pointer: number, top: number, bottom: number, held: number): number {
  if (bottom - top <= LAYER_SCROLL_EDGE * 2) {
    return 0;
  }

  const above = top + LAYER_SCROLL_EDGE - pointer;
  const below = pointer - (bottom - LAYER_SCROLL_EDGE);
  const depth = Math.max(above, below);

  if (depth <= 0) {
    return 0;
  }

  const speed = Math.min(LAYER_SCROLL_MOST, LAYER_SCROLL_SPEED * (depth / LAYER_SCROLL_EDGE) * (1 + Math.max(0, held) / LAYER_SCROLL_RAMP));

  return above > below ? -speed : speed;
}
