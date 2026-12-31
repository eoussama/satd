import type { TNullable, TResult } from "@eoussama/core";
import type { IGlyphQuad } from "@satd/fonts";
import type { IDisplayList, IRectangle, IRectangleCommand, TCommand } from "@satd/layout";
import type { IColorChannels, IVector2, TColor } from "@satd/model";

import type { TSkipReason, TTextureAddress } from "../enums/index.ts";
import type { ICardState, IFrameState, IPainting, IPicture, IReadCommand, ISheet, ISkip, ISurface, ITextures } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";
import { ECommandKind } from "@satd/layout";
import { toChannels, toColor } from "@satd/model";

import { BYTES_PER_PIXEL, CHANNEL_MAX, DEFAULT_FRAME_STATE, PICTURE_SHIFT, PICTURED_BUTTONS, PIXEL_CENTER } from "../consts/index.ts";
import { ERasterErrorCode, ESkipReason } from "../enums/index.ts";
import { RasterError } from "../errors/index.ts";
import { blendChannel, roundChannel, tintChannel } from "./blend.helper.ts";
import { getPixelSpan } from "./span.helper.ts";
import { checkSurface } from "./surface.helper.ts";
import { addressTexel, filterTexels, getNearestTexel, getTexelPosition } from "./texel.helper.ts";
import { toSpriteKey } from "./texture.helper.ts";
import { walkCommands } from "./walk.helper.ts";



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
 * Opaque white, which leaves a texture as it is
 */
const WHITE: TColor = 0xFFFFFFFF;

/**
 * @description
 * Where the surface lies on the screen when it is all of it
 */
const SCREEN_CORNER: IVector2 = { x: 0, y: 0 };

/**
 * @description
 * The surface a display list is being painted on
 */
interface ITarget {

  /**
   * @description
   * How many pixels wide it is
   */
  readonly width: number;

  /**
   * @description
   * How many pixels tall it is
   */
  readonly height: number;

  /**
   * @description
   * The place of its top left pixel on the screen: all of the screen is painted from its corner, and a part of it from the corner of that
   */
  readonly corner: IVector2;

  /**
   * @description
   * Whether it is a part of the screen, such as what a magnifier shows. It has so few pixels that all of them are painted
   * long before the texels of a texture are looked through for what is worth painting.
   */
  readonly isPart: boolean;

  /**
   * @description
   * Its pixels, to read and write them byte by byte
   */
  readonly view: DataView;
}

/**
 * @description
 * The texels of a texture, as a paint reads them
 */
interface ITexels {

  /**
   * @description
   * How many texels wide the texture is
   */
  readonly width: number;

  /**
   * @description
   * How many texels tall the texture is
   */
  readonly height: number;

  /**
   * @description
   * How many bytes a texel takes: 4 for red, green, blue and alpha, or 1 for the alpha alone,
   * which is all that is kept of a sheet that is white throughout
   */
  readonly channels: number;

  /**
   * @description
   * The texels row by row from the top left, to read them byte by byte
   */
  readonly view: DataView;

  /**
   * @description
   * The texels with any alpha of each part of the texture that was painted so far, by the part and by how the texture
   * is read past its edge. A screen draws the same few glyphs many times, and each is looked through once.
   * A part that reaches past an edge reads other texels when the read is held there than when it goes around,
   * so what is found for the one is not kept for the other.
   */
  readonly inks: Map<string, IInk>;
}

/**
 * @description
 * Where a texture is read along one axis: between two texels, or at one texel alone, which then stands for both
 */
interface IReading {

  /**
   * @description
   * Where the texel before the place starts, in bytes along the axis
   */
  readonly near: number;

  /**
   * @description
   * Where the texel after the place starts, in bytes along the axis
   */
  readonly far: number;

  /**
   * @description
   * How far the place lies from the center of the texel before it toward the center of the one after it, from 0 to 1.
   * It is 0 where one texel alone is read.
   */
  readonly weight: number;
}

/**
 * @description
 * Where a column of the surface reads a texture, which is the same in every row of a rectangle
 */
interface IColumn extends IReading {

