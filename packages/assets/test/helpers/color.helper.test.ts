import { describe, expect, it } from "vitest";

import { unpack555, unpack565, unpack1555, unpack4444, widenChannel } from "../../src/helpers/color.helper.ts";



describe("widenChannel", () => {
  it("should turn one bit into 0 or 255", () => {
    expect(widenChannel(0, 1)).toBe(0);
    expect(widenChannel(1, 1)).toBe(255);
  });

  it("should multiply four bits by 17", () => {
    for (let value = 0; value < 16; value++) {
      expect(widenChannel(value, 4)).toBe(value * 17);
    }
  });

  it("should follow five bits with their three high bits", () => {
    for (let value = 0; value < 32; value++) {
      expect(widenChannel(value, 5)).toBe((value << 3) | (value >> 2));
    }
  });

  it("should follow six bits with their two high bits", () => {
    for (let value = 0; value < 64; value++) {
      expect(widenChannel(value, 6)).toBe((value << 2) | (value >> 4));
    }
  });

  it("should reach 0 and 255 at the two ends, whatever the number of bits", () => {
    for (let bits = 1; bits <= 8; bits++) {
      expect(widenChannel(0, bits)).toBe(0);
      expect(widenChannel(2 ** bits - 1, bits)).toBe(255);
    }
  });

  it("should repeat the high bits and not round, which differs by one level here and there", () => {
    expect(widenChannel(3, 5)).toBe(24);
    expect(Math.round(3 * 255 / 31)).toBe(25);
  });

  it("should leave eight bits as they are", () => {
    expect(widenChannel(0xAB, 8)).toBe(0xAB);
  });
});

describe("unpack565", () => {
  it("should read red from the five high bits, green from the six in the middle and blue from the five low bits", () => {
    expect(unpack565(0xF800)).toBe(0xFF0000FF);
    expect(unpack565(0x07E0)).toBe(0x00FF00FF);
    expect(unpack565(0x001F)).toBe(0x0000FFFF);
  });

  it("should give an opaque color", () => {
    expect(unpack565(0x0000)).toBe(0x000000FF);
    expect(unpack565(0xFFFF)).toBe(0xFFFFFFFF);
  });

  it("should widen each channel by repeating its high bits", () => {
    // Red 00001, green 000001 and blue 10000.
    expect(unpack565(0x0830)).toBe(0x080484FF);
  });
});

describe("unpack555", () => {
  it("should read red from bits 10 to 14, green from bits 5 to 9 and blue from bits 0 to 4", () => {
    expect(unpack555(0x7C00)).toBe(0xFF0000FF);
    expect(unpack555(0x03E0)).toBe(0x00FF00FF);
    expect(unpack555(0x001F)).toBe(0x0000FFFF);
  });

  it("should give an opaque color whatever bit 15 is", () => {
    expect(unpack555(0x0000)).toBe(0x000000FF);
    expect(unpack555(0x8000)).toBe(0x000000FF);
    expect(unpack555(0xFFFF)).toBe(0xFFFFFFFF);
  });

  it("should widen each channel by repeating its high bits", () => {
    // Red 00001, green 00011 and blue 10000.
    expect(unpack555(0x0470)).toBe(0x081884FF);
  });
});

describe("unpack1555", () => {
  it("should read the color as 555 does", () => {
    expect(unpack1555(0xFC00)).toBe(0xFF0000FF);
    expect(unpack1555(0x83E0)).toBe(0x00FF00FF);
    expect(unpack1555(0x801F)).toBe(0x0000FFFF);
    expect(unpack1555(0x8470)).toBe(0x081884FF);
  });

  it("should make the color invisible when bit 15 is clear, and opaque when it is set", () => {
    expect(unpack1555(0x7FFF)).toBe(0xFFFFFF00);
    expect(unpack1555(0xFFFF)).toBe(0xFFFFFFFF);
    expect(unpack1555(0x0000)).toBe(0x00000000);
    expect(unpack1555(0x8000)).toBe(0x000000FF);
  });
});

describe("unpack4444", () => {
  it("should read alpha from the four high bits, then red, green and blue", () => {
    expect(unpack4444(0xF000)).toBe(0x000000FF);
    expect(unpack4444(0x0F00)).toBe(0xFF000000);
    expect(unpack4444(0x00F0)).toBe(0x00FF0000);
    expect(unpack4444(0x000F)).toBe(0x0000FF00);
  });

  it("should multiply each channel by 17", () => {
    expect(unpack4444(0x1234)).toBe(0x22334411);
    expect(unpack4444(0xFFFF)).toBe(0xFFFFFFFF);
  });
});
