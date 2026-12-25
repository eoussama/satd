import type { IRectangle } from "@satd/layout";
import type { TTextureAddress } from "@satd/raster";

import { addressTexel, getNearestTexel, PIXEL_CENTER, TEXEL_CENTER } from "@satd/raster";

import { COARSE_BITS } from "../consts/index.ts";



/**
 * @description
 * The number a step is multiplied by to cut it in two, which leaves the coarse part its leading bits.
 * A double holds 53 bits.
 */
const SPLITTER = 2 ** (53 - COARSE_BITS) + 1;

/**
 * @description
 * The largest number below 1 a float of 32 bits holds
 */
export const BELOW_ONE = 1 - 2 ** -24;

/**
 * @description
 * Find the first pixel whose center lies at an edge or past it, held to the pixels a screen has
 *
 * @param edge - Where the edge is, in pixels
 * @param size - How many pixels the screen has along the axis
 * @returns The number of that pixel, from 0 to the size of the screen
 */
export function toPixel(edge: number, size: number): number {
  return Math.min(Math.max(Math.ceil(edge - PIXEL_CENTER), 0), size);
}

/**
 * @description
 * Find the first pixel a rectangle covers along one axis, by the fill rule of Direct3D 9:
 * a pixel is covered when its center lies inside, and a center that lies exactly on the left or the top edge is inside.
 * The two edges come in either order, and an edge that is not a finite number covers nothing.
 * It gives what getPixelSpan of @satd/raster gives as the start, without making anything.
 * See "Rectangles are not snapped" and "Half a pixel" in docs/rendering/sampling.md.
 *
 * @param from - Where one edge is, in pixels
 * @param to - Where the edge across from it is, in pixels
 * @param size - How many pixels the screen has along the axis
 * @returns The first pixel that is covered
 */
export function getSpanStart(from: number, to: number, size: number): number {
  return Number.isFinite(from) && Number.isFinite(to) ? toPixel(Math.min(from, to), size) : 0;
}

/**
 * @description
 * Find the pixel right after the last one a rectangle covers along one axis, by the fill rule of Direct3D 9:
 * a center that lies exactly on the right or the bottom edge is not inside.
 * It is the same as the start when no pixel is covered.
 * It gives what getPixelSpan of @satd/raster gives as the end, without making anything.
 *
 * @param from - Where one edge is, in pixels
 * @param to - Where the edge across from it is, in pixels
 * @param size - How many pixels the screen has along the axis
 * @returns The pixel right after the last one that is covered
 */
export function getSpanEnd(from: number, to: number, size: number): number {
  return Number.isFinite(from) && Number.isFinite(to) ? toPixel(Math.max(from, to), size) : 0;
}

/**
 * @description
 * Cut a step in two parts that add up to it, the first of which keeps only its leading bits.
 * The coarse part times a whole number below 2^14 is then a number a float of 32 bits holds exactly.
 *
 * @param step - The step
 * @returns Its coarse part
 */
export function toCoarse(step: number): number {
  const scaled = SPLITTER * step;

  return scaled - (scaled - step);
}

/**
 * @description
 * Write a place and the step from it to the next, each in the two parts a shader adds them up from:
 * the place as a whole number and what is left of it, and the step as a coarse part, whose products
 * with a count of pixels are exact in floats of 32 bits, and a fine part, whose products are small.
 * A graphics card computes in floats of 32 bits, where a place of some hundred keeps too few bits of its fraction.
 * In two parts the fraction keeps them all, as far along as a screen goes.
 * What is left of the place stays below 1 as a float of 32 bits too, so that its whole part is the one it has here.
 *
 * @param floats - The buffer to write to
 * @param offset - Where to write the four numbers
 * @param place - The place of the first pixel
 * @param step - How far the place of each pixel lies from that of the one before it
 */
export function writePlace(floats: Float32Array, offset: number, place: number, step: number): void {
  const whole = Math.floor(place);
  const coarse = toCoarse(step);

  floats[offset] = whole;
  floats[offset + 1] = Math.min(place - whole, BELOW_ONE);
  floats[offset + 2] = coarse;
  floats[offset + 3] = step - coarse;
}