  /**
   * @description
   * How far across the rectangle the centers of the column's pixels lie, from 0 at its left edge to 1 at its right one
   */
  readonly across: number;
}

/**
 * @description
 * The texels of a part of a texture that have any alpha, as the range that holds them along each axis.
 * What is blended from a texel with no alpha changes nothing, so a rectangle is only gone through
 * where it reads one of these.
 */
interface IInk {

  /**
   * @description
   * Where the first column of texels with any alpha starts, in bytes along a row
   */
  readonly left: number;

  /**
   * @description
   * Where the last column of texels with any alpha starts, in bytes along a row
   */
  readonly right: number;

  /**
   * @description
   * Where the first row of texels with any alpha starts, in bytes down the texture
   */
  readonly top: number;

  /**
   * @description
   * Where the last row of texels with any alpha starts, in bytes down the texture
   */
  readonly bottom: number;
}

/**
 * @description
 * Every texel there is. It stands for the texels with any alpha where nothing may be left out:
 * when what is drawn replaces what lies behind it, whatever its alpha.
 */
const EVERYWHERE: IInk = {
  left: Number.NEGATIVE_INFINITY,
  right: Number.POSITIVE_INFINITY,
  top: Number.NEGATIVE_INFINITY,
  bottom: Number.POSITIVE_INFINITY,
};

/**
 * @description
 * No texel at all: what a part of a texture with no alpha anywhere has. Nothing of it is painted.
 */
const NOWHERE: IInk = {
  left: Number.POSITIVE_INFINITY,
  right: Number.NEGATIVE_INFINITY,
  top: Number.POSITIVE_INFINITY,
  bottom: Number.NEGATIVE_INFINITY,
};

/**
 * @description
 * How far the game is into painting a display list
 */
interface IPass {

  /**
   * @description
   * The surface it paints on
   */
  readonly target: ITarget;

  /**
   * @description
   * The textures it reads
   */
  readonly textures: ITextures;

  /**
   * @description
   * The texels of each texture it has read so far, or why it has none to read
   */
  readonly read: Map<ISheet | IPicture, ITexels | TSkipReason>;
}

/**
 * @description
 * Blend a color over a pixel of a surface by an alpha.
 * The red, the green and the blue of the pixel come out as the game's graphics card works them out.
 * The game's back buffer has an alpha of its own, which nothing it draws in 2D ever reads and no player sees,
 * so the alpha of the pixel is used for what a picture needs: it ends as how much the pixel now hides
 * of what lies behind the surface. A pixel that hid everything still does.
 * The engine also tests the alpha while it blends, against a reference the game's HUD pass sets to 0:
 * what has no alpha is left out, and such a pixel would not change.
 *
 * @param view - The pixels of the surface
 * @param offset - Where the pixel starts, in bytes
 * @param red - The red of the color, from 0 to 255
 * @param green - The green of the color, from 0 to 255
 * @param blue - The blue of the color, from 0 to 255
 * @param alpha - The alpha to blend by, from 0 to 255
 */
function blendPixel(view: DataView, offset: number, red: number, green: number, blue: number, alpha: number): void {
  if (alpha > 0) {
    view.setUint8(offset, blendChannel(red, view.getUint8(offset), alpha));
    view.setUint8(offset + 1, blendChannel(green, view.getUint8(offset + 1), alpha));
    view.setUint8(offset + 2, blendChannel(blue, view.getUint8(offset + 2), alpha));
    view.setUint8(offset + 3, blendChannel(CHANNEL_MAX, view.getUint8(offset + 3), alpha));
  }
}

/**
 * @description
 * Set a pixel of a surface to a color, with no blending: the color replaces what was there,
 * and the pixel hides everything that lies behind the surface
 *
 * @param view - The pixels of the surface
 * @param offset - Where the pixel starts, in bytes
 * @param red - The red of the color, from 0 to 255
 * @param green - The green of the color, from 0 to 255
 * @param blue - The blue of the color, from 0 to 255
 */
function setPixel(view: DataView, offset: number, red: number, green: number, blue: number): void {
  view.setUint8(offset, roundChannel(red));
  view.setUint8(offset + 1, roundChannel(green));
  view.setUint8(offset + 2, roundChannel(blue));
  view.setUint8(offset + 3, CHANNEL_MAX);
}

