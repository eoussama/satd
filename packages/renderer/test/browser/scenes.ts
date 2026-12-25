import type { IGlyphQuad } from "@satd/fonts";
import type { IDisplayList, IRectangle, TCommand } from "@satd/layout";
import type { ITextDraw, TColor } from "@satd/model";
import type { IPicture, ISheet, ISpritePicture, ITextures } from "@satd/raster";

import type { IScene } from "../builders/scene.builder.ts";
import type { TSceneName } from "./names.ts";

import { APPROXIMATE_FONT_DATA, EFontSheet } from "@satd/fonts";
import { buildDisplayList, EButton, ECommandKind, EFlushCause } from "@satd/layout";
import { createTextDraw, EAlignment, EFont } from "@satd/model";
import { DEFAULT_FRAME_STATE, ETextureAddress, toSpriteKey } from "@satd/raster";

import { boxOf, buttonOf, flushOf, glyphOf, listOf, previewOf, rectangleOf, spriteOf, WHITE, WHOLE } from "../builders/command.builder.ts";
import { createRandom, pick, randomAlpha, randomColor, randomPart, randomPicture, randomRectangle, randomScene, sceneOf, slotlessScene } from "../builders/scene.builder.ts";
import { pictureOf, sheetOf } from "../builders/texture.builder.ts";



/**
 * @description
 * The alpha levels the game's own sheets use between none and all, from docs/rendering/sampling.md
 */
const LEVELS = [0, 34, 51, 102, 136, 153, 170, 187, 221, 238, 255];

/**
 * @description
 * The alphas that tell the most about rounding: none, all, and the ones around a half
 */
const ALPHAS = [0, 1, 2, 127, 128, 129, 254, 255];

/**
 * @description
 * Make a font sheet of 512 by 512 that looks like one of the game's: a grid of 16 cells across, 40 texels tall,
 * each with a ring or a bar of its own with soft edges, from the few alpha levels the game's sheets use.
 * It is drawn here, from nothing: the repository holds no sheet of the game.
 *
 * @param seed - The seed the shapes are made from
 * @returns The alpha of the sheet, row by row from the top left
 */
function makeSheetAlpha(seed: number): Uint8Array {
  const random = createRandom(seed);
  const alpha = new Uint8Array(512 * 512);

  for (let cell = 0; cell < 16 * 13; cell++) {
    const left = (cell % 16) * 32;
    const top = Math.floor(cell / 16) * 40;
    const centerX = 8 + random() * 8;
    const centerY = 12 + random() * 12;
    const radiusX = 4 + random() * 5;
    const radiusY = 6 + random() * 8;
    const thickness = 1 + random() * 3;
    const isBar = random() < 0.3;

    for (let y = 2; y < 38 && top + y < 512; y++) {
      for (let x = 1; x < 26; x++) {
        const distance = isBar
          ? Math.abs(x - centerX) - thickness
          : Math.abs(Math.hypot((x - centerX) / radiusX, (y - centerY) / radiusY) - 1) * Math.min(radiusX, radiusY) - thickness;
        const level = Math.min(Math.max(Math.round((0.5 - distance) * (LEVELS.length - 1)), 0), LEVELS.length - 1);

        alpha[(top + y) * 512 + left + x] = LEVELS[level] ?? 0;
      }
    }
  }

  return alpha;
}

/**
 * @description
 * Make the two font sheets of a scene of text, both white throughout as the game's own are
 *
 * @returns The sheets, each under its name
 */
export function makeSheets(): Map<"font1" | "font2", ISheet> {
  return new Map([
    [EFontSheet.FONT1, { width: 512, height: 512, alpha: makeSheetAlpha(11), pixels: null }],
    [EFontSheet.FONT2, { width: 512, height: 512, alpha: makeSheetAlpha(12), pixels: null }],
  ]);
}

/**
 * @description
 * The part of a stock sheet a glyph of the usual height is cut from, by the numbers of docs/rendering/text.md
 *
 * @param slot - The number of the cell, from 0 to 191
 * @returns The part, as fractions of the sheet
 */
function tallPart(slot: number): IGlyphQuad {
  const left = (slot % 16) / 16;
  const top = Math.floor(slot / 16) / 12.8;

  return { left, right: left + 0.0615, top: top + 0.0021, bottomLeft: top + 0.076_025, bottomRight: top + 0.076_025 };
}

/**
 * @description
 * The part of a stock sheet a short glyph of the last row is cut from, whose bottom edge slants
 *
 * @param slot - The number of the cell, from 192 to 207
 * @returns The part, as fractions of the sheet
 */
function shortPart(slot: number): IGlyphQuad {
  const left = (slot % 16) / 16;
  const top = Math.floor(slot / 16) / 12.8;

  return { left, right: left + 0.0615, top: top + 0.0021, bottomLeft: top + 0.062_125, bottomRight: top + 0.063_125 };
}

