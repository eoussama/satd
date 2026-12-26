import css from "../styles/main.css?raw";



/**
 * @description
 * A color as its channels: red, green and blue, each from 0 to 255, and how solid it is, from 0 to 1
 */
export type TPaint = readonly [red: number, green: number, blue: number, alpha: number];

/**
 * @description
 * Where the block of the style sheet that sets the tokens of a look starts
 */
const BLOCKS = {
  dark: ":root {",
  light: ":root:where([data-look=\"light\"]) {",
} as const;

/**
 * @description
 * The name of a look, as the style sheet has it
 */
export type TLookName = keyof typeof BLOCKS;

/**
 * @description
 * Read the tokens the block of a look sets, as they are written
 *
 * @param look - The look
 * @returns The value of each token, under its name without the two dashes before it
 */
export function readBlock(look: TLookName): ReadonlyMap<string, string> {
  const start = css.indexOf(`\n${BLOCKS[look]}`);

  if (start === -1) {
    throw new Error(`The style sheet has no block for the ${look} look`);
  }

  const block = css.slice(start, css.indexOf("\n}", start)).replace(/\/\*[\s\S]*?\*\//g, "");

  return new Map(Array.from(block.matchAll(/--([\w-]+): ([^;]+);/g), ([, name = "", value = ""]) => [name, value]));
}

const DARK = readBlock("dark");
const LIGHT = readBlock("light");

/**
 * @description
 * Read a token of a look the way a browser does: the light look sets what differs in it, and has the rest from the dark one
 *
 * @param look - The look
 * @param name - The name of the token, without the two dashes before it
 * @returns Its value, as it is written
 */
export function readToken(look: TLookName, name: string): string {
  const value = (look === "light" ? LIGHT.get(name) : undefined) ?? DARK.get(name);

  if (value === undefined) {
    throw new Error(`The style sheet has no token called ${name}`);
  }

  return value;
}

/**
 * @description
 * Work out a color as the style sheet writes one: hexadecimal, the token of another color, or a share of one mixed with white or with nothing
 *
 * @param look - The look the tokens are read of
 * @param value - The color, as it is written
 * @returns The color
 */
function toPaint(look: TLookName, value: string): TPaint {
  const [, token] = /^var\(--([\w-]+)\)$/.exec(value) ?? [];

  if (token !== undefined) {
    return paint(look, token);
  }

  const [, mixed = "", share = "", other = ""] = /^color-mix\(in \w+, (\S+) (\d+)%, (white|transparent)\)$/.exec(value) ?? [];

  if (mixed !== "") {
    const color = toPaint(look, mixed);

    return other === "white" ? lay([color[0], color[1], color[2], Number(share) / 100], [255, 255, 255, 1]) : [color[0], color[1], color[2], color[3] * Number(share) / 100];
  }

  const digits = /^#([0-9a-f]{6})([0-9a-f]{2})?$/.exec(value);

  if (digits === null) {
    throw new Error(`${value} is not a color the tests can work out`);
  }

  const [red = 0, green = 0, blue = 0] = [0, 2, 4].map(start => Number.parseInt(digits[1]?.slice(start, start + 2) ?? "", 16));

  return [red, green, blue, Number.parseInt(digits[2] ?? "ff", 16) / 255];
}

/**
 * @description
 * Read a color of a look
 *
 * @param look - The look
 * @param name - The name of its token, without the two dashes before it
 * @param share - How much of it there is, from 0 to 1, which is all of it unless given
 * @returns The color
 */
export function paint(look: TLookName, name: string, share: number = 1): TPaint {
  const [red, green, blue, alpha] = toPaint(look, readToken(look, name));

  return [red, green, blue, alpha * share];
}

/**
 * @description
 * Lay a color over another
 *
 * @param color - The color on top, which need not be solid
 * @param under - The color under it, which is
 * @returns The color that shows, which is solid
 */
export function lay(color: TPaint, under: TPaint): TPaint {
  const mix = (index: 0 | 1 | 2): number => color[index] * color[3] + under[index] * (1 - color[3]);

  return [mix(0), mix(1), mix(2), 1];
}

/**
 * @description
 * Tell how light a color is to the eye, as WCAG works it out
 *
 * @param color - The color
 * @returns Its relative luminance, from 0 for black to 1 for white
 */
function getLuminance(color: TPaint): number {
  const [red = 0, green = 0, blue = 0] = color.slice(0, 3).map((channel) => {
    const value = channel / 255;

    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });

  return red * 0.2126 + green * 0.7152 + blue * 0.0722;
}

/**
 * @description
 * Tell how far a color stands out from the one it lies on
 *
 * @param color - The color, which need not be solid
 * @param under - The color it lies on, which is
 * @returns The contrast, from 1 for the same color to 21 for black and white
 */
export function getContrast(color: TPaint, under: TPaint): number {
  const [light = 0, dark = 0] = [getLuminance(lay(color, under)), getLuminance(under)].sort((a, b) => b - a);

  return (light + 0.05) / (dark + 0.05);
}
