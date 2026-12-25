import { describe, expect, it } from "vitest";

import { EAssetErrorCode } from "../../src/enums/asset-error-code.enum.ts";
import { decodeDxt1, decodeDxt3, decodeDxt5, unpremultiply } from "../../src/helpers/dxt.helper.ts";



/**
 * @description
 * A pixel, as its red, green, blue and alpha
 */
type TPixel = readonly [red: number, green: number, blue: number, alpha: number];

/**
 * @description
 * The colors the test blocks decode to
 */
const RED: TPixel = [255, 0, 0, 255];
const BLUE: TPixel = [0, 0, 255, 255];
const REDDISH: TPixel = [170, 0, 85, 255];
const BLUISH: TPixel = [85, 0, 170, 255];
const PURPLE: TPixel = [128, 0, 128, 255];
const CLEAR: TPixel = [0, 0, 0, 0];

/**
 * @description
 * The choices of a color block whose rows take colors 0 1 2 3, then 3 2 1 0, then 0 throughout, then 3 throughout.
 * A pixel takes 2 bits, the first pixel of a row the lowest.
 */
const CHOICES = [0xE4, 0x1B, 0x00, 0xFF];

/**
 * @description
 * A DXT1 block that stores red, then blue.
 * Red is the greater as a number, so the block has four colors.
 */
const FOUR_COLORS = [0x00, 0xF8, 0x1F, 0x00, ...CHOICES];

/**
 * @description
 * What the block of four colors decodes to
 */
const FOUR_COLORS_PIXELS: ReadonlyArray<TPixel> = [
  RED,
  BLUE,
  REDDISH,
  BLUISH,
  BLUISH,
  REDDISH,
  BLUE,
  RED,
  RED,
  RED,
  RED,
  RED,
  BLUISH,
  BLUISH,
  BLUISH,
  BLUISH,
];

/**
 * @description
 * A DXT1 block that stores blue, then red.
 * Blue is not the greater as a number, so the block has three colors and a transparent one.
 */
const THREE_COLORS = [0x1F, 0x00, 0x00, 0xF8, ...CHOICES];

/**
 * @description
 * What the block of three colors decodes to
 */
const THREE_COLORS_PIXELS: ReadonlyArray<TPixel> = [
  BLUE,
  RED,
  PURPLE,
  CLEAR,
  CLEAR,
  PURPLE,
  RED,
  BLUE,
  BLUE,
  BLUE,
  BLUE,
  BLUE,
  CLEAR,
  CLEAR,
  CLEAR,
  CLEAR,
];

/**
 * @description
 * A color block that stores black, then white, with the same choices.
 * In DXT3 and DXT5 it has four colors, though black is not the greater.
 */
const GRAYS = [0x00, 0x00, 0xFF, 0xFF, ...CHOICES];

/**
 * @description
 * The gray level each pixel of the block of grays decodes to
 */
const GRAY_LEVELS = [0, 255, 85, 170, 170, 85, 255, 0, 0, 0, 0, 0, 170, 170, 170, 170];

/**
 * @description
 * The alpha half of a DXT3 block whose pixels have alpha 0 to 15, in order.
 * A pixel takes 4 bits, the first pixel of a byte the lowest.
 */
const RISING_ALPHA = [0x10, 0x32, 0x54, 0x76, 0x98, 0xBA, 0xDC, 0xFE];

/**
 * @description
 * The alpha choices of a DXT5 block whose pixels take alphas 0 to 7, then 0 to 7 again.
 * A pixel takes 3 bits, the first pixel the lowest of the 48.
 */
const RISING_CHOICES = [0x88, 0xC6, 0xFA, 0x88, 0xC6, 0xFA];

/**
 * @description
 * Lay pixels out as the bytes a decoder returns
 *
 * @param pixels - The pixels, row by row
 * @returns Their bytes, 4 for each pixel
 */
function flatten(pixels: ReadonlyArray<TPixel>): Uint8Array {
  return Uint8Array.from(pixels.flat());
}

/**
 * @description
 * Take some pixels of a block of 4 by 4, by their numbers
 *
 * @param pixels - The 16 pixels of the block
 * @param numbers - Which pixels to take, in order
 * @returns The pixels that were asked for
 */
function pick(pixels: ReadonlyArray<TPixel>, numbers: ReadonlyArray<number>): Array<TPixel> {
  return numbers.map(number => pixels[number] ?? CLEAR);
}

