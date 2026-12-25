import type { TNullable } from "@eoussama/core";
import type { TFontSheet } from "@satd/fonts";
import type { TButton } from "@satd/layout";
import type { IPicture, ISheet, ISpritePicture } from "@satd/raster";

import type { RendererError } from "../errors/index.ts";
import type { IRenderer, ITexture } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";
import { BYTES_PER_PIXEL } from "@satd/raster";

import { checkTexture } from "./limit.helper.ts";
import { takeResources } from "./renderer.helper.ts";
import { prepareTexture } from "./resources.helper.ts";



/**
 * @description
 * Drop the texture that is held under a name, if any, and take it off the graphics card
 *
 * @param renderer - The renderer
 * @param table - The textures of one kind, by name
 * @param name - The name
 * @returns Null when no texture is held under the name any more, or an error if the renderer cannot draw
 */
function dropTexture<TName>(renderer: IRenderer, table: Map<TName, ITexture>, name: TName): TNullable<RendererError> {
  const [error] = takeResources(renderer);
  const held = table.get(name);

  if (error !== null) {
    return error;
  }

  if (isDefined(held)) {
    renderer.gl.deleteTexture(held.handle);
    table.delete(name);
  }

  return null;
}

/**
 * @description
 * Hand the graphics card the texels of a texture, and hold the texture under a name.
 * A texture that was held under the name is replaced. One of the same size and kind is written over in place.
 * When the texels cannot be taken, nothing is held under the name any more: what is painted with it then
 * is reported as skipped, where it would otherwise show the texture that was to be replaced.
 *
 * @param renderer - The renderer
 * @param table - The textures of one kind, by name
 * @param name - The name
 * @param width - How many texels wide the texture is
 * @param height - How many texels tall the texture is
 * @param data - Its texels row by row from the top left
 * @param channels - How many bytes a texel takes: 1 for an alpha map, 4 for red, green, blue and alpha
 * @param hasAlpha - Whether the game flags the texture as having alpha
 * @returns Null when the texture is held, or an error if the renderer cannot draw, the texture cannot be taken,
 * or the context was lost while it was handed over
 */
function putTexture<TName>(renderer: IRenderer, table: Map<TName, ITexture>, name: TName, width: number, height: number, data: Uint8Array, channels: number, hasAlpha: boolean): TNullable<RendererError> {
  const { gl, limits } = renderer;
  const [error] = takeResources(renderer);

  if (error !== null) {
    return error;
  }

  const invalid = checkTexture(width, height, data.length, channels, limits);

  if (invalid !== null) {
    dropTexture(renderer, table, name);

    return invalid;
  }

  const held = table.get(name);
  const isAlphaMap = channels === 1;
  const format = isAlphaMap ? gl.RED : gl.RGBA;

  // An alpha map takes one byte a texel, so its rows end on any byte.
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.activeTexture(gl.TEXTURE0);

  if (isDefined(held) && held.width === width && held.height === height && held.isAlphaMap === isAlphaMap) {
    gl.bindTexture(gl.TEXTURE_2D, held.handle);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, width, height, format, gl.UNSIGNED_BYTE, data);
    table.set(name, { ...held, hasAlpha });
  }
  else {
    const handle = gl.createTexture();

    gl.bindTexture(gl.TEXTURE_2D, handle);
    gl.texImage2D(gl.TEXTURE_2D, 0, isAlphaMap ? gl.R8 : gl.RGBA8, width, height, 0, format, gl.UNSIGNED_BYTE, data);
    prepareTexture(gl);

    if (isDefined(held)) {
      gl.deleteTexture(held.handle);
    }

    table.set(name, { handle, width, height, isAlphaMap, hasAlpha });
  }

  // A context that is lost on the way takes no texel, and the renderer then holds no texture at all.
  return takeResources(renderer)[0];
}

/**
 * @description
 * Upload a font sheet, or replace the one that is held under the same name.
 * A sheet that is white throughout is kept as its alpha alone, one byte a texel. One that is not is kept
 * with its colors, which a glyph then takes times the color of its text.
 * A sheet can have any size the context holds. When it cannot be taken, no sheet is held under the name any more.
 *
 * @param renderer - The renderer
 * @param name - The name the sheet has in models/fonts.txd, which the glyphs of a display list name it by
 * @param sheet - The sheet
 * @returns Null when the sheet is held, or an error if the renderer cannot draw, the sheet cannot be read,
 * or it is larger than the context holds
 */
