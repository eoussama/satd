import type { TNullable } from "@eoussama/core";
import type { IGlyphQuad } from "@satd/fonts";
import type { IDisplayList, IRectangle, TCommand } from "@satd/layout";
import type { TColor } from "@satd/model";
import type { IFrameState, ISkip, TSkipReason, TTextureAddress } from "@satd/raster";

import type { IEncoding, IFrame, ITexture, ITextureTable } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";
import { ECommandKind, EFlushCause } from "@satd/layout";
import { CHANNEL_MAX, DEFAULT_FRAME_STATE, ESkipReason, ETextureAddress, PICTURE_SHIFT, PICTURED_BUTTONS, toSpriteKey } from "@satd/raster";

import { ACROSS_OFFSET, BATCH_FIELDS, DOWN_OFFSET, MODE_OFFSET, QUAD_BYTES, QUAD_FLOATS, SLANT_OFFSET, SPAN_OFFSET, TEXTURE_UNITS, TINT_OFFSET } from "../consts/index.ts";
import { ESampling, ESource } from "../enums/index.ts";
import { getSpanEnd, getSpanStart, writeAxis, writeSlant } from "./axis.helper.ts";
import { reserveBatches, reserveQuads } from "./frame.helper.ts";



/**
 * @description
 * The part of a picture the game stretches over the rectangle of a sprite, of a model preview or of a button:
 * all of it, shifted by 1/1024 of its size across and down.
 * See "Sprites and previews" in docs/rendering/sampling.md.
 */
const PICTURE_QUAD: IGlyphQuad = {
  left: PICTURE_SHIFT,
  right: 1 + PICTURE_SHIFT,
  top: PICTURE_SHIFT,
  bottomLeft: 1 + PICTURE_SHIFT,
  bottomRight: 1 + PICTURE_SHIFT,
};

/**
 * @description
 * The mark of a command the game empties its font buffer of text right before:
 * the font code switches the blending by the alpha of a color on then
 */
const EMPTIED = 1;

/**
 * @description
 * The mark of the first command of the text that is left when the last TextDraw is drawn, which the game empties
 * after its screen fade. It stands for the mark of a buffer that is emptied too.
 */
const FADED = 2;

/**
 * @description
 * How far the game is into a display list, and how far the list is into the buffers
 */
interface IPass {

  /**
   * @description
   * Whether the game blends by the alpha of a color, as the commands so far leave it
   */
  blending: boolean;

  /**
   * @description
   * How a texture is read past its own edge, as the frame leaves it set until the game sets it again after its screen fade
   */
  address: TTextureAddress;

  /**
   * @description
   * Whether a texture is read with the linear filter by what sets no filter of its own, or from the nearest texel alone
   */
  linear: boolean;

  /**
   * @description
   * How many quads were written
   */
  quads: number;

  /**
   * @description
   * How many draw calls were closed
   */
  batches: number;

  /**
   * @description
   * The first quad of the draw call that is being gathered
   */
  first: number;

  /**
   * @description
   * How many textures the draw call that is being gathered reads from
   */
  units: number;
}

/**
 * @description
 * Close the draw call that is being gathered, if it holds any quad, and start the next one
 *
 * @param frame - The buffers of the frame
 * @param pass - How far the list is into them
 */
function closeBatch(frame: IFrame, pass: IPass): void {
  if (pass.quads > pass.first) {
    reserveBatches(frame, pass.batches + 1);

    frame.batches[pass.batches * BATCH_FIELDS] = pass.first;
    frame.batches[pass.batches * BATCH_FIELDS + 1] = pass.quads - pass.first;
    frame.batches[pass.batches * BATCH_FIELDS + 2] = pass.units;

    pass.batches++;
  }

  pass.first = pass.quads;
  pass.units = 0;
}

/**
 * @description
 * Find the texture unit a quad reads a texture from, in the draw call that is being gathered.
 * A texture the draw call reads already keeps its unit. A new one takes the next unit,
 * and when none is left the draw call is closed and the texture is the first of the next one.
 * Commands are never moved to save a draw call: the order of the list is the order the game paints in.
 *
 * @param frame - The buffers of the frame
 * @param pass - How far the list is into them
 * @param texture - The texture
 * @returns The number of the unit
 */
function takeUnit(frame: IFrame, pass: IPass, texture: ITexture): number {
  for (let unit = 0; unit < pass.units; unit++) {
    if (frame.textures[pass.batches * TEXTURE_UNITS + unit] === texture) {
      return unit;
    }
  }

  if (pass.units === TEXTURE_UNITS) {
    closeBatch(frame, pass);
  }

  frame.textures[pass.batches * TEXTURE_UNITS + pass.units] = texture;

  return pass.units++;
}

