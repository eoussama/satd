import type { IRenderer, IView } from "../../src/index.ts";
import type { ILimitOutcome, ILossOutcome, IResizeOutcome } from "./harness.type.ts";

import { invariant, isDefined } from "@eoussama/core";
import { EFontSheet } from "@satd/fonts";
import { createSurface, paintDisplayList } from "@satd/raster";

import { createScreen, disposeRenderer, disposeScreen, drawView, paintScreen, readScreen, resizeScreen, restoreRenderer, uploadSheet } from "../../src/index.ts";
import { boxOf, listOf, rectangleOf } from "../builders/command.builder.ts";
import { sheetOf } from "../builders/texture.builder.ts";
import { compareSurfaces } from "./compare.ts";
import { SCENES } from "./scenes.ts";
import { dropTextures, expectDone, uploadTextures } from "./textures.ts";
import { readCanvas } from "./view.ts";



/**
 * @description
 * Wait for the canvas to say something of its context
 *
 * @param canvas - The canvas
 * @param event - What it is to say: that its context is lost, or that it is restored
 * @returns A promise that settles when it says so
 */
export function waitFor(canvas: HTMLCanvasElement, event: "webglcontextlost" | "webglcontextrestored"): Promise<void> {
  return new Promise((resolve) => {
    canvas.addEventListener(event, (told) => {
      // A canvas whose lost context is left to the browser never gets it back.
      // The browser only lets the context be brought back once it is done telling of the loss, so the wait ends later.
      told.preventDefault();
      setTimeout(resolve);
    }, { once: true });
  });
}

/**
 * @description
 * Take the context of the renderer away in the middle of a paint and bring it back, the way a browser does
 * when the graphics card is taken from the page, and see what the renderer answers on the way
 *
 * @param renderer - The renderer
 * @param canvas - The canvas the renderer draws on
 * @returns What it answered, and how what it draws afterwards compares with what it drew before
 */
export async function loseContext(renderer: IRenderer, canvas: HTMLCanvasElement): Promise<ILossOutcome> {
  const scene = SCENES["sprite-blending"]();
  const loser = renderer.gl.getExtension("WEBGL_lose_context");
  const [, screen] = createScreen(renderer, scene.width, scene.height);

  invariant(isDefined(screen) && isDefined(loser), "the screen is created, and the context can be taken away");

  const view: IView = { camera: { x: -8, y: -6, zoom: 4 }, viewport: { width: canvas.width, height: canvas.height }, background: 0x101418FF, layers: [{ screen, rect: { x: 0, y: 0, width: scene.width, height: scene.height } }], checkerboard: null, grid: null };

  uploadTextures(renderer, scene.textures);
  paintScreen(renderer, screen, scene.list, scene.clear, scene.state);
  drawView(renderer, view);

  const [, before] = readScreen(renderer, screen);
  const shownBefore = readCanvas(renderer.gl);
  const lost = waitFor(canvas, "webglcontextlost");
  const { gl } = renderer;
  const draw = gl.drawArraysInstanced.bind(gl);

  // The context is taken away in the middle of a paint, right before its first draw call.
  gl.drawArraysInstanced = (...call) => {
    loser.loseContext();
    draw(...call);
  };

  // Painted from another color, the whole screen is painted again: the same picture would take no draw call.
  const midway = String(paintScreen(renderer, screen, scene.list, 0x112233FF, scene.state)[0]?.code);

  Reflect.deleteProperty(gl, "drawArraysInstanced");
  await lost;

  const whileLost = [
    paintScreen(renderer, screen, scene.list)[0]?.code,
    readScreen(renderer, screen)[0]?.code,
    uploadSheet(renderer, EFontSheet.FONT1, sheetOf(1, 1, [255]))?.code,
    createScreen(renderer, 64, 64)[0]?.code,
    drawView(renderer, view)?.code,
  ].map(String);
  const restored = waitFor(canvas, "webglcontextrestored");

  loser.restoreContext();
  await restored;

  const beforeRestore = String(paintScreen(renderer, screen, scene.list)[0]?.code);
  const error = restoreRenderer(renderer);
  const [, kept] = readScreen(renderer, screen);
  const [, bare] = paintScreen(renderer, screen, scene.list, scene.clear, scene.state);

  uploadTextures(renderer, scene.textures);
  paintScreen(renderer, screen, scene.list, scene.clear, scene.state);
  drawView(renderer, view);

  const [, after] = readScreen(renderer, screen);

  invariant(isDefined(before) && isDefined(kept) && isDefined(bare) && isDefined(after), `the renderer draws again once it is restored: ${error?.message}`);

  return {
    midway,
    whileLost,
    beforeRestore,
    restored: String(error?.message),
    skippedWithoutTextures: bare.skipped.length,
    keptPixels: kept.pixels.filter(value => value !== 0).length,
    afterwards: compareSurfaces(before, after),
    shownAfterwards: compareSurfaces(shownBefore, readCanvas(renderer.gl)),
  };
}

