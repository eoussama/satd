import type { IGameCache } from "@satd/game";
import type { ITextDraw, TColor } from "@satd/model";
import type { ISize } from "@satd/viewport";

import { expect } from "@playwright/test";
import { EMPTY_GAME_CACHE, findGameFolder, loadFontData, loadTextures } from "@satd/game";
import { buildDisplayList } from "@satd/layout";
import { createTextDraw, EAlignment, EFont } from "@satd/model";
import { createSurface, paintDisplayList, toPlainPixels } from "@satd/raster";

import { buildGameFiles } from "../../../src/test/game.ts";

import { GAME_FOLDER } from "./game.helper.ts";



/*
 * What the game paints of a document, worked out here by @satd/raster from the game files the tests build,
 * for the editor to be held against.
 */

/**
 * @description
 * What a document is painted from, beside its TextDraws and the screen
 */
interface IReferenceInit {

  /**
   * @description
   * The bytes of each file of the game folder, by its path from it, the ones the tests build unless given
   */
  readonly files?: ReadonlyMap<string, Uint8Array>;

  /**
   * @description
   * What is at hand beside the folder, such as the custom models of the project, nothing unless given
   */
  readonly cache?: IGameCache;

  /**
   * @description
   * The color the screen starts from, black unless given
   */
  readonly color?: TColor;
}

/**
 * @description
 * A screen of TextDraws that draws on everything the editor paints: a box, text in each of the four fonts
 * with its shadow or its outline, colors changed by a token, and sprites that are solid, see-through and tinted
 */
export const EVERYTHING: ReadonlyArray<ITextDraw> = [
  createTextDraw({ id: "box", name: "Box", text: "_", useBox: true, boxColor: 0x203060C0, position: { x: 40, y: 40 }, textSize: { x: 300, y: 0 }, letterSize: { x: 0.5, y: 14 } }),
  createTextDraw({ id: "f0", name: "Font0", text: "Vice ~r~city~w~ nights", font: EFont.GOTHIC, position: { x: 50, y: 50 }, letterSize: { x: 0.7, y: 2.6 }, color: 0xFFFFFFFF, shadow: 2 }),
  createTextDraw({ id: "f1", name: "Font1", text: "A longer line of text that wraps at the text size it is given", font: EFont.SUBTITLES, position: { x: 50, y: 90 }, textSize: { x: 290, y: 0 }, letterSize: { x: 0.32, y: 1.5 }, color: 0xE1E1E1FF, shadow: 1 }),
  createTextDraw({ id: "f2", name: "Font2", text: "MENU ITEM", font: EFont.MENU, alignment: EAlignment.CENTER, position: { x: 190, y: 130 }, textSize: { x: 0, y: 260 }, letterSize: { x: 0.5, y: 2 }, color: 0xF0C040FF, outline: 1, shadow: 0 }),
  createTextDraw({ id: "f3", name: "Font3", text: "$1,250,000", font: EFont.PRICEDOWN, alignment: EAlignment.RIGHT, position: { x: 330, y: 160 }, letterSize: { x: 0.6, y: 2.2 }, color: 0x36A82CFF, outline: 2, backgroundColor: 0x000000FF }),
  createTextDraw({ id: "s0", name: "Disc", text: "hud:radardisc", font: EFont.SPRITE, position: { x: 400, y: 60 }, textSize: { x: 64, y: 64 }, color: 0xFFFFFFFF }),
  createTextDraw({ id: "s1", name: "Chit", text: "LD_TEST:chit", font: EFont.SPRITE, position: { x: 480, y: 60 }, textSize: { x: 48, y: 48 }, color: 0xFFFFFFC0 }),
  createTextDraw({ id: "s2", name: "Glow", text: "ld_test:glow", font: EFont.SPRITE, position: { x: 400, y: 140 }, textSize: { x: 80, y: 40 }, color: 0xFFFFFFFF }),
  createTextDraw({ id: "s3", name: "Tint", text: "LD_TEST:white", font: EFont.SPRITE, position: { x: 500, y: 130 }, textSize: { x: 60, y: 60 }, color: 0x736FEE80 }),
  createTextDraw({ id: "f4", name: "Over", text: "Over a sprite", font: EFont.SUBTITLES, position: { x: 404, y: 150 }, letterSize: { x: 0.3, y: 1.4 }, color: 0xFFFFFFFF, outline: 1 }),
];

/**
 * @description
 * Paint a document the way @satd/raster does, with its model previews as @satd/preview renders them,
 * from the game files the tests build: the same files the editor was given
 *
 * @param textdraws - The TextDraws of the document
 * @param screen - The screen they are laid out on, in pixels
 * @param init - What it is painted from
 * @returns The red, green, blue and alpha of each pixel of the screen, row after row
 */
export async function paintReference(textdraws: ReadonlyArray<ITextDraw>, screen: ISize, init: IReferenceInit = {}): Promise<Uint8Array> {
  const { files = buildGameFiles(), cache = EMPTY_GAME_CACHE, color = 0x000000FF } = init;
  const folder = findGameFolder(Array.from(files, ([path, bytes]) => ({
    path: `${GAME_FOLDER}/${path}`,
    size: bytes.length,
    read: async (offset: number = 0, length: number = bytes.length - offset) => bytes.subarray(offset, offset + length),
  })));
  const { data } = await loadFontData(folder);

  if (data === null) {
    throw new Error("The game files of the tests hold no widths");
  }

  const list = buildDisplayList(textdraws, data, screen);
  const { textures } = await loadTextures(folder, list, cache);
  const [failed, surface] = createSurface(screen.width, screen.height, color);

  if (failed !== null) {
    throw failed;
  }

  const [unpainted, painting] = paintDisplayList(surface, list, textures);

  if (unpainted !== null) {
    throw unpainted;
  }

  const [unread, pixels] = toPlainPixels(painting.surface);

  if (unread !== null) {
    throw unread;
  }

  // Every command of the list was painted, so the comparison is of the whole screen.
  expect(painting.skipped).toEqual([]);

  return pixels;
}
