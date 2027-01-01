import type { TWrittenDocument } from "../export/live.helper.ts";
import type { THover } from "../palette/hover.helper.ts";
import type { IExportSettings } from "../types/export.type.ts";

import { formatHexColor } from "@satd/model";
import { writeDefined } from "@satd/pawn";
import { EPaletteColors } from "../enums/palette-colors.enum.ts";
import { toDefineKey } from "../export/package.helper.ts";
import { readCalled } from "./call.helper.ts";



/**
 * @description
 * Write the line of a script that has a player select TextDraws, with the color what they point at takes. It is the same for SA-MP and for open.mp.
 * A color of a palette goes by the name the exported code has for it, where that is written with names and defines the color. Everywhere else it is a number,
 * so that the line compiles beside the code.
 *
 * @param hover - The color, alpha included, and what it follows
 * @param document - The document that is exported
 * @param settings - How it is
 * @returns The line
 */
export function writeSelectCall(hover: THover, document: TWrittenDocument, settings: IExportSettings): string {
  const { hoverColor, hoverNamed } = hover;
  const key = hoverNamed === null ? null : toDefineKey(hoverNamed.palette, hoverNamed.color);
  const name = key === null || settings.pawn.paletteColors !== EPaletteColors.NAMES ? undefined : readCalled(document, settings).defined.get(key);

  return `SelectTextDraw(playerid, ${key === null || name === undefined ? formatHexColor(hoverColor) : writeDefined(name, { define: key, alpha: hoverNamed?.alpha })});`;
}
