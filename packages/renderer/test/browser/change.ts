import type { IScreen as ILaidOutOn } from "@satd/layout";
import type { ITextDraw, TColor } from "@satd/model";
import type { IFrameState, ISurface } from "@satd/raster";

import type { IRenderer, IScreen } from "../../src/index.ts";
import type { IChangeOutcome } from "./harness.type.ts";

import { invariant, isDefined } from "@eoussama/core";
import { APPROXIMATE_FONT_DATA, EFontSheet } from "@satd/fonts";
import { EButton, layoutScreenFrom } from "@satd/layout";
import { EFont, isPreviewFont } from "@satd/model";
import { createSurface, DEFAULT_FRAME_STATE, ETextureAddress, paintDisplayList } from "@satd/raster";

import { createScreen, disposeScreen, dropPreview, dropSheet, dropSprite, paintScreen, readScreen, resizeScreen, restoreRenderer, uploadPreview, uploadSheet, uploadSprite } from "../../src/index.ts";
import { editDocument, randomTextDraw, SPRITE_NAMES } from "../builders/document.builder.ts";
import { createRandom, pick, randomPicture } from "../builders/scene.builder.ts";
import { compareSurfaces } from "./compare.ts";
import { waitFor } from "./lifetime.ts";
import { makeSheets } from "./scenes.ts";
import { dropTextures, expectDone, uploadTextures } from "./textures.ts";



/**
 * @description
 * The sizes a screen is given while it is painted
 */
const SIZES: ReadonlyArray<ILaidOutOn> = [{ width: 640, height: 448 }, { width: 320, height: 240 }, { width: 800, height: 600 }];

/**
 * @description
 * Read every pixel of a screen
 *
 * @param renderer - The renderer
 * @param screen - The screen
 * @returns The pixels
 */
function readWhole(renderer: IRenderer, screen: IScreen): ISurface {
  const [error, surface] = readScreen(renderer, screen);

  invariant(isDefined(surface), `the screen is read: ${error?.message}`);

  return surface;
}

/**
 * @description
 * Paint a screen step by step through a document that is edited at random, the way an editor does, and hold it after every step
 * to a screen the document is painted on afresh, bit by bit. On the way textures arrive, are replaced and go,
 * the screen starts from another color, is given another size, and the frame leaves other settings behind.
 * Once, the browser takes the context away and brings it back. The last picture is held to the software paint too.
 *
 * @param renderer - The renderer
 * @param canvas - The canvas the renderer draws on
 * @param seed - What the document and its edits are picked from
 * @param count - How many TextDraws the document starts with
 * @param steps - How many times it is edited
 * @returns What came of it
 */
