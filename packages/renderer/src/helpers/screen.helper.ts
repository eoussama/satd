import type { TNullable, TResult } from "@eoussama/core";
import type { IDisplayList, IRectangle } from "@satd/layout";
import type { TColor } from "@satd/model";
import type { IFrameState, ISurface } from "@satd/raster";

import type { IEncoding, IRenderer, IResources, IScreen, IScreenTarget } from "../types/index.ts";

import { isNil } from "@eoussama/core";
import { blendChannel, BYTES_PER_PIXEL, CHANNEL_MAX, DEFAULT_FRAME_STATE } from "@satd/raster";

import { ACROSS_OFFSET, DOWN_OFFSET, MODE_OFFSET, QUAD_BYTES, SLANT_OFFSET, SPAN_OFFSET, TEXTURE_UNITS, TINT_OFFSET } from "../consts/index.ts";
import { EPaintAttribute, ERendererErrorCode } from "../enums/index.ts";
import { RendererError } from "../errors/index.ts";
import { encodeDisplayList } from "./encode.helper.ts";
import { checkScreenSize } from "./limit.helper.ts";
import { takeResources } from "./renderer.helper.ts";
import { createTarget, deleteTarget } from "./target.helper.ts";



/**
 * @description
 * How many bytes a number of a quad takes
 */
const FLOAT_BYTES = 4;

/**
 * @description
 * Take what a screen is painted into, after checking that the renderer can draw and that the screen is one of its own
 *
 * @param renderer - The renderer
 * @param screen - The screen
 * @returns What the renderer keeps on the graphics card and what the screen is painted into, or an error
 * if the renderer cannot draw or the screen is not one it made and still has
 */
function takeScreen(renderer: IRenderer, screen: IScreen): TResult<RendererError, readonly [IResources, IScreenTarget]> {
  const [error, resources] = takeResources(renderer);

  if (error !== null) {
    return [error, null];
  }

  if (!renderer.screens.has(screen) || isNil(screen.target)) {
    return [new RendererError(ERendererErrorCode.UNKNOWN_SCREEN, "The screen was not made by this renderer, or was disposed of"), null];
  }

  return [null, [resources, screen.target]];
}

/**
 * @description
 * Create a game screen: a framebuffer of exactly the resolution a display list is laid out at.
 * The game draws at the player's resolution, and a picture drawn at another one and scaled does not match,
 * so a screen is never drawn smaller than it is asked for: a size the context cannot draw to is refused.
 * It holds nothing until it is painted.
 *
 * @param renderer - The renderer
 * @param width - How many pixels wide the screen is
 * @param height - How many pixels tall the screen is
 * @returns The screen, or an error if the renderer cannot draw, or the size is not one a screen can have
 * or is larger than the context draws to
 */
export function createScreen(renderer: IRenderer, width: number, height: number): TResult<RendererError, IScreen> {
  const [error] = takeResources(renderer);

  if (error !== null) {
    return [error, null];
  }

  const invalid = checkScreenSize(width, height, renderer.limits);

  if (invalid !== null) {
    return [invalid, null];
  }

  const [targetError, target] = createTarget(renderer.gl, width, height);

  if (targetError !== null) {
    return [targetError, null];
  }

  const screen: IScreen = { width, height, target };

  renderer.screens.add(screen);

  return [null, screen];
}

/**
 * @description
 * Give a screen another resolution. It holds nothing after that, and is to be painted again
 * with a display list laid out at the new size. A screen that has the size already is left as it is, pixels included.
 * What the screen is painted into is made anew at the new size before the old one is let go,
 * so when the new size is refused, or the context cannot draw to it, the screen keeps its size and its pixels.
 *
 * @param renderer - The renderer
 * @param screen - The screen
 * @param width - How many pixels wide it is to be
 * @param height - How many pixels tall it is to be
 * @returns Null when the screen has the size, or an error if the renderer cannot draw, the screen is not one
 * of its own, or the size is not one a screen can have or is larger than the context draws to
 */
export function resizeScreen(renderer: IRenderer, screen: IScreen, width: number, height: number): TNullable<RendererError> {
  const [error, taken] = takeScreen(renderer, screen);

  if (error !== null) {
    return error;
  }

  const invalid = checkScreenSize(width, height, renderer.limits);

  if (invalid !== null) {
    return invalid;
  }

  if (screen.width !== width || screen.height !== height) {
    const [targetError, target] = createTarget(renderer.gl, width, height);

    if (targetError !== null) {
      return targetError;
    }

    deleteTarget(renderer.gl, taken[1]);

    screen.target = target;
    screen.width = width;
    screen.height = height;
  }

  return null;
}

/**
 * @description
 * Dispose of a screen: take what it is painted into off the graphics card. It cannot be painted or read after that.
 * A screen that is not one of the renderer's own, or was disposed of already, is left alone.
 *
 * @param renderer - The renderer
 * @param screen - The screen
 */