/**
 * @description
 * Give the pixels of the block of grays their alpha
 *
 * @param alphas - The alpha of each of the 16 pixels
 * @returns The 16 pixels
 */
function grays(alphas: ReadonlyArray<number>): Array<TPixel> {
  return GRAY_LEVELS.map((level, index) => [level, level, level, alphas[index] ?? 0]);
}

describe("decodeDxt1", () => {
  it("should blend two more colors a third of the way from each when the first color is the greater", () => {
    expect(decodeDxt1(Uint8Array.from(FOUR_COLORS), 4, 4)).toEqual([null, flatten(FOUR_COLORS_PIXELS)]);
  });

  it("should blend one color halfway and keep one transparent when the first color is not the greater", () => {
    expect(decodeDxt1(Uint8Array.from(THREE_COLORS), 4, 4)).toEqual([null, flatten(THREE_COLORS_PIXELS)]);
  });

  it("should make the fourth color transparent black when the two colors are equal", () => {
    const green = [0xE0, 0x07, 0xE0, 0x07];

    expect(decodeDxt1(Uint8Array.from([...green, 0x00, 0x00, 0x00, 0x00]), 1, 1)).toEqual([null, flatten([[0, 255, 0, 255]])]);
    expect(decodeDxt1(Uint8Array.from([...green, 0x02, 0x00, 0x00, 0x00]), 1, 1)).toEqual([null, flatten([[0, 255, 0, 255]])]);
    expect(decodeDxt1(Uint8Array.from([...green, 0x03, 0x00, 0x00, 0x00]), 1, 1)).toEqual([null, flatten([CLEAR])]);
  });

  it("should widen a stored color by repeating its high bits", () => {
    // Red 00001, green 000001 and blue 10000, stored twice.
    expect(decodeDxt1(Uint8Array.from([0x30, 0x08, 0x30, 0x08, 0x00, 0x00, 0x00, 0x00]), 1, 1)).toEqual([null, flatten([[8, 4, 132, 255]])]);
  });

  it("should round a color blended by thirds to the nearest level", () => {
    // The darkest red above black, 8, then black: two thirds of it is 5.33 and one third is 2.67.
    const block = [0x00, 0x08, 0x00, 0x00];

    expect(decodeDxt1(Uint8Array.from([...block, 0x02, 0x00, 0x00, 0x00]), 1, 1)).toEqual([null, flatten([[5, 0, 0, 255]])]);
    expect(decodeDxt1(Uint8Array.from([...block, 0x03, 0x00, 0x00, 0x00]), 1, 1)).toEqual([null, flatten([[3, 0, 0, 255]])]);
  });

  it("should round a color blended by halves up when it falls between two levels", () => {
    // Black, then a red of 33: halfway is 16.5.
    expect(decodeDxt1(Uint8Array.from([0x00, 0x00, 0x00, 0x20, 0x02, 0x00, 0x00, 0x00]), 1, 1)).toEqual([null, flatten([[17, 0, 0, 255]])]);
  });

  it("should decode the blocks of a row from left to right", () => {
    const [error, pixels] = decodeDxt1(Uint8Array.from([...FOUR_COLORS, ...THREE_COLORS]), 8, 4);
    const rows = [0, 4, 8, 12].flatMap(start => [...FOUR_COLORS_PIXELS.slice(start, start + 4), ...THREE_COLORS_PIXELS.slice(start, start + 4)]);

    expect(error).toBeNull();
    expect(pixels).toEqual(flatten(rows));
  });

  it("should decode the rows of blocks from top to bottom", () => {
    const [error, pixels] = decodeDxt1(Uint8Array.from([...FOUR_COLORS, ...THREE_COLORS]), 4, 8);

    expect(error).toBeNull();
    expect(pixels).toEqual(flatten([...FOUR_COLORS_PIXELS, ...THREE_COLORS_PIXELS]));
  });

  it("should take the blocks of a level several blocks wide and several tall row by row from the top left", () => {
    // Six blocks of one color each, which a level of 12 by 8 holds 3 across and 2 down.
    const words = [[0x00, 0xF8], [0xE0, 0x07], [0x1F, 0x00], [0xFF, 0xFF], [0x00, 0x00], [0xE0, 0xFF]];
    const colors: ReadonlyArray<TPixel> = [RED, [0, 255, 0, 255], BLUE, [255, 255, 255, 255], [0, 0, 0, 255], [255, 255, 0, 255]];
    const data = Uint8Array.from(words.flatMap(word => [...word, ...word, 0x00, 0x00, 0x00, 0x00]));
    const [error, pixels] = decodeDxt1(data, 12, 8);
    const expected = Array.from({ length: 12 * 8 }, (_, index) => colors[Math.floor(index / 48) * 3 + Math.floor((index % 12) / 4)] ?? CLEAR);

    expect(error).toBeNull();
    expect(pixels).toEqual(flatten(expected));
  });

  it("should drop the pixels of the last blocks that fall outside the level", () => {
    const [error, pixels] = decodeDxt1(Uint8Array.from([...FOUR_COLORS, ...THREE_COLORS]), 5, 3);

    expect(error).toBeNull();
    expect(pixels).toEqual(flatten([
      ...pick(FOUR_COLORS_PIXELS, [0, 1, 2, 3]),
      ...pick(THREE_COLORS_PIXELS, [0]),
      ...pick(FOUR_COLORS_PIXELS, [4, 5, 6, 7]),
      ...pick(THREE_COLORS_PIXELS, [4]),
      ...pick(FOUR_COLORS_PIXELS, [8, 9, 10, 11]),
      ...pick(THREE_COLORS_PIXELS, [8]),
    ]));
  });

  it("should decode a level smaller than a block from the top left of one", () => {
    expect(decodeDxt1(Uint8Array.from(FOUR_COLORS), 2, 2)).toEqual([null, flatten(pick(FOUR_COLORS_PIXELS, [0, 1, 4, 5]))]);
    expect(decodeDxt1(Uint8Array.from(FOUR_COLORS), 1, 4)).toEqual([null, flatten(pick(FOUR_COLORS_PIXELS, [0, 4, 8, 12]))]);
  });

  it("should ignore what follows the blocks the level takes", () => {
    expect(decodeDxt1(Uint8Array.from([...FOUR_COLORS, 1, 2, 3]), 4, 4)).toEqual([null, flatten(FOUR_COLORS_PIXELS)]);
  });

  it("should read from data that is a view on a longer buffer", () => {
    const data = Uint8Array.from([9, 9, 9, ...THREE_COLORS, ...FOUR_COLORS]).subarray(11);

    expect(decodeDxt1(data, 4, 4)).toEqual([null, flatten(FOUR_COLORS_PIXELS)]);
  });

  it("should return an error for data shorter than 8 bytes for each block", () => {
    const [error, pixels] = decodeDxt1(Uint8Array.from(FOUR_COLORS), 5, 4);

    expect(error?.code).toBe(EAssetErrorCode.TRUNCATED);
    expect(error?.message).toBe("A level of 5 by 4 takes 16 bytes, and 8 are there");
    expect(pixels).toBeNull();
    expect(decodeDxt1(Uint8Array.from(FOUR_COLORS).subarray(0, 7), 1, 1)[0]?.code).toBe(EAssetErrorCode.TRUNCATED);
    expect(decodeDxt1(new Uint8Array(0), 4, 4)[0]?.code).toBe(EAssetErrorCode.TRUNCATED);
  });

  it("should return an error for a size a texture cannot have", () => {
    expect(decodeDxt1(Uint8Array.from(FOUR_COLORS), 0, 4)[0]?.code).toBe(EAssetErrorCode.INVALID_SIZE);
    expect(decodeDxt1(Uint8Array.from(FOUR_COLORS), 4, 2.5)[0]?.code).toBe(EAssetErrorCode.INVALID_SIZE);
    expect(decodeDxt1(Uint8Array.from(FOUR_COLORS), 16385, 1)[0]?.code).toBe(EAssetErrorCode.INVALID_SIZE);
  });
});

