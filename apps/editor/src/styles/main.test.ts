import { describe, expect, it } from "vitest";
import css from "./main.css?raw";



/**
 * @description
 * What a color is made of: red, green and blue, each from 0 to 255
 */
type TChannels = readonly [red: number, green: number, blue: number];

/**
 * @description
 * How far words have to stand out from what they lie on (WCAG 2.2, 1.4.3)
 */
const WORDS = 4.5;

/**
 * @description
 * How far what a control or a frame is seen by has to stand out from what is around it (WCAG 2.2, 1.4.11)
 */
const SHAPES = 3;

/**
 * @description
 * The surfaces words and controls lie on
 */
const SURFACES = ["stage", "panel", "card", "popover", "muted", "selected", "accent"];

/**
 * @description
 * Read a color of the design system
 *
 * @param name - The name of its token
 * @returns The color
 */
function token(name: string): TChannels {
  const [, hex = ""] = new RegExp(`--${name}: #([0-9a-f]{6});`).exec(css) ?? [];

  if (hex === "") {
    throw new Error(`The style sheet has no color called ${name}`);
  }

  return [0, 2, 4].map(start => Number.parseInt(hex.slice(start, start + 2), 16)) as unknown as TChannels;
}

/**
 * @description
 * Lay a color that is not solid over another
 *
 * @param color - The color on top
 * @param under - The color under it
 * @param share - How solid the one on top is, from 0 to 1
 * @returns The color that shows
 */
function tint(color: TChannels, under: TChannels, share: number): TChannels {
  return color.map((channel, index) => channel * share + under[index]! * (1 - share)) as unknown as TChannels;
}

/**
 * @description
 * Tell how light a color is to the eye, as WCAG works it out
 *
 * @param color - The color
 * @returns Its relative luminance, from 0 for black to 1 for white
 */
function getLuminance(color: TChannels): number {
  const [red, green, blue] = color.map((channel) => {
    const value = channel / 255;

    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  }) as unknown as TChannels;

  return red * 0.2126 + green * 0.7152 + blue * 0.0722;
}

/**
 * @description
 * Tell how far two colors stand out from one another
 *
 * @param first - A color
 * @param second - Another color
 * @returns The contrast, from 1 for the same color to 21 for black and white
 */
function getContrast(first: TChannels, second: TChannels): number {
  const [light = 0, dark = 0] = [getLuminance(first), getLuminance(second)].sort((a, b) => b - a);

  return (light + 0.05) / (dark + 0.05);
}

describe("the colors of the design system", () => {
  it.each(SURFACES)("should have words that can be read on the %s", (surface) => {
    for (const words of ["foreground", "muted-foreground"]) {
      expect(getContrast(token(words), token(surface)), words).toBeGreaterThanOrEqual(WORDS);
    }
  });

  it.each(["stage", "panel", "popover", "muted"])("should have what is wrong read on the %s", (surface) => {
    for (const words of ["destructive", "warning"]) {
      expect(getContrast(token(words), token(surface)), words).toBeGreaterThanOrEqual(WORDS);
    }
  });

  it("should have words that can be read on a button that is filled, as it is, under the pointer and pressed", () => {
    for (const surface of ["panel", "popover"]) {
      for (const share of [1, 0.9, 0.82]) {
        expect(getContrast(token("primary-foreground"), tint(token("primary-fill"), token(surface), share))).toBeGreaterThanOrEqual(WORDS);
      }

      for (const share of [0.15, 0.25, 0.35]) {
        expect(getContrast(token("destructive-foreground"), tint(token("destructive"), token(surface), share))).toBeGreaterThanOrEqual(WORDS);
      }
    }
  });

  it("should have the violet line and the frame of the focus seen on a row that is selected, under the pointer too", () => {
    for (const row of ["selected", "accent"]) {
      expect(getContrast(token("primary"), token(row)), row).toBeGreaterThanOrEqual(SHAPES);
      expect(getContrast(token("ring"), token(row)), row).toBeGreaterThanOrEqual(SHAPES);
    }
  });

  it.each(["comment", "keyword", "function", "constant", "tag", "number", "string"])("should have the %s of code read, where it is selected too", (tone) => {
    expect(getContrast(token(`code-${tone}`), token("stage"))).toBeGreaterThanOrEqual(WORDS);
    expect(getContrast(token(`code-${tone}`), tint(token("primary-fill"), token("stage"), 0.3))).toBeGreaterThanOrEqual(WORDS);
  });

  it.each(["select", "guide"])("should have the %s color of the canvas or the dark line beside it seen over any color there is", (line) => {
    // Every step of 17 on each channel: the 4,096 colors that are written with one digit for each.
    const steps = Array.from({ length: 16 }, (_, step) => step * 17);
    const unseen = steps.flatMap(red => steps.flatMap(green => steps.map((blue): TChannels => [red, green, blue])))
      .filter(color => Math.max(getContrast(token(line), color), getContrast(token("casing"), color)) < SHAPES);

    expect(unseen).toEqual([]);
  });

  it.each(["stage", "panel", "popover"])("should have controls, what is on and the focus seen on the %s", (surface) => {
    for (const line of ["track", "primary", "primary-fill", "ring"]) {
      expect(getContrast(token(line), token(surface)), line).toBeGreaterThanOrEqual(SHAPES);
    }
  });
});

describe("the sizes the interface is set in", () => {
  it("should have lines that are so many whole pixels tall, which Safari cuts them to otherwise", () => {
    for (const size of ["xs", "sm"]) {
      const [, height = ""] = new RegExp(`--text-${size}--line-height: ([0-9.]+)rem;`).exec(css) ?? [];

      expect(Number(height) * 16, size).toBeGreaterThan(0);
      expect(Number(height) * 16 % 1, size).toBe(0);
    }
  });
});

describe("the frame of the focus", () => {
  it("should be around what has the focus while the keyboard is worked, and not wait for Safari, which frames nothing a shortcut gave it to", () => {
    expect(css).toContain("@custom-variant focus-visible (&:is(:where(input, textarea):focus-visible, :where([data-keyboard] *):focus));");
  });
});
