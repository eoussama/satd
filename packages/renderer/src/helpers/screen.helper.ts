import type { TNullable, TResult } from "@eoussama/core";
import type { IDisplayList, IRectangle } from "@satd/layout";
import type { TColor } from "@satd/model";
import type { IFrameState, ISurface } from "@satd/raster";

import type { IEncoding, IRenderer, IResources, IScreen, IScreenTarget } from "../types/index.ts";

import { isNil } from "@eoussama/core";
import { blendChannel, BYTES_PER_PIXEL, CHANNEL_MAX, DEFAULT_FRAME_STATE } from "@satd/raster";

import { ERendererErrorCode } from "../enums/index.ts";
import { RendererError } from "../errors/index.ts";
import { drawBlocks, dropBlock, sendBlock } from "./block.helper.ts";
import { checkScreenSize } from "./limit.helper.ts";
import { createPainting, describePainting, updatePainting } from "./painting.helper.ts";
import { takeResources } from "./renderer.helper.ts";
import { createTarget, deleteTarget } from "./target.helper.ts";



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

  const screen: IScreen = { width, height, target, painting: createPainting() };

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

    // Which pixels a quad covers was worked out for the size the screen had.
    dropPainting(renderer.gl, screen);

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
    dropPainting(renderer.gl, screen);
  }

  if (renderer.screens.delete(screen)) {
    screen.target = null;
  }
}

/**
 * @description
 * Forget what a screen was painted from, and take what the graphics card holds of it off it
 *
 * @param gl - The context
 * @param screen - The screen
 */
function dropPainting(gl: WebGL2RenderingContext, screen: IScreen): void {
  screen.painting.blocks.forEach(block => dropBlock(gl, block));
  screen.painting = createPainting();
}

/**
 * @description
 * Set the pixels of a screen that are to be painted to the color the screen starts from, and keep every other one from being painted.
 * One part of a screen is held by a scissor. Several are marked in the stencil that lies beside the pixels, so that
 * all of them are painted at once, and pixels between them, which may be most of the screen, cost next to nothing.
 *
 * @param gl - The context, which draws to the screen
 * @param areas - The parts that are to be painted, or null for the whole screen
 */
function startAreas(gl: WebGL2RenderingContext, areas: TNullable<ReadonlyArray<IRectangle>>): void {
  if (isNil(areas)) {
    gl.clear(gl.COLOR_BUFFER_BIT);

    return;
  }

  const isMarked = areas.length > 1;

  if (isMarked) {
    gl.stencilMask(0xFF);
    gl.clearStencil(0);
    gl.clear(gl.STENCIL_BUFFER_BIT);
    gl.clearStencil(1);
  }

  // A row of the screen is the row of the same number of the framebuffer.
  gl.enable(gl.SCISSOR_TEST);

  for (const { left, top, right, bottom } of areas) {
    gl.scissor(left, top, right - left, bottom - top);
    gl.clear(isMarked ? gl.COLOR_BUFFER_BIT | gl.STENCIL_BUFFER_BIT : gl.COLOR_BUFFER_BIT);
  }

  if (isMarked) {
    gl.disable(gl.SCISSOR_TEST);
    gl.enable(gl.STENCIL_TEST);
    gl.stencilFunc(gl.EQUAL, 1, 0xFF);
    gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
  }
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
 * Painting a screen again costs what is no longer the same: the runs of the list, as getRuns of @satd/layout tells them,
 * that are not the ones the screen was painted from the last time, or that read another texture now, or that are painted
 * under other settings. Only their quads are worked out and handed to the graphics card, and only the pixels they cover
 * and covered are painted, from the color the screen starts from up, with every quad that reaches into them.
 * Any other pixel is covered by the same quads in the same order as before. What the graphics card makes of a pixel follows
 * from those alone, so it holds already what painting the whole screen would give it, to the last bit.
 * A list that is changed in place, and not made anew, is not seen to be another.
 * See docs/rendering/sampling.md, and docs/rendering/order.md for the order of the list.
 *
 * @param renderer - The renderer
 * @param screen - The screen to paint on
 * @param list - The display list of the screen, laid out at the size of the screen
 * @param clear - The color the screen starts from, alpha included: the frame the game has drawn before the TextDraws
 * when it is opaque. Nothing at all if not given.
 * @param state - What the game's own drawing leaves set when the TextDraws start. A frame that shows the HUD if not given.
 * @returns How many quads and draw calls the list takes and what was skipped, or an error if the renderer
 * cannot draw, the screen is not one of its own, or the context was lost while the list was painted
 */
export function paintScreen(renderer: IRenderer, screen: IScreen, list: IDisplayList, clear: TColor = 0x00000000, state: IFrameState = DEFAULT_FRAME_STATE): TResult<RendererError, IEncoding> {
  const { gl } = renderer;
  const { width, height, painting } = screen;
  const [error, taken] = takeScreen(renderer, screen);

  if (error !== null) {
    return [error, null];
  }

  const [resources, target] = taken;
  const change = updatePainting(painting, renderer.spare, list, renderer.textures, width, height, state);
  const isKept = painting.target === target && painting.clear === clear;

  renderer.spare = change.spare;
  painting.target = target;
  painting.clear = clear;
  change.dropped.forEach(block => dropBlock(gl, block));
  painting.blocks.forEach(block => sendBlock(gl, resources, block));

  // A list that covers the same pixels with the same quads leaves the picture as it is.
  if (!isKept || change.areas === null || change.areas.length > 0) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer);
    gl.viewport(0, 0, width, height);
    gl.disable(gl.SCISSOR_TEST);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.STENCIL_TEST);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.DITHER);
    gl.disable(gl.RASTERIZER_DISCARD);
    gl.disable(gl.SAMPLE_COVERAGE);
    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    gl.colorMask(true, true, true, true);

    // The alpha of a pixel ends as how much the pixel hides of what lies behind the screen, as in blendPixel of @satd/raster.
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    // A screen holds its colors multiplied by its alpha, each rounded as a surface of @satd/raster rounds it.
    const alpha = clear & CHANNEL_MAX;

    gl.clearColor(blendChannel(clear >>> 24, 0, alpha) / CHANNEL_MAX, blendChannel((clear >>> 16) & CHANNEL_MAX, 0, alpha) / CHANNEL_MAX, blendChannel((clear >>> 8) & CHANNEL_MAX, 0, alpha) / CHANNEL_MAX, alpha / CHANNEL_MAX);

    gl.useProgram(resources.paintProgram);
    gl.uniform2f(resources.paintSize, width, height);

    const areas = isKept ? change.areas : null;

    startAreas(gl, areas);
    drawBlocks(gl, resources, painting.blocks, areas);
    gl.disable(gl.SCISSOR_TEST);
    gl.disable(gl.STENCIL_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  // A context that is lost on the way drops what it is asked to paint from then on, without a word.
  const [lost] = takeResources(renderer);

  return lost === null ? [null, describePainting(painting)] : [lost, null];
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