/**
 * @description
 * Write how the pixels of a quad read a texture along one axis with the linear filter, as four numbers
 * the shader works the texel out from.
 * The place a pixel reads lies as far along the part of the texture as the center of the pixel lies along
 * the rectangle, which makes it a place for the first pixel and a step from each pixel to the next,
 * each written in two parts. The place is counted from the center of the first texel: its whole part is a texel,
 * and what is left is how far the place lies toward the next one, which is what the linear filter weighs texels by.
 * The texture coordinates are taken to be finite numbers, as a display list gives them, and every place a quad reads
 * to lie within 2^24 texels of its texture, which are the whole numbers a float of 32 bits counts one by one.
 * A part hundreds of times as long as its texture stays well within that. Past it the shader no longer reads
 * the texel the software paint reads.
 * See getTexelPosition of @satd/raster, which this follows.
 *
 * @param floats - The buffer to write to
 * @param offset - Where to write the four numbers
 * @param first - The first pixel the quad covers along the axis
 * @param count - How many pixels it covers along the axis, at least 1
 * @param from - Where the edge of the rectangle is that the texture starts at, in pixels
 * @param to - Where the edge across from it is, in pixels
 * @param textureFrom - The texture coordinate at the first edge
 * @param textureTo - The texture coordinate at the second edge
 * @param size - How many texels the texture has along the axis
 */
export function writeAxis(floats: Float32Array, offset: number, first: number, count: number, from: number, to: number, textureFrom: number, textureTo: number, size: number): void {
  const share = (first + PIXEL_CENTER - from) / (to - from);
  const coordinate = textureFrom + share * (textureTo - textureFrom);

  // A quad of one pixel takes no step: the edges of a rectangle that thin may lie too close for one to mean anything.
  writePlace(floats, offset, coordinate * size - TEXEL_CENTER, count > 1 ? (textureTo - textureFrom) * size / (to - from) : 0);
}

/**
 * @description
 * Find the texel a pixel reads along one axis with the nearest filter: the one its center falls in.
 * It is worked out here, in doubles and by the very steps of the software paint, and not by the shader.
 * Where the edge of a texel falls on the center of a pixel, which of the two texels is read hangs on the last bit
 * of that arithmetic, and floats of 32 bits that add a step up would pick the other one.
 * See getNearestTexel and addressTexel of @satd/raster, which this follows.
 *
 * @param pixel - The column or the row of the pixel
 * @param from - Where the edge of the rectangle is that the texture starts at, in pixels
 * @param to - Where the edge across from it is, in pixels
 * @param textureFrom - The texture coordinate at the first edge
 * @param textureTo - The texture coordinate at the second edge
 * @param size - How many texels the texture has along the axis
 * @param address - How the texture is read past its own edge
 * @returns The number of the texel that is read, from 0 to the last
 */
export function findNearestTexel(pixel: number, from: number, to: number, textureFrom: number, textureTo: number, size: number, address: TTextureAddress): number {
  const share = (pixel + PIXEL_CENTER - from) / (to - from);

  return addressTexel(getNearestTexel(textureFrom + share * (textureTo - textureFrom), size), size, address);
}

/**
 * @description
 * Write how the bottom edge of the part of a texture slants over a quad, as four numbers for the shader.
 * The rectangle of a short glyph is two triangles that meet along the line from its top left corner
 * to its bottom right one. The triangle that holds the bottom left corner reads lower rows the further left
 * a pixel lies of that line: by the slant times how much further across the rectangle than down it the pixel lies,
 * which is below zero there. The other triangle reads as a level part does.
 * The four numbers are that difference at the first pixel of the quad, how much it grows from a column to the next,
 * how much it shrinks from a row to the next, and the slant in texels.
 * See "The part of the sheet it samples" in docs/rendering/text.md.
 *
 * @param floats - The buffer to write to
 * @param offset - Where to write the four numbers
 * @param firstColumn - The first column the quad covers
 * @param columns - How many columns it covers, at least 1
 * @param firstRow - The first row the quad covers
 * @param rows - How many rows it covers, at least 1
 * @param rectangle - The rectangle, in pixels
 * @param slant - How many texels lower the bottom right corner of the part lies than its bottom left one
 */
export function writeSlant(floats: Float32Array, offset: number, firstColumn: number, columns: number, firstRow: number, rows: number, rectangle: IRectangle, slant: number): void {
  const width = rectangle.right - rectangle.left;
  const height = rectangle.bottom - rectangle.top;

  floats[offset] = (firstColumn + PIXEL_CENTER - rectangle.left) / width - (firstRow + PIXEL_CENTER - rectangle.top) / height;
  floats[offset + 1] = columns > 1 ? 1 / width : 0;
  floats[offset + 2] = rows > 1 ? 1 / height : 0;
  floats[offset + 3] = slant;
}