export function disposeScreen(renderer: IRenderer, screen: IScreen): void {
  const [, taken] = takeScreen(renderer, screen);

  if (!isNil(taken)) {
    deleteTarget(renderer.gl, taken[1]);
  }

  if (renderer.screens.delete(screen)) {
    screen.target = null;
  }
}

/**
 * @description
 * Say where in the buffer of quads the graphics card reads what is the same for the four corners of a quad,
 * from a quad on. WebGL2 has no way to start a draw call at a quad other than the first that is read.
 *
 * @param gl - The context
 * @param first - The first quad that is read
 */
function pointQuads(gl: WebGL2RenderingContext, first: number): void {
  const start = first * QUAD_BYTES;

  gl.vertexAttribPointer(EPaintAttribute.SPAN, 4, gl.FLOAT, false, QUAD_BYTES, start + SPAN_OFFSET * FLOAT_BYTES);
  gl.vertexAttribPointer(EPaintAttribute.ACROSS, 4, gl.FLOAT, false, QUAD_BYTES, start + ACROSS_OFFSET * FLOAT_BYTES);
  gl.vertexAttribPointer(EPaintAttribute.DOWN, 4, gl.FLOAT, false, QUAD_BYTES, start + DOWN_OFFSET * FLOAT_BYTES);
  gl.vertexAttribPointer(EPaintAttribute.SLANT, 4, gl.FLOAT, false, QUAD_BYTES, start + SLANT_OFFSET * FLOAT_BYTES);
  gl.vertexAttribPointer(EPaintAttribute.TINT, 4, gl.UNSIGNED_BYTE, false, QUAD_BYTES, start + TINT_OFFSET);
  // The four bytes that say how a quad is painted are small whole numbers, which the shader takes as they are.
  gl.vertexAttribIPointer(EPaintAttribute.MODE, 4, gl.BYTE, QUAD_BYTES, start + MODE_OFFSET);
}

/**
 * @description
 * Paint a display list on a screen the way the game's Direct3D 9 pass paints it, on the graphics card.
 * The screen is first set to one color throughout, then the list is painted over it command by command,
 * in the order of the list, by the rules of paintDisplayList of @satd/raster: the same pixels are covered,
 * and each reads its texture, is tinted and is blended as there.
 * Three things differ between Direct3D 9 and WebGL, and are settled so that the pixels come out the same.
 * Direct3D 9 counts the center of a pixel as a whole coordinate and WebGL as a half: each quad is drawn as
 * the pixels its rectangle covers by the rule of Direct3D 9, worked out beforehand, so no edge is left to WebGL.
 * WebGL counts the rows of a framebuffer from the bottom and textures have no way up: a row of the screen
 * is kept in the row of the same number, and every texture is read by the numbers of its texels.
 * The blending of a graphics card rounds as it stores: it is handed the color and the alpha of each pixel
 * unrounded, as floats of 32 bits, so the one rounding is its own.
 * What comes out equals the software paint wherever the arithmetic is exact: where pixels are covered,
 * flat colors, whole alphas, and what replaces what lies behind it. Where a texel is weighed between its
 * neighbors and blended, floats of 32 bits stand where the software paint has doubles, and a channel can come out
 * one level off where its exact value lies within a ten-thousandth of a level of halfway between two levels,
 * or within a thousandth where the texture or the screen is thousands of pixels a side.
 * A command whose texture is not held is skipped and reported, and the rest is painted.
 * Painting a list again writes over the buffers the last one was written into: no buffer is made,
 * here or on the graphics card, unless the list takes more quads than any before it.
 * See docs/rendering/sampling.md, and docs/rendering/order.md for the order of the list.
 *
 * @param renderer - The renderer
 * @param screen - The screen to paint on
 * @param list - The display list of the screen, laid out at the size of the screen
 * @param clear - The color the screen starts from, alpha included: the frame the game has drawn before the TextDraws
 * when it is opaque. Nothing at all if not given.
 * @param state - What the game's own drawing leaves set when the TextDraws start. A frame that shows the HUD if not given.
 * @returns How many quads and draw calls the list took and what was skipped, or an error if the renderer
 * cannot draw, the screen is not one of its own, or the context was lost while the list was painted
 */