describe("decodeDxt3", () => {
  it("should read 4 bits of alpha for each pixel and multiply them by 17", () => {
    const [error, pixels] = decodeDxt3(Uint8Array.from([...RISING_ALPHA, ...GRAYS]), 4, 4);

    expect(error).toBeNull();
    expect(pixels).toEqual(flatten(grays([0, 17, 34, 51, 68, 85, 102, 119, 136, 153, 170, 187, 204, 221, 238, 255])));
  });

  it("should always blend four colors, whichever of the two stored is the greater", () => {
    const opaque = [0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF];

    // Black then white, which in DXT1 would make the fourth color transparent black.
    expect(decodeDxt3(Uint8Array.from([...opaque, 0x00, 0x00, 0xFF, 0xFF, 0x03, 0x00, 0x00, 0x00]), 1, 1)).toEqual([null, flatten([[170, 170, 170, 255]])]);
    expect(decodeDxt3(Uint8Array.from([...opaque, 0xFF, 0xFF, 0x00, 0x00, 0x03, 0x00, 0x00, 0x00]), 1, 1)).toEqual([null, flatten([[85, 85, 85, 255]])]);
    expect(decodeDxt3(Uint8Array.from([...opaque, 0xE0, 0x07, 0xE0, 0x07, 0x03, 0x00, 0x00, 0x00]), 1, 1)).toEqual([null, flatten([[0, 255, 0, 255]])]);
  });

  it("should keep the color of a pixel whose alpha is zero", () => {
    const [error, pixels] = decodeDxt3(Uint8Array.from([0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0xFF, 0xFF, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]), 2, 1);

    expect(error).toBeNull();
    expect(pixels).toEqual(flatten([[255, 255, 255, 0], [255, 255, 255, 0]]));
  });

  it("should decode several blocks, dropping the pixels that fall outside the level", () => {
    const white = [0xFF, 0xFF, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00];
    const [error, pixels] = decodeDxt3(Uint8Array.from([...RISING_ALPHA, ...GRAYS, ...RISING_ALPHA, ...white]), 6, 2);

    expect(error).toBeNull();
    expect(pixels).toEqual(flatten([
      ...pick(grays([0, 17, 34, 51]), [0, 1, 2, 3]),
      [255, 255, 255, 0],
      [255, 255, 255, 17],
      ...pick(grays([0, 0, 0, 0, 68, 85, 102, 119]), [4, 5, 6, 7]),
      [255, 255, 255, 68],
      [255, 255, 255, 85],
    ]));
  });

  it("should return an error for data shorter than 16 bytes for each block", () => {
    const [error, pixels] = decodeDxt3(Uint8Array.from([...RISING_ALPHA, ...GRAYS]).subarray(0, 15), 4, 4);

    expect(error?.code).toBe(EAssetErrorCode.TRUNCATED);
    expect(error?.message).toBe("A level of 4 by 4 takes 16 bytes, and 15 are there");
    expect(pixels).toBeNull();
  });

  it("should return an error for a size a texture cannot have", () => {
    expect(decodeDxt3(Uint8Array.from([...RISING_ALPHA, ...GRAYS]), 4, -4)[0]?.code).toBe(EAssetErrorCode.INVALID_SIZE);
  });
});

