import type { TFontSheet } from "@satd/fonts";
import type { ISheet, ISpritePicture } from "@satd/raster";
import type { IRect } from "@satd/viewport";

import { invariant } from "@eoussama/core";
import { EFontSheet, FONT_SOURCES, getGlyph, getGlyphQuad, toTexels } from "@satd/fonts";
import { ARROW_SPRITE, NORTH_SPRITE, RING_SPRITE } from "@satd/hud";
import { EFont } from "@satd/model";
import { HUD_RIFLE, STAND_IN_PICTURE, STAND_IN_SHEET } from "../consts/hud-sample.const.ts";



/**
 * @description
 * What a stand-in is drawn in. The colors of the text and of the outline come with the paint.
 */
const WHITE = "#ffffff";

/**
 * @description
 * What the edge of a stand-in is drawn in where its picture brings it along
 */
const BLACK = "#000000";

/**
 * @description
 * The letters of the money and of the clock, and where their ink is in the rectangle a glyph is drawn in, as shares of it from the left and the top.
 * They are where the stock letters are, so what is laid out around them stays clear of the real ones.
 */
const PRICE_INK = {
  digit: { x: 0, y: 0.186, width: 0.574, height: 0.632 },
  dollar: { x: 0, y: 0.132, width: 0.568, height: 0.741 },
  colon: { x: 0.18, y: 0.3, width: 0.2, height: 0.42 },
} as const;

/**
 * @description
 * How wide and how high the stub over a dollar sign and the one under it are, as shares of the sign
 */
const DOLLAR_STUB = { width: 0.34, height: 0.1 } as const;

/**
 * @description
 * Where the ink of a digit of the ammunition is in the rectangle a glyph is drawn in
 */
const AMMUNITION_INK = { x: 0, y: 0.2, width: 0.44, height: 0.6 } as const;

/**
 * @description
 * Where the ink of a star is in the rectangle a glyph is drawn in
 */
const STAR_INK = { x: 0.05, y: 0.083, width: 0.92, height: 0.731 } as const;

/**
 * @description
 * How far out the black of the ring starts and ends, as shares of half its size
 */
const RING = { inner: 0.888, outer: 0.99 } as const;

/**
 * @description
 * A gun, by its corners as shares of the picture of a weapon. It is this project's own, and no weapon of the game's.
 */
const GUN: ReadonlyArray<readonly [x: number, y: number]> = [
  [0.08, 0.26],
  [0.9, 0.26],
  [0.9, 0.44],
  [0.56, 0.44],
  [0.52, 0.58],
  [0.38, 0.58],
  [0.33, 0.82],
  [0.1, 0.82],
  [0.17, 0.46],
  [0.08, 0.4],
];

/**
 * @description
 * Draw on a canvas of its own and read back what was drawn
 *
 * @param size - How many texels a side of it has
 * @param draw - Draws on it
 * @returns Its texels, 4 bytes each
 */
function drawTexels(size: number, draw: (context: CanvasRenderingContext2D) => void): Uint8Array {
  const canvas = document.createElement("canvas");

  canvas.width = size;
  canvas.height = size;

  const context = canvas.getContext("2d", { willReadFrequently: true });

  invariant(context, "The browser gives no canvas to draw what stands in for the game's pictures on");
  draw(context);

  return new Uint8Array(context.getImageData(0, 0, size, size).data.buffer);
}

/**
 * @description
 * Find where the ink of a letter goes on a sheet
 *
 * @param font - The font the letter is of
 * @param character - The letter
 * @param ink - Where the ink is in the rectangle the glyph is drawn in, as shares of it
 * @returns The rectangle, in texels
 */
function findInk(font: typeof EFont.GOTHIC | typeof EFont.PRICEDOWN | typeof EFont.SUBTITLES, character: string, ink: IRect): IRect {
  const { cell } = getGlyph(FONT_SOURCES[font], character.charCodeAt(0));
  const quad = toTexels(getGlyphQuad(cell ?? 0), STAND_IN_SHEET, STAND_IN_SHEET);
  const [width, height] = [quad.right - quad.left, quad.bottomRight - quad.top];

  return { x: quad.left + ink.x * width, y: quad.top + ink.y * height, width: ink.width * width, height: ink.height * height };
}