/**
 * @description
 * Paint a rectangle in one flat color, with no texture
 *
 * @param target - The surface to paint on
 * @param rectangle - The rectangle, in pixels
 * @param color - The color to paint it in
 * @param blending - Whether the color is blended over what lies behind it by its alpha, or replaces it
 */
function fillRectangle(target: ITarget, rectangle: IRectangle, color: IColorChannels, blending: boolean): void {
  const { corner, width, height } = target;
  const columns = getPixelSpan(rectangle.left, rectangle.right, width, corner.x);
  const rows = getPixelSpan(rectangle.top, rectangle.bottom, height, corner.y);

  for (let y = rows.start; y < rows.end; y++) {
    for (let x = columns.start; x < columns.end; x++) {
      const offset = ((y - corner.y) * width + x - corner.x) * BYTES_PER_PIXEL;

      if (blending) {
        blendPixel(target.view, offset, color.red, color.green, color.blue, color.alpha);
      }
      else {
        setPixel(target.view, offset, color.red, color.green, color.blue);
      }
    }
  }
}

/**
 * @description
 * Find a place between two values
 *
 * @param from - The value at one end
 * @param to - The value at the other end
 * @param share - How far the place lies from the first toward the second, from 0 to 1
 * @returns The value at that place
 */
function interpolate(from: number, to: number, share: number): number {
  return from + share * (to - from);
}

/**
 * @description
 * Find how far the center of a pixel lies along a rectangle, from one of its edges toward the one across from it.
 * The center of a pixel a rectangle covers lies from 0 to 1 along it, whichever way the rectangle is turned.
 *
 * @param pixel - The column or the row of the pixel
 * @param from - Where the edge of the rectangle is that the texture starts at: its left edge, or its top one
 * @param to - Where the edge across from it is
 * @returns How far along the rectangle the center lies
 */
function getShare(pixel: number, from: number, to: number): number {
  return (pixel + PIXEL_CENTER - from) / (to - from);
}

/**
 * @description
 * Find the two texels a texture coordinate lies between along one axis, and how far it lies from the first.
 * With the nearest filter it is the one texel the coordinate falls in.
 *
 * @param coordinate - The texture coordinate, from 0 at one edge of the texture to 1 at the other
 * @param size - How many texels the texture has along the axis
 * @param step - How many bytes lie between a texel and the next one along the axis
 * @param address - How the texture is read past its own edge
 * @param linear - Whether the texture is read with the linear filter, or from the nearest texel alone
 * @returns Where the texture is read along the axis
 */
function locate(coordinate: number, size: number, step: number, address: TTextureAddress, linear: boolean): IReading {
  if (!linear) {
    const texel = addressTexel(getNearestTexel(coordinate, size), size, address) * step;

    return { near: texel, far: texel, weight: 0 };
  }

  const position = getTexelPosition(coordinate, size);
  const index = Math.floor(position);

  return { near: addressTexel(index, size, address) * step, far: addressTexel(index + 1, size, address) * step, weight: position - index };
}

/**
 * @description
 * Tell whether a place a texture is read at along one axis takes anything from a range of texels
 *
 * @param reading - Where the texture is read along the axis
 * @param first - Where the first texel of the range starts, in bytes along the axis
 * @param last - Where the last texel of the range starts, in bytes along the axis
 * @returns True if either of the two texels the place lies between is in the range, false otherwise
 */
function touches(reading: IReading, first: number, last: number): boolean {
  return (reading.near >= first && reading.near <= last) || (reading.far >= first && reading.far <= last);
}

/**
 * @description
 * Read one channel of a texture at a place between four texels
 *
 * @param view - The texels of the texture
 * @param row - Where the place is down the texture
 * @param column - Where the place is across the texture
 * @param channel - Which byte of a texel the channel is
 * @returns The channel at that place, from 0 to 255
 */
function readChannel(view: DataView, row: IReading, column: IReading, channel: number): number {
  return filterTexels(
    view.getUint8(row.near + column.near + channel),
    view.getUint8(row.near + column.far + channel),
    view.getUint8(row.far + column.near + channel),
    view.getUint8(row.far + column.far + channel),
    column.weight,
    row.weight,
  );
}

