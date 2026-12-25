import type { TNullable } from "@eoussama/core";
import type { IGlyphQuad } from "@satd/fonts";
import type { IDisplayList, IGlyphRun, IRectangle, TRun } from "@satd/layout";
import type { TColor } from "@satd/model";
import type { IFrameState, ISkip } from "@satd/raster";

import type { IEncoding, IFrame, IFrameWriter, ITexture, ITextureTable } from "../types/index.ts";

import { isDefined } from "@eoussama/core";
import { countCommands, GLYPH_RUN } from "@satd/layout";
import { DEFAULT_FRAME_STATE, ESkipReason, ETextureAddress, PICTURE_SHIFT, PIXEL_CENTER, TEXEL_CENTER } from "@satd/raster";

import { ACROSS_OFFSET, DOWN_OFFSET, MODE_OFFSET, QUAD_BYTES, QUAD_FLOATS, SLANT_OFFSET, SPAN_OFFSET, TINT_OFFSET } from "../consts/index.ts";
import { ERunMode, ESampling, ESource } from "../enums/index.ts";
import { BELOW_ONE, findNearestTexel, getSpanEnd, getSpanStart, toCoarse, toPixel, writeAxis, writeSlant } from "./axis.helper.ts";
import { findTexture, followRuns, getRunMode } from "./card-state.helper.ts";
import { closeBatch, openWriter, reserveQuads, takeUnit } from "./frame.helper.ts";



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
 * Write zeros over some of the numbers of a quad
 *
 * @param floats - The buffer to write to
 * @param from - The first of the numbers
 * @param to - The one after the last
 */
function clearFloats(floats: Float32Array, from: number, to: number): void {
  for (let index = from; index < to; index++) {
    floats[index] = 0;
  }
}

/**
 * @description
 * Write one quad into the buffers of a frame, if it covers any pixel of the screen.
 * The quad is the pixels the rectangle covers, whole, so the graphics card has no edge to decide:
 * it paints each of them, and none else. How each of them reads the texture with the linear filter goes with it.
 * A quad that reads from the nearest texel is left with no place to read at, for whoever writes it to name its texel.
 * There has to be room for it in the buffers.
 *
 * @param writer - The buffers, and how far they are written
 * @param width - How many pixels wide the screen is
 * @param height - How many pixels tall the screen is
 * @param fromX - Where the edge of the rectangle is that the texture starts at, in pixels
 * @param fromY - Where its top edge is, or its bottom one when it is turned around
 * @param toX - Where the edge across from the first is
 * @param toY - Where the edge across from the second is
 * @param color - The color of a flat quad, or what every texel of a texture is multiplied by
 * @param texture - The texture the quad reads, or null for a quad of one flat color
 * @param part - The part of the texture that is stretched over the rectangle, as fractions of its width and its height
 * @param mode - How the texture is read and the quad is blended, in the bits of ERunMode
 */