export function uploadSheet(renderer: IRenderer, name: TFontSheet, sheet: ISheet): TNullable<RendererError> {
  return isNil(sheet.pixels)
    ? putTexture(renderer, renderer.textures.sheets, name, sheet.width, sheet.height, sheet.alpha, 1, true)
    : putTexture(renderer, renderer.textures.sheets, name, sheet.width, sheet.height, sheet.pixels, BYTES_PER_PIXEL, true);
}

/**
 * @description
 * Upload the texture of a sprite, or replace the one that is held under the same key.
 * When it cannot be taken, no texture is held under the key any more.
 *
 * @param renderer - The renderer
 * @param key - The key of the name a sprite gives the texture, as toSpriteKey of @satd/raster makes it:
 * its library, a colon and its texture
 * @param picture - The picture, and whether the game takes it to have alpha
 * @returns Null when the texture is held, or an error if the renderer cannot draw, the picture cannot be read,
 * or it is larger than the context holds
 */
export function uploadSprite(renderer: IRenderer, key: string, picture: ISpritePicture): TNullable<RendererError> {
  return putTexture(renderer, renderer.textures.sprites, key, picture.width, picture.height, picture.pixels, BYTES_PER_PIXEL, picture.hasAlpha);
}

/**
 * @description
 * Upload the render of a model preview, or replace the one that is held for the same TextDraw.
 * Rendering the model is not done here. When it cannot be taken, no render is held for the TextDraw any more.
 *
 * @param renderer - The renderer
 * @param textdrawId - The id of the TextDraw the model is rendered for
 * @param picture - The render
 * @returns Null when the render is held, or an error if the renderer cannot draw, the picture cannot be read,
 * or it is larger than the context holds
 */
export function uploadPreview(renderer: IRenderer, textdrawId: string, picture: IPicture): TNullable<RendererError> {
  return putTexture(renderer, renderer.textures.previews, textdrawId, picture.width, picture.height, picture.pixels, BYTES_PER_PIXEL, true);
}

/**
 * @description
 * Upload the picture of a button, or replace the one that is held for the same button.
 * The game has a picture of four buttons only, and one that is uploaded for another is never painted.
 * When it cannot be taken, no picture is held for the button any more.
 *
 * @param renderer - The renderer
 * @param button - The button
 * @param picture - Its picture
 * @returns Null when the picture is held, or an error if the renderer cannot draw, the picture cannot be read,
 * or it is larger than the context holds
 */
export function uploadButton(renderer: IRenderer, button: TButton, picture: IPicture): TNullable<RendererError> {
  return putTexture(renderer, renderer.textures.buttons, button, picture.width, picture.height, picture.pixels, BYTES_PER_PIXEL, true);
}

/**
 * @description
 * Drop a font sheet and take it off the graphics card. The glyphs that name it are skipped from then on.
 *
 * @param renderer - The renderer
 * @param name - The name the sheet was uploaded under
 * @returns Null when no sheet is held under the name any more, or an error if the renderer cannot draw
 */
export function dropSheet(renderer: IRenderer, name: TFontSheet): TNullable<RendererError> {
  return dropTexture(renderer, renderer.textures.sheets, name);
}

/**
 * @description
 * Drop the texture of a sprite and take it off the graphics card. The sprites that name it are skipped from then on.
 *
 * @param renderer - The renderer
 * @param key - The key the texture was uploaded under
 * @returns Null when no texture is held under the key any more, or an error if the renderer cannot draw
 */
export function dropSprite(renderer: IRenderer, key: string): TNullable<RendererError> {
  return dropTexture(renderer, renderer.textures.sprites, key);
}

/**
 * @description
 * Drop the render of a model preview and take it off the graphics card. The preview is skipped from then on.
 *
 * @param renderer - The renderer
 * @param textdrawId - The id of the TextDraw the render was uploaded for
 * @returns Null when no render is held for the TextDraw any more, or an error if the renderer cannot draw
 */
export function dropPreview(renderer: IRenderer, textdrawId: string): TNullable<RendererError> {
  return dropTexture(renderer, renderer.textures.previews, textdrawId);
}

/**
 * @description
 * Drop the picture of a button and take it off the graphics card. The button is skipped from then on.
 *
 * @param renderer - The renderer
 * @param button - The button the picture was uploaded for
 * @returns Null when no picture is held for the button any more, or an error if the renderer cannot draw
 */
export function dropButton(renderer: IRenderer, button: TButton): TNullable<RendererError> {
  return dropTexture(renderer, renderer.textures.buttons, button);
}