/**
 * @description
 * Find the texels along one axis that a part of a texture can be read from: every texel the center of a pixel
 * can fall next to, from one end of the part to the other. The nearest texel is one of the two a place lies between,
 * so they hold what either filter reads. A part that is longer than the texture reads all of it,
 * however the texture is read past its edge.
 *
 * @param from - The texture coordinate the part starts at
 * @param to - The texture coordinate the part ends at
 * @param size - How many texels the texture has along the axis
 * @returns The number of the first texel and of the last, which may lie past either edge of the texture
 */
function getReach(from: number, to: number, size: number): readonly [number, number] {
  const start = getTexelPosition(interpolate(from, to, 0), size);
  const end = getTexelPosition(interpolate(from, to, 1), size);
  const first = Math.floor(Math.min(start, end));
  const last = Math.floor(Math.max(start, end)) + 1;

  return last - first < size ? [first, last] : [0, size - 1];
}

/**
 * @description
 * Look through the texels a part of a texture can be read from for those with any alpha.
 * The bottom edge of the part is taken to be level.
 *
 * @param texels - The texels of the texture
 * @param quad - The part of the texture, as fractions of its width and its height
 * @param address - How the texture is read past its own edge
 * @returns The range that holds those texels along each axis, which holds none when the part has no alpha anywhere
 */
function scanInk(texels: ITexels, quad: IGlyphQuad, address: TTextureAddress): IInk {
  const { view, width, height, channels } = texels;
  const [firstColumn, lastColumn] = getReach(quad.left, quad.right, width);
  const [firstRow, lastRow] = getReach(quad.top, quad.bottomRight, height);
  let { left, right, top, bottom } = NOWHERE;

  for (let j = firstRow; j <= lastRow; j++) {
    const row = addressTexel(j, height, address) * width * channels;

    for (let i = firstColumn; i <= lastColumn; i++) {
      const column = addressTexel(i, width, address) * channels;

      if (view.getUint8(row + column + channels - 1) > 0) {
        left = Math.min(left, column);
        right = Math.max(right, column);
        top = Math.min(top, row);
        bottom = Math.max(bottom, row);
      }
    }
  }

  return { left, right, top, bottom };
}

/**
 * @description
 * Find the texels with any alpha among those a part of a texture can be read from.
 * A part is looked through the first time it is painted, and what is found is kept for the next time
 * it is painted with the texture read the same way past its edge. The game sets that way anew after its screen fade,
 * so the text it empties then can read a part otherwise than the text before it did.
 *
 * @param texels - The texels of the texture
 * @param quad - The part of the texture, as fractions of its width and its height
 * @param address - How the texture is read past its own edge
 * @returns The range that holds those texels along each axis
 */
function findInk(texels: ITexels, quad: IGlyphQuad, address: TTextureAddress): IInk {
  const key = `${address} ${quad.left} ${quad.right} ${quad.top} ${quad.bottomRight}`;
  const ink = texels.inks.get(key) ?? scanInk(texels, quad, address);

  texels.inks.set(key, ink);

  return ink;
}

/**
 * @description
 * Paint a part of a texture stretched over a rectangle, tinted by a color.
 * The rectangle is two triangles that meet along the line from its top left corner to its bottom right one,
 * and the graphics card reads the texture at the center of each pixel they cover: as far across and down the part
 * of the texture as the center lies across and down the rectangle. The corners of the part stay tied to the corners
 * of the rectangle, so a rectangle that is turned around shows the texture mirrored.
 * The bottom edge of the part slants for a short glyph of the last row of a sheet. The two triangles then
 * read differently: the one that holds the top right corner goes by the bottom right corner alone,
 * and the one that holds the bottom left corner goes from one bottom corner to the other.
 * See "The part of the sheet it samples" in docs/rendering/text.md and "Negative sizes" in docs/rendering/sprites.md.
 *
 * @param target - The surface to paint on
 * @param rectangle - The rectangle, in pixels
 * @param quad - The part of the texture, as fractions of its width and its height
 * @param texels - The texels of the texture
 * @param tint - The color every texel is multiplied by, alpha included
 * @param blending - Whether what is drawn is blended over what lies behind it by its alpha, or replaces it
 * @param address - How the texture is read past its own edge
 * @param linear - Whether the texture is read with the linear filter, or from the nearest texel alone
 */
