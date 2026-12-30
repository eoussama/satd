import type { IFontData, IFontTable } from "@satd/fonts";

import { TEST_FONT_DATA } from "./fonts.ts";



/*
 * Game files for the tests, made here from nothing: a file of glyph widths and texture dictionaries in the formats
 * the game reads, with made-up numbers and made-up pictures. Nothing of the game's own is in them, and no file of the game is in the repository.
 * See "data/fonts.dat" and "Texture dictionaries (TXD)" in docs/assets.md for the formats.
 * This file draws on nothing of a browser, so that the end-to-end tests build their folder with it too.
 */

/**
 * @description
 * A color as a picture of the tests gives it for a pixel: red, green, blue and alpha, each from 0 to 255
 */
export type TTestColor = readonly [red: number, green: number, blue: number, alpha: number];

/**
 * @description
 * How a texture of the tests is stored in its dictionary
 */
export type TTestFormat = "dxt1" | "dxt3" | "8888";

/**
 * @description
 * A texture of a dictionary of the tests
 */
export interface ITestTexture {

  /**
   * @description
   * The name of the texture, as the file writes it
   */
  readonly name: string;

  /**
   * @description
   * How many pixels wide it is, a multiple of 4
   */
  readonly width: number;

  /**
   * @description
   * How many pixels tall it is, a multiple of 4
   */
  readonly height: number;

  /**
   * @description
   * How it is stored. DXT1 keeps one solid color for each block of 4 by 4 pixels, DXT3 one color for each block
   * and the alpha of every pixel in 16 levels, and 8888 every pixel as it is given.
   */
  readonly format: TTestFormat;

  /**
   * @description
   * Give the color of a pixel
   *
   * @param x - The column of the pixel, from the left
   * @param y - The row of the pixel, from the top
   * @returns Its color
   */
  readonly paint: (x: number, y: number) => TTestColor;
}

/**
 * @description
 * The library id the chunks of San Andreas files hold, which stands for RenderWare 3.6.0.3
 */
const LIBRARY_ID = 0x1803FFFF;

/**
 * @description
 * What the header of a texture says of each way of storing one: its raster format, its Direct3D format,
 * its depth in bits and its flags, where 1 is alpha and 8 is compressed
 */
const FORMATS: Readonly<Record<TTestFormat, readonly [raster: number, d3d: number, depth: number, flags: number]>> = {
  dxt1: [0x0200, 0x31545844, 16, 0x08],
  dxt3: [0x0300, 0x33545844, 16, 0x09],
  8888: [0x0500, 21, 32, 0x01],
};

/**
 * @description
 * Put byte sequences one after the other
 *
 * @param parts - The sequences, in order
 * @returns One array that holds them all
 */
export function join(...parts: ReadonlyArray<ArrayLike<number>>): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(parts.reduce((length, part) => length + part.length, 0));
  let offset = 0;

  for (const part of parts) {
    bytes.set(part, offset);
    offset += part.length;
  }

  return bytes;
}

/**
 * @description
 * Write a number as the bytes of a little-endian integer
 *
 * @param value - The number to write
 * @param size - How many bytes to write it in
 * @returns The bytes, the lowest first
 */
export function toBytes(value: number, size: number): Array<number> {
  return Array.from({ length: size }, (_, index) => Math.floor(value / 2 ** (index * 8)) % 256);
}

/**
 * @description
 * Build a chunk of a RenderWare file: its header of 12 bytes, then its content
 *
 * @param type - The type of the chunk
 * @param content - The bytes of its content
 * @returns The bytes of the chunk
 */
export function buildChunk(type: number, content: ArrayLike<number> = []): Uint8Array<ArrayBuffer> {
  return join(toBytes(type, 4), toBytes(content.length, 4), toBytes(LIBRARY_ID, 4), content);
}

/**
 * @description
 * Bring a color to the 16 bits a compressed block keeps one in: 5 of red, 6 of green and 5 of blue.
 * It is never 0, which a block of the tests keeps for its second color.
 *
 * @param color - The color
 * @returns The color as a 565 word
 */
