import { describe, expect, it } from "vitest";

import { ETextureAddress } from "../../src/enums/texture-address.enum.ts";
import { addressTexel, filterTexels, getNearestTexel, getTexelPosition } from "../../src/helpers/texel.helper.ts";



describe("getTexelPosition", () => {
  it("should put the edges of a texture half a texel before the first center and half a texel after the last", () => {
    expect(getTexelPosition(0, 4)).toBe(-0.5);
    expect(getTexelPosition(1, 4)).toBe(3.5);
  });

  it("should give a whole number at the center of a texel", () => {
    expect(getTexelPosition(0.125, 4)).toBe(0);
    expect(getTexelPosition(0.375, 4)).toBe(1);
    expect(getTexelPosition(0.875, 4)).toBe(3);
  });

  it("should give the place between two centers", () => {
    expect(getTexelPosition(0.5, 2)).toBe(0.5);
    expect(getTexelPosition(0.25, 512)).toBe(127.5);
  });

  it("should read a texture of 256 texels a quarter of a texel off for a shift of 1/1024", () => {
    expect(getTexelPosition(1 / 1024, 256) - getTexelPosition(0, 256)).toBe(0.25);
  });
});

describe("getNearestTexel", () => {
  it("should give the texel a coordinate falls in", () => {
    expect(getNearestTexel(0, 4)).toBe(0);
    expect(getNearestTexel(0.24, 4)).toBe(0);
    expect(getNearestTexel(0.26, 4)).toBe(1);
    expect(getNearestTexel(0.99, 4)).toBe(3);
  });

  it("should give the texel whose center lies nearest, where the linear filter reads between two", () => {
    // 0.3 of the way across 4 texels lies 0.7 past the center of the first one, and 0.3 before that of the second.
    expect(getTexelPosition(0.3, 4)).toBeCloseTo(0.7, 12);
    expect(getNearestTexel(0.3, 4)).toBe(1);
  });

  it("should give the texel that starts at a coordinate on the edge between two texels", () => {
    expect(getNearestTexel(0.5, 2)).toBe(1);
    expect(getNearestTexel(0.25, 512)).toBe(128);
  });

  it("should give a texel past either edge for a coordinate that lies off the texture", () => {
    expect(getNearestTexel(-0.1, 4)).toBe(-1);
    expect(getNearestTexel(1, 4)).toBe(4);
    expect(getNearestTexel(1 + 1 / 1024, 64)).toBe(64);
  });
});

describe("addressTexel", () => {
  it("should keep a texel that is on the texture", () => {
    for (const address of [ETextureAddress.CLAMP, ETextureAddress.WRAP]) {
      expect(addressTexel(0, 4, address)).toBe(0);
      expect(addressTexel(2, 4, address)).toBe(2);
      expect(addressTexel(3, 4, address)).toBe(3);
    }
  });

  it("should hold the read at the edge", () => {
    expect(addressTexel(-1, 4, ETextureAddress.CLAMP)).toBe(0);
    expect(addressTexel(-100, 4, ETextureAddress.CLAMP)).toBe(0);
    expect(addressTexel(4, 4, ETextureAddress.CLAMP)).toBe(3);
    expect(addressTexel(100, 4, ETextureAddress.CLAMP)).toBe(3);
  });

  it("should go around to the other side", () => {
    expect(addressTexel(-1, 4, ETextureAddress.WRAP)).toBe(3);
    expect(addressTexel(-4, 4, ETextureAddress.WRAP)).toBe(0);
    expect(addressTexel(-5, 4, ETextureAddress.WRAP)).toBe(3);
    expect(addressTexel(4, 4, ETextureAddress.WRAP)).toBe(0);
    expect(addressTexel(5, 4, ETextureAddress.WRAP)).toBe(1);
    expect(addressTexel(103, 4, ETextureAddress.WRAP)).toBe(3);
  });

  it("should read the one texel of a texture that has only one", () => {
    for (const index of [-2, -1, 0, 1, 2]) {
      expect(addressTexel(index, 1, ETextureAddress.CLAMP)).toBe(0);
      expect(addressTexel(index, 1, ETextureAddress.WRAP)).toBe(0);
    }
  });
});

describe("filterTexels", () => {
  it("should give a texel as it is at its center", () => {
    expect(filterTexels(10, 20, 30, 40, 0, 0)).toBe(10);
    expect(filterTexels(10, 20, 30, 40, 1, 0)).toBe(20);
    expect(filterTexels(10, 20, 30, 40, 0, 1)).toBe(30);
    expect(filterTexels(10, 20, 30, 40, 1, 1)).toBe(40);
  });

  it("should weigh two texels by how near each is, along either axis", () => {
    expect(filterTexels(0, 100, 0, 100, 0.25, 0)).toBe(25);
    expect(filterTexels(0, 100, 0, 100, 0.25, 1)).toBe(25);
    expect(filterTexels(0, 0, 100, 100, 0, 0.75)).toBe(75);
    expect(filterTexels(0, 0, 100, 100, 1, 0.75)).toBe(75);
  });

  it("should weigh four texels by how near each is", () => {
    // Across a quarter of the way: 12.5 on top and 32.5 below. Halfway down between the two: 22.5.
    expect(filterTexels(10, 20, 30, 40, 0.25, 0.5)).toBe(22.5);

    // The four weights are 3/16, 1/16, 9/16 and 3/16: 0 + 255/16 + 0 + 765/16.
    expect(filterTexels(0, 255, 0, 255, 0.25, 0.75)).toBe(63.75);
  });

  it("should give the mean of four texels halfway between them", () => {
    expect(filterTexels(0, 100, 200, 40, 0.5, 0.5)).toBe(85);
    expect(filterTexels(0, 255, 255, 0, 0.5, 0.5)).toBe(127.5);
  });

  it("should give four equal texels back whatever the weights", () => {
    for (const [across, down] of [[0.1, 0.7], [1 / 3, 2 / 3], [0.999, 0.001]] as const) {
      expect(filterTexels(221, 221, 221, 221, across, down)).toBe(221);
    }
  });

  it("should not round what it gives", () => {
    expect(filterTexels(0, 255, 0, 255, 1 / 512, 0)).toBe(0.498046875);
  });
});
