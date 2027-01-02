import { Buffer } from "node:buffer";
import { describe, expect, it } from "vitest";
import { readOrientation, readPicture, turnPicture } from "../../src/index.ts";
import { JPEG } from "../fixtures/files.ts";



/**
 * @description
 * Write what a camera says of how it was held
 *
 * @param orientation - The number it says
 * @param isLittle - Whether the lower byte comes first
 * @returns The list, with another entry before that
 */
function write(orientation: number, isLittle: boolean): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(38);
  const view = new DataView(bytes.buffer);

  bytes.fill(isLittle ? 0x49 : 0x4D, 0, 2);
  view.setUint16(2, 42, isLittle);
  view.setUint32(4, 8, isLittle);
  view.setUint16(8, 2, isLittle);
  view.setUint16(10, 0x010F, isLittle);
  view.setUint16(22, 0x0112, isLittle);
  view.setUint16(24, 3, isLittle);
  view.setUint32(26, 1, isLittle);
  view.setUint16(30, orientation, isLittle);

  return bytes;
}

/**
 * @description
 * Make a picture whose pixels are letters
 *
 * @param rows - The letters of each row
 * @returns The picture
 */
const draw = (...rows: ReadonlyArray<string>): Parameters<typeof turnPicture>[0] => ({ width: rows[0]?.length ?? 0, height: rows.length, pixels: Uint8Array.from([...rows.join("")].flatMap(letter => [letter.charCodeAt(0), 0, 0, 255])) });

describe("how a picture lies in its file", () => {
  it("should be what the camera says, in either order of bytes, and as it is where it says nothing that is known", () => {
    for (const isLittle of [true, false]) {
      expect([1, 3, 6, 8].map(value => readOrientation(write(value, isLittle)))).toEqual([1, 3, 6, 8]);
      expect([0, 9, 700].map(value => readOrientation(write(value, isLittle)))).toEqual([1, 1, 1]);
    }

    expect(readOrientation(new Uint8Array())).toBe(1);
    expect(readOrientation(new Uint8Array(12).fill(0xFF))).toBe(1);
    expect(readOrientation(write(6, true).slice(0, 30))).toBe(1);
  });

  it("should be turned to how it is seen", () => {
    // What is seen is the letter F, lying in the file in each of the eight ways.
    const seen = draw("FF", "F.", "F.");
    const lying = [["FF", "F.", "F."], ["FF", ".F", ".F"], [".F", ".F", "FF"], ["F.", "F.", "FF"], ["FFF", "F.."], ["F..", "FFF"], ["..F", "FFF"], ["FFF", "..F"]];

    for (const [index, rows] of lying.entries()) {
      expect(turnPicture(draw(...rows), index + 1), String(index + 1)).toEqual(seen);
    }
  });

  it("should be read from a photo of a phone that was held upright", async () => {
    const file = Buffer.from(JPEG, "base64");
    const said = Buffer.concat([Buffer.from("Exif\0\0", "latin1"), write(6, false)]);
    const head = Buffer.from([0xFF, 0xE1, 0, said.length + 2]);
    const { height, width } = await readPicture(Uint8Array.from(Buffer.concat([file.subarray(0, 2), head, said, file.subarray(2)])));

    expect([width, height]).toEqual([8, 16]);
  });
});