function to565(color: TTestColor): number {
  return Math.max(((color[0] >> 3) << 11) | ((color[1] >> 2) << 5) | (color[2] >> 3), 1);
}

/**
 * @description
 * Write the pixels of a texture the way its format stores them
 *
 * @param texture - The texture
 * @returns The bytes of its one level
 */
function buildLevel(texture: ITestTexture): Uint8Array<ArrayBuffer> {
  const { width, height, format, paint } = texture;

  if (format === "8888") {
    // Blue, green, red and alpha, row after row.
    return join(...Array.from({ length: width * height }, (_, index) => {
      const [red, green, blue, alpha] = paint(index % width, Math.floor(index / width));

      return [blue, green, red, alpha];
    }));
  }

  const blocks: Array<Array<number>> = [];

  for (let y = 0; y < height; y += 4) {
    for (let x = 0; x < width; x += 4) {
      // One color for the block, which every pixel of it takes: the first of its two, with all its indexes at 0.
      const color = [...toBytes(to565(paint(x, y)), 2), 0, 0, 0, 0, 0, 0];

      // DXT3 keeps 4 bits of alpha for each pixel before the color, two pixels to a byte, the first in the low half.
      const alpha = format === "dxt3"
        ? Array.from({ length: 8 }, (_, index) => {
            const low = paint(x + (index % 2) * 2, y + Math.floor(index / 2))[3] >> 4;
            const high = paint(x + (index % 2) * 2 + 1, y + Math.floor(index / 2))[3] >> 4;

            return low | (high << 4);
          })
        : [];

      blocks.push([...alpha, ...color]);
    }
  }

  return join(...blocks);
}

/**
 * @description
 * Build the chunk of a texture: a struct that holds its header and its one level, then an empty extension
 *
 * @param texture - The texture
 * @returns The bytes of the chunk
 */
function buildTexture(texture: ITestTexture): Uint8Array<ArrayBuffer> {
  const [raster, d3d, depth, flags] = FORMATS[texture.format];
  const level = buildLevel(texture);
  const name = Array.from({ length: 32 }, (_, index) => texture.name.charCodeAt(index) || 0);
  const struct = join(
    toBytes(9, 4),
    toBytes(0x1101, 4),
    name,
    new Uint8Array(32),
    toBytes(raster, 4),
    toBytes(d3d, 4),
    toBytes(texture.width, 2),
    toBytes(texture.height, 2),
    [depth, 1, 4, flags],
    toBytes(level.length, 4),
    level,
  );

  return buildChunk(0x15, join(buildChunk(0x01, struct), buildChunk(0x03)));
}

/**
 * @description
 * Build a texture dictionary: a struct that counts its textures, the textures, then an empty extension
 *
 * @param textures - Its textures, in the order the file holds them
 * @returns The bytes of the file
 */
export function buildDictionary(textures: ReadonlyArray<ITestTexture>): Uint8Array<ArrayBuffer> {
  return buildChunk(0x16, join(buildChunk(0x01, [...toBytes(textures.length, 2), ...toBytes(2, 2)]), ...textures.map(buildTexture), buildChunk(0x03)));
}

/**
 * @description
 * Write the block of a table as a fonts.dat has it: its number and its three sections
 *
 * @param id - The number of the table
 * @param table - The table to write
 * @returns The lines of the block
 */
function writeTable(id: number, table: IFontTable): Array<string> {
  return [
    "[FONT_ID]",
    `${id}`,
    "",
    "[PROP]",
    ...Array.from({ length: 26 }, (_, row) => `${table.widths.slice(row * 8, row * 8 + 8).join("  ")}   # row ${row}`),
    "",
    "[UNPROP]",
    `${table.unproportional}`,
    "",
    "[REPLACEMENT_SPACE_CHAR]",
    `${table.replacementSpace}`,
    "",
  ];
}