function paintTexture(target: ITarget, rectangle: IRectangle, quad: IGlyphQuad, texels: ITexels, tint: IColorChannels, blending: boolean, address: TTextureAddress, linear: boolean): void {
  const { view, width, height, channels } = texels;
  const { corner } = target;
  const span = getPixelSpan(rectangle.left, rectangle.right, target.width, corner.x);
  const rows = getPixelSpan(rectangle.top, rectangle.bottom, target.height, corner.y);
  const slant = quad.bottomRight - quad.bottomLeft;
  const isWhite = channels === 1;

  // Blended, a texel with no alpha changes nothing: the columns and the rows that read none with any are left out.
  // A part whose bottom edge slants is gone through whole, and so is all that reaches into a part of the screen.
  const ink = blending && slant === 0 && !target.isPart ? findInk(texels, quad, address) : EVERYWHERE;
  const reads = (column: IColumn): boolean => touches(column, ink.left, ink.right);
  const covered = Array.from({ length: span.end - span.start }, (_, index): IColumn => {
    const across = getShare(span.start + index, rectangle.left, rectangle.right);

    return { ...locate(interpolate(quad.left, quad.right, across), width, channels, address, linear), across };
  });
  const first = Math.max(covered.findIndex(reads), 0);
  const columns = covered.slice(first, covered.findLastIndex(reads) + 1);

  for (let y = rows.start; y < rows.end; y++) {
    const down = getShare(y, rectangle.top, rectangle.bottom);
    const level = locate(interpolate(quad.top, quad.bottomRight, down), height, width * channels, address, linear);
    let offset = ((y - corner.y) * target.width + span.start - corner.x + first) * BYTES_PER_PIXEL;

    if (!touches(level, ink.top, ink.bottom)) {
      continue;
    }

    for (const column of columns) {
      const row = slant !== 0 && column.across < down
        ? locate(interpolate(quad.top, quad.bottomLeft, down) + column.across * slant, height, width * channels, address, linear)
        : level;

      // A sheet that is white throughout gives a glyph the color of its text as it is.
      const red = isWhite ? tint.red : tintChannel(readChannel(view, row, column, 0), tint.red);
      const green = isWhite ? tint.green : tintChannel(readChannel(view, row, column, 1), tint.green);
      const blue = isWhite ? tint.blue : tintChannel(readChannel(view, row, column, 2), tint.blue);
      const alpha = tintChannel(readChannel(view, row, column, channels - 1), tint.alpha);

      if (blending) {
        blendPixel(target.view, offset, red, green, blue, alpha);
      }
      else {
        setPixel(target.view, offset, red, green, blue);
      }

      offset += BYTES_PER_PIXEL;
    }
  }
}

/**
 * @description
 * Take the texels of a texture, after checking that they can be read
 *
 * @param width - How many texels wide the texture is
 * @param height - How many texels tall the texture is
 * @param data - Its texels row by row from the top left
 * @param channels - How many bytes a texel takes
 * @returns The texels, or why the texture cannot be read
 */
function toTexels(width: number, height: number, data: Uint8Array, channels: number): ITexels | TSkipReason {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 || data.length < width * height * channels) {
    return ESkipReason.UNREADABLE_TEXTURE;
  }

  return { width, height, channels, view: new DataView(data.buffer, data.byteOffset, data.byteLength), inks: new Map() };
}

/**
 * @description
 * Take the texels of a texture the game is about to draw from. A texture is checked the first time it is drawn from.
 *
 * @param pass - How far the game is into the list
 * @param texture - The texture
 * @param data - Its texels row by row from the top left
 * @param channels - How many bytes a texel takes
 * @returns The texels, or why the texture cannot be read
 */
