import type { TNullable } from "@eoussama/core";
import type { IDisplayList, IRectangle, TCommand } from "@satd/layout";

import type { ICardState, IFrameState } from "../types/index.ts";

import { countCommands, ECommandKind, EFlushCause, getRuns, GLYPH_RUN, readPlace } from "@satd/layout";

import { ETextureAddress } from "../enums/index.ts";



/**
 * @description
 * Check if a rectangle reaches into a part of the screen, whichever way it is turned.
 * One with an edge that is not a number reaches nowhere, since nothing of it is painted.
 *
 * @param rectangle - The rectangle
 * @param area - The part, the right way around
 * @returns True if they meet, at an edge alone too, false otherwise
 */
function reachesInto(rectangle: IRectangle, area: IRectangle): boolean {
  const { left, top, right, bottom } = rectangle;

  return (top <= area.bottom || bottom <= area.bottom) && (bottom >= area.top || top >= area.top) && (left <= area.right || right <= area.right) && (right >= area.left || left >= area.left);
}

/**
 * @description
 * Go through the commands of a display list in the order the game paints them, each with how the graphics card is set as the game reaches it.
 *
 * - A box switches the blending by the alpha of a color off once it is painted. The font code switches it back on
 *   each time it empties a buffer that holds text, also when that text draws nothing.
 * - The text that is left at the end is emptied after the game's screen fade, once CHud::DrawAfterFade has run: that holds the read
 *   of a texture at its edge, and sets the filter that reads the nearest texel.
 * - The font code sets the linear filter each time it draws the glyphs it has gathered, and nothing in the font pass sets another one after it.
 *
 * With a part of the screen given, only what reaches into it is told of. All of the list is gone through even then, for how it leaves the card set.
 * A command is made of a glyph as it is told of and not before: a screen has tens of thousands, and few of them in one place.
 *
 * @param list - The display list
 * @param start - What the game's own drawing leaves set when the TextDraws start
 * @param area - The part of the screen, in pixels, or null for all there is, off the screen as well
 * @param visit - Called with each command, its place in the list, and how the card is set as the game reaches it
 */
export function walkCommands(list: IDisplayList, start: IFrameState, area: TNullable<IRectangle>, visit: (command: TCommand, index: number, card: ICardState) => void): void {
  const { flushes } = list;
  let { address, blending } = start;
  let linear = true;
  let flush = 0;
  let index = 0;

  for (const run of getRuns(list)) {
    const count = countCommands(run);

    // Text that is emptied in the middle of a run of glyphs changes nothing for the glyphs, which are always blended.
    for (let next = flushes[flush]; next !== undefined && next.start < index + count; next = flushes[++flush]) {
      blending = true;

      if (next.cause === EFlushCause.END) {
        address = ETextureAddress.CLAMP;
        linear = false;
      }
    }

    if (run.kind === GLYPH_RUN) {
      const { textdrawId, sheet, first, places, textures, colors } = run;

      for (let glyph = first; glyph < first + count; glyph++) {
        const rectangle = readPlace(places, glyph);
        const texture = textures[glyph];

        if (texture !== undefined && (area === null || reachesInto(rectangle, area))) {
          visit({ kind: ECommandKind.GLYPH, textdrawId, rectangle, sheet, texture, color: colors[glyph] ?? 0 }, index + glyph - first, { address, blending, linear });
        }
      }
    }
    else if (area === null || reachesInto(run.rectangle, area)) {
      visit(run, index, { address, blending, linear });
    }

    blending &&= run.kind !== ECommandKind.RECTANGLE;
    linear ||= run.kind === GLYPH_RUN || run.kind === ECommandKind.GLYPH;
    index += count;
  }
}
