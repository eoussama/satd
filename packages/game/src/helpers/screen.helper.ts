import type { TNullable } from "@eoussama/core";
import type { TFontSheet } from "@satd/fonts";
import type { IDisplayList, ISpriteName, TButton } from "@satd/layout";
import type { IPicture, ISheet, ISpritePicture } from "@satd/raster";

import type { IGameCache, IGameFolder, IGameProblem, ILoadedPicture, ILoadedTextures, IScreenNeeds } from "../types/index.ts";

import { isNil } from "@eoussama/core";
import { ECommandKind } from "@satd/layout";
import { toSpriteKey } from "@satd/raster";

import { BUTTON_TEXTURES, BUTTONS_PATH, EMPTY_GAME_CACHE } from "../consts/index.ts";
import { loadFontSheets } from "./font.helper.ts";
import { getLibraryPath } from "./library.helper.ts";
import { toPathKey } from "./path.helper.ts";
import { loadPicture, loadSprite } from "./picture.helper.ts";



/**
 * @description
 * Tell what the display list of a screen reads of the game's textures: the font sheets of its glyphs,
 * the libraries and the textures of its sprites, and the buttons the game has a picture of.
 * A box needs no texture, and neither does a button the game draws as a plain square.
 * A model preview is rendered, not read from a file, and is not counted.
 *
 * @param list - The display list of the screen
 * @returns The sheets, the libraries, the sprites and the buttons the list reads, each once
 */
export function getScreenNeeds(list: IDisplayList): IScreenNeeds {
  const sheets = new Set<TFontSheet>();
  const sprites = new Map<string, ISpriteName>();
  const buttons = new Set<TButton>();

  for (const command of list.commands) {
    if (command.kind === ECommandKind.GLYPH) {
      sheets.add(command.sheet);
    }
    else if (command.kind === ECommandKind.SPRITE) {
      sprites.set(toSpriteKey(command.name), sprites.get(toSpriteKey(command.name)) ?? command.name);
    }
    else if (command.kind === ECommandKind.BUTTON && BUTTON_TEXTURES.has(command.button)) {
      buttons.add(command.button);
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
 * Model previews are not read here: rendering a model is not done yet, so the previews of what comes back are
 * always empty, and a paint skips the preview of every TextDraw that has one.
 *
 * @param folder - The game's folder, or null when there is none to read from and only what was read before is at hand
 * @param list - The display list of the screen
 * @param cache - What was read of the game before, nothing when left out
 * @returns The textures of the screen, what has been read of the game, and what could not be read
 */
export async function loadTextures(folder: TNullable<IGameFolder>, list: IDisplayList, cache: IGameCache = EMPTY_GAME_CACHE): Promise<ILoadedTextures> {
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
    const picture = await take(getLibraryPath(sprite.library), async from => loadSprite(folder, sprite.library, sprite.texture, from));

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

  return {
    textures: { sheets, sprites, previews: new Map(), buttons },
    cache: read,
    problems: problems.filter((problem, index) => problems.findIndex(other => other.code === problem.code && other.path === problem.path && other.message === problem.message) === index),
  };
}
