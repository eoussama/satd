import type { TNullable } from "@eoussama/core";
import type { IDisplayList, TRun } from "@satd/layout";
import type { IFrameState } from "@satd/raster";

import type { ICardState, ITexture, ITextureTable } from "../types/index.ts";

import { countCommands, ECommandKind, EFlushCause, getRuns, GLYPH_RUN } from "@satd/layout";
import { CHANNEL_MAX, ETextureAddress, PICTURED_BUTTONS, toSpriteKey } from "@satd/raster";

import { ERunMode } from "../enums/index.ts";



/**
 * @description
 * Go through the runs of a display list in the order the game paints them, and follow what the game sets
 * on the graphics card on the way. It sets what paintDisplayList of @satd/raster sets, at the same commands.
 *
 * @param list - The display list
 * @param frameState - What the game's own drawing leaves set when the TextDraws start
 * @param onRun - Told each run, its number, the place in the list of its first command, and what is set when the game comes to it.
 * What is set is written over from one run to the next.
 */
export function followRuns(list: IDisplayList, frameState: IFrameState, onRun: (run: TRun, index: number, place: number, state: Readonly<ICardState>) => void): void {
  const { flushes } = list;
  const state: ICardState = { blending: frameState.blending, address: frameState.address, linear: true };
  let flush = 0;
  let place = 0;

  for (const [index, run] of getRuns(list).entries()) {
    for (let next = flushes[flush]; next !== undefined && next.start <= place; next = flushes[++flush]) {
      // The font code switches the blending by the alpha of a color on each time it empties a buffer that holds text.
      state.blending = true;

      // The text that is left at the end is emptied after the screen fade, once CHud::DrawAfterFade has run:
      // it holds the read of a texture at its edge, and sets the nearest filter until the font code draws glyphs.
      if (next.cause === EFlushCause.END) {
        state.address = ETextureAddress.CLAMP;
        state.linear = false;
      }
    }

    if (run.kind === ECommandKind.GLYPH || run.kind === GLYPH_RUN) {
      // The font code sets the linear filter each time it draws the glyphs it has gathered, also from a sheet that is not there.
      state.linear = true;
    }

    onRun(run, index, place, state);

    if (run.kind === ECommandKind.RECTANGLE) {
      // The routine that draws a box switches the blending by the alpha of a color off once it is done.
      state.blending = false;
    }

    place += countCommands(run);
  }
}

/**
 * @description
 * Find the texture a run reads
 *
 * @param run - The run
 * @param textures - The textures the graphics card holds
 * @returns The texture, null for a run of one flat color, or undefined when no texture is held under the name the run uses
 */
export function findTexture(run: TRun, textures: ITextureTable): TNullable<ITexture> | undefined {
  switch (run.kind) {
    case GLYPH_RUN:

    case ECommandKind.GLYPH:
      return textures.sheets.get(run.sheet);

    case ECommandKind.RECTANGLE:
      return null;

    case ECommandKind.BUTTON:
      // A button with no picture is a rectangle with no texture, in the color of the button.
      return PICTURED_BUTTONS.has(run.button) ? textures.buttons.get(run.button) : null;

    case ECommandKind.SPRITE:
      return textures.sprites.get(toSpriteKey(run.name));

    case ECommandKind.PREVIEW:
      return textures.previews.get(run.textdrawId);
  }
}

/**
 * @description
 * Tell how the quads of a run read their texture and are blended, by what is set when the game comes to it.
 * It decides what paintDisplayList of @satd/raster decides. What is set and does not matter to the run is not told:
 * two runs that are told the same are painted the same.
 *
 * @param run - The run
 * @param state - What the game has set when it comes to the run
 * @param texture - The texture the run reads, as findTexture tells it
 * @returns The bits of ERunMode, added up
 */
export function getRunMode(run: TRun, state: Readonly<ICardState>, texture: TNullable<ITexture> | undefined): number {
  const wrap = state.address === ETextureAddress.WRAP ? ERunMode.WRAP : 0;

  switch (run.kind) {
    case ECommandKind.RECTANGLE:
      // "Boxes" in docs/rendering/sampling.md: solid at an alpha of 255, blended by any other.
      return (run.color & CHANNEL_MAX) === CHANNEL_MAX ? 0 : ERunMode.BLENDED;

    case ECommandKind.BUTTON:
      // "Buttons" in docs/rendering/tokens.md: drawn while the font buffer is emptied, so blended.
      // The routine that draws the picture sets no filter: it is read with the one that is set when it is reached.
      return texture === null ? ERunMode.BLENDED : ERunMode.BLENDED | wrap | (state.linear ? 0 : ERunMode.NEAREST);

    case ECommandKind.SPRITE:
      // "Blending of a sprite that follows a box" in docs/rendering/sampling.md: the routine that draws a sprite
      // sets no blending. The driver blends when the texture is flagged as having alpha, or while the state is on.
      // "Sprites and previews" in the same file: the client sets the linear filter before each sprite.
      return (state.blending || texture?.hasAlpha === true ? ERunMode.BLENDED : 0) | wrap;

    default:
      // The font code switches the blending on before it draws its buffer. A model preview is drawn like a sprite,
      // from a texture the client creates with alpha: "How the result is drawn" in docs/rendering/previews.md.
      return ERunMode.BLENDED | wrap;
  }
}
