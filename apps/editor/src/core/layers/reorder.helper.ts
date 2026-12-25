import type { TNullable } from "@eoussama/core";
import type { IDocument, ITextDraw, TScope } from "@satd/model";

import type { IDropPlace, IStackTarget, TLayerRow } from "../types/layer.type.ts";

import { LAYER_SCROLL_EDGE, LAYER_SCROLL_MOST, LAYER_SCROLL_RAMP, LAYER_SCROLL_SPEED } from "../consts/layers.const.ts";



/**
 * @description
 * Put a new list of TextDraws in a document, unless it is the list the document has
 *
 * @param document - The document
 * @param textdraws - The TextDraws it is to have
 * @returns The document with the TextDraws, or the same document when each is the one it has at that place
 */
function withTextDraws(document: IDocument, textdraws: ReadonlyArray<ITextDraw>): IDocument {
  const same = textdraws.length === document.textdraws.length && textdraws.every((textdraw, index) => textdraw === document.textdraws[index]);

  return same ? document : { ...document, textdraws };
}

/**
 * @description
 * Move TextDraws to another place in the order the game stacks them, which within a scope is the order a script creates them in.
 * They go right over a TextDraw of the target's scope, or under all of that scope, and keep the order they have among themselves.
 * One that is of the other scope takes the target's. Every other TextDraw stays where it is among the others.
 *
 * @param document - The document to reorder
 * @param ids - The ids of the TextDraws to move
 * @param target - The scope they go to, and the TextDraw of it they go right over
 * @returns The reordered document, or the same document when nothing of it changes
 */
export function moveTextDraws(document: IDocument, ids: ReadonlyArray<string>, target: IStackTarget): IDocument {
  const picked = new Set(ids);
  const moved = document.textdraws
    .filter(textdraw => picked.has(textdraw.id))
    .map(textdraw => textdraw.scope === target.scope ? textdraw : { ...textdraw, scope: target.scope });
  const rest = document.textdraws.filter(textdraw => !picked.has(textdraw.id));
  const above = rest.findIndex(textdraw => textdraw.id === target.above && textdraw.scope === target.scope);
  const first = rest.findIndex(textdraw => textdraw.scope === target.scope);

  if (moved.length === 0) {
    return document;
  }

  // Over a TextDraw is right after it. Under all of a scope is right before its first, and a scope with none is joined at the end.
  const at = above !== -1 ? above + 1 : first !== -1 ? first : rest.length;

  return withTextDraws(document, [...rest.slice(0, at), ...moved, ...rest.slice(at)]);
}

/**
 * @description
 * Move TextDraws over all the others of their scope, so that the game draws them last. Each stays in its scope.
 *
 * @param document - The document to reorder
 * @param ids - The ids of the TextDraws to bring to the front
 * @returns The reordered document, or the same document when they are at the front already
 */
export function bringToFront(document: IDocument, ids: ReadonlyArray<string>): IDocument {
  const picked = new Set(ids);
  const scopes = new Set(document.textdraws.filter(textdraw => picked.has(textdraw.id)).map(textdraw => textdraw.scope));

  return [...scopes].reduce((reordered, scope) => {
    const members = reordered.textdraws.filter(textdraw => textdraw.scope === scope);
    const last = members.findLast(textdraw => !picked.has(textdraw.id));

    return moveTextDraws(reordered, members.filter(textdraw => picked.has(textdraw.id)).map(textdraw => textdraw.id), { scope, above: last?.id ?? null });
  }, document);
}

/**
 * @description
 * Move TextDraws under all the others of their scope, so that the game draws them first. Each stays in its scope.
 *
 * @param document - The document to reorder
 * @param ids - The ids of the TextDraws to send to the back
 * @returns The reordered document, or the same document when they are at the back already
 */
export function sendToBack(document: IDocument, ids: ReadonlyArray<string>): IDocument {
  const picked = new Set(ids);
  const scopes = new Set(document.textdraws.filter(textdraw => picked.has(textdraw.id)).map(textdraw => textdraw.scope));

  return [...scopes].reduce((reordered, scope) => {
    const members = reordered.textdraws.filter(textdraw => textdraw.scope === scope && picked.has(textdraw.id));

    return moveTextDraws(reordered, members.map(textdraw => textdraw.id), { scope, above: null });
  }, document);
}

/**
 * @description
 * Give TextDraws a scope. Each keeps its place in the order of the document, which is its place among those of its new scope.
 *
 * @param document - The document to change
 * @param ids - The ids of the TextDraws
 * @param scope - The scope they are to have
 * @returns The changed document, or the same document when they all have the scope already
 */
export function setScope(document: IDocument, ids: ReadonlyArray<string>, scope: TScope): IDocument {
  const picked = new Set(ids);

  return withTextDraws(document, document.textdraws.map(textdraw => picked.has(textdraw.id) && textdraw.scope !== scope ? { ...textdraw, scope } : textdraw));
}

/**
 * @description
 * Find where a drag over the list of layers would drop the TextDraws it carries, from the gap between rows the pointer is nearest to.
 * A gap belongs to the scope of the row over it, so the gap right under the head of a scope is the top of that scope,
 * and the gap before the head of the next is its bottom. The gap over the first head is the top of its scope too.
 * The TextDraws go right over the first row under the gap that stays where it is, and under all of the scope when there is none.
 *
 * @param rows - The rows of the list, from the top
 * @param ids - The ids of the TextDraws that are dragged
 * @param gap - The gap the pointer is nearest to: the number of rows above it
 * @returns Where they would go and the gap to show it at, or null when the list has no row
 */
export function findDropPlace(rows: ReadonlyArray<TLayerRow>, ids: ReadonlyArray<string>, gap: number): TNullable<IDropPlace> {
  const at = Math.min(rows.length, Math.max(1, Math.round(gap)));
  const over = rows[at - 1];

  if (over === undefined) {
    return null;
  }

  const dragged = new Set(ids);
  const scope = over.type === "group" ? over.scope : over.textdraw.scope;
  const end = rows.findIndex((row, index) => index >= at && row.type === "group");
  const under = rows.slice(at, end === -1 ? rows.length : end).find(row => row.type === "textdraw" && !dragged.has(row.textdraw.id));

  return { target: { scope, above: under?.type === "textdraw" ? under.textdraw.id : null }, gap: at };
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
