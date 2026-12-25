import type { TFontSheet } from "@satd/fonts";
import type { IScreenNeeds } from "@satd/game";
import type { TButton } from "@satd/layout";
import type { IPicture, ISheet, ISpritePicture, ITextures } from "@satd/raster";

import type { ITextureNeeds } from "../types/game.type.ts";

import { toSpriteKey } from "@satd/raster";
import { useGameStore } from "../../state/game.state.ts";
import { PREVIEWS, resetPreviews } from "../preview/previews.helper.ts";
import { getGameClient } from "./client.helper.ts";
import { noteUnreadable } from "./unreadable.helper.ts";



/**
 * @description
 * The font sheets the page holds, each under its name
 */
const sheets = new Map<TFontSheet, ISheet>();

/**
 * @description
 * The textures of sprites the page holds, each under the key a paint looks it up by
 */
const sprites = new Map<string, ISpritePicture>();

/**
 * @description
 * The pictures of buttons the page holds, each under its button
 */
const buttons = new Map<TButton, IPicture>();

/**
 * @description
 * What was asked of the game so far, each thing once: what is held, what is on its way and what could not be read.
 * Nothing is asked for twice, so a sprite whose library is missing costs one asking and no more.
 */
const asked = new Set<string>();

/**
 * @description
 * A count that goes up each time what is held is let go of. An answer that was asked of the game as it was before
 * is of files that are no longer the ones in force, and is dropped when it arrives.
 */
let generation = 0;

/**
 * @description
 * The textures the page holds of the user's game, decoded, as a paint takes them: the font sheets, the textures of
 * the sprites the document has named so far, the pictures of its model previews, and those of the buttons.
 * They are what the graphics card is handed, and what it is handed again when the browser takes its context away
 * and brings it back.
 * A texture that was never asked for is not here, and neither is one the game does not have.
 */
export const TEXTURES: ITextures = { sheets, sprites, previews: PREVIEWS, buttons };

/**
 * @description
 * Take note that something is asked of the game, unless it was asked before
 *
 * @param key - What tells it from everything else that is asked
 * @returns True if it is to be asked for now, false if it was asked before
 */
function isNew(key: string): boolean {
  if (asked.has(key)) {
    return false;
  }

  asked.add(key);

  return true;
}

/**
 * @description
 * Ask the game for the textures a screen needs that were not asked for before. They are read and decoded in the worker,
 * and arrive a moment later: the game store is then told, and what paints with textures paints again.
 * A file the browser no longer has whole gives none of its textures, which is said.
 * Nothing is asked while nothing is known of the game.
 *
 * @param needs - The sheets, the sprites and the buttons the display list of the screen reads
 */
export function requestTextures(needs: IScreenNeeds): void {
  if (useGameStore.getState().game === null) {
    return;
  }

  const wanted: ITextureNeeds = {
    sheets: needs.sheets.filter(sheet => isNew(`sheet ${sheet}`)),
    sprites: needs.sprites.filter(sprite => isNew(`sprite ${toSpriteKey(sprite)}`)),
    buttons: needs.buttons.filter(button => isNew(`button ${button}`)),
  };

  if (wanted.sheets.length + wanted.sprites.length + wanted.buttons.length === 0) {
    return;
  }

  const asking = generation;

  void getGameClient().textures(wanted).then((bundle) => {
    if (asking !== generation) {
      return;
    }

    bundle.sheets.forEach(([name, sheet]) => sheets.set(name, sheet));
    bundle.sprites.forEach(([key, picture]) => sprites.set(key, picture));
    bundle.buttons.forEach(([button, picture]) => buttons.set(button, picture));
    useGameStore.getState().bump();
    noteUnreadable(bundle.problems);
  }, () => {
    // A worker that broke down gives nothing: what was asked for stays missing, and is drawn in outline.
  });
}

/**
 * @description
 * Let go of every texture the page holds, the model previews among them, and of what was asked: the game's files are no longer the ones they were read from.
 * What a screen needs is asked for again the next time it is painted.
 */
export function resetTextures(): void {
  generation++;
  sheets.clear();
  sprites.clear();
  buttons.clear();
  asked.clear();
  resetPreviews();
}
