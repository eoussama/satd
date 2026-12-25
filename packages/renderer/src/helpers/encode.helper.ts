import type { TNullable } from "@eoussama/core";
import type { IGlyphQuad } from "@satd/fonts";
import type { IDisplayList, IRectangle, TCommand } from "@satd/layout";
import type { TColor } from "@satd/model";
import type { IFrameState, ISkip, TSkipReason, TTextureAddress } from "@satd/raster";

import type { IBatch, IEncoding, IFrame, ITexture, ITextureTable } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";
import { ECommandKind, EFlushCause } from "@satd/layout";
import { CHANNEL_MAX, DEFAULT_FRAME_STATE, ESkipReason, ETextureAddress, PICTURE_SHIFT, PICTURED_BUTTONS, toSpriteKey } from "@satd/raster";

import { ACROSS_OFFSET, DOWN_OFFSET, MODE_OFFSET, QUAD_BYTES, QUAD_FLOATS, SLANT_OFFSET, SPAN_OFFSET, TEXTURE_UNITS, TINT_OFFSET } from "../consts/index.ts";
import { ESampling, ESource } from "../enums/index.ts";
import { findNearestTexel, getSpanEnd, getSpanStart, writeAxis, writeSlant } from "./axis.helper.ts";
import { openBatch, reserveQuads } from "./frame.helper.ts";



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
   * The draw call that is being gathered
   */
  batch: IBatch;
}

/**
 * @description
 * Close the draw call that is being gathered, if it holds any quad, and start the next one
 *
 * @param frame - The buffers of the frame
 * @param pass - How far the list is into them
 */
function closeBatch(frame: IFrame, pass: IPass): void {
  if (pass.quads > pass.batch.first) {
    pass.batch.count = pass.quads - pass.batch.first;
    pass.batches++;
  }

  pass.batch = openBatch(frame, pass.batches, pass.quads);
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
  const unit = pass.batch.textures.indexOf(texture);

  if (unit !== -1) {
    return unit;
  }

  if (pass.batch.textures.length === TEXTURE_UNITS) {
    closeBatch(frame, pass);
  }

  return pass.batch.textures.push(texture) - 1;
}

/**
 * @description
 * Write a quad into the buffers: the pixels it covers, its color and how it is painted.
 * The quad is whole pixels, so the graphics card has no edge to decide: it paints each of them, and none else.
 * How its pixels read a texture is left at nothing, for whoever calls to write where the quad says so.
 * Room is made for the quad when the buffers have none left, which a list only runs into for the quads
 * it writes beyond one for each command.
 *
 * @param frame - The buffers of the frame
 * @param pass - How far the list is into them
 * @param left - The first column the quad covers
 * @param top - The first row it covers
 * @param right - The column after the last it covers
 * @param bottom - The row after the last it covers
 * @param color - The color of the quad: the color of a flat one, and what every texel of a texture is multiplied by
 * @param blending - Whether the quad is blended over what lies behind it by its alpha, or replaces it
 * @param texture - The texture the quad reads, or null for a quad of one flat color
 * @param linear - Whether the texture is read with the linear filter, or from the nearest texel alone
 * @returns Where the quad starts in the buffers, counted in floats
 */
function writeQuad(frame: IFrame, pass: IPass, left: number, top: number, right: number, bottom: number, color: TColor, blending: boolean, texture: TNullable<ITexture>, linear: boolean): number {
  // The unit is taken first: it may close the draw call, and the quad is then the first of the next one.
  const unit = isNil(texture) ? 0 : takeUnit(frame, pass, texture);

  reserveQuads(frame, pass.quads + 1);

  const { floats, bytes } = frame;
  const float = pass.quads * QUAD_FLOATS;
  const byte = pass.quads * QUAD_BYTES;

  floats[float + SPAN_OFFSET] = left;
  floats[float + SPAN_OFFSET + 1] = top;
  floats[float + SPAN_OFFSET + 2] = right;
  floats[float + SPAN_OFFSET + 3] = bottom;
  floats.fill(0, float + ACROSS_OFFSET, float + QUAD_FLOATS);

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

  return float;
}