/**
 * @description
 * Write the quad of a command into the buffers, if it covers any pixel of the screen.
 * The quad is the pixels the rectangle covers, whole, so the graphics card has no edge to decide:
 * it paints each of them, and none else. How each of them reads the texture goes with it.
 *
 * @param frame - The buffers of the frame
 * @param pass - How far the list is into them
 * @param width - How many pixels wide the screen is
 * @param height - How many pixels tall the screen is
 * @param rectangle - The rectangle of the command, in pixels
 * @param color - The color of the command: the color of a flat quad, and what every texel of a texture is multiplied by
 * @param blending - Whether the quad is blended over what lies behind it by its alpha, or replaces it
 * @param texture - The texture the quad reads, or null for a quad of one flat color
 * @param part - The part of the texture that is stretched over the rectangle, as fractions of its width and its height
 * @param linear - Whether the texture is read with the linear filter, or from the nearest texel alone
 */
function writeQuad(frame: IFrame, pass: IPass, width: number, height: number, rectangle: IRectangle, color: TColor, blending: boolean, texture: TNullable<ITexture>, part: IGlyphQuad, linear: boolean): void {
  const left = getSpanStart(rectangle.left, rectangle.right, width);
  const right = getSpanEnd(rectangle.left, rectangle.right, width);
  const top = getSpanStart(rectangle.top, rectangle.bottom, height);
  const bottom = getSpanEnd(rectangle.top, rectangle.bottom, height);

  if (right <= left || bottom <= top) {
    return;
  }

  // The unit is taken first: it may close the draw call, and the quad is then the first of the next one.
  const unit = isNil(texture) ? 0 : takeUnit(frame, pass, texture);
  const { floats, bytes } = frame;
  const float = pass.quads * QUAD_FLOATS;
  const byte = pass.quads * QUAD_BYTES;

  floats[float + SPAN_OFFSET] = left;
  floats[float + SPAN_OFFSET + 1] = top;
  floats[float + SPAN_OFFSET + 2] = right;
  floats[float + SPAN_OFFSET + 3] = bottom;
  floats.fill(0, float + ACROSS_OFFSET, float + QUAD_FLOATS);

  if (isDefined(texture)) {
    const slant = (part.bottomRight - part.bottomLeft) * texture.height;

    writeAxis(floats, float + ACROSS_OFFSET, left, right - left, rectangle.left, rectangle.right, part.left, part.right, texture.width, linear);
    writeAxis(floats, float + DOWN_OFFSET, top, bottom - top, rectangle.top, rectangle.bottom, part.top, part.bottomRight, texture.height, linear);

    if (slant !== 0) {
      writeSlant(floats, float + SLANT_OFFSET, left, right - left, top, bottom - top, rectangle, slant);
    }
  }

  // A color is 0xRRGGBBAA, and the buffer takes its four channels a byte each, red first.
  bytes[byte + TINT_OFFSET] = color >>> 24;
  bytes[byte + TINT_OFFSET + 1] = color >>> 16;
  bytes[byte + TINT_OFFSET + 2] = color >>> 8;
  bytes[byte + TINT_OFFSET + 3] = color;

  bytes[byte + MODE_OFFSET] = unit;
  bytes[byte + MODE_OFFSET + 1] = isNil(texture) ? ESource.FLAT : texture.isAlphaMap ? ESource.ALPHA_MAP : ESource.PICTURE;
  bytes[byte + MODE_OFFSET + 2] = (linear ? 0 : ESampling.NEAREST) | (pass.address === ETextureAddress.WRAP ? ESampling.WRAP : 0);
  bytes[byte + MODE_OFFSET + 3] = blending ? 0 : 1;

  pass.quads++;
}

/**
 * @description
 * Write the quad of a command that reads a texture, if a texture is held under the name the command uses
 *
 * @param frame - The buffers of the frame
 * @param pass - How far the list is into them
 * @param width - How many pixels wide the screen is
 * @param height - How many pixels tall the screen is
 * @param command - The command
 * @param texture - The texture, if one is held
 * @param blending - Whether the quad is blended over what lies behind it by its alpha, or replaces it
 * @param part - The part of the texture that is stretched over the rectangle
 * @param linear - Whether the texture is read with the linear filter, or from the nearest texel alone
 * @returns Null when the command is written, or why it is not
 */
function writeTextured(frame: IFrame, pass: IPass, width: number, height: number, command: TCommand, texture: ITexture | undefined, blending: boolean, part: IGlyphQuad, linear: boolean): TNullable<TSkipReason> {
  if (isNil(texture)) {
    return ESkipReason.MISSING_TEXTURE;
  }

  writeQuad(frame, pass, width, height, command.rectangle, command.color, blending, texture, part, linear);

  return null;
}

/**
 * @description
 * Write one command of a display list into the buffers, and follow what painting it sets on the graphics card.
 * It decides what paintDisplayList of @satd/raster decides for the command, in the same order.
 *
 * @param frame - The buffers of the frame
 * @param pass - How far the list is into them
 * @param width - How many pixels wide the screen is
 * @param height - How many pixels tall the screen is
 * @param command - The command
 * @param textures - The textures the graphics card holds
 * @returns Null when the command is written, or why it is not
 */