/**
 * @description
 * Draw a letter so that its ink fills a rectangle whole, whatever shape the letter has in the font
 *
 * @param context - The context to draw on, with the font set
 * @param character - The letter
 * @param ink - The rectangle, in texels
 */
function drawLetter(context: CanvasRenderingContext2D, character: string, ink: IRect): void {
  const { actualBoundingBoxAscent: rise, actualBoundingBoxDescent: drop, actualBoundingBoxLeft: before, actualBoundingBoxRight: after } = context.measureText(character);
  const [width, height] = [before + after, rise + drop];

  if (width > 0 && height > 0) {
    context.save();
    context.translate(ink.x, ink.y);
    context.scale(ink.width / width, ink.height / height);
    context.fillText(character, before, rise);
    context.restore();
  }
}

/**
 * @description
 * Draw a dollar sign that fills a rectangle: an S with a stub over it and under it, each as thick as a stroke of the money.
 * The bar of the font's own sign is so thin that the outline, which is copies of the letter around it, falls apart into lines there.
 *
 * @param context - The context to draw on, with the font set
 * @param ink - The rectangle, in texels
 */
function drawDollar(context: CanvasRenderingContext2D, ink: IRect): void {
  const { x, y, width, height } = ink;
  const [left, stub] = [x + width * (1 - DOLLAR_STUB.width) / 2, height * DOLLAR_STUB.height];

  drawLetter(context, "S", { x, y: y + stub, width, height: height - stub * 2 });
  // They reach into the S, whose curves are thinnest where they meet it.
  context.fillRect(left, y, width * DOLLAR_STUB.width, stub * 1.5);
  context.fillRect(left, y + height - stub * 1.5, width * DOLLAR_STUB.width, stub * 1.5);
}

/**
 * @description
 * Draw a star with five points that fills a rectangle
 *
 * @param context - The context to draw on
 * @param ink - The rectangle, in texels
 */
function drawStar(context: CanvasRenderingContext2D, ink: IRect): void {
  const corners = Array.from({ length: 10 }, (_, index) => {
    const reach = index % 2 === 0 ? 1 : 0.42;
    const angle = index * Math.PI / 5 - Math.PI / 2;

    return [Math.cos(angle) * reach, Math.sin(angle) * reach] as const;
  });
  const [across, down] = [corners.map(([x]) => x), corners.map(([, y]) => y)];
  const [left, top] = [Math.min(...across), Math.min(...down)];
  const [width, height] = [Math.max(...across) - left, Math.max(...down) - top];

  context.beginPath();
  corners.forEach(([x, y]) => context.lineTo(ink.x + (x - left) / width * ink.width, ink.y + (y - top) / height * ink.height));
  context.closePath();
  context.fill();
}

/**
 * @description
 * Draw what stands in for a font sheet: the few letters the HUD is written with, each where the game keeps it
 *
 * @param family - The font of the interface, which the letters are of
 * @param draw - Draws the letters
 * @returns The sheet
 */
function drawSheet(family: string, draw: (context: CanvasRenderingContext2D) => void): ISheet {
  const texels = drawTexels(STAND_IN_SHEET, (context) => {
    context.fillStyle = WHITE;
    context.font = `800 ${STAND_IN_SHEET / 8}px ${family}`;
    draw(context);
  });

  const alpha = new Uint8Array(STAND_IN_SHEET * STAND_IN_SHEET);

  // There are a million texels, which a loop goes through many times as fast as anything that is called for each.
  for (let index = 0; index < alpha.length; index++) {
    alpha[index] = texels[index * 4 + 3] ?? 0;
  }

  return { width: STAND_IN_SHEET, height: STAND_IN_SHEET, alpha, pixels: null };
}

