import type { TNullable } from "@eoussama/core";
import type { TFontSheet } from "@satd/fonts";
import type { IDisplayList, ISpriteName, TButton } from "@satd/layout";
import type { IGameState } from "@satd/preview";
import type { IPicture, ISheet, ISpritePicture } from "@satd/raster";

import type { IGameCache, IGameFolder, IGameProblem, ILoadedPicture, ILoadedTextures, IScreenNeeds } from "../types/index.ts";

import { isNil } from "@eoussama/core";
import { ECommandKind, getRuns, GLYPH_RUN } from "@satd/layout";
import { DEFAULT_GAME_STATE } from "@satd/preview";
import { toSpriteKey } from "@satd/raster";

import { BUTTON_TEXTURES, BUTTONS_PATH, EMPTY_GAME_CACHE } from "../consts/index.ts";
import { loadFontSheets } from "./font.helper.ts";
import { locateLibrary } from "./library.helper.ts";
import { toPathKey } from "./path.helper.ts";
import { loadPicture, loadSprite } from "./picture.helper.ts";
import { listPreviews, loadPreviews } from "./preview.helper.ts";



/**
 * @description
 * Tell what the display list of a screen reads of the game's textures: the font sheets of its glyphs,
 * the libraries and the textures of its sprites, and the buttons the game has a picture of.
 * A box needs no texture, and neither does a button the game draws as a plain square.
 * A model preview is rendered, not read from a file, and is not counted: listPreviews lists those.
 *
 * @param list - The display list of the screen
 * @returns The sheets, the libraries, the sprites and the buttons the list reads, each once
 */
export function getScreenNeeds(list: IDisplayList): IScreenNeeds {
  const sheets = new Set<TFontSheet>();
  const sprites = new Map<string, ISpriteName>();
  const buttons = new Set<TButton>();

  for (const run of getRuns(list)) {
    if (run.kind === ECommandKind.GLYPH || run.kind === GLYPH_RUN) {
      sheets.add(run.sheet);
    }
    else if (run.kind === ECommandKind.SPRITE) {
      const key = toSpriteKey(run.name);

      sprites.set(key, sprites.get(key) ?? run.name);
    }
    else if (run.kind === ECommandKind.BUTTON && BUTTON_TEXTURES.has(run.button)) {
      buttons.add(run.button);
    }
  }

  return {
    sheets: Array.from(sheets),
    libraries: Array.from(new Set(Array.from(sprites.values(), sprite => sprite.library))),
    sprites: Array.from(sprites.values()),
    buttons: Array.from(buttons),
  };
}

/**
 * @description
 * Read the textures the display list of a screen needs, as a paint takes them: the font sheets its glyphs are cut from,
 * the texture of each of its sprites under the key a paint looks it up by, and the pictures of its buttons.
 * Only what the list reads is read, and only what was not read before: a file is read once, a texture is decoded once,
 * and a screen that needs nothing new reads nothing and gives the same pictures back.
 * A library is found the way the client finds it. Whatever cannot be read is left out and comes back as a problem,
 * once however many TextDraws need it, and the rest of the screen is read all the same.
 * A dictionary that could not be read is tried once in a reading, not once for each picture the screen takes from it.
 * The model previews are rendered here too, each under the id of its TextDraw, which is the name a paint asks for it by.
 * One whose model, look and state of the game did not change is not rendered again.
 * A preview is work for the processor and not for the disk: it takes 10 to 35 thousandths of a second, twenty of them
 * a third of a second, and the call does not hand the thread back between two. Where a thread has a page to draw as well, list the previews
 * with listPreviews, render each with loadPreview with a break after it, and call this with what that has read.
 * See "Budgets" in docs/assets.md.
 *
 * @param folder - The game's folder, or null when there is none to read from and only what was read before is at hand
 * @param list - The display list of the screen
 * @param cache - What was read of the game before, nothing when left out
 * @param state - What a preview takes from the state of the game, which is a clear midday when left out
 * @returns The textures of the screen, what has been read of the game, and what could not be read
 */
export async function loadTextures(folder: TNullable<IGameFolder>, list: IDisplayList, cache: IGameCache = EMPTY_GAME_CACHE, state: IGameState = DEFAULT_GAME_STATE): Promise<ILoadedTextures> {
  const needs = getScreenNeeds(list);
  const sheets = new Map<TFontSheet, ISheet>();
  const sprites = new Map<string, ISpritePicture>();
  const buttons = new Map<TButton, IPicture>();
  const problems: Array<IGameProblem> = [];
  const unread = new Set<string>();
  let read = cache;

  // Read a picture of a dictionary, unless the dictionary could not be read for an earlier picture of this reading.
  const take = async (path: string, load: (from: IGameCache) => Promise<ILoadedPicture>): Promise<TNullable<ISpritePicture>> => {
    const place = toPathKey(path);

    if (unread.has(place)) {
      return null;
    }

    const loaded = await load(read);

    read = loaded.cache;
    problems.push(...loaded.problems);

    if (isNil(loaded.picture) && !read.dictionaries.has(place)) {
      unread.add(place);
    }

    return loaded.picture;
  };

  if (needs.sheets.some(sheet => !read.sheets.has(sheet))) {
    const loaded = await loadFontSheets(folder, needs.sheets, read);

    read = loaded.cache;
    problems.push(...loaded.problems);
  }

  for (const name of needs.sheets) {
    const sheet = read.sheets.get(name);

    if (!isNil(sheet)) {
      sheets.set(name, sheet);
    }
  }

  for (const sprite of needs.sprites) {
    const place = await locateLibrary(folder, sprite.library, read);

    read = place.cache;

    const picture = await take(place.path, async from => loadSprite(folder, sprite.library, sprite.texture, from));

    if (!isNil(picture)) {
      sprites.set(toSpriteKey(sprite), picture);
    }
  }

  for (const [button, texture] of BUTTON_TEXTURES) {
    if (needs.buttons.includes(button)) {
      const picture = await take(BUTTONS_PATH, async from => loadPicture(folder, BUTTONS_PATH, texture, from));

      if (!isNil(picture)) {
        buttons.set(button, picture);
      }
    }
  }

  const rendered = await loadPreviews(folder, listPreviews(list), read, state);

  problems.push(...rendered.problems);

  return {
    textures: { sheets, sprites, previews: rendered.previews, buttons },
    issues: rendered.issues,
    cache: rendered.cache,
    problems: problems.filter((problem, index) => problems.findIndex(other => other.code === problem.code && other.path === problem.path && other.message === problem.message) === index),
  };
}