function readTexels(pass: IPass, texture: ISheet | IPicture, data: Uint8Array, channels: number): ITexels | TSkipReason {
  const texels = pass.read.get(texture) ?? toTexels(texture.width, texture.height, data, channels);

  pass.read.set(texture, texels);

  return texels;
}

/**
 * @description
 * Take the texels of a font sheet: its alpha alone when it is white throughout, its colors too when it is not
 *
 * @param pass - How far the game is into the list
 * @param sheet - The sheet, if one was handed in
 * @returns The texels, or why there are none to read
 */
function readSheet(pass: IPass, sheet: ISheet | undefined): ITexels | TSkipReason {
  if (isNil(sheet)) {
    return ESkipReason.MISSING_TEXTURE;
  }

  return isNil(sheet.pixels) ? readTexels(pass, sheet, sheet.alpha, 1) : readTexels(pass, sheet, sheet.pixels, BYTES_PER_PIXEL);
}

/**
 * @description
 * Take the texels of a picture
 *
 * @param pass - How far the game is into the list
 * @param picture - The picture, if one was handed in
 * @returns The texels, or why there are none to read
 */
function readPicture(pass: IPass, picture: IPicture | undefined): ITexels | TSkipReason {
  return isNil(picture) ? ESkipReason.MISSING_TEXTURE : readTexels(pass, picture, picture.pixels, BYTES_PER_PIXEL);
}

/**
 * @description
 * Paint a part of a texture over a rectangle, if the texture is there to read
 *
 * @param pass - How far the game is into the list
 * @param rectangle - The rectangle, in pixels
 * @param quad - The part of the texture, as fractions of its width and its height
 * @param texels - The texels of the texture, or why there are none to read
 * @param tint - The color every texel is multiplied by, alpha included
 * @param card - How the graphics card is set: whether what is drawn is blended over what lies behind it by its alpha or replaces it,
 * and how the texture is read
 * @returns Null when it is painted, or why it is not
 */
function paintTexels(pass: IPass, rectangle: IRectangle, quad: IGlyphQuad, texels: ITexels | TSkipReason, tint: IColorChannels, card: ICardState): TNullable<TSkipReason> {
  if (typeof texels === "string") {
    return texels;
  }

  paintTexture(pass.target, rectangle, quad, texels, tint, card.blending, card.address, card.linear);

  return null;
}

/**
 * @description
 * Find the texture a command paints from, and the part of it that is stretched over the rectangle
 *
 * @param pass - How far the game is into the list
 * @param command - The command, which is not a box
 * @returns The part, with the texels of the texture or why there are none to read. Null for a button with no picture, which is a rectangle with no texture.
 */
function findTexture(pass: IPass, command: Exclude<TCommand, IRectangleCommand>): TNullable<readonly [quad: IGlyphQuad, texels: ITexels | TSkipReason]> {
  const { textures } = pass;

  switch (command.kind) {
    case ECommandKind.GLYPH:
      return [command.texture, readSheet(pass, textures.sheets.get(command.sheet))];

    case ECommandKind.BUTTON:
      return PICTURED_BUTTONS.has(command.button) ? [PICTURE_QUAD, readPicture(pass, textures.buttons.get(command.button))] : null;

    case ECommandKind.SPRITE:
      return [PICTURE_QUAD, readPicture(pass, textures.sprites.get(toSpriteKey(command.name)))];

    case ECommandKind.PREVIEW:
      return [PICTURE_QUAD, readPicture(pass, textures.previews.get(command.textdrawId))];
  }
}

/**
 * @description
 * Tell how the graphics card is set for a command that paints from a texture, once the routine that draws it has set what it sets
 *
 * - "Glyphs" in docs/rendering/sampling.md: the font code sets the linear filter each time it draws the glyphs it has gathered,
 *   and switches the blending on before that.
 * - "Buttons" in docs/rendering/tokens.md: drawn while the font buffer is emptied, so blended. The routine that draws the picture sets no filter:
 *   it is read with the one that is set when it is reached.
 * - "Blending of a sprite that follows a box" in docs/rendering/sampling.md: the routine that draws a sprite sets no blending. The driver blends
 *   when the texture is flagged as having alpha, or while the state is on. "Sprites and previews": the client sets the linear filter before each sprite.
 * - "How the result is drawn" in docs/rendering/previews.md: like a sprite, from a texture the client creates with alpha.
 *
 * @param command - The command
 * @param textures - The textures it paints from
 * @param card - How the card is set as the game reaches it
 * @returns How it is set as it paints
 */