/**
 * @description
 * Write the quad of a command that reads no texture, or of one that reads a part of a texture with the linear filter,
 * if it covers any pixel of the screen. The quad is the pixels the rectangle covers,
 * and how each of them reads the texture goes with it.
 *
 * @param frame - The buffers of the frame
 * @param pass - How far the list is into them
 * @param width - How many pixels wide the screen is
 * @param height - How many pixels tall the screen is
 * @param rectangle - The rectangle of the command, in pixels
 * @param color - The color of the command
 * @param blending - Whether the quad is blended over what lies behind it by its alpha, or replaces it
 * @param texture - The texture the quad reads, or null for a quad of one flat color
 * @param part - The part of the texture that is stretched over the rectangle, as fractions of its width and its height
 */
function writeStretched(frame: IFrame, pass: IPass, width: number, height: number, rectangle: IRectangle, color: TColor, blending: boolean, texture: TNullable<ITexture>, part: IGlyphQuad): void {
  const left = getSpanStart(rectangle.left, rectangle.right, width);
  const right = getSpanEnd(rectangle.left, rectangle.right, width);
  const top = getSpanStart(rectangle.top, rectangle.bottom, height);
  const bottom = getSpanEnd(rectangle.top, rectangle.bottom, height);

  if (right <= left || bottom <= top) {
    return;
  }

  const float = writeQuad(frame, pass, left, top, right, bottom, color, blending, texture, true);

  if (isDefined(texture)) {
    const slant = (part.bottomRight - part.bottomLeft) * texture.height;

    writeAxis(frame.floats, float + ACROSS_OFFSET, left, right - left, rectangle.left, rectangle.right, part.left, part.right, texture.width);
    writeAxis(frame.floats, float + DOWN_OFFSET, top, bottom - top, rectangle.top, rectangle.bottom, part.top, part.bottomRight, texture.height);

    if (slant !== 0) {
      writeSlant(frame.floats, float + SLANT_OFFSET, left, right - left, top, bottom - top, rectangle, slant);
    }
  }
}

/**
 * @description
 * Find where a run of pixels that read the same texel ends along one axis
 *
 * @param start - The first pixel of the run
 * @param end - The pixel after the last one the quads of the picture cover
 * @param find - Which texel a pixel reads
 * @returns The pixel right after the last one of the run
 */
function endRun(start: number, end: number, find: (pixel: number) => number): number {
  const texel = find(start);
  let pixel = start + 1;

  while (pixel < end && find(pixel) === texel) {
    pixel++;
  }

  return pixel;
}

/**
 * @description
 * Write the quads of a picture that is read from the nearest texel: one for each texel the picture shows,
 * which covers the pixels that read that texel and names it outright.
 * Which texel a pixel reads is found here, as the software paint finds it, and the shader is left no place to round:
 * a quad that told it a place and a step would read the neighboring texel wherever the edge of a texel
 * falls on the center of a pixel.
 * Only the picture of a button is ever read this way, by the text the game empties after its screen fade,
 * so the picture is the whole of its texture, shifted as every picture is, and it is blended.
 *
 * @param frame - The buffers of the frame
 * @param pass - How far the list is into them
 * @param width - How many pixels wide the screen is
 * @param height - How many pixels tall the screen is
 * @param rectangle - The rectangle of the command, in pixels
 * @param color - The color every texel is multiplied by
 * @param texture - The texture of the picture
 */
function writeNearest(frame: IFrame, pass: IPass, width: number, height: number, rectangle: IRectangle, color: TColor, texture: ITexture): void {
  const left = getSpanStart(rectangle.left, rectangle.right, width);
  const right = getSpanEnd(rectangle.left, rectangle.right, width);
  const top = getSpanStart(rectangle.top, rectangle.bottom, height);
  const bottom = getSpanEnd(rectangle.top, rectangle.bottom, height);
  const findColumn = (pixel: number): number => findNearestTexel(pixel, rectangle.left, rectangle.right, PICTURE_QUAD.left, PICTURE_QUAD.right, texture.width, pass.address);
  const findRow = (pixel: number): number => findNearestTexel(pixel, rectangle.top, rectangle.bottom, PICTURE_QUAD.top, PICTURE_QUAD.bottomRight, texture.height, pass.address);

  for (let rowStart = top, rowEnd = top; rowStart < bottom; rowStart = rowEnd) {
    rowEnd = endRun(rowStart, bottom, findRow);

    for (let columnStart = left, columnEnd = left; columnStart < right; columnStart = columnEnd) {
      columnEnd = endRun(columnStart, right, findColumn);

      const float = writeQuad(frame, pass, columnStart, rowStart, columnEnd, rowEnd, color, true, texture, false);

      // The texel is the place of every pixel of the quad, with nothing left of it and no step from it.
      frame.floats[float + ACROSS_OFFSET] = findColumn(columnStart);
      frame.floats[float + DOWN_OFFSET] = findRow(rowStart);
    }
  }
}

