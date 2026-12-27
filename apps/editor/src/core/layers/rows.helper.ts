import type { ITextDraw, TScope } from "@satd/model";

import type { TLayerRow } from "../types/layer.type.ts";

import { EScope } from "@satd/model";



/**
 * @description
 * The scopes in the order the list of layers shows them: a player's own TextDraws over the global ones,
 * as the game always draws them (docs/rendering/order.md)
 */
export const LAYER_SCOPES: ReadonlyArray<TScope> = [EScope.PLAYER, EScope.GLOBAL];

/**
 * @description
 * Lay the TextDraws of a document out as the rows of the list of layers, the way the game stacks them:
 * what is drawn over the rest comes first. A player's own TextDraws are over the global ones, each scope under a row
 * that heads it, and within a scope the TextDraw created last is the first, since the game draws it over the others.
 * Both scopes are headed even when one has no TextDraw, so that there is somewhere to drag one to. A document with no TextDraw has no row.
 *
 * @param textdraws - The TextDraws, in the order of the document
 * @returns The rows, from the top of the list
 */
export function toLayerRows(textdraws: ReadonlyArray<ITextDraw>): Array<TLayerRow> {
  if (textdraws.length === 0) {
    return [];
  }

  return LAYER_SCOPES.flatMap((scope) => {
    const members = textdraws.filter(textdraw => textdraw.scope === scope).reverse();

    return [
      { type: "group", scope, count: members.length } as const,
      ...members.map(textdraw => ({ type: "textdraw", textdraw }) as const),
    ];
  });
}

/**
 * @description
 * List the ids of the TextDraws of some rows, in the order of the rows
 *
 * @param rows - The rows of the list of layers
 * @returns The ids, from the top of the list
 */
export function toLayerOrder(rows: ReadonlyArray<TLayerRow>): Array<string> {
  return rows.flatMap(row => row.type === "textdraw" ? [row.textdraw.id] : []);
}

/**
 * @description
 * Make the id the row of a TextDraw has on the page, by which the list says which of its rows the keyboard is on.
 * The id of a TextDraw comes from its name, which may hold blanks, and an id of the page may not: they are written as their numbers.
 *
 * @param id - The id of the TextDraw
 * @returns The id of its row
 */
export function toLayerRowId(id: string): string {
  return `layer-${id.replace(/[\s%]/g, blank => `%${blank.charCodeAt(0).toString(16)}`)}`;
}