/**
 * @description
 * Give every sprite and every model preview of a display list a picture of its own, made at random
 *
 * @param list - The display list
 * @param seed - The seed the pictures are made from
 * @returns The textures of its sprites and of its previews
 */
function makePictures(list: IDisplayList, seed: number): Pick<ITextures, "sprites" | "previews"> {
  const random = createRandom(seed);
  const sprites = new Map<string, ISpritePicture>();
  const previews = new Map<string, IPicture>();

  for (const command of list.commands) {
    if (command.kind === ECommandKind.SPRITE && !sprites.has(toSpriteKey(command.name))) {
      sprites.set(toSpriteKey(command.name), randomPicture(random, 64, 64, random() < 0.5));
    }

    if (command.kind === ECommandKind.PREVIEW && !previews.has(command.textdrawId)) {
      previews.set(command.textdrawId, randomPicture(random, 256, 256, true));
    }
  }

  return { sprites, previews };
}

/**
 * @description
 * Make a screen of TextDraws as a script makes them: lines of text in the four fonts with boxes, shadows
 * and outlines, sprites and a model preview, spread over the canvas
 *
 * @returns The TextDraws, in the order a script creates them
 */
function makeTextDraws(): Array<ITextDraw> {
  const random = createRandom(2024);
  const words = ["San Andreas", "~r~Wanted ~w~level", "Los Santos Customs", "$1.250.000", "Health 100", "Press ~k~~PED_SPRINT~ to run", "Grove Street", "Mission passed!", "Respect +"];
  const textdraws: Array<ITextDraw> = [];

  for (let index = 0; index < 36; index++) {
    const id = `text${index}`;
    const position = { x: 20 + (index % 4) * 150 + random() * 20, y: 12 + Math.floor(index / 4) * 46 + random() * 10 };
    const kind = index % 9;

    if (kind === 7) {
      textdraws.push(createTextDraw({ id, name: id, text: `hud:picture${index % 3}`, font: EFont.SPRITE, position, textSize: { x: 24 + random() * 60, y: 24 + random() * 30 }, color: randomColor(random) }));
    }
    else if (kind === 8) {
      textdraws.push(createTextDraw({ id, name: id, font: EFont.PREVIEW, position, textSize: { x: 48, y: 48 }, color: WHITE, backgroundColor: 0x00000080 }));
    }
    else {
      textdraws.push(createTextDraw({
        id,
        name: id,
        text: pick(random, words),
        font: pick(random, [EFont.GOTHIC, EFont.SUBTITLES, EFont.MENU, EFont.PRICEDOWN]),
        position,
        letterSize: { x: 0.2 + random() * 0.5, y: 0.8 + random() * 2 },
        textSize: { x: position.x + 120, y: 100 },
        alignment: pick(random, [EAlignment.LEFT, EAlignment.LEFT, EAlignment.CENTER]),
        color: (randomColor(random) | 0xC0) >>> 0,
        useBox: random() < 0.4,
        boxColor: randomColor(random),
        shadow: random() < 0.5 ? 2 : 0,
        outline: random() < 0.3 ? 1 : 0,
        backgroundColor: 0x000000FF,
        proportional: random() < 0.8,
      }));
    }
  }

  return textdraws;
}

/**
 * @description
 * Make the scene of a screen of TextDraws laid out at a resolution, with sheets and pictures drawn for it
 *
 * @param width - How many pixels wide the screen is
 * @param height - How many pixels tall the screen is
 * @returns The scene
 */
function makeTextScene(width: number, height: number): IScene {
  const list = buildDisplayList(makeTextDraws(), APPROXIMATE_FONT_DATA, { width, height });

  return sceneOf(width, height, list, { sheets: makeSheets(), ...makePictures(list, 5) }, DEFAULT_FRAME_STATE, 0x2B4A3BFF);
}

/**
 * @description
 * Make the commands that magnify small textures: two sprites, a mirrored one, a glyph of a white sheet
 * and one of a sheet that is not white, each read well past the edges of its texture
 *
 * @returns The commands
 */
function makeMagnified(): Array<TCommand> {
  const beyond = { left: -0.6, right: 1.7, top: -0.4, bottomLeft: 1.5, bottomRight: 1.5 };

  return [
    spriteOf(rectangleOf(1.3, 2.6, 30.8, 31.1)),
    spriteOf(rectangleOf(62.5, 30.2, 34.1, 1.4), 0xC0FFC0E0, "three"),
    glyphOf(rectangleOf(2.2, 33.3, 30.9, 62.7), beyond, 0xFFE040FF),
    glyphOf(rectangleOf(33.5, 33.5, 61.5, 61.5), beyond, 0xFFFFFFC0, EFontSheet.FONT2),
    spriteOf(rectangleOf(10, 10, 54, 54), 0xFFFFFF60, "three"),
  ];
}

