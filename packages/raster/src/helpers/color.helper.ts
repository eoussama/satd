import type { TNullable } from "@eoussama/core";
import type { IDisplayList, TCommand } from "@satd/layout";
import type { IVector2 } from "@satd/model";

import type { ICardState, IFoundColor, IFrameState, ITextures } from "../types/index.ts";

import { countCommands, ECommandKind, getRuns, GLYPH_RUN } from "@satd/layout";
import { toChannels } from "@satd/model";

import { DEFAULT_FRAME_STATE, LEAST_COVER } from "../consts/index.ts";
import { readCommand } from "./paint.helper.ts";
import { walkCommands } from "./walk.helper.ts";



/**
 * @description
 * Count the glyphs a display list has of a TextDraw before one of its commands
 *
 * @param list - The display list
 * @param textdrawId - The id of the TextDraw
 * @param end - The place of the command in the list
 * @returns How many there are
 */
function countGlyphs(list: IDisplayList, textdrawId: string, end: number): number {
  let count = 0;
  let index = 0;

  for (const run of getRuns(list)) {
    if (index >= end) {
      break;
    }

    if (run.textdrawId === textdrawId && (run.kind === GLYPH_RUN || run.kind === ECommandKind.GLYPH)) {
      count += Math.min(countCommands(run), end - index);
    }

    index += countCommands(run);
  }

  return count;
}

/**
 * @description
 * Find the color of what is on top at a pixel of a screen: the one the TextDraw was given there, and not the shade that is left of it on the screen.
 * A letter is never as opaque as its sheet could have it in half of the game's fonts, and what is half see-through shows mixed with what lies behind.
 *
 * It goes by what the game paints there, from the last to the first. A letter and a picture count where they cover at least an eighth of the pixel,
 * and a box counts all over, however faint. What was given an alpha of 0 is not there, but for a picture the game paints solid all the same.
 * What has no texture handed in is not there either.
 *
 * @param list - The display list of the screen
 * @param textures - The textures its commands name
 * @param pixel - The pixel, by its column and its row
 * @param state - What the game's own drawing leaves set when the TextDraws start. A frame that shows the HUD if not given.
 * @returns The color, with what it is of, or null where nothing is
 */
export function findColorAt(list: IDisplayList, textures: ITextures, pixel: IVector2, state: IFrameState = DEFAULT_FRAME_STATE): TNullable<IFoundColor> {
  const reached: Array<readonly [command: TCommand, index: number, card: ICardState]> = [];

  walkCommands(list, state, { left: pixel.x, top: pixel.y, right: pixel.x + 1, bottom: pixel.y + 1 }, (...step) => reached.push(step));

  for (const [command, index, card] of reached.reverse()) {
    const read = readCommand(command, textures, card, pixel);

    if (read !== null && read.cover >= LEAST_COVER && (read.isSolid || toChannels(command.color).alpha > 0)) {
      const { kind, textdrawId } = command;

      return { textdrawId, kind, glyph: kind === ECommandKind.GLYPH ? countGlyphs(list, textdrawId, index) : null, color: read.color };
    }
  }

  return null;
}