/**
 * @description
 * Build the bytes of a fonts.dat in the shape of the game's own, from made-up tables
 *
 * @param data - The widths the file gives, the made-up ones of the tests unless given
 * @returns The bytes of the file
 */
export function buildFontData(data: IFontData = TEST_FONT_DATA): Uint8Array<ArrayBuffer> {
  const lines = ["# a fonts.dat written for the tests", "", "[TOTAL_FONTS]", "2", "", ...data.tables.flatMap((table, id) => writeTable(id, table))];

  return Uint8Array.from(lines.join("\r\n"), character => character.charCodeAt(0));
}

/**
 * @description
 * Make a font sheet for the tests: white throughout, with in each of its cells a made-up mark that is no letter,
 * a soft diamond whose size goes with the place of the cell, so that no two cells next to each other look alike
 *
 * @param name - The name of the sheet, font1 or font2
 * @param size - How many pixels wide and tall it is, a multiple of 4
 * @returns The texture
 */
export function buildSheet(name: string, size: number = 128): ITestTexture {
  const cell = { width: size / 16, height: size / 12.8 };

  return {
    name,
    width: size,
    height: size,
    format: "dxt3",
    paint: (x, y) => {
      const column = Math.floor(x / cell.width);
      const row = Math.floor(y / cell.height);
      const across = Math.abs((x % cell.width + 0.5) / cell.width - 0.5);
      const down = Math.abs((y % cell.height + 0.5) / cell.height - 0.5);
      const reach = 0.25 + ((column * 3 + row * 5) % 4) * 0.06;

      return [255, 255, 255, across + down < reach ? 255 : across + down < reach + 0.1 ? 136 : 0];
    },
  };
}

/**
 * @description
 * Make a sprite for the tests: squares of two colors, each as large as a compressed block or larger
 *
 * @param name - The name of the texture
 * @param size - How many pixels wide and tall it is, a multiple of 4
 * @param first - The color of the square at its top left corner, and of every other one from it
 * @param second - The color of the squares between them
 * @param format - How it is stored, as DXT1 unless given
 * @returns The texture
 */
export function buildSprite(name: string, size: number, first: TTestColor, second: TTestColor, format: TTestFormat = "dxt1"): ITestTexture {
  const square = Math.max(4, size / 4);

  return {
    name,
    width: size,
    height: size,
    format,
    paint: (x, y) => (Math.floor(x / square) + Math.floor(y / square)) % 2 === 0 ? first : second,
  };
}

/**
 * @description
 * Build the files of a small game folder for the tests, each under its path from the folder as the game writes it:
 * the widths of the glyphs, the two font sheets, the dictionary of the HUD, a sprite library of the folder of libraries
 * whose name is in capitals, as the game's own are, and the pictures of the four buttons.
 *
 * @param sheetSize - How many pixels wide and tall the font sheets are
 * @returns The bytes of each file, by its path
 */
export function buildGameFiles(sheetSize: number = 128): Map<string, Uint8Array<ArrayBuffer>> {
  return new Map([
    ["data/fonts.dat", buildFontData()],
    ["models/fonts.txd", buildDictionary([buildSheet("font2", sheetSize), buildSheet("font1", sheetSize)])],
    ["models/hud.txd", buildDictionary([
      buildSprite("radardisc", 16, [40, 160, 90, 255], [20, 60, 140, 255]),
      buildSprite("radar_centre", 8, [255, 255, 255, 255], [255, 255, 255, 0], "8888"),
    ])],
    ["models/txd/LD_TEST.txd", buildDictionary([
      buildSprite("white", 8, [255, 255, 255, 255], [255, 255, 255, 255]),
      buildSprite("chit", 32, [200, 40, 40, 255], [240, 200, 60, 255], "dxt3"),
      buildSprite("glow", 16, [90, 120, 255, 255], [90, 120, 255, 64], "8888"),
    ])],
    ["models/pcbtns.txd", buildDictionary(["up", "down", "left", "right"].map((name, index) => buildSprite(name, 8, [255, 255, 255, 255], [60 * index, 60, 60, 255], "8888")))],
  ]);
}