function setCard(command: TCommand, textures: ITextures, card: ICardState): ICardState {
  if (command.kind === ECommandKind.SPRITE) {
    return { ...card, blending: card.blending || textures.sprites.get(toSpriteKey(command.name))?.hasAlpha === true, linear: true };
  }

  return { ...card, blending: true, linear: command.kind === ECommandKind.BUTTON ? card.linear : true };
}

/**
 * @description
 * Paint one command of a display list
 *
 * @param pass - How far the game is into the list
 * @param command - The command to paint
 * @param card - How the graphics card is set as the game reaches it
 * @returns Null when the command is painted, or why it is not
 */
function paintCommand(pass: IPass, command: TCommand, card: ICardState): TNullable<TSkipReason> {
  const color = toChannels(command.color);

  if (command.kind === ECommandKind.RECTANGLE) {
    // "Boxes" in docs/rendering/sampling.md: solid at an alpha of 255, blended by any other.
    fillRectangle(pass.target, command.rectangle, color, color.alpha !== CHANNEL_MAX);

    return null;
  }

  const texture = findTexture(pass, command);

  if (texture === null) {
    fillRectangle(pass.target, command.rectangle, color, true);

    return null;
  }

  return paintTexels(pass, command.rectangle, ...texture, color, setCard(command, pass.textures, card));
}

/**
 * @description
 * Read what a command has at one pixel, by itself and before it is blended over anything
 *
 * - A letter covers as much of the pixel as its sheet has it, and has the color it was given.
 * - A picture covers as much as its texel is opaque, and has the color of that texel times its tint. One that is painted solid covers all of the pixel,
 *   and has the alpha of its tint.
 * - A box and a button with no picture cover all of it.
 *
 * @param command - The command
 * @param textures - The textures it paints from
 * @param card - How the graphics card is set as the game reaches it
 * @param pixel - The pixel of the screen, by its column and its row
 * @returns How much of the pixel it covers, from 0 to 255, and its color there. Null where it does not reach the pixel, or has no texture to read.
 */
export function readCommand(command: TCommand, textures: ITextures, card: ICardState, pixel: IVector2): TNullable<IReadCommand> {
  const { color, kind, rectangle } = command;
  const { left, right, top, bottom } = rectangle;
  const columns = getPixelSpan(left, right, 1, pixel.x);
  const rows = getPixelSpan(top, bottom, 1, pixel.y);
  const view = new DataView(new ArrayBuffer(BYTES_PER_PIXEL));
  const pass: IPass = { target: { width: 1, height: 1, corner: pixel, isPart: true, view }, textures, read: new Map() };

  if (columns.start === columns.end || rows.start === rows.end) {
    return null;
  }

  const texture = kind === ECommandKind.RECTANGLE ? null : findTexture(pass, command);

  if (texture === null) {
    return { cover: CHANNEL_MAX, isSolid: false, color };
  }

  const [quad, texels] = texture;

  if (typeof texels === "string") {
    return null;
  }

  const set = setCard(command, textures, card);
  const tint = toChannels(color);

  // Blended in opaque white over nothing, all that is left is how opaque the texture is there.
  paintTexture(pass.target, rectangle, quad, texels, toChannels(WHITE), true, set.address, set.linear);

  const cover = set.blending ? view.getUint8(3) : CHANNEL_MAX;

  if (kind === ECommandKind.GLYPH) {
    return { cover, isSolid: false, color };
  }

  // With no blending the texel times the tint is what is left, and its alpha is what the two have together.
  paintTexture(pass.target, rectangle, quad, texels, tint, false, set.address, set.linear);

  return {
    cover,
    isSolid: !set.blending,
    color: toColor({ red: view.getUint8(0), green: view.getUint8(1), blue: view.getUint8(2), alpha: roundChannel(tintChannel(cover, tint.alpha)) }),
  };
}