export async function changeScreen(renderer: IRenderer, canvas: HTMLCanvasElement, seed: number, count: number, steps: number): Promise<IChangeOutcome> {
  const random = createRandom(seed);
  const loser = renderer.gl.getExtension("WEBGL_lose_context");
  const textures = {
    sheets: makeSheets(),
    sprites: new Map(SPRITE_NAMES.slice(0, -1).map((name, index) => [name, randomPicture(random, 8 << (index % 3), 8, index % 2 === 0)])),
    previews: new Map([["t1", randomPicture(random, 32, 32, true)]]),
    buttons: new Map([[EButton.UP, randomPicture(random, 16, 16, true)], [EButton.DOWN, randomPicture(random, 16, 16, true)]]),
  };
  const places: Array<string> = [];
  let size: ILaidOutOn = { width: 640, height: 448 };
  let clear: TColor = 0x2B4A3BFF;
  let state: IFrameState = DEFAULT_FRAME_STATE;
  let textdraws: ReadonlyArray<ITextDraw> = Array.from({ length: count }, (_, index) => randomTextDraw(random, `t${index}`, count > 200 && index < 210 ? { font: EFont.SPRITE } : {}));
  let layout = layoutScreenFrom(null, textdraws, APPROXIMATE_FONT_DATA, size);
  let whole = 0;
  let painted = 0;
  const past = [textdraws];
  const [, screen] = createScreen(renderer, size.width, size.height);

  invariant(isDefined(screen) && isDefined(loser), "the screen is created, and the context can be taken away");
  uploadTextures(renderer, textures);

  for (let step = 0; step < steps; step++) {
    const [error, encoding] = paintScreen(renderer, screen, layout.list, clear, state);
    const [, fresh] = createScreen(renderer, size.width, size.height);

    invariant(isDefined(encoding) && isDefined(fresh), `the screen is painted: ${error?.message}`);

    const [, afresh] = paintScreen(renderer, fresh, layout.list, clear, state);
    const comparison = compareSurfaces(readWhole(renderer, fresh), readWhole(renderer, screen));

    disposeScreen(renderer, fresh);
    painted += comparison.channels / 4;
    whole += encoding.quads;

    if (comparison.differing > 0 || encoding.quads !== afresh?.quads || encoding.skipped.length !== afresh.skipped.length) {
      places.push(`step ${step}: ${comparison.pixels} pixels differ, first at ${comparison.places[0]?.x}, ${comparison.places[0]?.y}; ${encoding.quads} quads and ${afresh?.quads}`);
    }

    textdraws = editDocument(random, textdraws, past, `n${step}`);
    past.push(textdraws);

    const choice = random();
    const name = pick(random, SPRITE_NAMES.slice(0, -1));
    const preview = textdraws.find(textdraw => isPreviewFont(textdraw.font));

    if (choice < 0.06) {
      textures.sprites.set(name, randomPicture(random, pick(random, [8, 16]), 8, random() < 0.5));
      expectDone(uploadSprite(renderer, name, textures.sprites.get(name)!));
    }
    else if (choice < 0.09) {
      textures.sprites.delete(name);
      expectDone(dropSprite(renderer, name));
    }
    else if (choice < 0.15 && isDefined(preview)) {
      textures.previews.set(preview.id, randomPicture(random, 32, 32, true));
      expectDone(uploadPreview(renderer, preview.id, textures.previews.get(preview.id)!));
    }
    else if (choice < 0.17 && isDefined(preview)) {
      textures.previews.delete(preview.id);
      expectDone(dropPreview(renderer, preview.id));
    }
    else if (choice < 0.19) {
      expectDone(dropSheet(renderer, EFontSheet.FONT1));
      expectDone(paintScreen(renderer, screen, layout.list, clear, state)[0]);
      expectDone(uploadSheet(renderer, EFontSheet.FONT1, textures.sheets.get(EFontSheet.FONT1)!));
    }
    else if (choice < 0.23) {
      clear = pick(random, [0x00000000, 0x2B4A3BFF, 0x10203080, 0xFFFFFFFF]);
    }
    else if (choice < 0.26) {
      state = { blending: random() < 0.5, address: pick(random, [ETextureAddress.CLAMP, ETextureAddress.WRAP]) };
    }
    else if (choice < 0.28) {
      size = pick(random, SIZES);
      expectDone(resizeScreen(renderer, screen, size.width, size.height));
    }

    if (step === Math.floor(steps / 2)) {
      const lost = waitFor(canvas, "webglcontextlost");

      loser.loseContext();
      await lost;

      const restored = waitFor(canvas, "webglcontextrestored");

      loser.restoreContext();
      await restored;
      expectDone(restoreRenderer(renderer));
      uploadTextures(renderer, textures);
    }

    layout = layoutScreenFrom(layout, textdraws, APPROXIMATE_FONT_DATA, size);
  }

  const [, surface] = createSurface(size.width, size.height, clear);
  const [lastError] = paintScreen(renderer, screen, layout.list, clear, state);

  invariant(isDefined(surface) && lastError === null, `the last picture is painted: ${lastError?.message}`);

  const [, painting] = paintDisplayList(surface, layout.list, textures, state);

  invariant(isDefined(painting), "the software paint paints it");

  const software = compareSurfaces(painting.surface, readWhole(renderer, screen));

  disposeScreen(renderer, screen);
  dropTextures(renderer, textures);

  return { steps, pixels: painted, quads: whole, places, software };
}
