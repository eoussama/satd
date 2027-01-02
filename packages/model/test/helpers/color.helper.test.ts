import { describe, expect, it } from "vitest";

import { formatDecimalColor, formatHexColor, getLuminance, parseColor, toChannels, toColor, withAlpha } from "../../src/helpers/color.helper.ts";



/**
 * @description
 * Colors that sit on the edges of what 32 bits hold, where signed arithmetic goes wrong
 */
const COLORS = [0x00000000, 0x000000FF, 0x7FFFFFFF, 0x80000000, 0x80808080, 0xE1E1E1FF, 0xFF0000FF, 0xFFFFFFFF];

describe("toColor", () => {
  it("should put red first and alpha last, as Pawn writes a color", () => {
    expect(toColor({ red: 0x12, green: 0x34, blue: 0x56, alpha: 0x78 })).toBe(0x12345678);
  });

  it("should keep a color whose red is above 127 positive", () => {
    expect(toColor({ red: 255, green: 0, blue: 0, alpha: 255 })).toBe(4278190335);
    expect(toColor({ red: 255, green: 255, blue: 255, alpha: 255 })).toBe(4294967295);
  });

  it("should round a channel and stop it at either end", () => {
    expect(toColor({ red: 300, green: -5, blue: 127.6, alpha: 0.4 })).toBe(0xFF008000);
  });

  it("should take a channel that is not a number for 0", () => {
    expect(toColor({ red: Number.NaN, green: 1, blue: 2, alpha: 3 })).toBe(0x00010203);
  });
});

describe("toChannels", () => {
  it("should take a color apart into its red, green, blue and alpha", () => {
    expect(toChannels(0x12345678)).toEqual({ red: 0x12, green: 0x34, blue: 0x56, alpha: 0x78 });
  });

  it("should read the red of a color above 0x7FFFFFFF as a channel, not as a sign", () => {
    expect(toChannels(0xFFFFFFFF)).toEqual({ red: 255, green: 255, blue: 255, alpha: 255 });
    expect(toChannels(0x80000000)).toEqual({ red: 128, green: 0, blue: 0, alpha: 0 });
  });

  it("should take the signed number a 32-bit cell holds for the color it stands for", () => {
    expect(toChannels(-1)).toEqual({ red: 255, green: 255, blue: 255, alpha: 255 });
    expect(toChannels(-16776961)).toEqual({ red: 255, green: 0, blue: 0, alpha: 255 });
  });

  it("should give back the color it was built from", () => {
    for (const color of COLORS) {
      expect(toColor(toChannels(color))).toBe(color);
    }
  });
});

describe("withAlpha", () => {
  it("should replace the alpha and keep the red, green and blue", () => {
    expect(withAlpha(0xFF0000FF, 0x80)).toBe(0xFF000080);
    expect(withAlpha(0xFFFFFFFF, 0)).toBe(0xFFFFFF00);
    expect(withAlpha(0x00000000, 255)).toBe(0x000000FF);
  });

  it("should round the alpha and stop it at either end", () => {
    expect(withAlpha(0x12345600, 999)).toBe(0x123456FF);
    expect(withAlpha(0x123456FF, -1)).toBe(0x12345600);
    expect(withAlpha(0x12345600, 1.5)).toBe(0x12345602);
  });
});

describe("formatHexColor", () => {
  it("should write eight upper case digits after 0x", () => {
    expect(formatHexColor(0xABCDEF12)).toBe("0xABCDEF12");
    expect(formatHexColor(0xFFFFFFFF)).toBe("0xFFFFFFFF");
  });

  it("should fill a small color with leading zeros", () => {
    expect(formatHexColor(0xFF)).toBe("0x000000FF");
    expect(formatHexColor(0)).toBe("0x00000000");
  });

  it("should write the signed number a 32-bit cell holds as the color it stands for", () => {
    expect(formatHexColor(-1)).toBe("0xFFFFFFFF");
    expect(formatHexColor(-16776961)).toBe("0xFF0000FF");
  });
});

describe("formatDecimalColor", () => {
  it("should write a color whose red is above 127 as a negative number", () => {
    expect(formatDecimalColor(0xFFFFFFFF)).toBe("-1");
    expect(formatDecimalColor(0xFF0000FF)).toBe("-16776961");
    expect(formatDecimalColor(0x80000000)).toBe("-2147483648");
  });

  it("should write any other color as it is", () => {
    expect(formatDecimalColor(0x7FFFFFFF)).toBe("2147483647");
    expect(formatDecimalColor(0x000000FF)).toBe("255");
    expect(formatDecimalColor(0)).toBe("0");
  });
});

describe("parseColor", () => {
  it("should read hexadecimal after 0x, in either case", () => {
    expect(parseColor("0xFF0000FF")).toEqual([null, 4278190335]);
    expect(parseColor("0xff0000ff")).toEqual([null, 4278190335]);
    expect(parseColor("0XFFFFFFFF")).toEqual([null, 4294967295]);
  });

  it("should read fewer than eight hexadecimal digits as a small number", () => {
    expect(parseColor("0xFF")).toEqual([null, 255]);
    expect(parseColor("0x0")).toEqual([null, 0]);
  });

  it("should read a signed decimal as the 32 bits it stands for", () => {
    expect(parseColor("-1")).toEqual([null, 4294967295]);
    expect(parseColor("-16776961")).toEqual([null, 4278190335]);
    expect(parseColor("-2147483648")).toEqual([null, 0x80000000]);
  });

  it("should read an unsigned decimal as it is", () => {
    expect(parseColor("4294967295")).toEqual([null, 4294967295]);
    expect(parseColor("255")).toEqual([null, 255]);
    expect(parseColor("0")).toEqual([null, 0]);
  });

  it("should ignore the spaces around a color", () => {
    expect(parseColor("  0x000000FF\n")).toEqual([null, 255]);
  });

  it("should return an error for a number that does not fit in 32 bits", () => {
    for (const text of ["4294967296", "-2147483649", "0x123456789", "99999999999999999999999"]) {
      const [error, color] = parseColor(text);

      expect(error).toBeInstanceOf(Error);
      expect(color).toBeNull();
    }
  });

  it("should return an error for what is not a number Pawn writes a color as", () => {
    for (const text of ["", " ", "red", "0x", "0xGG", "1.5", "1e3", "#FF0000FF", "{FF0000}", "FF0000FF", "+255", "0x-1"]) {
      const [error, color] = parseColor(text);

      expect(error).toBeInstanceOf(Error);
      expect(color).toBeNull();
    }
  });

  it("should say which text it could not read", () => {
    const [error] = parseColor("red");

    expect(error?.message).toBe("\"red\" is not a color");
  });

  it("should read back what either form writes", () => {
    for (const color of COLORS) {
      expect(parseColor(formatHexColor(color))).toEqual([null, color]);
      expect(parseColor(formatDecimalColor(color))).toEqual([null, color]);
    }
  });
});

describe("getLuminance", () => {
  it("should be as light as it is to the eye, whatever its alpha", () => {
    expect([getLuminance(0x000000FF), getLuminance(0xFFFFFF00)]).toEqual([0, 1]);
    expect(getLuminance(0x808080FF)).toBeCloseTo(0.216, 3);
    expect(getLuminance(0x00FF00FF)).toBeGreaterThan(getLuminance(0xFF0000FF));
    expect(getLuminance(0xFF0000FF)).toBeGreaterThan(getLuminance(0x0000FFFF));
  });
});
