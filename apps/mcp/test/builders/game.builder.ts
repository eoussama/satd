import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";



/*
 * A folder of the game for the tests, made here from nothing: a file of glyph widths and texture dictionaries in the formats the game reads,
 * with made-up numbers and made-up pictures. Nothing of the game's own is in it.
 */

/**
 * @description
 * How wide every letter of that game is, which is nothing like those that stand in for the real ones
 */
export const TEST_WIDTH = 30;

/**
 * @description
 * Put the bytes of a number in front of some others, the lowest first
 *
 * @param value - The number
 * @param size - How many bytes it takes
 * @returns The bytes
 */
function toBytes(value: number, size: number): Array<number> {
  return Array.from({ length: size }, (_, index) => Math.floor(value / 2 ** (index * 8)) % 256);
}

/**
 * @description
 * Build a chunk of a RenderWare file
 *
 * @param type - Its type
 * @param content - Its bytes
 * @returns The chunk
 */
function buildChunk(type: number, content: ArrayLike<number> = []): Uint8Array {
  return Uint8Array.from([...toBytes(type, 4), ...toBytes(content.length, 4), ...toBytes(0x1803FFFF, 4), ...Array.from(content)]);
}

/**
 * @description
 * Build a texture dictionary with textures of one color each, which are seen through in no place
 *
 * @param names - What they are called
 * @param color - Their color: blue, green, red and alpha
 * @returns The file
 */
function buildDictionary(names: ReadonlyArray<string>, color: readonly [number, number, number, number]): Uint8Array {
  const size = 8;
  const textures = names.map((name) => {
    const level = Array.from({ length: size * size * 4 }, (_, index) => color[index % 4] ?? 0);
    const struct = [
      ...toBytes(9, 4),
      ...toBytes(0x1101, 4),
      ...Array.from({ length: 32 }, (_, index) => name.charCodeAt(index) || 0),
      ...toBytes(0, 32),
      ...toBytes(0x0500, 4),
      ...toBytes(21, 4),
      ...toBytes(size, 2),
      ...toBytes(size, 2),
      32,
      1,
      4,
      1,
      ...toBytes(level.length, 4),
      ...level,
    ];

    return buildChunk(0x15, [...buildChunk(0x01, struct), ...buildChunk(0x03)]);
  });

  return buildChunk(0x16, [...buildChunk(0x01, [...toBytes(textures.length, 2), ...toBytes(2, 2)]), ...textures.flatMap(texture => Array.from(texture)), ...buildChunk(0x03)]);
}

/**
 * @description
 * Write the small game into a folder of its own
 *
 * @returns A promise that settles with the folder
 */
export async function buildGame(): Promise<string> {
  const folder = await mkdtemp(join(tmpdir(), "satd-game-"));
  const widths = Array.from({ length: 26 }, () => Array.from({ length: 8 }).fill(TEST_WIDTH).join(" "));
  const table = (id: number): Array<string> => ["[FONT_ID]", String(id), "[PROP]", ...widths, "[UNPROP]", "20", "[REPLACEMENT_SPACE_CHAR]", "10", ""];

  await Promise.all(["data", "models", "models/txd", "audio"].map(async one => mkdir(join(folder, one), { recursive: true })));
  await writeFile(join(folder, "data/fonts.dat"), ["[TOTAL_FONTS]", "2", "", ...table(0), ...table(1)].join("\r\n"));
  await writeFile(join(folder, "models/fonts.txd"), buildDictionary(["font1", "font2"], [255, 255, 255, 255]));
  await writeFile(join(folder, "models/hud.txd"), buildDictionary(["radar_cash"], [0, 0, 255, 255]));
  await writeFile(join(folder, "models/txd/LD_SPAC.txd"), buildDictionary(["white"], [255, 255, 255, 255]));

  return folder;
}