describe("decodeDxt5", () => {
  it("should spread six alphas between the two stored when the first is the greater", () => {
    const [error, pixels] = decodeDxt5(Uint8Array.from([255, 0, ...RISING_CHOICES, ...GRAYS]), 4, 4);

    expect(error).toBeNull();
    expect(pixels).toEqual(flatten(grays([255, 0, 219, 182, 146, 109, 73, 36, 255, 0, 219, 182, 146, 109, 73, 36])));
  });

  it("should spread four alphas between the two stored and add 0 and 255 when the first is not the greater", () => {
    const [error, pixels] = decodeDxt5(Uint8Array.from([0, 255, ...RISING_CHOICES, ...GRAYS]), 4, 4);

    expect(error).toBeNull();
    expect(pixels).toEqual(flatten(grays([0, 255, 51, 102, 153, 204, 0, 255, 0, 255, 51, 102, 153, 204, 0, 255])));
  });

  it("should add 0 and 255 when the two stored alphas are equal", () => {
    const [error, pixels] = decodeDxt5(Uint8Array.from([100, 100, ...RISING_CHOICES, ...GRAYS]), 4, 2);

    expect(error).toBeNull();
    expect(pixels).toEqual(flatten(pick(grays([100, 100, 100, 100, 100, 100, 0, 255]), [0, 1, 2, 3, 4, 5, 6, 7])));
  });

  it("should round a blended alpha to the nearest level", () => {
    // Between 0 and 3 the four alphas are 0.6, 1.2, 1.8 and 2.4.
    const [error, pixels] = decodeDxt5(Uint8Array.from([0, 3, ...RISING_CHOICES, ...GRAYS]), 4, 2);

    expect(error).toBeNull();
    expect(pixels).toEqual(flatten(pick(grays([0, 3, 1, 1, 2, 2, 0, 255]), [0, 1, 2, 3, 4, 5, 6, 7])));
  });

  it("should read the choices of the last 8 pixels from the last 3 bytes of the 6", () => {
    // The first 8 pixels take the first alpha, the last 8 the second.
    const [error, pixels] = decodeDxt5(Uint8Array.from([200, 40, 0x00, 0x00, 0x00, 0x49, 0x92, 0x24, ...GRAYS]), 4, 4);

    expect(error).toBeNull();
    expect(pixels).toEqual(flatten(grays([200, 200, 200, 200, 200, 200, 200, 200, 40, 40, 40, 40, 40, 40, 40, 40])));
  });

  it("should always blend four colors, whichever of the two stored is the greater", () => {
    const opaque = [255, 255, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00];

    expect(decodeDxt5(Uint8Array.from([...opaque, 0x00, 0x00, 0xFF, 0xFF, 0x03, 0x00, 0x00, 0x00]), 1, 1)).toEqual([null, flatten([[170, 170, 170, 255]])]);
  });

  it("should decode several blocks, dropping the pixels that fall outside the level", () => {
    const first = [255, 0, ...RISING_CHOICES, ...GRAYS];
    const second = [0, 255, ...RISING_CHOICES, ...GRAYS];
    const [error, pixels] = decodeDxt5(Uint8Array.from([...first, ...second]), 2, 5);

    expect(error).toBeNull();
    expect(pixels).toEqual(flatten([
      ...pick(grays([255, 0, 219, 182, 146, 109, 73, 36, 255, 0, 219, 182, 146, 109, 73, 36]), [0, 1, 4, 5, 8, 9, 12, 13]),
      ...pick(grays([0, 255]), [0, 1]),
    ]));
  });

  it("should return an error for data shorter than 16 bytes for each block", () => {
    const [error, pixels] = decodeDxt5(Uint8Array.from([255, 0, ...RISING_CHOICES, ...GRAYS]), 4, 5);

    expect(error?.code).toBe(EAssetErrorCode.TRUNCATED);
    expect(error?.message).toBe("A level of 4 by 5 takes 32 bytes, and 16 are there");
    expect(pixels).toBeNull();
  });

  it("should return an error for a size a texture cannot have", () => {
    expect(decodeDxt5(Uint8Array.from([255, 0, ...RISING_CHOICES, ...GRAYS]), Number.NaN, 4)[0]?.code).toBe(EAssetErrorCode.INVALID_SIZE);
  });
});

