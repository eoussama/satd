import type { TNullable } from "@eoussama/core";
import type { ITextDraw, TColor } from "@satd/model";

import type { IExportSettings } from "../types/export.type.ts";

import { EScope, formatHexColor } from "@satd/model";
import { writeScript } from "../export/script.helper.ts";



/*
 * What the script has to do with the selection: the line that starts it, and the callback it is told of a click with.
 *
 * The callback names the TextDraw as the exported code does, which can be another name than the one in the editor, a place in an array,
 * or one the user's script gave it. The pawn package tells the lines each TextDraw is written in and not what they keep it in, so it is read
 * off the first of them, which is always the handle and the call that creates it: `Buy[playerid] = CreatePlayerTextDraw(...)`.
 */

/**
 * @description
 * What stands between the handle of a TextDraw and what creates it, in the code that is written
 */
const CREATED = / = (?:CreatePlayerTextDraw|TextDrawCreate)\(/;

/**
 * @description
 * The handles that were read last, with what the code they are of was written from, or null before the first reading
 */
let last: TNullable<{ readonly textdraws: ReadonlyArray<ITextDraw>; readonly settings: IExportSettings; readonly handles: ReadonlyMap<string, string> }> = null;

/**
 * @description
 * Read what the exported code keeps each TextDraw in. The code is written once for as long as neither the TextDraws nor its options change.
 *
 * @param textdraws - Every TextDraw of the document, in its order
 * @param settings - How the project is exported
 * @returns The expression of each, such as Buy, Buy[playerid] or Shop[3], by the id of the TextDraw
 */
export function readHandles(textdraws: ReadonlyArray<ITextDraw>, settings: IExportSettings): ReadonlyMap<string, string> {
  if (last === null || last.textdraws !== textdraws || last.settings.pawn !== settings.pawn || last.settings.read !== settings.read) {
    const { code, places } = writeScript(textdraws, settings);
    const lines = code.split(/\r?\n/);
    const handles = Array.from(places, ([id, { start }]) => {
      const line = lines[start] ?? "";

      return [id, line.slice(0, Math.max(line.search(CREATED), 0)).trim()] as const;
    });

    last = { textdraws, settings, handles: new Map(handles) };
  }

  return last.handles;
}

/**
 * @description
 * Write the callback a script is told of a click with. SA-MP and open.mp have the same two:
 * one for the global TextDraws, and one for those of a player.
 *
 * @param textdraw - The TextDraw the click names
 * @param textdraws - Every TextDraw of the document, in its order
 * @param settings - How the project is exported
 * @returns The callback, with what the exported code keeps the TextDraw in
 */
export function writeClickCall(textdraw: ITextDraw, textdraws: ReadonlyArray<ITextDraw>, settings: IExportSettings): string {
  const handle = readHandles(textdraws, settings).get(textdraw.id) ?? textdraw.name;

  return textdraw.scope === EScope.PLAYER ? `OnPlayerClickPlayerTextDraw(playerid, PlayerText:${handle})` : `OnPlayerClickTextDraw(playerid, Text:${handle})`;
}

/**
 * @description
 * Write the line of a script that has a player select TextDraws, with the color what they point at takes
 *
 * @param color - The color, alpha included
 * @returns The line
 */
export function writeSelectCall(color: TColor): string {
  return `SelectTextDraw(playerid, ${formatHexColor(color)});`;
}
