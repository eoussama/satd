import { describe, expect, it } from "vitest";

import { formatFloat32, parseFloat32, toFloat32 } from "../../src/helpers/float.helper.ts";



/**
 * @description
 * Make a source of float32 values that gives the same ones on every run, spread over every size a float32 has
 *
 * @param seed - Where the sequence starts
 * @returns A function that gives the next finite float32 of the sequence
 */
function createSource(seed: number): () => number {
  const view = new DataView(new ArrayBuffer(4));
  let state = seed;

  return () => {
    do {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      view.setUint32(0, state);
    } while (!Number.isFinite(view.getFloat32(0)));

    return view.getFloat32(0);
  };
}

/**
 * @description
 * Count the digits of a decimal that say something: all but the zeros in front of it and behind it
 *
 * @param text - The decimal
 * @returns How many significant digits it has
 */
function countDigits(text: string): number {
  return text.replace(/[-.]/g, "").replace(/^0+/, "").replace(/0+$/, "").length;
}

/**
 * @description
 * Read a decimal as the float32 nearest to it
 *
 * @param text - The decimal
 * @returns The float32
 */
function read(text: string): number {
  return Math.fround(Number(text));
}

describe("toFloat32", () => {
  it("should bring a number to the float32 nearest to it", () => {
    expect(toFloat32(0.48)).toBe(0.47999998927116394);
    expect(toFloat32(1.12)).toBe(1.1200000047683716);
    expect(toFloat32(16777217)).toBe(16777216);
    expect(toFloat32(-317.8)).toBe(Math.fround(-317.8));
  });

  it("should leave a float32 as it is", () => {
    for (const value of [0, 1, -12.5, 1280, 0.47999998927116394, 3.4028234663852886e38, 1.401298464324817e-45]) {
      expect(toFloat32(value)).toBe(value);
      expect(toFloat32(toFloat32(value))).toBe(value);
    }
  });

  it("should give zero without a sign", () => {
    expect(Object.is(toFloat32(-0), 0)).toBe(true);
    expect(Object.is(toFloat32(-1e-60), 0)).toBe(true);
    expect(Object.is(toFloat32(0), 0)).toBe(true);
  });

  it("should make a number too large for a float32 one that is not finite, and keep one that is not a number", () => {
    expect(toFloat32(1e39)).toBe(Number.POSITIVE_INFINITY);
    expect(toFloat32(-1e39)).toBe(Number.NEGATIVE_INFINITY);
    expect(toFloat32(Number.NaN)).toBeNaN();
  });
});

describe("formatFloat32", () => {
  it("should write the float32 nearest to a decimal as that decimal", () => {
    expect(formatFloat32(Math.fround(0.48))).toBe("0.48");
    expect(formatFloat32(Math.fround(1.12))).toBe("1.12");
    expect(formatFloat32(Math.fround(317.8))).toBe("317.8");
    expect(formatFloat32(Math.fround(0.1))).toBe("0.1");
    expect(formatFloat32(Math.fround(-22.3))).toBe("-22.3");
  });

  it("should not write the digits a double holds of a float32", () => {
    expect(String(Math.fround(0.48))).toBe("0.47999998927116394");
    expect(formatFloat32(0.47999998927116394)).toBe("0.48");
  });

  it("should bring a number to the float32 nearest to it first", () => {
    expect(formatFloat32(0.48)).toBe("0.48");
    expect(formatFloat32(0.4800000001)).toBe("0.48");
    expect(formatFloat32(16777217)).toBe("16777216");
    expect(formatFloat32(1 / 3)).toBe("0.33333334");
  });

  it("should write a whole number without a point", () => {
    expect(formatFloat32(1280)).toBe("1280");
    expect(formatFloat32(1)).toBe("1");
    expect(formatFloat32(-640)).toBe("-640");
    expect(formatFloat32(100000)).toBe("100000");
  });

  it("should write zero without a sign", () => {
    expect(formatFloat32(0)).toBe("0");
    expect(formatFloat32(-0)).toBe("0");
    expect(formatFloat32(1e-60)).toBe("0");
    expect(formatFloat32(-1e-60)).toBe("0");
  });

  it("should write a number below 1 with one zero in front of its point", () => {
    expect(formatFloat32(0.5)).toBe("0.5");
    expect(formatFloat32(-0.25)).toBe("-0.25");
    expect(formatFloat32(0.001)).toBe("0.001");
  });

  it("should write a very small or a very large number out in full, without an exponent", () => {
    expect(formatFloat32(1e-7)).toBe("0.0000001");
    expect(formatFloat32(1.5e21)).toBe("1500000000000000000000");
    expect(formatFloat32(3.4028234663852886e38)).toBe("340282350000000000000000000000000000000");
    expect(formatFloat32(1.401298464324817e-45)).toBe(`0.${"0".repeat(44)}1`);
  });

  it("should write a number that is not finite as it is called, which does not read back", () => {
    expect(formatFloat32(Number.NaN)).toBe("NaN");
    expect(formatFloat32(Number.POSITIVE_INFINITY)).toBe("Infinity");
    expect(formatFloat32(Number.NEGATIVE_INFINITY)).toBe("-Infinity");
    expect(formatFloat32(1e39)).toBe("Infinity");
    expect(parseFloat32(formatFloat32(Number.NaN))[0]).toBeInstanceOf(Error);
    expect(parseFloat32(formatFloat32(1e39))[0]).toBeInstanceOf(Error);
  });

  it("should write every multiple of a thousandth a design uses as it is typed", () => {
    for (let thousandths = -4000; thousandths <= 4000; thousandths++) {
      expect(formatFloat32(Math.fround(thousandths / 1000))).toBe(String(thousandths / 1000));
    }

    for (let halves = -1280; halves <= 2560; halves++) {
      expect(formatFloat32(halves / 2)).toBe(String(halves / 2));
    }
  });

  it("should write a decimal that reads back as the same float32, whatever its size", () => {
    const next = createSource(0x5A7D);

    for (let index = 0; index < 20000; index++) {
      const value = next();

      expect(read(formatFloat32(value))).toBe(value);
    }
  });

  it("should write no more than 9 digits, and no digit a shorter decimal could do without", () => {
    const next = createSource(0x1F0E);

    for (let index = 0; index < 5000; index++) {
      const value = Math.abs(next());
      const text = formatFloat32(value);
      const digits = countDigits(text);
      const [mantissa = "", power = ""] = value.toExponential(Math.max(digits - 2, 0)).split("e");
      const shorter = Number(mantissa.replace(".", ""));
      const exponent = Number(power) - Math.max(digits - 2, 0);

      expect(digits).toBeLessThanOrEqual(9);
      expect(digits === 1 ? [] : [shorter - 1, shorter, shorter + 1].filter(candidate => read(`${candidate}e${exponent}`) === value)).toEqual([]);
    }
  });

  it("should find the shortest decimal next to a power of two, where it is not the nearest one of its length", () => {
    expect(read("1.5474250e26")).not.toBe(2 ** 87);
    expect(formatFloat32(2 ** 87)).toBe("154742510000000000000000000");
    expect(read(formatFloat32(2 ** 87))).toBe(2 ** 87);
    expect(formatFloat32(2 ** -96)).toBe(`0.${"0".repeat(28)}12621775`);
    expect(read(formatFloat32(2 ** -96))).toBe(2 ** -96);
  });

  it("should write every power of two a float32 holds so that it reads back", () => {
    for (let power = -149; power <= 127; power++) {
      expect(read(formatFloat32(2 ** power))).toBe(2 ** power);
      expect(read(formatFloat32(-(2 ** power)))).toBe(-(2 ** power));
    }
  });
});