describe("unpremultiply", () => {
  it("should multiply each channel by 255, divide it by the alpha and round it", () => {
    expect(unpremultiply(Uint8Array.from([100, 50, 25, 128]))).toEqual(Uint8Array.from([199, 100, 50, 128]));
  });

  it("should hold a channel to 255", () => {
    expect(unpremultiply(Uint8Array.from([200, 100, 99, 100]))).toEqual(Uint8Array.from([255, 255, 252, 100]));
    expect(unpremultiply(Uint8Array.from([1, 0, 255, 1]))).toEqual(Uint8Array.from([255, 0, 255, 1]));
  });

  it("should leave a pixel that is invisible or opaque as it is", () => {
    expect(unpremultiply(Uint8Array.from([10, 20, 30, 0, 40, 50, 60, 255]))).toEqual(Uint8Array.from([10, 20, 30, 0, 40, 50, 60, 255]));
  });

  it("should take each pixel on its own", () => {
    expect(unpremultiply(Uint8Array.from([100, 50, 25, 128, 10, 20, 30, 0, 127, 127, 127, 254]))).toEqual(Uint8Array.from([199, 100, 50, 128, 10, 20, 30, 0, 128, 128, 128, 254]));
  });

  it("should leave bytes that do not make a whole pixel as they are", () => {
    expect(unpremultiply(Uint8Array.from([100, 50, 25, 128, 100, 50, 25]))).toEqual(Uint8Array.from([199, 100, 50, 128, 100, 50, 25]));
    expect(unpremultiply(new Uint8Array(0))).toEqual(new Uint8Array(0));
  });

  it("should return an array of its own and leave the one it is given alone", () => {
    const pixels = Uint8Array.from([100, 50, 25, 128]);
    const plain = unpremultiply(pixels);

    expect(plain).not.toBe(pixels);
    expect(pixels).toEqual(Uint8Array.from([100, 50, 25, 128]));
  });
});