export function paintScreen(renderer: IRenderer, screen: IScreen, list: IDisplayList, clear: TColor = 0x00000000, state: IFrameState = DEFAULT_FRAME_STATE): TResult<RendererError, IEncoding> {
  const { gl, frame } = renderer;
  const [error, taken] = takeScreen(renderer, screen);

  if (error !== null) {
    return [error, null];
  }

  const [resources, target] = taken;
  const encoding = encodeDisplayList(frame, list, renderer.textures, screen.width, screen.height, state);
  const alpha = clear & CHANNEL_MAX;

  gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer);
  gl.viewport(0, 0, screen.width, screen.height);
  gl.disable(gl.SCISSOR_TEST);
  gl.disable(gl.DEPTH_TEST);
  gl.disable(gl.STENCIL_TEST);
  gl.disable(gl.CULL_FACE);
  gl.disable(gl.DITHER);
  gl.disable(gl.RASTERIZER_DISCARD);
  gl.disable(gl.SAMPLE_COVERAGE);
  gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
  gl.colorMask(true, true, true, true);

  // A screen holds its colors multiplied by its alpha, each rounded as a surface of @satd/raster rounds it.
  gl.clearColor(blendChannel(clear >>> 24, 0, alpha) / CHANNEL_MAX, blendChannel((clear >>> 16) & CHANNEL_MAX, 0, alpha) / CHANNEL_MAX, blendChannel((clear >>> 8) & CHANNEL_MAX, 0, alpha) / CHANNEL_MAX, alpha / CHANNEL_MAX);
  gl.clear(gl.COLOR_BUFFER_BIT);

  // The alpha of a pixel ends as how much the pixel hides of what lies behind the screen, as in blendPixel of @satd/raster.
  gl.enable(gl.BLEND);
  gl.blendEquation(gl.FUNC_ADD);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  gl.useProgram(resources.paintProgram);
  gl.uniform2f(resources.paintSize, screen.width, screen.height);
  gl.bindVertexArray(resources.paintArray);
  gl.bindBuffer(gl.ARRAY_BUFFER, resources.quads);

  if (resources.quadBytes < frame.data.byteLength) {
    gl.bufferData(gl.ARRAY_BUFFER, frame.data.byteLength, gl.DYNAMIC_DRAW);
    resources.quadBytes = frame.data.byteLength;
  }

  // A length of zero would hand over every byte of the buffers, not none.
  if (encoding.quads > 0) {
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, frame.bytes, 0, encoding.quads * QUAD_BYTES);
  }

  // No unit is left with a texture that was dropped, or with a screen that is being painted.
  for (let unit = 0; unit < TEXTURE_UNITS; unit++) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, resources.blank);
  }

  frame.batches.forEach((batch, index) => {
    if (index < encoding.batches) {
      batch.textures.forEach((texture, unit) => {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, texture.handle);
      });

      pointQuads(gl, batch.first);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, batch.count);
    }
  });

  gl.bindVertexArray(null);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  // A context that is lost on the way drops what it is asked to paint from then on, without a word.
  const [lost] = takeResources(renderer);

  return lost === null ? [null, encoding] : [lost, null];
}

/**
 * @description
 * Read the pixels of a screen back from the graphics card, all of them or a part: to compare them,
 * to pick a color, or to save a picture.
 * They come as a surface of @satd/raster, with their colors multiplied by their alpha, so its helpers
 * take them as they are: toPlainPixels for an image file, compositeSurface to enlarge them.
 * Reading waits for the graphics card to finish what it was asked to paint.
 *
 * @param renderer - The renderer
 * @param screen - The screen to read
 * @param area - The part to read, in whole pixels from the top left corner of the screen. All of it if not given.
 * @returns The pixels of the part, row by row from the top left, or an error if the renderer cannot draw,
 * the screen is not one of its own, the part does not lie on the screen, or the context was lost while it was read
 */
export function readScreen(renderer: IRenderer, screen: IScreen, area: IRectangle = { left: 0, top: 0, right: screen.width, bottom: screen.height }): TResult<RendererError, ISurface> {
  const { gl } = renderer;
  const { left, top, right, bottom } = area;
  const [error, taken] = takeScreen(renderer, screen);

  if (error !== null) {
    return [error, null];
  }

  if (![left, top, right, bottom].every(Number.isInteger) || left < 0 || top < 0 || right > screen.width || bottom > screen.height || right <= left || bottom <= top) {
    return [new RendererError(ERendererErrorCode.INVALID_AREA, `The part from ${left}, ${top} to ${right}, ${bottom} is not a part of a screen of ${screen.width} by ${screen.height}`), null];
  }

  const [, target] = taken;
  const pixels = new Uint8Array((right - left) * (bottom - top) * BYTES_PER_PIXEL);

  // A row of the screen is the row of the same number of the framebuffer, so the rows come out from the top.
  gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer);
  gl.pixelStorei(gl.PACK_ALIGNMENT, 1);
  gl.readPixels(left, top, right - left, bottom - top, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  // A context that is lost hands no pixel over, and what was made to take them would pass for an empty screen.
  const [lost] = takeResources(renderer);

  return lost === null ? [null, { width: right - left, height: bottom - top, pixels }] : [lost, null];
}
