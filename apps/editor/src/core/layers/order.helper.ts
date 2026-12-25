import type { ITextDraw } from "@satd/model";

import { EScope } from "@satd/model";



/**
 * @description
 * Put TextDraws in the order the game draws them (docs/rendering/order.md): the global ones first and a player's own after,
 * since a player's own are always drawn over the global ones, and within a scope in the order a script creates them,
 * which is the order of the document. The last of the list is the one drawn over all the others.
 *
 * @param textdraws - The TextDraws, in the order of the document
 * @returns The same TextDraws from the one drawn first to the one drawn last
 */
export function toDrawOrder(textdraws: ReadonlyArray<ITextDraw>): Array<ITextDraw> {
  return [
    ...textdraws.filter(textdraw => textdraw.scope === EScope.GLOBAL),
    ...textdraws.filter(textdraw => textdraw.scope === EScope.PLAYER),
  ];
}
