import { formatFloat32 } from "@satd/model";
import { describe, expect, it } from "vitest";

import { EFloatStyle } from "../../src/enums/float-style.enum.ts";
import { formatFloat, parseFloatLiteral } from "../../src/helpers/float.helper.ts";



/**
 * @description
 * Make float32 values that are the same on every run, spread over the sizes a number can have
 *
 * @param count - How many values to make
 * @param least - The least power of ten a value can be of
 * @param most - The most power of ten a value can be of
 * @returns The values, about half of them negative
 */
function sample(count: number, least: number, most: number): Array<number> {
  let seed = 20261224;
  const next = (): number => {
    seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;

    return seed / 0x100000000;
  };

  return Array.from({ length: count }, () => {
    const exponent = least + Math.floor(next() * (most - least + 1));
    const sign = next() < 0.5 ? -1 : 1;

    return Math.fround(sign * (1 + next() * 9) * 10 ** exponent);
  });
}

/**
 * @description
 * Count the significant digits of a float written without an exponent
 *
 * @param text - The float as Pawn code, not negative
 * @returns How many digits it has between its first and its last that are not zero
 */
function countDigits(text: string): number {
  return text.replace(".", "").replace(/^0+/, "").replace(/0+$/, "").length;
}

describe("parseFloatLiteral", () => {
  it("should read digits around a point", () => {
    expect(parseFloatLiteral("320.0")).toBe(320);
    expect(parseFloatLiteral("0.5")).toBe(0.5);
    expect(parseFloatLiteral("1280.000000")).toBe(1280);
  });

  it("should give the float32 a cell holds, not the number as written", () => {
    expect(parseFloatLiteral("0.48")).toBe(Math.fround(0.48));
    expect(parseFloatLiteral("0.48")).not.toBe(0.48);
    expect(parseFloatLiteral("317.8")).toBe(Math.fround(317.8));
    expect(parseFloatLiteral("0.479999")).toBe(Math.fround(0.479999));
  });

  it("should skip underscores between digits", () => {
    expect(parseFloatLiteral("1_000.0")).toBe(1000);
    expect(parseFloatLiteral("1_0.2_5")).toBe(10.25);
  });

  it("should raise a number to its exponent", () => {
    expect(parseFloatLiteral("1.0e2")).toBe(100);
    expect(parseFloatLiteral("2.5e3")).toBe(2500);
    expect(parseFloatLiteral("1.0e-7")).toBe(Math.fround(1e-7));
    expect(parseFloatLiteral("1.5e0")).toBe(1.5);
  });

  it("should refuse what the compiler does not take for a float", () => {
    expect(parseFloatLiteral("6")).toBeNull();
    expect(parseFloatLiteral("6.")).toBeNull();
    expect(parseFloatLiteral(".5")).toBeNull();
    expect(parseFloatLiteral("1e-7")).toBeNull();
    expect(parseFloatLiteral("1.0E-7")).toBeNull();
    expect(parseFloatLiteral("1.0e+7")).toBeNull();
    expect(parseFloatLiteral("1.0e")).toBeNull();
    expect(parseFloatLiteral("-1.0")).toBeNull();
    expect(parseFloatLiteral("+1.0")).toBeNull();
    expect(parseFloatLiteral("_1.0")).toBeNull();
    expect(parseFloatLiteral("1._0")).toBeNull();
    expect(parseFloatLiteral("1.0f")).toBeNull();
    expect(parseFloatLiteral("0x1.0")).toBeNull();
    expect(parseFloatLiteral(" 1.0")).toBeNull();
    expect(parseFloatLiteral("")).toBeNull();
  });

  it("should go through the compiler's own steps for a number with more digits than a float32 keeps", () => {
    expect(parseFloatLiteral("0.123456789012345678")).toBe(Math.fround(0.12345678901234568));
    expect(parseFloatLiteral("16777217.0")).toBe(16777216);
    expect(parseFloatLiteral("340282350000000000000000000000000000000.0")).toBe(Math.fround(3.4028235e38));
  });
});