/**
 * @description
 * Draw what stands in for the font sheets of the game while they are not known, as far as the HUD needs them.
 * No letter of the game's is in them: they are those of the interface, stretched to the places the pictures of the game have the letters at.
 *
 * @param family - The font of the interface
 * @returns The two sheets
 */
export function drawStandInSheets(family: string): ReadonlyMap<TFontSheet, ISheet> {
  const digits = Array.from("0123456789");

  return new Map([
    [EFontSheet.FONT1, drawSheet(family, (context) => {
      digits.forEach(digit => drawLetter(context, digit, findInk(EFont.PRICEDOWN, digit, PRICE_INK.digit)));
      digits.forEach(digit => drawLetter(context, digit, findInk(EFont.SUBTITLES, digit, AMMUNITION_INK)));
      drawDollar(context, findInk(EFont.PRICEDOWN, "$", PRICE_INK.dollar));
      drawLetter(context, ":", findInk(EFont.PRICEDOWN, ":", PRICE_INK.colon));

      const { x, y, width, height } = findInk(EFont.SUBTITLES, "-", AMMUNITION_INK);

      context.fillRect(x + width * 0.15, y + height * 0.45, width * 0.7, height * 0.18);
    })],
    [EFontSheet.FONT2, drawSheet(family, context => drawStar(context, findInk(EFont.GOTHIC, "]", STAR_INK)))],
  ]);
}

/**
 * @description
 * Draw what stands in for the pictures of the HUD while those of the game are not known: a quarter of a ring, a letter N on a black disc,
 * a drop that points up, and a gun. They are this project's own, as large as those of the game are drawn.
 *
 * @param family - The font of the interface
 * @returns The pictures, each under the library and the texture it stands in for
 */
export function drawStandInPictures(family: string): ReadonlyMap<string, ISpritePicture> {
  const size = STAND_IN_PICTURE;
  const toPicture = (draw: (context: CanvasRenderingContext2D) => void): ISpritePicture => ({ width: size, height: size, pixels: drawTexels(size, draw), hasAlpha: true });

  return new Map([
    [RING_SPRITE, toPicture((context) => {
      // The game has one quarter, whose middle is its lower right corner, and draws it four times.
      context.strokeStyle = WHITE;
      context.lineWidth = (RING.outer - RING.inner) * size;
      context.beginPath();
      context.arc(size, size, (RING.outer + RING.inner) / 2 * size, Math.PI, Math.PI * 1.5);
      context.stroke();
    })],
    [NORTH_SPRITE, toPicture((context) => {
      context.fillStyle = BLACK;
      context.beginPath();
      context.arc(size / 2, size / 2, size * 0.48, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = WHITE;
      context.font = `800 ${size / 2}px ${family}`;
      drawLetter(context, "N", { x: size * 0.28, y: size * 0.28, width: size * 0.44, height: size * 0.44 });
    })],
    [ARROW_SPRITE, toPicture((context) => {
      context.beginPath();
      context.moveTo(size * 0.5, size * 0.06);
      context.bezierCurveTo(size * 0.6, size * 0.34, size * 0.82, size * 0.46, size * 0.82, size * 0.64);
      context.arc(size * 0.5, size * 0.64, size * 0.32, 0, Math.PI);
      context.bezierCurveTo(size * 0.18, size * 0.46, size * 0.4, size * 0.34, size * 0.5, size * 0.06);
      context.closePath();
      context.fillStyle = WHITE;
      context.fill();
      context.strokeStyle = BLACK;
      context.lineWidth = size * 0.1;
      context.lineJoin = "round";
      context.stroke();
    })],
    [HUD_RIFLE.icon, toPicture((context) => {
      context.beginPath();
      GUN.forEach(([x, y]) => context.lineTo(x * size, y * size));
      context.closePath();
      context.lineJoin = "round";
      context.strokeStyle = BLACK;
      context.lineWidth = size * 0.1;
      context.stroke();
      context.fillStyle = "#d8dce4";
      context.fill();
    })],
  ]);
}
