import { describe, expect, it } from "vitest";

import { EAssetErrorCode } from "../../src/enums/asset-error-code.enum.ts";
import { AssetError } from "../../src/errors/asset.error.ts";
import { checkLevel, fillLevel } from "../../src/helpers/level.helper.ts";



describe("checkLevel", () => {
  it("should find nothing wrong with data that holds exactly the bytes its size takes", () => {
    expect(checkLevel(new Uint8Array(16), 2, 2, 16)).toBeNull();
  });

  it("should ignore what follows the bytes that are needed", () => {
    expect(checkLevel(new Uint8Array(20), 2, 2, 16)).toBeNull();
  });

  it("should take a level of one pixel, and one as long as a texture can be", () => {
    expect(checkLevel(new Uint8Array(4), 1, 1, 4)).toBeNull();
    expect(checkLevel(new Uint8Array(4), 16384, 1, 4)).toBeNull();
    expect(checkLevel(new Uint8Array(4), 1, 16384, 4)).toBeNull();
  });

  it("should refuse data that is shorter than its size takes, and say by how much", () => {
    const error = checkLevel(new Uint8Array(15), 2, 2, 16);

    expect(error).toBeInstanceOf(AssetError);
    expect(error?.code).toBe(EAssetErrorCode.TRUNCATED);
    expect(error?.offset).toBeNull();
    expect(error?.message).toBe("A level of 2 by 2 takes 16 bytes, and 15 are there");
  });

  it("should refuse a width or a height that is zero, negative, too long, not whole or not a number", () => {
    for (const side of [0, -1, 16385, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(checkLevel(new Uint8Array(64), side, 2, 16)?.code).toBe(EAssetErrorCode.INVALID_SIZE);
      expect(checkLevel(new Uint8Array(64), 2, side, 16)?.code).toBe(EAssetErrorCode.INVALID_SIZE);
    }
  });

  it("should say which size it refuses", () => {
    expect(checkLevel(new Uint8Array(0), 0, 40000, 0)?.message).toBe("A level cannot be 0 by 40000: each side is a whole number from 1 to 16384");
  });

  it("should look at the size before the data", () => {
    expect(checkLevel(new Uint8Array(0), 0, 2, 16)?.code).toBe(EAssetErrorCode.INVALID_SIZE);
  });
});

describe("fillLevel", () => {
  it("should give back a level that holds every byte its size takes, as it is", () => {
    const data = Uint8Array.from([1, 2, 3, 4]);

    expect(fillLevel(data, 2, 2, 4)).toBe(data);
  });

  it("should give back a level that holds more than its size takes, as it is", () => {
    const data = Uint8Array.from([1, 2, 3, 4, 5]);

    expect(fillLevel(data, 2, 2, 4)).toBe(data);
  });

  it("should put a zero behind a level for each byte it lacks", () => {
    expect(fillLevel(Uint8Array.from([1, 2, 3]), 2, 4, 8)).toEqual(Uint8Array.from([1, 2, 3, 0, 0, 0, 0, 0]));
  });

  it("should give a level of zeros for a level the file holds nothing of", () => {
    expect(fillLevel(new Uint8Array(0), 4, 4, 16)).toEqual(new Uint8Array(16));
  });

  it("should leave the bytes it is given as they are, and fill bytes of its own", () => {
    const data = Uint8Array.from([9, 9, 1, 2, 9]).subarray(2, 4);
    const whole = fillLevel(data, 2, 2, 4);

    expect(whole).toEqual(Uint8Array.from([1, 2, 0, 0]));
    expect(whole.buffer).not.toBe(data.buffer);
    expect(data).toEqual(Uint8Array.from([1, 2]));
  });

  it("should give back a level whose size no texture can have as it is, for the decoder to refuse", () => {
    const data = Uint8Array.from([1, 2]);

    for (const [width, height] of [[0, 4], [4, 0], [-1, 4], [2.5, 4], [16385, 1], [1, 16385], [Number.NaN, 4], [4, Number.POSITIVE_INFINITY]] as const) {
      expect(fillLevel(data, width, height, 1e12)).toBe(data);
    }
  });

  it("should give back a level as it is when its layout is not known, which takes no byte", () => {
    const data = new Uint8Array(0);

    expect(fillLevel(data, 4, 4, 0)).toBe(data);
  });
});
