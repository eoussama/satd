import type { ITextDraw } from "@satd/model";

import { EScope } from "@satd/model";



/**
 * @description
 * Put the TextDraws of a screen in the order the game draws them.
 * The client walks its table from id 0 to id 2303 and draws each TextDraw that is shown. The global ones hold the ids
 * up to 2047 and a player's own the ids from 2048 on, so every per-player TextDraw is drawn after every global one.
 * Within a scope the order is the one given, which is the order a script creates them in:
 * the server gives each new TextDraw the lowest id that is free.
 * See "The order is the id" in docs/rendering/order.md.
 *
 * @param textdraws - The TextDraws, in the order a script creates them
 * @returns The same TextDraws, from the one the game draws first to the one it draws last
 */
export function toDrawOrder(textdraws: ReadonlyArray<ITextDraw>): Array<ITextDraw> {
  return [
    ...textdraws.filter(textdraw => textdraw.scope === EScope.GLOBAL),
    ...textdraws.filter(textdraw => textdraw.scope !== EScope.GLOBAL),
  ];
}
