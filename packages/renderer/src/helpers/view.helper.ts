import type { TNullable } from "@eoussama/core";
import type { TColor } from "@satd/model";

import type { ILayer, IRenderer, IView } from "../types/index.ts";

import { isNil } from "@eoussama/core";
import { blendChannel, CHANNEL_MAX } from "@satd/raster";
import { toClipMatrix } from "@satd/viewport";

import { ERendererErrorCode } from "../enums/index.ts";
import { RendererError } from "../errors/index.ts";
import { writePlace } from "./axis.helper.ts";
import { placeLayer } from "./placement.helper.ts";
import { takeResources } from "./renderer.helper.ts";



/**
 * @description
 * Take a color apart into its four channels as a canvas holds them: from 0 to 1, with its red, its green
 * and its blue multiplied by its alpha, each rounded as a surface of @satd/raster rounds it
 *
 * @param color - The color
 * @returns Its red, green, blue and alpha
 */
export function toCanvasColor(color: TColor): readonly [number, number, number, number] {
  const alpha = color & CHANNEL_MAX;

  return [
    blendChannel(color >>> 24, 0, alpha) / CHANNEL_MAX,
    blendChannel((color >>> 16) & CHANNEL_MAX, 0, alpha) / CHANNEL_MAX,
    blendChannel((color >>> 8) & CHANNEL_MAX, 0, alpha) / CHANNEL_MAX,
    alpha / CHANNEL_MAX,
  ];
}

/**
 * @description
 * Draw the world on the canvas as a camera shows it: the background, then each game screen where it sits.
 * The size of the canvas is taken from its drawing buffer as it is, so the canvas is resized by whoever owns it,
 * and a drawing buffer the browser made smaller than it was asked for is drawn to at the size it has.
 * A screen is shown by what its pixels are, not painted again:
 * where a pixel of it takes a whole number of device pixels, each device pixel shows the one pixel of the screen
 * its center falls in, so the pixels of the game are clean rectangles with hard edges that can be told apart;
 * at any other size, each device pixel shows the average of all of the screen that lies under it, weighed by area,
 * so nothing of the screen is skipped when it is shown small, and when it is magnified by a number that is not whole
 * every pixel of the game keeps its size, with the device pixels that lie across two of them showing both.
 * At a zoom that gives every pixel of a screen a whole number of device pixels, or every device pixel a whole number
 * of pixels of the screen, the screen is moved onto the nearest device pixel. At any other zoom it stays
 * where the camera puts it, and follows the camera by fractions of a device pixel. Either way nothing shimmers
 * as the camera moves: a stroke one pixel wide is as wide and as bright wherever it lands.
 * A screen shows the canvas behind it where it hides only a part of what lies behind it, or the checkerboard
 * when there is one. The pixel grid, when there is one, lies over a screen whose pixels are large enough,
 * and never over one that is reduced.
 * The pixels of a screen are not read back: a view of them takes one draw call a screen, however many commands painted it.
 *
 * @param renderer - The renderer
 * @param view - What to draw: the camera, the background, and the screens with where each sits in the world
 * @returns Null when the canvas is drawn, or an error if the renderer cannot draw, a screen is not one of its own,
 * or the context was lost while the canvas was drawn
 */
export function drawView(renderer: IRenderer, view: IView): TNullable<RendererError> {
  const { gl, screens, places } = renderer;
  const { camera, viewport, background, layers, checkerboard, grid } = view;
  const [error, resources] = takeResources(renderer);

  if (error !== null) {
    return error;
  }

  const shown: Array<readonly [ILayer, WebGLTexture]> = [];

  // Nothing is drawn unless every screen of the view can be.
  for (const layer of layers) {
    if (!screens.has(layer.screen) || isNil(layer.screen.target)) {
      return new RendererError(ERendererErrorCode.UNKNOWN_SCREEN, "A screen of the view was not made by this renderer, or was disposed of");
    }

    shown.push([layer, layer.screen.target.texture]);
  }

  const { viewUniforms } = resources;
  const width = gl.drawingBufferWidth;
  const height = gl.drawingBufferHeight;
  const matrix = toClipMatrix(camera, viewport);

  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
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
  gl.clearColor(...toCanvasColor(background));
  gl.clear(gl.COLOR_BUFFER_BIT);

  // A screen holds its colors multiplied by its alpha, and so does the canvas.
  gl.enable(gl.BLEND);
  gl.blendEquation(gl.FUNC_ADD);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  gl.useProgram(resources.viewProgram);
  gl.bindVertexArray(resources.viewArray);
  gl.activeTexture(gl.TEXTURE0);
  gl.uniform2i(viewUniforms.canvas, width, height);
  gl.uniform4f(viewUniforms.light, ...toCanvasColor(checkerboard?.light ?? 0));
  gl.uniform4f(viewUniforms.dark, ...toCanvasColor(checkerboard?.dark ?? 0));

  // A square of the checkerboard is a whole number of device pixels wide, and at least one.
  gl.uniform1i(viewUniforms.square, isNil(checkerboard) ? 0 : Math.max(Math.round(checkerboard.size * width / viewport.width), 1));

  for (const [layer, texture] of shown) {
    const placement = placeLayer(matrix, layer.rect, layer.screen.width, layer.screen.height, width, height);

    if (placement !== null) {
      const { origin, scale, bounds } = placement;
      const hasGrid = !isNil(grid) && Math.min(scale.x, scale.y) >= Math.max(grid.from, 1);

      // Where on the screen the first device pixel that is drawn starts, and how far further each next one does.
      writePlace(places, 0, (bounds.left - origin.x) / scale.x, 1 / scale.x);
      writePlace(places, 4, (bounds.top - origin.y) / scale.y, 1 / scale.y);

      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform4f(viewUniforms.bounds, bounds.left, bounds.top, bounds.right, bounds.bottom);
      gl.uniform2i(viewUniforms.first, bounds.left, bounds.top);
      gl.uniform2i(viewUniforms.anchor, Math.floor(origin.x), Math.floor(origin.y));
      gl.uniform4fv(viewUniforms.across, places, 0, 4);
      gl.uniform4fv(viewUniforms.down, places, 4, 4);
      gl.uniform2f(viewUniforms.scale, scale.x, scale.y);
      gl.uniform4f(viewUniforms.grid, ...toCanvasColor(hasGrid ? grid.color : 0));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  }

  gl.bindVertexArray(null);

  // A context that is lost on the way drops what it is asked to draw from then on, without a word.
  return takeResources(renderer)[0];
}