/**
 * @description
 * Check that a part of the screen starts on a pixel of it
 *
 * @param corner - The place of its top left pixel, or null for all of the screen
 * @returns Null if it does, or an error that says it does not
 */
function checkCorner(corner: TNullable<IVector2>): TNullable<RasterError> {
  if (corner === null || (Number.isInteger(corner.x) && Number.isInteger(corner.y))) {
    return null;
  }

  return new RasterError(ERasterErrorCode.INVALID_PLACE, `A part of the screen cannot start at ${corner.x}, ${corner.y}: the column and the row are whole numbers`);
}

/**
 * @description
 * Paint a display list on a surface the way the game's Direct3D 9 pass paints it on the screen:
 * command by command in the order of the list, each over what was painted before it.
 * Nothing is snapped to whole pixels and nothing is smoothed. A pixel is painted when its center lies inside
 * a rectangle, and a texture is read at that center with the linear filter, from its full size only.
 * A texel is multiplied by the color of its command, and the result is blended over the pixel behind it
 * by its alpha. The alpha of a sprite whose texture is not flagged as having alpha counts only while the game
 * blends by the alpha of a color: a box switches that off, and emptying the font buffer of text switches it
 * back on, also when that text draws nothing. In between, such a sprite is painted solid.
 * A sprite or a model preview that holds no texture slot is printed as text, and does both like any text:
 * the list has its box, and each time the buffer is emptied of its text, of which it paints no glyph.
 * The text that is left in the font buffer when the last TextDraw is drawn reaches the screen after the game's
 * screen fade. The pass the game runs right after that fade holds the read of a texture at its edge,
 * so the read is held for that text whatever the frame started with. The same pass sets the nearest filter,
 * which reads the one texel the center of a pixel falls in. The font code sets the linear filter back when it draws
 * the glyphs it has gathered, so only the picture of a button that is painted before any glyph of that text
 * is read that way.
 * A model preview is painted from the render that is handed in for it. Rendering the model is not done here.
 * A command whose texture is not handed in, or cannot be read, is skipped and reported, and the rest is painted.
 * The surface that is given is left as it was.
 * A part of the screen alone is painted on a surface as large as the part, given where on the screen that lies: its pixels are the very ones
 * the whole screen has there. What the game goes through is all of the list then too, since what it paints elsewhere can decide
 * how it paints here, but only what reaches into the part is painted, or reported.
 * See docs/rendering/sampling.md, which this follows rule by rule, and docs/rendering/order.md for the order of the list.
 *
 * @param surface - The surface to paint on: the frame the game has drawn before the TextDraws, or an empty one
 * @param list - The display list of the screen, laid out at the size of the surface, or at the size of the screen the surface is a part of
 * @param textures - The textures the commands of the list name
 * @param state - What the game's own drawing leaves set when the TextDraws start. A frame that shows the HUD if not given.
 * @param corner - Which pixel of the screen the top left one of the surface is, in whole numbers, for a surface that is a part of the screen. It is all of it if not given.
 * @returns The painted surface with what was skipped, or an error if the surface is not one or its corner is not on a pixel
 */
export function paintDisplayList(surface: ISurface, list: IDisplayList, textures: ITextures, state: IFrameState = DEFAULT_FRAME_STATE, corner: TNullable<IVector2> = null): TResult<RasterError, IPainting> {
  const error = checkSurface(surface) ?? checkCorner(corner);

  if (isDefined(error)) {
    return [error, null];
  }

  const { width, height } = surface;
  const pixels = new Uint8Array(surface.pixels);
  const pass: IPass = { target: { width, height, corner: corner ?? SCREEN_CORNER, isPart: corner !== null, view: new DataView(pixels.buffer) }, textures, read: new Map() };
  const skipped: Array<ISkip> = [];

  walkCommands(list, state, corner === null ? null : { left: corner.x, top: corner.y, right: corner.x + width, bottom: corner.y + height }, (command, index, card) => {
    const reason = paintCommand(pass, command, card);

    if (isDefined(reason)) {
      skipped.push({ index, reason });
    }
  });

  return [null, { surface: { width, height, pixels }, skipped }];
}
