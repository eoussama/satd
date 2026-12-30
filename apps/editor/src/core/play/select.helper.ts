import type { TColor } from "@satd/model";

import { formatHexColor } from "@satd/model";



/**
 * @description
 * Write the line of a script that has a player select TextDraws, with the color what they point at takes.
 * It is the same for SA-MP and for open.mp.
 *
 * @param color - The color, alpha included
 * @returns The line
 */
export function writeSelectCall(color: TColor): string {
  return `SelectTextDraw(playerid, ${formatHexColor(color)});`;
}
