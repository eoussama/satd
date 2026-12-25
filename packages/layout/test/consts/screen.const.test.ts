import { describe, expect, it } from "vitest";

import { UNIT_X, UNIT_Y } from "../../src/consts/screen.const.ts";



/**
 * @description
 * Read the 32 bits a float is kept in
 *
 * @param value - The float
 * @returns Its bits, as an unsigned whole number
 */
function bitsOf(value: number): number {
  const view = new DataView(new ArrayBuffer(4));

  view.setFloat32(0, value);

  return view.getUint32(0);
}

describe("the units of the screen", () => {
  it("should be the two floats the game keeps, bit for bit", () => {
    expect(bitsOf(UNIT_X)).toBe(0x3ACCCCCD);
    expect(bitsOf(UNIT_Y)).toBe(0x3B124925);
  });

  it("should be a hair more than one over the size of the canvas", () => {
    expect(UNIT_X).toBeGreaterThan(1 / 640);
    expect(UNIT_Y).toBeGreaterThan(1 / 448);
    expect(UNIT_X).toBeCloseTo(1 / 640, 9);
    expect(UNIT_Y).toBeCloseTo(1 / 448, 9);
  });
});
