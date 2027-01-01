import type { TNullable } from "@eoussama/core";
import type { ITextDraw } from "@satd/model";

import type { TWrittenDocument } from "../export/live.helper.ts";
import type { IExportSettings } from "../types/export.type.ts";
import type { IKnownPrefab } from "../types/prefab.type.ts";

import { EScope } from "@satd/model";
import { readCodePrefabs, writeDocument } from "../export/live.helper.ts";



/*
 * What the preview says to a script, and is said by it, in the names of the exported code.
 *
 * The callback a script is told of a click with names the TextDraw as that code does, which can be another name than the one in the editor,
 * a place in an array, or one the user's script gave it. The pawn package tells the lines each TextDraw is written in and not what they keep it in, so it is read
 * off the first of them, which is always the handle and the call that creates it: `Buy[playerid] = CreatePlayerTextDraw(...)`.
 */

/**
 * @description
 * What stands between the handle of a TextDraw and what creates it, in the code that is written
 */
const CREATED = / = (?:CreatePlayerTextDraw|TextDrawCreate)\(/;

/**
 * @description
 * What the exported code calls what the preview tells a script of
 */
export interface ICalled {

  /**
   * @description
   * What it keeps each TextDraw in, such as Buy, Buy[playerid] or Shop[3], by the id of the TextDraw
   */
  readonly handles: ReadonlyMap<string, string>;

  /**
   * @description
   * What it calls the colors of the palettes it has by their names, such as TD_COLOR_GOLD, by what toDefineKey tells them by. One it does not define is not among them.
   */
  readonly defined: ReadonlyMap<string, string>;
}

/**
 * @description
 * What was read last, with what the code it is of was written from, or null before the first reading
 */
let last: TNullable<ICalled & { readonly document: TWrittenDocument; readonly prefabs: ReadonlyArray<IKnownPrefab>; readonly settings: IExportSettings }> = null;

/**
 * @description
 * Read what the exported code calls the TextDraws and the colors. The code is written once for as long as neither the TextDraws, nor the groups, nor the palettes,
 * nor the prefabs its copies are of, nor its options change.
 *
 * @param document - The document, all of which is written
 * @param settings - How the project is exported
 * @returns The names
 */
export function readCalled(document: TWrittenDocument, settings: IExportSettings): ICalled {
  const { groups, palettes, textdraws } = document;
  const prefabs = readCodePrefabs(groups);

  if (last === null || last.document.textdraws !== textdraws || last.document.groups !== groups || last.document.palettes !== palettes || last.prefabs !== prefabs || last.settings.pawn !== settings.pawn || last.settings.read !== settings.read) {
    const { code, defined, places } = writeDocument(document, settings);
    const lines = code.split(/\r?\n/);
    const handles = Array.from(places, ([id, { start }]) => {
      const line = lines[start] ?? "";

      return [id, line.slice(0, Math.max(line.search(CREATED), 0)).trim()] as const;
    });

    last = { document: { groups, palettes, textdraws }, prefabs, settings, handles: new Map(handles), defined };
  }

  return last;
}

/**
 * @description
 * Write the callback a script is told of a click with. SA-MP and open.mp have the same two:
 * one for the global TextDraws, and one for those of a player.
 *
 * @param textdraw - The TextDraw the click names
 * @param document - The document it is in
 * @param settings - How the project is exported
 * @returns The callback, with what the exported code keeps the TextDraw in
 */
export function writeClickCall(textdraw: ITextDraw, document: TWrittenDocument, settings: IExportSettings): string {
  const handle = readCalled(document, settings).handles.get(textdraw.id) ?? textdraw.name;

  return textdraw.scope === EScope.PLAYER ? `OnPlayerClickPlayerTextDraw(playerid, PlayerText:${handle})` : `OnPlayerClickTextDraw(playerid, Text:${handle})`;
}