/**
 * @description
 * Paint a screen at one resolution, give it a larger one, and paint it again there: the way a screen follows
 * the resolution a user picks
 *
 * @param renderer - The renderer
 * @returns What the screen held on the way
 */
export function resize(renderer: IRenderer): IResizeOutcome {
  const small = SCENES["sprite-blending"]();
  const large = SCENES.fractions();
  const [, screen] = createScreen(renderer, small.width, small.height);
  const [, surface] = createSurface(large.width, large.height, large.clear);

  invariant(isDefined(screen) && isDefined(surface), "the screen and the surface are created");

  uploadTextures(renderer, small.textures);
  paintScreen(renderer, screen, small.list, small.clear, small.state);
  dropTextures(renderer, small.textures);
  expectDone(resizeScreen(renderer, screen, large.width, large.height));

  const [, kept] = readScreen(renderer, screen);

  uploadTextures(renderer, large.textures);
  paintScreen(renderer, screen, large.list, large.clear, large.state);
  dropTextures(renderer, large.textures);

  const [, painted] = readScreen(renderer, screen);
  const [, painting] = paintDisplayList(surface, large.list, large.textures, large.state);

  expectDone(resizeScreen(renderer, screen, large.width, large.height));

  const [, same] = readScreen(renderer, screen);

  invariant(isDefined(kept) && isDefined(painted) && isDefined(painting) && isDefined(same), "the screen is read back at its larger size");

  disposeScreen(renderer, screen);

  return {
    keptPixels: kept.pixels.filter(value => value !== 0).length,
    size: [kept.width, kept.height],
    afterwards: compareSurfaces(painting.surface, painted),
    changedBySameSize: compareSurfaces(painted, same).differing,
  };
}

/**
 * @description
 * Ask the renderer for more than its context can do, then dispose of it
 *
 * @param renderer - The renderer
 * @param canvas - The canvas the renderer draws on
 * @returns What it answered
 */
export function exhaust(renderer: IRenderer, canvas: HTMLCanvasElement): ILimitOutcome {
  const { textureSize, screenWidth } = renderer.limits;
  const wideTexture = String(uploadSheet(renderer, EFontSheet.FONT1, { width: textureSize + 1, height: 1, alpha: new Uint8Array(textureSize + 1), pixels: null })?.code);
  const wideScreen = String(createScreen(renderer, screenWidth + 1, 1)[0]?.code);
  const [widestError, widest] = createScreen(renderer, screenWidth, 2);
  const [, small] = createScreen(renderer, 8, 8);

  invariant(isDefined(widest) && isDefined(small), `the widest screen is created: ${widestError?.message}`);

  // A box over the whole of the widest screen, read back at its far end.
  const [paintError] = paintScreen(renderer, widest, listOf([boxOf(rectangleOf(0, 0, screenWidth, 2), 0x336699FF)]));
  const [readError, corner] = readScreen(renderer, widest, { left: screenWidth - 1, top: 1, right: screenWidth, bottom: 2 });
  const view: IView = { camera: { x: 0, y: 0, zoom: 1 }, viewport: { width: screenWidth + 1000, height: 8 }, background: 0x101418FF, layers: [{ screen: small, rect: { x: 0, y: 0, width: 8, height: 8 } }], checkerboard: null, grid: null };

  canvas.width = screenWidth + 1000;
  canvas.height = 8;

  const wideCanvas = [renderer.gl.drawingBufferWidth, String(drawView(renderer, view)?.message)] as const;

  disposeScreen(renderer, small);
  disposeRenderer(renderer);

  return {
    textureSize,
    screenWidth,
    wideTexture,
    wideScreen,
    widestScreen: String(paintError?.message ?? readError?.message ?? (corner?.pixels.join(" ") === "51 102 153 255" ? undefined : `the far corner holds ${corner?.pixels.join(" ")}`)),
    wideCanvas,
    onceDisposed: [
      paintScreen(renderer, widest, listOf([]))[0]?.code,
      uploadSheet(renderer, EFontSheet.FONT1, sheetOf(1, 1, [255]))?.code,
      createScreen(renderer, 64, 64)[0]?.code,
      drawView(renderer, view)?.code,
      restoreRenderer(renderer)?.code,
    ].map(String),
  };
}
