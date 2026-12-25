import type { ISurface } from "@satd/raster";

import type { ILayer, IRenderer } from "../../src/index.ts";
import type { IShownScreen } from "../doubles/view.double.ts";
import type { IViewCase, IViewOutcome } from "./harness.type.ts";

import { invariant, isDefined, isNil } from "@eoussama/core";
import { BYTES_PER_PIXEL, compositeSurface, createSurface } from "@satd/raster";
import { toClipMatrix } from "@satd/viewport";

import { createScreen, disposeScreen, drawView, paintScreen, placeLayer, readScreen, toCanvasColor } from "../../src/index.ts";
import { showScreens } from "../doubles/view.double.ts";
import { compareSurfaces } from "./compare.ts";
import { SCENES } from "./scenes.ts";
import { dropTextures, expectDone, uploadTextures } from "./textures.ts";



/**
 * @description
 * Read the pixels of the canvas back, row by row from the top. WebGL hands them over from the bottom row up.
 *
 * @param gl - The context of the canvas
 * @returns The pixels of the canvas as a surface
 */
export function readCanvas(gl: WebGL2RenderingContext): ISurface {
  const width = gl.drawingBufferWidth;
  const height = gl.drawingBufferHeight;
  const upward = new Uint8Array(width * height * BYTES_PER_PIXEL);
  const pixels = new Uint8Array(upward.length);

  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, upward);

  for (let row = 0; row < height; row++) {
    pixels.set(upward.subarray((height - 1 - row) * width * BYTES_PER_PIXEL, (height - row) * width * BYTES_PER_PIXEL), row * width * BYTES_PER_PIXEL);
  }

  return { width, height, pixels };
}

/**
 * @description
 * Boil the pixels of a surface down to one number, by the hash known as FNV-1a
 *
 * @param surface - The surface
 * @returns The number, the same for the same pixels
 */
function digest(surface: ISurface): number {
  return surface.pixels.reduce((hash, value) => Math.imul(hash ^ value, 0x01000193) >>> 0, 0x811C9DC5);
}

/**
 * @description
 * Draw a view on the canvas, and compare the canvas with what the arithmetic of the shader gives in doubles.
 * The screens of the view are painted by the renderer and read back, so what is compared is how they are shown.
 *
 * @param renderer - The renderer
 * @param canvas - The canvas the renderer draws on
 * @param view - The view
 * @returns How the canvas compares
 */
export function showView(renderer: IRenderer, canvas: HTMLCanvasElement, view: IViewCase): IViewOutcome {
  const { camera, viewport, ratio, background, checkerboard, grid, enlargement } = view;
  const layers: Array<ILayer> = [];
  const surfaces: Array<ISurface> = [];

  canvas.width = Math.round(viewport.width * ratio);
  canvas.height = Math.round(viewport.height * ratio);

  for (const { scene: name, rect } of view.screens) {
    const scene = SCENES[name]();
    const [, screen] = createScreen(renderer, scene.width, scene.height);

    invariant(isDefined(screen), "the screen of the scene is created");

    uploadTextures(renderer, scene.textures);
    paintScreen(renderer, screen, scene.list, scene.clear, scene.state);
    dropTextures(renderer, scene.textures);

    const [, surface] = readScreen(renderer, screen);

    invariant(isDefined(surface), "the screen is read back");

    layers.push({ screen, rect });
    surfaces.push(surface);
  }

  const start = performance.now();

  expectDone(drawView(renderer, { camera, viewport, background, layers, checkerboard, grid }));

  const shown = readCanvas(renderer.gl);
  const time = performance.now() - start;
  const matrix = toClipMatrix(camera, viewport);
  const [, blank] = createSurface(shown.width, shown.height, background);
  const [first] = surfaces;

  invariant(isDefined(blank) && isDefined(first), "the view has a canvas and a screen");

  const screens = layers.flatMap((layer, index): Array<IShownScreen> => {
    const placement = placeLayer(matrix, layer.rect, layer.screen.width, layer.screen.height, shown.width, shown.height);
    const surface = surfaces[index];
    const hasGrid = !isNil(grid) && !isNil(placement) && Math.min(placement.scale.x, placement.scale.y) >= Math.max(grid.from, 1);

    return isNil(placement) || isNil(surface) ? [] : [{ surface, placement, grid: hasGrid ? toCanvasColor(grid.color) : null }];
  });
  const expected = showScreens(shown.width, shown.height, toCanvasColor(background), screens, isNil(checkerboard)
    ? null
    : { light: toCanvasColor(checkerboard.light), dark: toCanvasColor(checkerboard.dark), square: Math.max(Math.round(checkerboard.size * ratio), 1) });
  const [, enlarged] = isNil(enlargement) ? [null, null] : compositeSurface(blank, first, enlargement.scale, enlargement.left, enlargement.top);

  layers.forEach(layer => disposeScreen(renderer, layer.screen));

  return {
    ...compareSurfaces({ ...shown, pixels: expected }, shown),
    width: shown.width,
    height: shown.height,
    drawn: compareSurfaces(blank, shown).pixels,
    enlarged: isNil(enlarged) ? null : compareSurfaces(enlarged, shown),
    digest: digest(shown),
    light: shown.pixels.reduce((sum, value) => sum + value, 0),
    time,
  };
}