/**
 * @description
 * How long a test over twenty thousand sampled values may take, in milliseconds.
 * The samples take a second on a free machine and several on a busy one.
 */
const SAMPLED_TIMEOUT = 30000;

describe("formatFloat", () => {
  it("should write the shortest decimal that reads back, with a digit after the point", () => {
    expect(formatFloat(0.48)).toBe("0.48");
    expect(formatFloat(317.8)).toBe("317.8");
    expect(formatFloat(0.238997)).toBe("0.238997");
    expect(formatFloat(0.2)).toBe("0.2");
    expect(formatFloat(320)).toBe("320.0");
    expect(formatFloat(1280)).toBe("1280.0");
    expect(formatFloat(1.12)).toBe("1.12");
    expect(formatFloat(-5.5)).toBe("-5.5");
    expect(formatFloat(0.1 + 0.2)).toBe("0.3");
  });

  it("should write the float32 a cell holds, whichever double it is given", () => {
    expect(formatFloat(Math.fround(0.48))).toBe("0.48");
    expect(formatFloat(0.47999998927116394)).toBe("0.48");
    expect(formatFloat(0.479999)).toBe("0.479999");
    expect(formatFloat(1 / 3)).toBe("0.33333334");
    expect(formatFloat(16777217)).toBe("16777216.0");
  });

  it("should never write an exponent, however small or large the number", () => {
    expect(formatFloat(1e-7)).toBe("0.0000001");
    expect(formatFloat(1.5e-10)).toBe("0.00000000015");
    expect(formatFloat(1e21)).toBe("1000000000000000000000.0");
    expect(formatFloat(2 ** 80)).toBe("1208925800000000000000000.0");
    expect(formatFloat(-2.5e9)).toBe("-2500000000.0");
    expect(formatFloat(1e-45)).toBe(`0.${"0".repeat(44)}1`);
    expect(formatFloat(3.4028234663852886e38)).toBe(`34028235${"0".repeat(31)}.0`);
  });

  it("should write the six decimals of the server's %f, cut and not rounded", () => {
    expect(formatFloat(317.8, EFloatStyle.CLASSIC)).toBe("317.799987");
    expect(formatFloat(0.48, EFloatStyle.CLASSIC)).toBe("0.479999");
    expect(formatFloat(0.238997, EFloatStyle.CLASSIC)).toBe("0.238996");
    expect(formatFloat(0.2, EFloatStyle.CLASSIC)).toBe("0.200000");
    expect(formatFloat(1.8, EFloatStyle.CLASSIC)).toBe("1.799999");
    expect(formatFloat(0.29, EFloatStyle.CLASSIC)).toBe("0.289999");
    expect(formatFloat(0.3, EFloatStyle.CLASSIC)).toBe("0.300000");
    expect(formatFloat(1.12, EFloatStyle.CLASSIC)).toBe("1.120000");
    expect(formatFloat(320, EFloatStyle.CLASSIC)).toBe("320.000000");
    expect(formatFloat(1280, EFloatStyle.CLASSIC)).toBe("1280.000000");
  });

  it("should cut a negative number toward zero, as it does a positive one", () => {
    expect(formatFloat(-317.8, EFloatStyle.CLASSIC)).toBe("-317.799987");
    expect(formatFloat(-0.48, EFloatStyle.CLASSIC)).toBe("-0.479999");
    expect(formatFloat(-5.5, EFloatStyle.CLASSIC)).toBe("-5.500000");
    expect(formatFloat(-16, EFloatStyle.CLASSIC)).toBe("-16.000000");
  });

  it("should cut a number that needs more than six decimals, even one digit short of the next", () => {
    expect(formatFloat(0.123456789, EFloatStyle.CLASSIC)).toBe("0.123456");
    expect(formatFloat(0.9999999, EFloatStyle.CLASSIC)).toBe("0.999999");
    expect(formatFloat(0.999999, EFloatStyle.CLASSIC)).toBe("0.999998");
    expect(formatFloat(0.0000019, EFloatStyle.CLASSIC)).toBe("0.000001");
    expect(formatFloat(123456.789, EFloatStyle.CLASSIC)).toBe("123456.789062");
    expect(formatFloat(1e-7, EFloatStyle.CLASSIC)).toBe("0.000000");
    expect(formatFloat(-1e-7, EFloatStyle.CLASSIC)).toBe("-0.000000");
  });

  it("should lose a unit of the sixth decimal each time a number goes through the classic style, until it holds", () => {
    const once = formatFloat(1.8, EFloatStyle.CLASSIC);
    const twice = formatFloat(Number(once), EFloatStyle.CLASSIC);
    const thrice = formatFloat(Number(twice), EFloatStyle.CLASSIC);

    expect([once, twice, thrice]).toEqual(["1.799999", "1.799998", "1.799998"]);
  });

  it("should write the classic style of a number too large for toFixed in full", () => {
    expect(formatFloat(1e21, EFloatStyle.CLASSIC)).toBe("1000000020040877342720.000000");
    expect(formatFloat(2 ** 80, EFloatStyle.CLASSIC)).toBe("1208925819614629174706176.000000");
    expect(formatFloat(-1e22, EFloatStyle.CLASSIC)).toBe("-9999999778196308361216.000000");
  });

  it("should round to a fixed number of decimals", () => {
    expect(formatFloat(0.48, EFloatStyle.FIXED)).toBe("0.480");
    expect(formatFloat(317.8, EFloatStyle.FIXED)).toBe("317.800");
    expect(formatFloat(80, EFloatStyle.FIXED, 3)).toBe("80.000");
    expect(formatFloat(0.3, EFloatStyle.FIXED, 1)).toBe("0.3");
    expect(formatFloat(0.25, EFloatStyle.FIXED, 1)).toBe("0.3");
    expect(formatFloat(-1.005, EFloatStyle.FIXED, 2)).toBe("-1.00");
    expect(formatFloat(0.123456789, EFloatStyle.FIXED, 8)).toBe("0.12345679");
    expect(formatFloat(2 ** 70, EFloatStyle.FIXED, 2)).toBe("1180591620717411303424.00");
  });

  it("should keep the decimals of the fixed style between 1 and 60, and whole", () => {
    expect(formatFloat(1.5, EFloatStyle.FIXED, 0)).toBe("1.5");
    expect(formatFloat(1.5, EFloatStyle.FIXED, -4)).toBe("1.5");
    expect(formatFloat(1.5, EFloatStyle.FIXED, Number.NaN)).toBe("1.5");
    expect(formatFloat(1.5, EFloatStyle.FIXED, 2.9)).toBe("1.50");
    expect(formatFloat(1.5, EFloatStyle.FIXED, 500)).toBe(`1.5${"0".repeat(59)}`);
  });

  it("should write zero without a sign in every style", () => {
    expect(formatFloat(0)).toBe("0.0");
    expect(formatFloat(-0)).toBe("0.0");
    expect(formatFloat(0, EFloatStyle.CLASSIC)).toBe("0.000000");
    expect(formatFloat(-0, EFloatStyle.CLASSIC)).toBe("0.000000");
    expect(formatFloat(0, EFloatStyle.FIXED, 2)).toBe("0.00");
    expect(formatFloat(1e-50)).toBe("0.0");
  });

  it("should write zero for a number that is not finite, or is too large for a float32", () => {
    expect(formatFloat(Number.NaN)).toBe("0.0");
    expect(formatFloat(Number.POSITIVE_INFINITY, EFloatStyle.CLASSIC)).toBe("0.000000");
    expect(formatFloat(Number.NEGATIVE_INFINITY, EFloatStyle.FIXED, 1)).toBe("0.0");
    expect(formatFloat(1e39)).toBe("0.0");
  });

  it("should write only what the compiler takes for a float, in every style", () => {
    for (const value of sample(3000, -12, 12)) {
      for (const style of Object.values(EFloatStyle)) {
        expect(formatFloat(value, style)).toMatch(/^-?\d+\.\d+$/);
      }
    }
  });

  it("should read back as the same float32 in the shortest style, with nine digits at most", () => {
    for (const value of sample(20000, -30, 30)) {
      const text = formatFloat(Math.abs(value));

      expect(parseFloatLiteral(text)).toBe(Math.abs(value));
      expect(countDigits(text)).toBeLessThanOrEqual(9);
      expect(formatFloat(value)).toBe(value < 0 ? `-${text}` : text);
    }
  }, SAMPLED_TIMEOUT);

  it("should not be beaten by a decimal one digit shorter in the shortest style", () => {
    const values = sample(3000, -6, 6).map(Math.abs).filter(value => countDigits(formatFloat(value)) > 1);

    expect(values.length).toBeGreaterThan(2000);

    for (const value of values) {
      expect(Math.fround(Number(value.toPrecision(countDigits(formatFloat(value)) - 1)))).not.toBe(value);
    }
  });

  it("should write a power of two from the side it has more room on, where that takes a digit fewer", () => {
    expect(formatFloat(2 ** 87)).toBe("154742510000000000000000000.0");
    expect(formatFloat(2 ** 90)).toBe("1237940100000000000000000000.0");
    expect(formatFloat(-(2 ** -96))).toBe("-0.000000000000000000000000000012621775");

    for (const value of [2 ** 87, 2 ** 90, 2 ** -96]) {
      expect(parseFloatLiteral(formatFloat(value))).toBe(value);
    }

    // The eight digits nearest to it lie below it, where the float32 before it is the nearer one.
    expect((2 ** 87).toExponential(7)).toBe("1.5474250e+26");
    expect(parseFloatLiteral("154742500000000000000000000.0")).not.toBe(2 ** 87);
  });

  it("should write in the shortest style what the model writes for the same float32, with a digit after the point", () => {
    const powers = Array.from({ length: 254 }, (_, index) => 2 ** (index - 126));

    for (const value of [...sample(20000, -30, 30), ...powers]) {
      const shown = formatFloat32(value);

      expect(formatFloat(value)).toBe(shown.includes(".") ? shown : `${shown}.0`);
    }
  });

  it("should write what the model writes where one kind of number ends and another starts: around powers of ten and of two, the last whole numbers and the smallest floats", () => {
    const view = new DataView(new ArrayBuffer(4));
    const around = (value: number): Array<number> => {
      view.setFloat32(0, value);

      const bits = view.getUint32(0);

      return Array.from({ length: 21 }, (_, index) => {
        view.setUint32(0, bits + index - 10);

        return view.getFloat32(0);
      });
    };
    const values = [
      ...Array.from({ length: 82 }, (_, index) => Number(`1e${index - 44}`)),
      ...Array.from({ length: 254 }, (_, index) => 2 ** (index - 126)),
      ...[16777215, 33554431, 2 ** -140, 1e-41],
    ].flatMap(around).filter(value => value > 0);

    expect(values.length).toBeGreaterThan(7000);

    for (const value of values) {
      const shown = formatFloat32(value);

      expect(formatFloat(value)).toBe(shown.includes(".") ? shown : `${shown}.0`);
    }
  });

  it("should match the exact digits of the float32 in the classic style", () => {
    for (const value of sample(20000, -8, 8)) {
      const [whole = "", fraction = ""] = formatFloat(value, EFloatStyle.CLASSIC).replace("-", "").split(".");

      // A float32 times a million is exact in a double: it has 24 bits and a million has 14.
      expect(fraction).toHaveLength(6);
      expect(Number(whole) * 1e6 + Number(fraction)).toBe(Math.floor(Math.abs(value) * 1e6));
    }
  });

  it("should read back as the same float32 from 32 up in the classic style", () => {
    for (const value of sample(5000, 2, 6)) {
      expect(parseFloatLiteral(formatFloat(Math.abs(value), EFloatStyle.CLASSIC))).toBe(Math.abs(value));
    }
  });
});
