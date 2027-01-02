import { Buffer } from "node:buffer";
import { deflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { decodePng, encodePng } from "../../src/index.ts";
import { KINDS } from "../fixtures/files.ts";



/**
 * @description
 * Read bytes that are written in base64
 *
 * @param text - The text
 * @returns The bytes
 */
const read = (text: string): Uint8Array<ArrayBuffer> => Uint8Array.from(Buffer.from(text, "base64"));

/**
 * @description
 * Write a picture in the seven turns a PNG can come in
 *
 * @param width - How many pixels wide it is
 * @param height - How many pixels tall it is
 * @param pixels - Its pixels
 * @param whole - The same as a PNG that comes in one
 * @returns The file, with no checks that are right, since none is looked at
 */
function writeInTurns(width: number, height: number, pixels: Uint8Array, whole: Uint8Array): Uint8Array {
  const rows: Array<number> = [];

  for (const [left, top, across, down] of [[0, 0, 8, 8], [4, 0, 8, 8], [0, 4, 4, 8], [2, 0, 4, 4], [0, 2, 2, 4], [1, 0, 2, 2], [0, 1, 1, 2]] as const) {
    for (let y = left < width ? top : height; y < height; y += down) {
      rows.push(0);

      for (let x = left; x < width; x += across) {
        rows.push(...pixels.subarray((y * width + x) * 4, (y * width + x) * 4 + 4));
      }
    }
  }

  const data = deflateSync(Uint8Array.from(rows));
  const head = whole.slice(0, 33);
  const length = Buffer.alloc(4);

  head[28] = 1;
  length.writeUInt32BE(data.length);

  return Uint8Array.from(Buffer.concat([head, length, Buffer.from("IDAT"), data, Buffer.alloc(4), whole.slice(-12)]));
}

describe("decodePng", () => {
  it.each(KINDS)("should read %s as another program does", async (_, file, pixels) => {
    expect((await decodePng(read(file))).pixels).toEqual(read(pixels));
  });

  it("should read one that comes in seven turns, however small", async () => {
    for (const [width, height] of [[9, 7], [1, 1], [3, 2], [16, 16]] as const) {
      const pixels = Uint8Array.from({ length: width * height * 4 }, (_, index) => index * 37 % 256);

      expect(await decodePng(writeInTurns(width, height, pixels, await encodePng(width, height, pixels)))).toEqual({ width, height, pixels });
    }
  });

  it("should read one with a few bytes behind its rows, as some programs leave them", async () => {
    const pixels = Uint8Array.from({ length: 9 * 7 * 4 }, (_, index) => index * 37 % 256);
    const file = Buffer.from(writeInTurns(9, 7, pixels, await encodePng(9, 7, pixels)));
    const length = file.readUInt32BE(33);
    const padded = Buffer.concat([file.subarray(0, 41 + length), Buffer.from([1, 0, 1]), file.subarray(41 + length)]);

    padded.writeUInt32BE(length + 3, 33);

    expect(await decodePng(Uint8Array.from(padded))).toEqual({ width: 9, height: 7, pixels });
  });

  it("should refuse one that is cut off, damaged or none at all", async () => {
    const file = await encodePng(40, 40, Uint8Array.from({ length: 6400 }, (_, index) => index * 73 % 251));

    await expect(decodePng(new Uint8Array())).rejects.toThrow("The file is no PNG.");
    await expect(decodePng(file.slice(0, 20))).rejects.toThrow("The PNG has no header that can be read.");
    await expect(decodePng(file.slice(0, 300))).rejects.toThrow("PNG");
    await expect(decodePng(file.map((byte, index) => index > 60 && index < 90 ? 0xFF : byte))).rejects.toMatchObject({ name: "PictureError" });
  });

  it("should refuse one that says it is larger than any screen, before it makes room for it", async () => {
    const file = await encodePng(1, 1, Uint8Array.of(1, 2, 3, 4));

    file.set([0, 1, 0, 0, 0, 1, 0, 0], 16);

    await expect(decodePng(file)).rejects.toThrow("65536 by 65536");
  });

  it("should read a whole screen in no time", async () => {
    const pixels = new Uint8Array(1920 * 1080 * 4).fill(90);
    const file = await encodePng(1920, 1080, pixels);
    const start = performance.now();
    const picture = await decodePng(file);

    expect(picture.pixels.length).toBe(pixels.length);
    expect(performance.now() - start).toBeLessThan(1500);
  });
});
