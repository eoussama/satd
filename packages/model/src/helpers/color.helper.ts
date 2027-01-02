import type { TResult } from "@eoussama/core";

import type { IColorChannels, TColor } from "../types/index.ts";



/**
 * @description
 * Bring a channel into the whole numbers from 0 to 255, rounding it and stopping it at either end.
 * What is not a number becomes 0.
 *
 * @param value - The channel to bring in
 * @returns The channel, as a whole number from 0 to 255
 */
function toChannel(value: number): number {
  return Number.isNaN(value) ? 0 : Math.min(Math.max(Math.round(value), 0), 255);
}

/**
 * @description
 * Build a color from its four channels.
 * A channel that is not a whole number from 0 to 255 is rounded and stopped at either end.
 *
 * @param channels - The red, green, blue and alpha of the color
 * @returns The color
 */
export function toColor(channels: IColorChannels): TColor {
  const red = toChannel(channels.red) << 24;
  const green = toChannel(channels.green) << 16;
  const blue = toChannel(channels.blue) << 8;

  // A shift by 24 turns a red above 127 negative, which the shift by zero undoes.
  return (red | green | blue | toChannel(channels.alpha)) >>> 0;
}

/**
 * @description
 * Take a color apart into its four channels
 *
 * @param color - The color to take apart
 * @returns The red, green, blue and alpha of the color
 */
export function toChannels(color: TColor): IColorChannels {
  return {
    red: color >>> 24,
    green: (color >>> 16) & 0xFF,
    blue: (color >>> 8) & 0xFF,
    alpha: color & 0xFF,
  };
}

/**
 * @description
 * Replace the alpha of a color, keeping its red, green and blue
 *
 * @param color - The color to change
 * @param alpha - The new alpha, from 0 for invisible to 255 for solid
 * @returns The color with the new alpha
 */
export function withAlpha(color: TColor, alpha: number): TColor {
  return toColor({ ...toChannels(color), alpha });
}

/**
 * @description
 * Write a color the way Pawn code does, as 0xRRGGBBAA in upper case
 *
 * @param color - The color to write
 * @returns The color as eight hexadecimal digits after 0x
 */
export function formatHexColor(color: TColor): string {
  return `0x${(color >>> 0).toString(16).toUpperCase().padStart(8, "0")}`;
}

/**
 * @description
 * Write a color the way older editors do, as the signed decimal number a 32-bit cell holds.
 * A color whose red is above 127 comes out negative.
 *
 * @param color - The color to write
 * @returns The color as a decimal number from -2147483648 to 2147483647
 */
export function formatDecimalColor(color: TColor): string {
  return String(color | 0);
}

/**
 * @description
 * Read a color from text: hexadecimal after 0x, as Pawn writes it, or decimal, signed or not.
 * Spaces around it are ignored.
 *
 * @param text - The text to read
 * @returns The color, or an error if the text is not a color or does not fit in 32 bits
 */
export function parseColor(text: string): TResult<Error, TColor> {
  const trimmed = text.trim();

  if (/^0x[\da-f]{1,8}$/i.test(trimmed)) {
    return [null, Number.parseInt(trimmed, 16)];
  }

  if (/^-?\d+$/.test(trimmed)) {
    const value = Number(trimmed);

    if (value >= -0x80000000 && value <= 0xFFFFFFFF) {
      return [null, value >>> 0];
    }
  }

  return [new Error(`"${text}" is not a color`), null];
}

/**
 * @description
 * Tell how light a color is to the eye, which is what how much it stands out from another is told by. Its alpha does not count.
 *
 * @param color - The color
 * @returns From 0 for black to 1 for white
 */
export function getLuminance(color: TColor): number {
  const { red, green, blue } = toChannels(color);
  const [r = 0, g = 0, b = 0] = [red, green, blue].map(channel => channel / 255).map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);

  return r * 0.2126 + g * 0.7152 + b * 0.0722;
}