/**
 * @description
 * Write the quads of a command that reads a texture, if a texture is held under the name the command uses
 *
 * @param frame - The buffers of the frame
 * @param pass - How far the list is into them
 * @param width - How many pixels wide the screen is
 * @param height - How many pixels tall the screen is
 * @param command - The command
 * @param texture - The texture, if one is held
 * @param blending - Whether what is drawn is blended over what lies behind it by its alpha, or replaces it
 * @param part - The part of the texture that is stretched over the rectangle
 * @returns Null when the command is written, or why it is not
 */
function writeTextured(frame: IFrame, pass: IPass, width: number, height: number, command: TCommand, texture: ITexture | undefined, blending: boolean, part: IGlyphQuad): TNullable<TSkipReason> {
  if (isNil(texture)) {
    return ESkipReason.MISSING_TEXTURE;
  }

  writeStretched(frame, pass, width, height, command.rectangle, command.color, blending, texture, part);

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
      writeStretched(frame, pass, width, height, command.rectangle, command.color, (command.color & CHANNEL_MAX) !== CHANNEL_MAX, null, PICTURE_QUAD);

      // The routine that draws a box switches the blending by the alpha of a color off once it is done.
      pass.blending = false;

      return null;
    }

    case ECommandKind.GLYPH: {
      // The font code sets the linear filter each time it draws the glyphs it has gathered, also from a sheet
      // that is not there, and switches the blending on before it draws its buffer.
      pass.linear = true;

      return writeTextured(frame, pass, width, height, command, textures.sheets.get(command.sheet), true, command.texture);
    }

    case ECommandKind.BUTTON: {
      // "Buttons" in docs/rendering/tokens.md: drawn while the font buffer is emptied, so blended.
      // A button with no picture is a rectangle with no texture, in the color of the button.
      if (!PICTURED_BUTTONS.has(command.button)) {
        writeStretched(frame, pass, width, height, command.rectangle, command.color, true, null, PICTURE_QUAD);

        return null;
      }

      const texture = textures.buttons.get(command.button);

      // The routine that draws the picture sets no filter: it is read with the one that is set when it is reached.
      if (pass.linear || isNil(texture)) {
        return writeTextured(frame, pass, width, height, command, texture, true, PICTURE_QUAD);
      }

      writeNearest(frame, pass, width, height, command.rectangle, command.color, texture);

      return null;
    }

    case ECommandKind.SPRITE: {
      // "Blending of a sprite that follows a box" in docs/rendering/sampling.md: the routine that draws a sprite
      // sets no blending. The driver blends when the texture is flagged as having alpha, or while the state is on.
      const texture = textures.sprites.get(toSpriteKey(command.name));

      // "Sprites and previews" in docs/rendering/sampling.md: the client sets the linear filter before each sprite.
      return writeTextured(frame, pass, width, height, command, texture, pass.blending || texture?.hasAlpha === true, PICTURE_QUAD);
    }

    case ECommandKind.PREVIEW: {
      // "How the result is drawn" in docs/rendering/previews.md: like a sprite, from a texture the client creates with alpha.
      return writeTextured(frame, pass, width, height, command, textures.previews.get(command.textdrawId), true, PICTURE_QUAD);
    }
  }
}

/**
 * @description
 * Write a display list into the buffers of a frame, as the quads the graphics card draws and the draw calls
 * it draws them in. Each command becomes one quad, in the order of the list, with what paintDisplayList
 * of @satd/raster decides for it: whether it is blended or replaces what lies behind it, which filter reads
 * its texture, and how the texture is read past its edge. The one command that becomes more is the picture
 * of a button that is read from the nearest texel: it becomes a quad for each texel it shows.
 * Consecutive quads go into one draw call for as long as they read from no more than eight textures between them.
 * A quad of one flat color reads none and never starts a new draw call. Blending does not start one either:
 * a quad that replaces what lies behind it is drawn in the same call as one that is blended.
 * A command that covers no pixel of the screen writes no quad, and a command whose texture is not held is skipped
 * and reported. Both still set what the game sets when it paints them.
 * The buffers are written over, and made larger only when the list takes more quads than any before it.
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
  const pass: IPass = { blending: state.blending, address: state.address, linear: true, quads: 0, batches: 0, batch: openBatch(frame, 0, 0) };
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
