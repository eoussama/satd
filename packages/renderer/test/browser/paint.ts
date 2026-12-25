import type { IRenderer } from "../../src/index.ts";
import type { IPaintOutcome } from "./harness.type.ts";
import type { TSceneName } from "./names.ts";

import { invariant, isDefined } from "@eoussama/core";
import { createSurface, paintDisplayList } from "@satd/raster";

import { createScreen, disposeScreen, paintScreen, readScreen } from "../../src/index.ts";
import { compareSurfaces } from "./compare.ts";
import { SCENES } from "./scenes.ts";
import { dropTextures, uploadTextures } from "./textures.ts";



/**
 * @description
 * Paint a scene with the renderer and with the software paint, and compare the two pixel by pixel
 *
 * @param renderer - The renderer
 * @param name - The name of the scene
 * @returns How the two compare
 */
export function paintScene(renderer: IRenderer, name: TSceneName): IPaintOutcome {
  const scene = SCENES[name]();
  const [, surface] = createSurface(scene.width, scene.height, scene.clear);

  invariant(isDefined(surface), "the surface of the scene is created");

  const softwareStart = performance.now();
  const [, painting] = paintDisplayList(surface, scene.list, scene.textures, scene.state);
  const softwareTime = performance.now() - softwareStart;

  invariant(isDefined(painting), "the software paint paints the scene");

  uploadTextures(renderer, scene.textures);

  const [screenError, screen] = createScreen(renderer, scene.width, scene.height);

  invariant(isDefined(screen), `the screen of the scene is created: ${screenError?.message}`);

  const rendererStart = performance.now();
  const [paintError, encoding] = paintScreen(renderer, screen, scene.list, scene.clear, scene.state);
  const [readError, read] = readScreen(renderer, screen);
  const rendererTime = performance.now() - rendererStart;

  invariant(isDefined(encoding) && isDefined(read), `the renderer paints the scene and hands it back: ${paintError?.message} ${readError?.message}`);

  disposeScreen(renderer, screen);
  dropTextures(renderer, scene.textures);

  return {
    ...compareSurfaces(painting.surface, read),
    commands: scene.list.commands.length,
    quads: encoding.quads,
    drawCalls: encoding.batches,
    isSkippingSame: JSON.stringify(encoding.skipped) === JSON.stringify(painting.skipped),
    skipped: encoding.skipped.length,
    painted: compareSurfaces(surface, painting.surface).pixels,
    rendererTime,
    softwareTime,
  };
}
