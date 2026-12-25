import type { TNullable } from "@eoussama/core";
import type { ITextures } from "@satd/raster";

import type { IRenderer, RendererError } from "../../src/index.ts";

import { invariant, isNil } from "@eoussama/core";

import { dropButton, dropPreview, dropSheet, dropSprite, uploadButton, uploadPreview, uploadSheet, uploadSprite } from "../../src/index.ts";



/**
 * @description
 * Stop when the renderer refuses something the harness asks of it
 *
 * @param error - What the renderer answered: nothing when it did what it was asked
 */
export function expectDone(error: TNullable<RendererError>): void {
  invariant(isNil(error), `the renderer does what the harness asks: ${error?.message}`);
}

/**
 * @description
 * Upload the textures of a scene, each under the name it has in the scene
 *
 * @param renderer - The renderer
 * @param textures - The textures
 */
export function uploadTextures(renderer: IRenderer, textures: ITextures): void {
  textures.sheets.forEach((sheet, name) => expectDone(uploadSheet(renderer, name, sheet)));
  textures.sprites.forEach((picture, key) => expectDone(uploadSprite(renderer, key, picture)));
  textures.previews.forEach((picture, textdrawId) => expectDone(uploadPreview(renderer, textdrawId, picture)));
  textures.buttons.forEach((picture, button) => expectDone(uploadButton(renderer, button, picture)));
}

/**
 * @description
 * Drop the textures of a scene, so that the next one starts with none
 *
 * @param renderer - The renderer
 * @param textures - The textures
 */
export function dropTextures(renderer: IRenderer, textures: ITextures): void {
  textures.sheets.forEach((_, name) => expectDone(dropSheet(renderer, name)));
  textures.sprites.forEach((_, key) => expectDone(dropSprite(renderer, key)));
  textures.previews.forEach((_, textdrawId) => expectDone(dropPreview(renderer, textdrawId)));
  textures.buttons.forEach((_, button) => expectDone(dropButton(renderer, button)));
}
