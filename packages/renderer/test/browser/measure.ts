import type { IRenderer } from "../../src/index.ts";
import type { IScene } from "../builders/scene.builder.ts";
import type { IMeasurement } from "./harness.type.ts";

import { invariant, isDefined } from "@eoussama/core";
import { EFontSheet } from "@satd/fonts";
import { createSurface, paintDisplayList } from "@satd/raster";

import { createFrame, createScreen, disposeScreen, drawView, encodeDisplayList, paintScreen, readScreen } from "../../src/index.ts";
import { boxOf, glyphOf, listOf, rectangleOf, spriteOf } from "../builders/command.builder.ts";
import { createRandom, pick, randomColor, randomPicture, sceneOf } from "../builders/scene.builder.ts";
import { SCENES } from "./scenes.ts";
import { dropTextures, expectDone, uploadTextures } from "./textures.ts";



/**
 * @description
 * How many times each part is timed. The middle one of the times is kept.
 */
const RUNS = 3;

/**
 * @description
 * The zooms a painted screen is shown at to time the view
 */
const ZOOMS = [0.25, 1, 4];

/**
 * @description
 * Make a screen of 1920 by 1080 that is as full as a list of a length makes it: small glyphs of the two sheets
 * in runs, as text is painted, with a box now and then and sprites of four textures
 *
 * @param commands - How many commands the list holds
 * @returns The scene
 */
function makeCrowd(commands: number): IScene {
  const random = createRandom(commands);
  const sheets = SCENES["text-1920x1080"]().textures.sheets;
  const names = ["a", "b", "c", "d"];
  const list = listOf(Array.from({ length: commands }, (_, index) => {
    const left = random() * 1930 - 5;
    const top = random() * 1090 - 5;
    const kind = index % 100;

    if (kind === 0) {
      return boxOf(rectangleOf(left, top, left + random() * 200, top + random() * 60), randomColor(random));
    }

    if (kind === 50 || kind === 51) {
      return spriteOf(rectangleOf(left, top, left + 16 + random() * 48, top + 16 + random() * 48), randomColor(random), pick(random, names));
    }

    const column = Math.floor(random() * 16) / 16;
    const row = Math.floor(random() * 12) / 12.8;

    return glyphOf(rectangleOf(left, top, left + 6 + random() * 12, top + 5 + random() * 10), { left: column, right: column + 0.0615, top: row + 0.0021, bottomLeft: row + 0.076_025, bottomRight: row + 0.076_025 }, randomColor(random), index % 2000 < 1000 ? EFontSheet.FONT1 : EFontSheet.FONT2);
  }));

  return sceneOf(1920, 1080, list, { sheets, sprites: new Map(names.map(name => [`test:${name}`, randomPicture(random, 64, 64, true)])) }, undefined, 0x101010FF);
}

/**
 * @description
 * Time something a few times and keep the middle one of the times
 *
 * @param run - What to time
 * @returns The middle one of the times, in milliseconds
 */
function time(run: () => void): number {
  const times = Array.from({ length: RUNS }, () => {
    const start = performance.now();

    run();

    return performance.now() - start;
  });

  return times.toSorted((one, other) => one - other).at(Math.floor(RUNS / 2)) ?? 0;
}

/**
 * @description
 * Time the renderer on a screen of 1920 by 1080 with a display list of a length: writing the list into buffers,
 * painting it, painting it again after one command changed, and showing the painted screen at a few zooms. The graphics card is made to finish by reading
 * one pixel back, since it otherwise draws when it likes.
 *
 * @param renderer - The renderer
 * @param canvas - The canvas the renderer draws on
 * @param commands - How many commands the list holds
 * @returns How long each part takes
 */
export function measure(renderer: IRenderer, canvas: HTMLCanvasElement, commands: number): IMeasurement {
  const scene = makeCrowd(commands);
  const frame = createFrame();
  const [, screen] = createScreen(renderer, scene.width, scene.height);
  const [, surface] = createSurface(scene.width, scene.height, scene.clear);

  invariant(isDefined(screen) && isDefined(surface), "the screen and the surface are created");

  canvas.width = 1920;
  canvas.height = 1080;
  uploadTextures(renderer, scene.textures);

  const [, encoding] = paintScreen(renderer, screen, scene.list, scene.clear);

  invariant(isDefined(encoding), "the screen is painted");

  const pixel = { left: 0, top: 0, right: 1, bottom: 1 };
  const softwareStart = performance.now();

  paintDisplayList(surface, scene.list, scene.textures);

  const softwareTime = performance.now() - softwareStart;
  const encodeTime = time(() => encodeDisplayList(frame, scene.list, renderer.textures, scene.width, scene.height));


  // A screen that starts from another color each time is painted whole each time.
  let color = 0;
  const paintWhole = (): void => {
    color = (color + 0x100) & 0xFF00;
    paintScreen(renderer, screen, scene.list, (scene.clear | color) >>> 0);
  };

  // A box is moved a pixel each time, in the middle of the list.
  const middle = Math.floor(commands / 200) * 100;
  let shift = 0;
  const paintChange = (): void => {
    shift++;
    paintScreen(renderer, screen, listOf(scene.list.commands.with(middle, boxOf(rectangleOf(600 + shift, 500, 700 + shift, 530), 0xFF000080))), (scene.clear | color) >>> 0);
  };
  const finish = (run: () => void) => (): void => {
    run();
    readScreen(renderer, screen, pixel);
  };
  const paintTime = time(paintWhole);
  const finishTime = time(finish(paintWhole));

  paintChange();

  const changeTime = time(paintChange);
  const changeFinishTime = time(finish(paintChange));
  const views = ZOOMS.map(zoom => ({
    zoom,
    time: time(() => {
      expectDone(drawView(renderer, { camera: { x: 0, y: 0, zoom }, viewport: { width: 1920, height: 1080 }, background: 0x101418FF, layers: [{ screen, rect: { x: 0, y: 0, width: 1920, height: 1080 } }], checkerboard: null, grid: null }));
      renderer.gl.readPixels(0, 0, 1, 1, renderer.gl.RGBA, renderer.gl.UNSIGNED_BYTE, new Uint8Array(4));
    }),
  }));

  disposeScreen(renderer, screen);
  dropTextures(renderer, scene.textures);

  return { commands, quads: encoding.quads, drawCalls: encoding.batches, encodeTime, paintTime, finishTime, changeTime, changeFinishTime, softwareTime, views };
}