describe("parseFloat32", () => {
  it("should read a decimal as the float32 nearest to it", () => {
    expect(parseFloat32("0.48")).toEqual([null, Math.fround(0.48)]);
    expect(parseFloat32("0.479999")).toEqual([null, Math.fround(0.479999)]);
    expect(parseFloat32("1280")).toEqual([null, 1280]);
    expect(parseFloat32("-12.5")).toEqual([null, -12.5]);
  });

  it("should read a float32, not the double of the same digits", () => {
    expect(parseFloat32("0.48")[1]).not.toBe(0.48);
    expect(parseFloat32("0.48")[1]).toBe(0.47999998927116394);
  });

  it("should read a number with or without digits on either side of its point", () => {
    expect(parseFloat32("5.")).toEqual([null, 5]);
    expect(parseFloat32(".5")).toEqual([null, 0.5]);
    expect(parseFloat32("05.50")).toEqual([null, 5.5]);
  });

  it("should read a sign in front and an exponent behind", () => {
    expect(parseFloat32("+2")).toEqual([null, 2]);
    expect(parseFloat32("-2")).toEqual([null, -2]);
    expect(parseFloat32("1e3")).toEqual([null, 1000]);
    expect(parseFloat32("1.5E+2")).toEqual([null, 150]);
    expect(parseFloat32("25e-2")).toEqual([null, 0.25]);
  });

  it("should ignore the spaces around a number", () => {
    expect(parseFloat32("  0.5\t")).toEqual([null, 0.5]);
  });

  it("should read zero without a sign", () => {
    expect(Object.is(parseFloat32("-0")[1], 0)).toBe(true);
    expect(Object.is(parseFloat32("-0.0")[1], 0)).toBe(true);
    expect(Object.is(parseFloat32("-1e-60")[1], 0)).toBe(true);
    expect(Object.is(parseFloat32("0")[1], 0)).toBe(true);
  });

  it("should read a number too small for a float32 as zero", () => {
    expect(parseFloat32("1e-60")).toEqual([null, 0]);
  });

  it("should refuse a number too large for a float32", () => {
    for (const text of ["1e39", "-1e39", "3.5e38", `1${"0".repeat(40)}`]) {
      const [error, value] = parseFloat32(text);

      expect(error).toBeInstanceOf(Error);
      expect(error?.message).toBe(`"${text}" is not a number a 32-bit float can hold`);
      expect(value).toBeNull();
    }
  });

  it("should take the largest number a float32 holds", () => {
    expect(parseFloat32("3.4028235e38")).toEqual([null, 3.4028234663852886e38]);
  });

  it("should refuse what is not a decimal number", () => {
    for (const text of ["", " ", "abc", "0x10", "1,5", "1.2.3", "--1", "+-1", "1e", "e5", ".", "1 2", "12px", "Infinity", "-Infinity", "NaN", "0b1", "1_000"]) {
      expect(parseFloat32(text)[0]).toBeInstanceOf(Error);
      expect(parseFloat32(text)[1]).toBeNull();
    }
  });

  it("should read back what formatFloat32 wrote, as the same float32", () => {
    const next = createSource(0x0C0A);

    for (let index = 0; index < 20000; index++) {
      const value = next();

      expect(parseFloat32(formatFloat32(value))).toEqual([null, value]);
    }
  });

  it("should read back a float32 of the size a design uses from what was written of it", () => {
    for (let thousandths = -640000; thousandths <= 1280000; thousandths += 37) {
      const value = Math.fround(thousandths / 1000);

      expect(parseFloat32(formatFloat32(value))[1]).toBe(value);
    }
  });
});