function writeQuad(writer: IFrameWriter, width: number, height: number, fromX: number, fromY: number, toX: number, toY: number, color: TColor, texture: TNullable<ITexture>, part: IGlyphQuad, mode: number): void {
  const left = getSpanStart(fromX, toX, width);
  const right = getSpanEnd(fromX, toX, width);
  const top = getSpanStart(fromY, toY, height);
  const bottom = getSpanEnd(fromY, toY, height);

  if (right <= left || bottom <= top) {
    return;
  }

  // The unit is taken first: it may close the draw call, and the quad is then the first of the next one.
  const unit = texture === null ? 0 : takeUnit(writer, texture);
  const { floats, bytes } = writer.frame;
  const float = writer.quads * QUAD_FLOATS;
  const byte = writer.quads * QUAD_BYTES;

  floats[float + SPAN_OFFSET] = left;
  floats[float + SPAN_OFFSET + 1] = top;
  floats[float + SPAN_OFFSET + 2] = right;
  floats[float + SPAN_OFFSET + 3] = bottom;

  if (texture !== null && (mode & ERunMode.NEAREST) === 0) {
    const slant = (part.bottomRight - part.bottomLeft) * texture.height;

    writeAxis(floats, float + ACROSS_OFFSET, left, right - left, fromX, toX, part.left, part.right, texture.width);
    writeAxis(floats, float + DOWN_OFFSET, top, bottom - top, fromY, toY, part.top, part.bottomRight, texture.height);

    if (slant === 0) {
      clearFloats(floats, float + SLANT_OFFSET, float + QUAD_FLOATS);
    }
    else {
      writeSlant(floats, float + SLANT_OFFSET, left, right - left, top, bottom - top, { left: fromX, top: fromY, right: toX, bottom: toY }, slant);
    }
  }
  else {
    clearFloats(floats, float + ACROSS_OFFSET, float + QUAD_FLOATS);
  }

  // A color is 0xRRGGBBAA, and the buffer takes its four channels a byte each, red first.
  bytes[byte + TINT_OFFSET] = color >>> 24;
  bytes[byte + TINT_OFFSET + 1] = color >>> 16;
  bytes[byte + TINT_OFFSET + 2] = color >>> 8;
  bytes[byte + TINT_OFFSET + 3] = color;

  bytes[byte + MODE_OFFSET] = unit;
  bytes[byte + MODE_OFFSET + 1] = texture === null ? ESource.FLAT : texture.isAlphaMap ? ESource.ALPHA_MAP : ESource.PICTURE;
  bytes[byte + MODE_OFFSET + 2] = ((mode & ERunMode.NEAREST) === 0 ? 0 : ESampling.NEAREST) | ((mode & ERunMode.WRAP) === 0 ? 0 : ESampling.WRAP);
  bytes[byte + MODE_OFFSET + 3] = (mode & ERunMode.BLENDED) === 0 ? 1 : 0;

  writer.quads++;
  writer.left = Math.min(writer.left, left);
  writer.top = Math.min(writer.top, top);
  writer.right = Math.max(writer.right, right);
  writer.bottom = Math.max(writer.bottom, bottom);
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
 * @param writer - The buffers, and how far they are written
 * @param width - How many pixels wide the screen is
 * @param height - How many pixels tall the screen is
 * @param rectangle - The rectangle of the picture, in pixels
 * @param color - The color every texel is multiplied by
 * @param texture - The texture of the picture
 * @param mode - How it is read and blended, in the bits of ERunMode
 */
function writeNearest(writer: IFrameWriter, width: number, height: number, rectangle: IRectangle, color: TColor, texture: ITexture, mode: number): void {
  const address = (mode & ERunMode.WRAP) === 0 ? ETextureAddress.CLAMP : ETextureAddress.WRAP;
  const left = getSpanStart(rectangle.left, rectangle.right, width);
  const right = getSpanEnd(rectangle.left, rectangle.right, width);
  const top = getSpanStart(rectangle.top, rectangle.bottom, height);
  const bottom = getSpanEnd(rectangle.top, rectangle.bottom, height);
  const findColumn = (pixel: number): number => findNearestTexel(pixel, rectangle.left, rectangle.right, PICTURE_QUAD.left, PICTURE_QUAD.right, texture.width, address);
  const findRow = (pixel: number): number => findNearestTexel(pixel, rectangle.top, rectangle.bottom, PICTURE_QUAD.top, PICTURE_QUAD.bottomRight, texture.height, address);

  for (let rowStart = top, rowEnd = top; rowStart < bottom; rowStart = rowEnd) {
    rowEnd = endRun(rowStart, bottom, findRow);

    for (let columnStart = left, columnEnd = left; columnStart < right; columnStart = columnEnd) {
      columnEnd = endRun(columnStart, right, findColumn);

      const float = writer.quads * QUAD_FLOATS;

      reserveQuads(writer.frame, writer.quads + 1);
      writeQuad(writer, width, height, columnStart, rowStart, columnEnd, rowEnd, color, texture, PICTURE_QUAD, mode);

      // The texel is the place of every pixel of the quad, with nothing left of it and no step from it.
      writer.frame.floats[float + ACROSS_OFFSET] = findColumn(columnStart);
      writer.frame.floats[float + DOWN_OFFSET] = findRow(rowStart);
    }
  }
}

/**
 * @description
 * Write a quad for each glyph of a run that covers any pixel of the screen: the very bytes writeQuad writes for it.
 * Nearly every quad of a screen is a glyph, and a drag of thousands of texts has a few hundred thousand of them written
 * with every move of the pointer. So what writeQuad has getSpanStart, getSpanEnd and writeAxis work out is worked out
 * in place here, in the same steps, which takes less than half the time.
 *
 * @param writer - The buffers, and how far they are written
 * @param width - How many pixels wide the screen is
 * @param height - How many pixels tall the screen is
 * @param run - The run
 * @param texture - The sheet the glyphs are cut from
 * @param mode - How it is read and the quads are blended, in the bits of ERunMode
 */
function writeGlyphs(writer: IFrameWriter, width: number, height: number, run: IGlyphRun, texture: ITexture, mode: number): void {
  const { first, count, places, textures, colors } = run;
  const { floats, bytes } = writer.frame;
  const { width: columns, height: rows } = texture;
  const source = texture.isAlphaMap ? ESource.ALPHA_MAP : ESource.PICTURE;
  const sampling = (mode & ERunMode.WRAP) === 0 ? 0 : ESampling.WRAP;
  const isSolid = (mode & ERunMode.BLENDED) === 0 ? 1 : 0;
  let { quads, left: spanLeft, top: spanTop, right: spanRight, bottom: spanBottom } = writer;
  let unit = -1;

  for (let glyph = first; glyph < first + count; glyph++) {
    const start = glyph * 4;
    const fromX = places[start] ?? 0;
    const fromY = places[start + 1] ?? 0;
    const toX = places[start + 2] ?? 0;
    const toY = places[start + 3] ?? 0;
    const across = toX - fromX;
    const down = toY - fromY;
    const part = textures[glyph];

    // An edge that is not a finite number covers nothing, and leaves no finite distance to the edge across from it.
    if (part === undefined || !Number.isFinite(across) || !Number.isFinite(down)) {
      continue;
    }

    const left = toPixel(across < 0 ? toX : fromX, width);
    const right = toPixel(across < 0 ? fromX : toX, width);
    const top = toPixel(down < 0 ? toY : fromY, height);
    const bottom = toPixel(down < 0 ? fromY : toY, height);

    if (right <= left || bottom <= top) {
      continue;
    }

    if (unit === -1) {
      // The run reads one texture. Its first quad may close the draw call, and it is told how many quads there are then.
      writer.quads = quads;
      unit = takeUnit(writer, texture);
    }

    const float = quads * QUAD_FLOATS;
    const byte = quads * QUAD_BYTES;
    const partAcross = part.right - part.left;
    const partDown = part.bottomRight - part.top;
    const column = (part.left + (left + PIXEL_CENTER - fromX) / across * partAcross) * columns - TEXEL_CENTER;
    const row = (part.top + (top + PIXEL_CENTER - fromY) / down * partDown) * rows - TEXEL_CENTER;
    const stepAcross = right - left > 1 ? partAcross * columns / across : 0;
    const stepDown = bottom - top > 1 ? partDown * rows / down : 0;
    const coarseAcross = toCoarse(stepAcross);
    const coarseDown = toCoarse(stepDown);
    const wholeColumn = Math.floor(column);
    const wholeRow = Math.floor(row);

    floats[float + SPAN_OFFSET] = left;
    floats[float + SPAN_OFFSET + 1] = top;
    floats[float + SPAN_OFFSET + 2] = right;
    floats[float + SPAN_OFFSET + 3] = bottom;
    floats[float + ACROSS_OFFSET] = wholeColumn;
    floats[float + ACROSS_OFFSET + 1] = Math.min(column - wholeColumn, BELOW_ONE);
    floats[float + ACROSS_OFFSET + 2] = coarseAcross;
    floats[float + ACROSS_OFFSET + 3] = stepAcross - coarseAcross;
    floats[float + DOWN_OFFSET] = wholeRow;
    floats[float + DOWN_OFFSET + 1] = Math.min(row - wholeRow, BELOW_ONE);
    floats[float + DOWN_OFFSET + 2] = coarseDown;
    floats[float + DOWN_OFFSET + 3] = stepDown - coarseDown;

    if (part.bottomRight === part.bottomLeft) {
      floats[float + SLANT_OFFSET] = 0;
      floats[float + SLANT_OFFSET + 1] = 0;
      floats[float + SLANT_OFFSET + 2] = 0;
      floats[float + SLANT_OFFSET + 3] = 0;
    }
    else {
      writeSlant(floats, float + SLANT_OFFSET, left, right - left, top, bottom - top, { left: fromX, top: fromY, right: toX, bottom: toY }, (part.bottomRight - part.bottomLeft) * rows);
    }

    const color = colors[glyph] ?? 0;

    bytes[byte + TINT_OFFSET] = color >>> 24;
    bytes[byte + TINT_OFFSET + 1] = color >>> 16;
    bytes[byte + TINT_OFFSET + 2] = color >>> 8;
    bytes[byte + TINT_OFFSET + 3] = color;
    bytes[byte + MODE_OFFSET] = unit;
    bytes[byte + MODE_OFFSET + 1] = source;
    bytes[byte + MODE_OFFSET + 2] = sampling;
    bytes[byte + MODE_OFFSET + 3] = isSolid;

    quads++;
    spanLeft = Math.min(spanLeft, left);
    spanTop = Math.min(spanTop, top);
    spanRight = Math.max(spanRight, right);
    spanBottom = Math.max(spanBottom, bottom);
  }

  writer.quads = quads;
  writer.left = spanLeft;
  writer.top = spanTop;
  writer.right = spanRight;
  writer.bottom = spanBottom;
}

/**
 * @description
 * Write the quads of a run into the buffers of a frame, after the ones that were written before.
 * Every command of a run becomes one quad, but for one that covers no pixel of the screen, which writes none,
 * and the picture of a button that is read from the nearest texel, which becomes a quad for each texel it shows.
 *
 * @param writer - The buffers, and how far they are written. It is told the pixels the quads cover.
 * @param run - The run
 * @param texture - The texture the run reads, or null for a run of one flat color
 * @param mode - How the quads read it and are blended, in the bits of ERunMode
 * @param width - How many pixels wide the screen is
 * @param height - How many pixels tall the screen is
 */
export function writeRun(writer: IFrameWriter, run: TRun, texture: TNullable<ITexture>, mode: number, width: number, height: number): void {
  reserveQuads(writer.frame, writer.quads + countCommands(run));

  if (run.kind === GLYPH_RUN) {
    if (isDefined(texture)) {
      writeGlyphs(writer, width, height, run, texture, mode);
    }
  }
  else if (isDefined(texture) && (mode & ERunMode.NEAREST) !== 0) {
    writeNearest(writer, width, height, run.rectangle, run.color, texture, mode);
  }
  else {
    const { rectangle: { left, top, right, bottom }, color } = run;

    writeQuad(writer, width, height, left, top, right, bottom, color, texture, "texture" in run ? run.texture : PICTURE_QUAD, mode);
  }
}

/**
 * @description
 * List what is not painted of a display list because no texture is held under the name it uses
 *
 * @param run - The run
 * @param place - The place in the list of its first command
 * @returns An entry for each command of the run
 */
export function toSkips(run: TRun, place: number): Array<ISkip> {
  return Array.from({ length: countCommands(run) }, (_, offset) => ({ index: place + offset, reason: ESkipReason.MISSING_TEXTURE }));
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
 * It writes the list whole, whatever was written before. A screen that is painted again and again is written
 * by updatePainting, which writes what changed.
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
  const writer = openWriter(frame);
  const skipped: Array<ISkip> = [];
  const unpainted = new Set<string>();

  followRuns(list, state, (run, _, place, card) => {
    const texture = findTexture(run, textures);

    if (texture === undefined) {
      skipped.push(...toSkips(run, place));
      unpainted.add(run.textdrawId);
    }
    else {
      writeRun(writer, run, texture, getRunMode(run, card, texture), width, height);
    }
  });

  closeBatch(writer);

  return { quads: writer.quads, batches: writer.batches, skipped, unpainted };
}