function encodeCommand(frame: IFrame, pass: IPass, width: number, height: number, command: TCommand, textures: ITextureTable): TNullable<TSkipReason> {
  switch (command.kind) {
    case ECommandKind.RECTANGLE: {
      // "Boxes" in docs/rendering/sampling.md: solid at an alpha of 255, blended by any other.
      writeQuad(frame, pass, width, height, command.rectangle, command.color, (command.color & CHANNEL_MAX) !== CHANNEL_MAX, null, PICTURE_QUAD, true);

      // The routine that draws a box switches the blending by the alpha of a color off once it is done.
      pass.blending = false;

      return null;
    }

    case ECommandKind.GLYPH: {
      // The font code sets the linear filter each time it draws the glyphs it has gathered, also from a sheet
      // that is not there, and switches the blending on before it draws its buffer.
      pass.linear = true;

      return writeTextured(frame, pass, width, height, command, textures.sheets.get(command.sheet), true, command.texture, true);
    }

    case ECommandKind.BUTTON: {
      // "Buttons" in docs/rendering/tokens.md: drawn while the font buffer is emptied, so blended.
      // A button with no picture is a rectangle with no texture, in the color of the button.
      if (!PICTURED_BUTTONS.has(command.button)) {
        writeQuad(frame, pass, width, height, command.rectangle, command.color, true, null, PICTURE_QUAD, true);

        return null;
      }

      // The routine that draws the picture sets no filter: it is read with the one that is set when it is reached.
      return writeTextured(frame, pass, width, height, command, textures.buttons.get(command.button), true, PICTURE_QUAD, pass.linear);
    }

    case ECommandKind.SPRITE: {
      // "Blending of a sprite that follows a box" in docs/rendering/sampling.md: the routine that draws a sprite
      // sets no blending. The driver blends when the texture is flagged as having alpha, or while the state is on.
      const texture = textures.sprites.get(toSpriteKey(command.name));

      // "Sprites and previews" in docs/rendering/sampling.md: the client sets the linear filter before each sprite.
      return writeTextured(frame, pass, width, height, command, texture, pass.blending || texture?.hasAlpha === true, PICTURE_QUAD, true);
    }

    case ECommandKind.PREVIEW: {
      // "How the result is drawn" in docs/rendering/previews.md: like a sprite, from a texture the client creates with alpha.
      return writeTextured(frame, pass, width, height, command, textures.previews.get(command.textdrawId), true, PICTURE_QUAD, true);
    }
  }
}

/**
 * @description
 * Write a display list into the buffers of a frame, as the quads the graphics card draws and the draw calls
 * it draws them in. Each command becomes one quad, in the order of the list, with what paintDisplayList
 * of @satd/raster decides for it: whether it is blended or replaces what lies behind it, which filter reads
 * its texture, and how the texture is read past its edge.
 * Consecutive quads go into one draw call for as long as they read from no more than eight textures between them.
 * A quad of one flat color reads none and never starts a new draw call. Blending does not start one either:
 * a quad that replaces what lies behind it is drawn in the same call as one that is blended.
 * A command that covers no pixel of the screen writes no quad, and a command whose texture is not held is skipped
 * and reported. Both still set what the game sets when it paints them.
 * The buffers are written over, and made larger only when the list is longer than any before it.
 *
 * @param frame - The buffers to write into
 * @param list - The display list of the screen, laid out at the size of the screen
 * @param textures - The textures the graphics card holds
 * @param width - How many pixels wide the screen is
 * @param height - How many pixels tall the screen is
 * @param state - What the game's own drawing leaves set when the TextDraws start. A frame that shows the HUD if not given.
 * @returns How many quads and draw calls were written, and what was skipped
 */
export function encodeDisplayList(frame: IFrame, list: IDisplayList, textures: ITextureTable, width: number, height: number, state: IFrameState = DEFAULT_FRAME_STATE): IEncoding {
  const { commands, flushes } = list;
  const pass: IPass = { blending: state.blending, address: state.address, linear: true, quads: 0, batches: 0, first: 0, units: 0 };
  const skipped: Array<ISkip> = [];

  reserveQuads(frame, commands.length);
  frame.marks.fill(0, 0, commands.length);

  // A place past the end of the list marks nothing: nothing is painted after the buffer is emptied there.
  // The text that is left at the end is marked last, so that no other time the buffer is emptied hides it.
  for (const flush of flushes) {
    frame.marks[flush.start] = EMPTIED;
  }

  for (const flush of flushes) {
    if (flush.cause === EFlushCause.END) {
      frame.marks[flush.start] = FADED;
    }
  }

  commands.forEach((command, index) => {
    const mark = frame.marks[index];

    // The font code switches the blending by the alpha of a color on each time it empties a buffer that holds text.
    if (mark === EMPTIED || mark === FADED) {
      pass.blending = true;
    }

    // The text that is left at the end is emptied after the screen fade, once CHud::DrawAfterFade has run:
    // it holds the read of a texture at its edge, and sets the nearest filter until the font code draws glyphs.
    if (mark === FADED) {
      pass.address = ETextureAddress.CLAMP;
      pass.linear = false;
    }

    const reason = encodeCommand(frame, pass, width, height, command, textures);

    if (isDefined(reason)) {
      skipped.push({ index, reason });
    }
  });

  closeBatch(frame, pass);

  return { quads: pass.quads, batches: pass.batches, skipped };
}
