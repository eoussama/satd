import { describe, expect, it } from "vitest";

import { fromHsv, getLuminance, isColor, readColor, toCssColor, toHsv } from "./color.helper.ts";



describe("a color", () => {
  it("should be a whole number of 32 bits, where it is read from what is not trusted", () => {
    expect([0, 0x3F6B4FFF, 0xFFFFFFFF].every(isColor)).toBe(true);
    expect([-1, 1.5, 2 ** 32, Number.NaN, Infinity, "255", null, undefined, [255]].some(isColor)).toBe(false);
  });

  describe("read from what is typed", () => {
    it("should read 0xRRGGBBAA as Pawn writes it, in either case", () => {
      expect(readColor("0xE1E1E1FF")).toEqual([null, 0xE1E1E1FF]);
      expect(readColor("0xff000080")).toEqual([null, 0xFF000080]);
    });

    it("should take six digits as a color without its alpha, which is then solid", () => {
      expect(readColor("0xFF8000")).toEqual([null, 0xFF8000FF]);
      expect(readColor("#FF8000")).toEqual([null, 0xFF8000FF]);
      expect(readColor("ff8000")).toEqual([null, 0xFF8000FF]);
    });

    it("should take a # as a style sheet writes a color, with or without the alpha", () => {
      expect(readColor("#11223344")).toEqual([null, 0x11223344]);
      expect(readColor("#ff8000")).toEqual([null, 0xFF8000FF]);
    });

    it("should take three or four digits after a # as the short way a style sheet writes six or eight", () => {
      expect(readColor("#F00")).toEqual([null, 0xFF0000FF]);
      expect(readColor("#0f08")).toEqual([null, 0x00FF0088]);
    });

    it("should refuse any other count of digits after a #, which no style sheet writes", () => {
      for (const text of ["#F", "#F0", "#F0000", "#F000000", "#F00000000"]) {
        expect(readColor(text)[0]).toBeInstanceOf(Error);
      }
    });

    it("should read eight digits with nothing before them when one of them is a letter", () => {
      expect(readColor("E1E1E1FF")).toEqual([null, 0xE1E1E1FF]);
    });

    it("should read six digits as a color though none of them is a letter, and eight that start with a 0", () => {
      expect(readColor("112233")).toEqual([null, 0x112233FF]);
      expect(readColor("000000")).toEqual([null, 0x000000FF]);
      expect(readColor("00000000")).toEqual([null, 0x00000000]);
      expect(readColor("00000080")).toEqual([null, 0x00000080]);
    });

    it("should read any other digits alone as a decimal number, as the model does", () => {
      expect(readColor("255")).toEqual([null, 255]);
      expect(readColor("65535")).toEqual([null, 0x0000FFFF]);
      expect(readColor("16711935")).toEqual([null, 0x00FF00FF]);
      expect(readColor("4294967295")).toEqual([null, 0xFFFFFFFF]);
    });

    it("should read a signed decimal number as the color a 32-bit cell holds", () => {
      expect(readColor("-1")).toEqual([null, 0xFFFFFFFF]);
      expect(readColor("-16776961")).toEqual([null, 0xFF0000FF]);
    });

    it("should read the short hexadecimal numbers the model reads, as they are", () => {
      expect(readColor("0xFF")).toEqual([null, 0xFF]);
      expect(readColor("0xF00")).toEqual([null, 0xF00]);
      expect(readColor("0X1234567")).toEqual([null, 0x1234567]);
    });

    it("should ignore the spaces around it", () => {
      expect(readColor("  0x000000FF ")).toEqual([null, 0x000000FF]);
    });

    it("should read one that a page or another keyboard wrote", () => {
      expect(readColor("\u00A0\uFF030f8\u200B")).toEqual([null, 0x00FF88FF]);
      expect(readColor("\uFEFF0xFF0000FF\u202F")).toEqual([null, 0xFF0000FF]);
    });

    it("should refuse what is not a color", () => {
      for (const text of ["", "red", "0x", "#", "0xGG0000FF", "0x123456789", "12.5", "99999999999", "#12345G"]) {
        const [error, color] = readColor(text);

        expect(error).toBeInstanceOf(Error);
        expect(color).toBeNull();
      }
    });
  });

  describe("written for the page", () => {
    it("should be its three channels and its alpha as a fraction", () => {
      expect(toCssColor(0xFF8000FF)).toBe("rgb(255 128 0 / 1)");
      expect(toCssColor(0x80808080)).toBe("rgb(128 128 128 / 0.502)");
      expect(toCssColor(0x00000000)).toBe("rgb(0 0 0 / 0)");
    });
  });

  it("should be as light as it is to the eye, whatever its alpha", () => {
    expect([getLuminance(0x000000FF), getLuminance(0xFFFFFF00)]).toEqual([0, 1]);
    expect(getLuminance(0x808080FF)).toBeCloseTo(0.216, 3);
    expect(getLuminance(0x00FF00FF)).toBeGreaterThan(getLuminance(0xFF0000FF));
    expect(getLuminance(0xFF0000FF)).toBeGreaterThan(getLuminance(0x0000FFFF));
  });

  describe("as a picker shows it", () => {
    it("should tell the hue, the saturation and the brightness of the pure colors", () => {
      expect(toHsv(0xFF0000FF)).toEqual({ hue: 0, saturation: 1, value: 1, alpha: 255 });
      expect(toHsv(0x00FF00FF)).toEqual({ hue: 120, saturation: 1, value: 1, alpha: 255 });
      expect(toHsv(0x0000FFFF)).toEqual({ hue: 240, saturation: 1, value: 1, alpha: 255 });
      expect(toHsv(0xFFFF00FF).hue).toBe(60);
      expect(toHsv(0xFF00FFFF).hue).toBe(300);
    });

    it("should tell a gray as no hue and no saturation, and keep the alpha as the game counts it", () => {
      expect(toHsv(0x80808040)).toEqual({ hue: 0, saturation: 0, value: 128 / 255, alpha: 0x40 });
      expect(toHsv(0x000000FF)).toEqual({ hue: 0, saturation: 0, value: 0, alpha: 255 });
      expect(toHsv(0xFFFFFFFF)).toEqual({ hue: 0, saturation: 0, value: 1, alpha: 255 });
    });

    it("should build the pure colors back", () => {
      expect(fromHsv({ hue: 0, saturation: 1, value: 1, alpha: 255 })).toBe(0xFF0000FF);
      expect(fromHsv({ hue: 120, saturation: 1, value: 1, alpha: 255 })).toBe(0x00FF00FF);
      expect(fromHsv({ hue: 240, saturation: 1, value: 1, alpha: 128 })).toBe(0x0000FF80);
      expect(fromHsv({ hue: 60, saturation: 1, value: 1, alpha: 255 })).toBe(0xFFFF00FF);
      expect(fromHsv({ hue: 180, saturation: 1, value: 1, alpha: 255 })).toBe(0x00FFFFFF);
      expect(fromHsv({ hue: 300, saturation: 1, value: 1, alpha: 255 })).toBe(0xFF00FFFF);
    });

    it("should take a hue of a full turn as no turn, and a hue below zero as the one it is around the wheel", () => {
      expect(fromHsv({ hue: 360, saturation: 1, value: 1, alpha: 255 })).toBe(0xFF0000FF);
      expect(fromHsv({ hue: -120, saturation: 1, value: 1, alpha: 255 })).toBe(0x0000FFFF);
    });

    it("should come back as it was for every color it is asked about", () => {
      const colors = [0xE1E1E1FF, 0x80808080, 0x000000FF, 0xB4191DFF, 0x36682CFF, 0x323C7FFF, 0xE2C063FF, 0xA86EFCFF, 0x736FEE12, 0x01020304, 0xFEFDFCFB];

      for (const color of colors) {
        expect(fromHsv(toHsv(color))).toBe(color);
      }
    });
  });
});