/**
 * @description
 * The textures the scenes of small textures read: pictures of 2 by 2 and 3 by 3, a white sheet of 2 by 2
 * and a sheet of 2 by 2 that is not white
 */
const SMALL: Partial<ITextures> = {
  sheets: new Map([
    [EFontSheet.FONT1, sheetOf(2, 2, [255, 0, 85, 170])],
    [EFontSheet.FONT2, { ...sheetOf(2, 2, [255, 128, 64, 0]), pixels: Uint8Array.from([255, 0, 0, 255, 0, 255, 0, 128, 0, 0, 255, 64, 255, 255, 0, 0]) }],
  ]),
  sprites: new Map([
    ["test:picture", pictureOf(2, 2, [255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 255, 255, 255, 0])],
    ["test:three", pictureOf(3, 3, [10, 20, 30, 255, 200, 100, 50, 128, 0, 0, 0, 0, 255, 255, 255, 64, 90, 180, 255, 200, 30, 60, 90, 255, 1, 2, 3, 4, 250, 240, 230, 220, 128, 128, 128, 128])],
  ]),
};

/**
 * @description
 * The scenes the harness paints, each made when it is asked for
 */
export const SCENES: Record<TSceneName, () => IScene> = {
  "edges": () => sceneOf(32, 32, listOf([
    // Whole edges, edges between pixels, and edges that lie exactly on the centers of pixels.
    boxOf(rectangleOf(2, 2, 5, 5), 0xFF0000FF),
    boxOf(rectangleOf(7.3, 1.7, 10.3, 4.7), 0x00FF00FF),
    boxOf(rectangleOf(12.5, 2.5, 14.5, 4.5), 0x0000FFFF),
    boxOf(rectangleOf(16.999, 2.001, 19.001, 4.999), 0xFFFF00FF),
    // Turned around, with no width, too thin to hold a center, and just wide enough to hold one.
    boxOf(rectangleOf(25, 5, 21, 2), 0xFF00FFFF),
    boxOf(rectangleOf(3, 8, 3, 12), WHITE),
    boxOf(rectangleOf(5.1, 8, 5.9, 12), WHITE),
    boxOf(rectangleOf(6.9, 8, 7.1, 12), 0x00FFFFFF),
    // Cut off at each edge of the screen, and wholly off it.
    boxOf(rectangleOf(-4, 14, 3.5, 18), 0x808080FF),
    boxOf(rectangleOf(28.2, 14, 40, 18), 0x404040FF),
    boxOf(rectangleOf(10, -5, 14, 2.2), 0xC0C0C0FF),
    boxOf(rectangleOf(10, 29.5, 14, 50), 0x202020FF),
    boxOf(rectangleOf(-10, 0, -1, 5), WHITE),
    boxOf(rectangleOf(33, 0, 40, 5), WHITE),
    boxOf(rectangleOf(Number.NaN, 0, 5, 5), WHITE),
    boxOf(rectangleOf(0, 0, Number.POSITIVE_INFINITY, 5), WHITE),
    // Rectangles that share edges between pixels: a pixel that is painted twice or not at all shows.
    boxOf(rectangleOf(2, 20, 9.4, 26), 0xFF000080),
    boxOf(rectangleOf(9.4, 20, 17.7, 26), 0x00FF0080),
    boxOf(rectangleOf(2, 26, 17.7, 30.6), 0x0000FF80),
    boxOf(rectangleOf(17.7, 20, 30.5, 30.6), 0xFFFFFF80),
  ])),

  "boxes": () => {
    const random = createRandom(7);

    return sceneOf(64, 64, listOf(Array.from({ length: 400 }, () => boxOf(randomRectangle(random, 64, 64, 30), randomColor(random)))), {}, DEFAULT_FRAME_STATE, 0x3A506BFF);
  },

  "box-alphas": () => {
    const grounds = [0x000000FF, 0xFFFFFFFF, 0x3A506BFF, 0x7F8081FF, 0x01FE8000, 0xC8640A80];
    const inks = [0xFFFFFF00, 0x00000000, 0xFF800000, 0x0180FE00, 0x7F7F7F00, 0x10C86400];

    // Every alpha there is, over six grounds: a row of boxes of one pixel, the alpha of each the number of its column.
    return sceneOf(256, 48, listOf(grounds.flatMap((ground, row) => [
      boxOf(rectangleOf(0, row * 8, 256, row * 8 + 8), ground),
      ...Array.from({ length: 256 }, (_, alpha) => boxOf(rectangleOf(alpha, row * 8 + 1, alpha + 1, row * 8 + 7), ((inks[row] ?? 0) | alpha) >>> 0)),
    ])));
  },

  "plain-buttons": () => sceneOf(32, 32, listOf([
    boxOf(rectangleOf(0, 0, 32, 32), 0x3A506BFF),
    buttonOf(rectangleOf(2.4, 2.6, 12.3, 12.9), EButton.CROSS, 0xFFFFFF80),
    buttonOf(rectangleOf(8.5, 8.5, 20.5, 20.5), EButton.TRIANGLE, 0xFFFFFFFF),
    boxOf(rectangleOf(14, 3, 30, 9), 0x10203040),
    buttonOf(rectangleOf(16.2, 14.7, 29.9, 30.1), EButton.R3, 0xFFFFFF01),
    buttonOf(rectangleOf(3, 18, 14, 29), EButton.L2, 0xFFFFFFFE),
  ], [flushOf(EFlushCause.FULL, 1, 3), flushOf(EFlushCause.END, 4, 6)])),

  "nearest-edges": () => {
    // Opaque pictures whose texels each have a color of their own, read from the nearest texel by the text
    // that is left at the end. Each is shifted by what the game shifts a picture, so that the edges of its texels
    // fall on the centers of pixels: one texel off shows as another color.
    const colors = (texels: number): Array<number> => Array.from({ length: texels }, (_, texel) => [(texel * 37) % 256, (texel * 101 + 50) % 256, (texel * 7) % 256, 255]).flat();
    const place = (left: number, top: number, width: number, height: number): IRectangle => rectangleOf(left + width / 1024, top + height / 1024, left + width / 1024 + width, top + height / 1024 + height);
    const turned = place(55, 77, 39, 20);

    return sceneOf(256, 100, listOf([
      buttonOf(place(119, 27, 130, 5), EButton.UP),
      buttonOf(place(57, 76, 182, 1), EButton.UP),
      buttonOf(place(93, 21, 39, 4), EButton.DOWN),
      buttonOf(place(122, 11, 78, 4), EButton.DOWN),
      buttonOf(rectangleOf(turned.left, turned.bottom, turned.right, turned.top), EButton.DOWN),
      buttonOf(place(41, 23, 22, 2), EButton.LEFT),
      buttonOf(place(121, 18, 66, 1.5), EButton.LEFT),
      buttonOf(place(11, 12, 25 / 3, 18), EButton.RIGHT),
    ], [flushOf(EFlushCause.END, 0, 8)]), {
      buttons: new Map([
        [EButton.UP, pictureOf(26, 1, colors(26))],
        [EButton.DOWN, pictureOf(39, 4, colors(156))],
        [EButton.LEFT, pictureOf(22, 1, colors(22))],
        [EButton.RIGHT, pictureOf(25, 9, colors(225))],
      ]),
    }, DEFAULT_FRAME_STATE, 0x000000FF);
  },

  "thin-lines": () => sceneOf(64, 40, listOf([
    // White lines one pixel wide on a dark ground, every fifth column and every seventh row:
    // a view that shows one of them wider or narrower than the others shows more or less light in all.
    boxOf(rectangleOf(0, 0, 64, 40), 0x101820FF),
    ...Array.from({ length: 12 }, (_, line) => boxOf(rectangleOf(3 + line * 5, 2, 4 + line * 5, 38), WHITE)),
    ...Array.from({ length: 5 }, (_, line) => boxOf(rectangleOf(2, 4 + line * 7, 62, 5 + line * 7), WHITE)),
  ])),

  "magnified": () => sceneOf(64, 64, listOf(makeMagnified()), SMALL),

  "magnified-around": () => sceneOf(64, 64, listOf(makeMagnified()), SMALL, { blending: true, address: ETextureAddress.WRAP }),

  "squeezed": () => {
    const random = createRandom(21);

    return sceneOf(64, 64, listOf([
      // No smaller copy of a texture is read, so a squeezed one skips texels.
      spriteOf(rectangleOf(3.3, 4.4, 10.6, 9.5), WHITE, "large"),
      spriteOf(rectangleOf(12.1, 2.2, 52.7, 31.9), 0xFFFFFFE0, "render"),
      spriteOf(rectangleOf(20, 40, 21, 41), WHITE, "picture"),
      spriteOf(rectangleOf(22.5, 40.5, 23.5, 41.5), WHITE, "picture"),
      spriteOf(rectangleOf(60.9, 60.2, 30.3, 44.4), 0x80C0FFC0, "large"),
      glyphOf(rectangleOf(2.5, 34.5, 17.5, 60.5), { left: 0.1, right: 0.9, top: 0.05, bottomLeft: 0.95, bottomRight: 0.95 }, 0xFFFFFFFF),
    ]), {
      sheets: new Map([[EFontSheet.FONT1, { width: 128, height: 128, alpha: randomAlpha(random, 128, 128), pixels: null }]]),
      sprites: new Map([["test:large", randomPicture(random, 64, 64, true)], ["test:render", randomPicture(random, 256, 256, true)], ...(SMALL.sprites ?? [])]),
    });
  },

  "fractions": () => {
    const random = createRandom(33);
    const commands = Array.from({ length: 240 }, (_, index) => {
      const left = random() * 150 - 5;
      const top = random() * 110 - 5;

      // A glyph of the default letter size at 1920 by 1080 is 46.08 by 27 pixels, and sizes around it.
      return index % 3 === 0
        ? spriteOf(rectangleOf(left, top, left + 5 + random() * 40, top + 5 + random() * 40), randomColor(random), pick(random, ["a", "b", "c"]))
        : glyphOf(rectangleOf(left, top, left + 46.08 * (0.3 + random()), top + 27 * (0.3 + random())), tallPart(Math.floor(random() * 192)), (randomColor(random) | 0x80) >>> 0, pick(random, [EFontSheet.FONT1, EFontSheet.FONT2]));
    });

    return sceneOf(160, 120, listOf(commands), {
      sheets: makeSheets(),
      sprites: new Map([["test:a", randomPicture(random, 8, 8, true)], ["test:b", randomPicture(random, 64, 64, true)], ["test:c", randomPicture(random, 13, 7, false)]]),
    }, DEFAULT_FRAME_STATE, 0x101820FF);
  },

  "tints": () => {
    const grounds = [0x000000FF, 0xFFFFFFFF, 0x3A506BFF, 0x7F8081FF];
    const tints = [0xFFFFFF00, 0xFF000000, 0x80FF4000, 0x01027F00];

    // A sheet of the game's alpha levels side by side, stretched so that every weight between two of them comes up,
    // under tints of every telling alpha, over four grounds.
    return sceneOf(176, 128, listOf(grounds.flatMap((ground, row) => [
      boxOf(rectangleOf(0, row * 32, 176, row * 32 + 32), ground),
      ...ALPHAS.map((alpha, column) => glyphOf(rectangleOf(column * 22 + 0.37, row * 32 + 1.21, column * 22 + 21.83, row * 32 + 30.6), WHOLE, ((tints[row] ?? 0) | alpha) >>> 0)),
    ])), { sheets: new Map([[EFontSheet.FONT1, sheetOf(LEVELS.length, 2, [...LEVELS, ...LEVELS.toReversed()])]]) });
  },

  "glyph-kinds": () => {
    const random = createRandom(44);
    const colored = randomPicture(random, 64, 64, true);
    const commands = Array.from({ length: 120 }, (_, index) => {
      const left = (index % 12) * 10 + random() * 3;
      const top = Math.floor(index / 12) * 9 + random() * 3;

      return glyphOf(rectangleOf(left, top, left + 6 + random() * 9, top + 5 + random() * 8), randomPart(random), randomColor(random), index % 2 === 0 ? EFontSheet.FONT1 : EFontSheet.FONT2);
    });

    return sceneOf(128, 96, listOf(commands), {
      sheets: new Map([
        [EFontSheet.FONT1, { width: 48, height: 80, alpha: randomAlpha(random, 48, 80), pixels: null }],
        [EFontSheet.FONT2, { width: 64, height: 64, alpha: colored.pixels.filter((_, offset) => offset % 4 === 3), pixels: colored.pixels }],
      ]),
    }, { blending: false, address: ETextureAddress.WRAP }, 0x20304080);
  },

  "short-glyphs": () => {
    const random = createRandom(55);
    const commands = Array.from({ length: 64 }, (_, index) => {
      const left = (index % 8) * 30 + random() * 4;
      const top = Math.floor(index / 8) * 18 + random() * 4;
      const width = 46.08 * (0.4 + random() * 0.5);
      const height = 21.6 * (0.4 + random() * 0.5);

      // The short glyphs of the last row, some of them turned around, read to the bottom edge of the sheet and past it.
      return index % 5 === 0
        ? glyphOf(rectangleOf(left + width, top + height, left, top), shortPart(192 + index % 16), randomColor(random))
        : glyphOf(rectangleOf(left, top, left + width, top + height), shortPart(192 + index % 16), (randomColor(random) | 0xA0) >>> 0, index % 2 === 0 ? EFontSheet.FONT1 : EFontSheet.FONT2);
    });

    return sceneOf(256, 160, listOf(commands), { sheets: makeSheets() }, DEFAULT_FRAME_STATE, 0x182028FF);
  },

  "sprite-blending": () => {
    const plain = (left: number, top: number, color: TColor): TCommand => spriteOf(rectangleOf(left + 0.3, top + 0.6, left + 13.4, top + 13.1), color, "plain");
    const flagged = (left: number, top: number, color: TColor): TCommand => spriteOf(rectangleOf(left + 0.3, top + 0.6, left + 13.4, top + 13.1), color, "picture");

    // A sprite whose texture is not flagged as having alpha is solid from a box on, until text reaches the screen.
    return sceneOf(96, 64, listOf([
      plain(0, 0, 0xFFFFFF80),
      flagged(16, 0, 0xFFFFFF80),
      boxOf(rectangleOf(30, 2, 60, 12), 0x00FF0040),
      plain(32, 0, 0xFFFFFF80),
      flagged(48, 0, 0xFFFFFF80),
      plain(64, 0, 0xFF808001),
      glyphOf(rectangleOf(2.3, 20.6, 30.1, 44.7)),
      plain(0, 16, 0xFFFFFF80),
      boxOf(rectangleOf(18, 18, 22, 22), 0x000000FF),
      plain(16, 16, 0x80FF80C0),
      plain(32, 16, 0xFFFFFF00),
      plain(48, 32, 0xFFFFFF80),
      boxOf(rectangleOf(60, 40, 90, 60), 0x40404080),
      plain(64, 44, 0xFFFFFF80),
      plain(78, 46, 0xFFFFFF80),
    ], [flushOf(EFlushCause.FULL, 6, 7), flushOf(EFlushCause.SHEET, 11), flushOf(EFlushCause.END, 14, 15)]), {
      sheets: SMALL.sheets,
      sprites: new Map([["test:picture", pictureOf(2, 2, [255, 0, 0, 255, 0, 255, 0, 128, 0, 0, 255, 64, 255, 255, 255, 0])], ["test:plain", pictureOf(2, 2, [255, 0, 0, 255, 0, 255, 0, 128, 0, 0, 255, 64, 255, 255, 255, 0], false)]]),
    }, { blending: false, address: ETextureAddress.CLAMP }, 0x3A506BFF);
  },

  "faded-text": () => sceneOf(96, 64, listOf([
    // Text the game empties while it draws the TextDraws reads around, on a frame that leaves that set.
    glyphOf(rectangleOf(1.5, 1.5, 30.5, 20.5), { left: -0.5, right: 1.5, top: -0.5, bottomLeft: 1.5, bottomRight: 1.5 }),
    buttonOf(rectangleOf(34.2, 2.3, 60.8, 20.9), EButton.UP, 0xFFFFFFC0),
    spriteOf(rectangleOf(64.1, 1.1, 94.9, 20.9)),
    // The text that is left at the end holds the read at the edge, and reads a button from the nearest texel
    // up to its first glyph.
    buttonOf(rectangleOf(2.7, 24.4, 30.1, 42.6), EButton.UP, 0xFFFFFFC0),
    buttonOf(rectangleOf(33.3, 24.5, 61.6, 42.2), EButton.DOWN),
    buttonOf(rectangleOf(64.5, 24.5, 80.5, 40.5), EButton.CROSS, 0xFFFFFF80),
    glyphOf(rectangleOf(1.5, 44.5, 30.5, 62.5), { left: -0.5, right: 1.5, top: -0.5, bottomLeft: 1.5, bottomRight: 1.5 }, 0xFFFF00FF),
    buttonOf(rectangleOf(34.2, 44.3, 60.8, 62.9), EButton.UP, 0xFFFFFFC0),
    glyphOf(rectangleOf(64.5, 44.5, 94.5, 62.5), { left: 0, right: 1, top: 1.1, bottomLeft: 1.6, bottomRight: 1.6 }, 0x00FFFFFF),
  ], [flushOf(EFlushCause.FULL, 0, 2), flushOf(EFlushCause.END, 3, 9)]), {
    ...SMALL,
    buttons: new Map([[EButton.UP, pictureOf(3, 3, [10, 20, 30, 255, 200, 100, 50, 128, 0, 0, 0, 0, 255, 255, 255, 64, 90, 180, 255, 200, 30, 60, 90, 255, 1, 2, 3, 4, 250, 240, 230, 220, 128, 128, 128, 128])], [EButton.DOWN, pictureOf(2, 2, [255, 0, 0, 255, 0, 255, 0, 0, 0, 0, 255, 255, 255, 255, 255, 128])]]),
  }, { blending: true, address: ETextureAddress.WRAP }, 0x182028FF),

  "faded-again": () => {
    // The same part of a sheet in the text the game empties while it draws the TextDraws and in the text that is left
    // at the end. The part lies below the bottom edge of the sheet: read around, it shows the third row of the sheet,
    // and held at the edge, as it is for the text that is left, it shows the last one.
    const below = { left: 0, right: 1, top: 1.2, bottomLeft: 1.6, bottomRight: 1.6 };
    const rows = [0, 0, 200, 0, 0, 0, 0, 255];

    return sceneOf(64, 40, listOf([
      glyphOf(rectangleOf(1.5, 1.5, 30.5, 38.5), below),
      glyphOf(rectangleOf(33.5, 1.5, 62.5, 38.5), below, 0xFFFF00FF),
    ], [flushOf(EFlushCause.FULL, 0, 1), flushOf(EFlushCause.END, 1, 2)]), {
      sheets: new Map([[EFontSheet.FONT1, sheetOf(8, 8, rows.flatMap(alpha => Array.from<number>({ length: 8 }).fill(alpha)))]]),
    }, { blending: true, address: ETextureAddress.WRAP }, 0x182028FF);
  },

  "slotless-text": () => slotlessScene(640, 448, {
    sheets: makeSheets(),
    sprites: new Map([["test:plain", pictureOf(2, 2, [255, 0, 0, 255, 0, 255, 0, 128, 0, 0, 255, 64, 255, 255, 255, 0], false)]]),
    buttons: new Map([[EButton.UP, pictureOf(3, 3, [10, 20, 30, 255, 200, 100, 50, 128, 0, 0, 0, 0, 255, 255, 255, 64, 90, 180, 255, 200, 30, 60, 90, 255, 1, 2, 3, 4, 250, 240, 230, 220, 128, 128, 128, 128])], [EButton.DOWN, pictureOf(2, 2, [255, 0, 0, 255, 0, 255, 0, 0, 0, 0, 255, 255, 255, 255, 255, 128])]]),
  }, 0x2B4A3BFF),

  "far-parts": () => {
    const random = createRandom(123);
    const far = { left: -200.3, right: 150.7, top: -90.2, bottomLeft: 310.4, bottomRight: 310.4 };

    // Parts that run hundreds of sheets past the edges, read around at first and held at the edge after the screen fade,
    // and a sprite of the default text size, which covers everything to the right of and below its position.
    return sceneOf(128, 96, listOf([
      spriteOf(rectangleOf(40.5, 30.25, 40.5 + 1280 * 3, 30.25 + 1280 * 2.41), 0xFFFFFF60),
      glyphOf(rectangleOf(2.3, 2.6, 60.1, 44.7), far, 0xFFFFFFFF),
      glyphOf(rectangleOf(120.2, 90.9, 64.4, 4.1), { left: 37.25, right: 37.5, top: -12, bottomLeft: -11.2, bottomRight: -11.5 }, 0xFFC080E0),
      glyphOf(rectangleOf(2.3, 50.6, 60.1, 92.7), far, 0x80FF80FF),
      glyphOf(rectangleOf(66.6, 50.5, 126.2, 94.4), { left: 1.05, right: 1.3, top: 1.094, bottomLeft: 1.156, bottomRight: 1.157 }, 0xFFFFFFFF),
    ], [flushOf(EFlushCause.FULL, 1, 3), flushOf(EFlushCause.END, 3, 5)]), {
      sheets: new Map([[EFontSheet.FONT1, { width: 512, height: 512, alpha: makeSheetAlpha(13), pixels: null }]]),
      sprites: new Map([["test:picture", randomPicture(random, 64, 64, true)]]),
    }, { blending: true, address: ETextureAddress.WRAP }, 0x202830FF);
  },

  "previews-and-buttons": () => {
    const random = createRandom(66);

    // A render of 256 by 256 is read a quarter of a texel off.
    return sceneOf(160, 96, listOf([
      boxOf(rectangleOf(0, 0, 160, 96), 0x30506080),
      previewOf(rectangleOf(2.5, 2.5, 66.5, 66.5), WHITE, "car"),
      previewOf(rectangleOf(70.2, 4.1, 150.9, 50.3), 0xE1E1E1C0, "ped"),
      previewOf(rectangleOf(96, 96, 64, 64), 0xFF8080FF, "car"),
      buttonOf(rectangleOf(4.4, 70.1, 27.35, 93.05), EButton.UP),
      buttonOf(rectangleOf(30.4, 70.1, 53.35, 93.05), EButton.DOWN, 0xFFFFFF80),
      buttonOf(rectangleOf(56.4, 70.1, 79.35, 93.05), EButton.LEFT, 0xFFFFFFFF),
      buttonOf(rectangleOf(82.4, 70.1, 105.35, 93.05), EButton.RIGHT, 0xFFFFFF40),
      buttonOf(rectangleOf(108.4, 70.1, 131.35, 93.05), EButton.SQUARE, 0xFFFFFF40),
    ], [flushOf(EFlushCause.FULL, 4, 9)]), {
      previews: new Map([["car", randomPicture(random, 256, 256, true)], ["ped", randomPicture(random, 256, 256, true)]]),
      buttons: new Map([EButton.UP, EButton.DOWN, EButton.LEFT, EButton.RIGHT, EButton.SQUARE].map(button => [button, randomPicture(random, 32, 32, true)])),
    });
  },

  "skips": () => sceneOf(48, 32, listOf([
    boxOf(rectangleOf(0, 0, 48, 32), 0x3A506BFF),
    glyphOf(rectangleOf(2, 2, 20, 14), WHOLE, WHITE, EFontSheet.FONT2),
    spriteOf(rectangleOf(4.5, 4.5, 20.5, 20.5), WHITE, "plain"),
    spriteOf(rectangleOf(22, 2, 40, 14), WHITE, "nothing"),
    previewOf(rectangleOf(2, 16, 20, 30), WHITE, "nothing"),
    buttonOf(rectangleOf(22, 16, 34, 28), EButton.LEFT),
    glyphOf(rectangleOf(24.3, 3.3, 44.6, 27.7)),
    spriteOf(rectangleOf(100, 100, 120, 120), WHITE, "nowhere"),
    spriteOf(rectangleOf(36.5, 18.5, 46.5, 30.5), 0xFFFFFF80, "plain"),
  ], [flushOf(EFlushCause.FULL, 1, 2), flushOf(EFlushCause.END, 5, 7)]), {
    sheets: new Map([[EFontSheet.FONT1, sheetOf(2, 2, [255, 0, 85, 170])]]),
    sprites: new Map([["test:plain", pictureOf(2, 2, [255, 0, 0, 255, 0, 255, 0, 128, 0, 0, 255, 64, 255, 255, 255, 0], false)]]),
  }),

  "long-batch": () => {
    const random = createRandom(77);
    const commands = Array.from({ length: 20_000 }, (_, index) => {
      const left = random() * 320 - 4;
      const top = random() * 240 - 4;

      return index % 50 === 49
        ? boxOf(rectangleOf(left, top, left + random() * 20, top + random() * 20), randomColor(random))
        : glyphOf(rectangleOf(left, top, left + 6 + random() * 12, top + 5 + random() * 10), tallPart(Math.floor(random() * 192)), randomColor(random));
    });

    return sceneOf(320, 240, listOf(commands), { sheets: makeSheets() });
  },

  "texture-switches": () => {
    const random = createRandom(88);
    const names = Array.from({ length: 40 }, (_, index) => `switch${index}`);
    const commands = Array.from({ length: 1200 }, (_, index) => {
      const left = random() * 200 - 4;
      const top = random() * 150 - 4;
      const rectangle = rectangleOf(left, top, left + 4 + random() * 24, top + 4 + random() * 24);

      // Forty textures one after the other, with a glyph or a box thrown in between: more than a draw call reads from.
      return index % 7 === 3
        ? glyphOf(rectangle, tallPart(Math.floor(random() * 192)), randomColor(random), index % 2 === 0 ? EFontSheet.FONT1 : EFontSheet.FONT2)
        : index % 11 === 5 ? boxOf(rectangle, randomColor(random)) : spriteOf(rectangle, randomColor(random), names[(index * 3) % names.length]);
    });

    return sceneOf(200, 150, listOf(commands), {
      sheets: makeSheets(),
      sprites: new Map(names.map(name => [`test:${name}`, randomPicture(random, pick(random, [1, 2, 5, 8, 16, 32]), pick(random, [1, 2, 5, 8, 16, 32]), random() < 0.5)])),
    }, DEFAULT_FRAME_STATE, 0x000000FF);
  },

  "overlap": () => randomScene(99, 160, 120, 1500, 170),

  "halves": () => sceneOf(96, 64, listOf([
    // A sheet of 2 by 2 over 28 by 28 pixels: every weight is a whole number of 28ths, and white over these grounds
    // lands on a half again and again.
    boxOf(rectangleOf(0, 0, 48, 64), 0x3A506BFF),
    boxOf(rectangleOf(48, 0, 96, 64), 0x000000FF),
    glyphOf(rectangleOf(2, 2, 30, 30)),
    glyphOf(rectangleOf(50, 2, 78, 30)),
    glyphOf(rectangleOf(10, 34, 38, 62), WHOLE, 0xFFFFFF80),
    spriteOf(rectangleOf(56, 34, 84, 62)),
  ]), SMALL),

  "random-1": () => randomScene(1, 200, 150, 500, 60),
  "random-2": () => randomScene(2, 200, 150, 500, 60),
  "random-3": () => randomScene(3, 97, 61, 800, 25),
  "random-4": () => randomScene(4, 320, 200, 600, 200),
  "random-5": () => randomScene(5, 64, 64, 2000, 12),
  "random-6": () => randomScene(6, 500, 20, 400, 90),

  "text-640x448": () => makeTextScene(640, 448),

  "text-1920x1080": () => makeTextScene(1920, 1080),

  "many-quads": () => {
    const random = createRandom(111);
    const commands = Array.from({ length: 300_000 }, (_, index) => {
      const left = random() * 1930 - 5;
      const top = random() * 1090 - 5;

      return index % 97 === 96
        ? boxOf(rectangleOf(left, top, left + random() * 60, top + random() * 40), randomColor(random))
        : glyphOf(rectangleOf(left, top, left + 4 + random() * 9, top + 4 + random() * 7), tallPart(Math.floor(random() * 192)), randomColor(random), index % 4000 < 2000 ? EFontSheet.FONT1 : EFontSheet.FONT2);
    });

    return sceneOf(1920, 1080, listOf(commands), { sheets: makeSheets() }, DEFAULT_FRAME_STATE, 0x101010FF);
  },
};
