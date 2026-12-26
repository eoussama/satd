import type { TNullable } from "@eoussama/core";
import type { IRectangle, IScreen } from "@satd/layout";
import type { ISurface } from "@satd/raster";

import type { IChatLine, IHudPicture, IKill, IPlacedLine } from "../types/index.ts";

import { isNil } from "@eoussama/core";
import { EHudPart } from "../enums/index.ts";
import { findArea } from "./area.helper.ts";
import { layoutChat } from "./chat.helper.ts";
import { layoutKills } from "./kills.helper.ts";
import { writeLines } from "./letter.helper.ts";



/**
 * @description
 * Give the rectangle a line takes with its outline, tall enough for every letter
 *
 * @param line - The line
 * @param height - How high a line of the font is
 * @param outline - How thick the outline is
 * @returns The rectangle, in pixels
 */
function toLineArea(line: IPlacedLine, height: number, outline: number): IRectangle {
  const start = line.letters[0]?.x ?? line.end;

  // A letter can reach a pixel past where its pen stands and stops.
  return { left: start - outline - 1, top: line.top - outline, right: line.end + outline + 1, bottom: line.top + height + outline + 1 };
}
