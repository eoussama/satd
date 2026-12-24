/**
 * @description
 * Widen a channel of fewer than 8 bits to the range 0 to 255, by repeating its bits until they fill 8.
 * One bit becomes 0 or 255, four bits are multiplied by 17,
 * and five or six bits are followed by their own high bits, as in a DXT block.
 *
 * @param value - The channel, a whole number that fits in its bits
 * @param bits - How many bits the channel has, from 1 to 8
 * @returns The channel, as a whole number from 0 to 255
 */
export function widenChannel(value: number, bits: number): number {
  let widened = 0;

  for (let shift = 8 - bits; shift > -bits; shift -= bits) {
    widened |= shift < 0 ? value >> -shift : value << shift;
  }

  return widened;
}

/**
 * @description
 * Put four channels together into one color, 0xRRGGBBAA
 *
 * @param red - How much red the color has, from 0 to 255
 * @param green - How much green the color has, from 0 to 255
 * @param blue - How much blue the color has, from 0 to 255
 * @param alpha - How opaque the color is, from 0 to 255
 * @returns The color, which is never negative
 */
function pack(red: number, green: number, blue: number, alpha: number): number {
  // A shift by 24 turns a red above 127 negative, which the shift by zero undoes.
  return ((red << 24) | (green << 16) | (blue << 8) | alpha) >>> 0;
}

/**
 * @description
 * Read a 565 word as a color: red in bits 11 to 15, green in bits 5 to 10 and blue in bits 0 to 4.
 * It has no alpha, so the color is opaque.
 *
 * @param word - The 16 bits of the pixel
 * @returns The color, 0xRRGGBBAA
 */
export function unpack565(word: number): number {
  return pack(widenChannel((word >> 11) & 0x1F, 5), widenChannel((word >> 5) & 0x3F, 6), widenChannel(word & 0x1F, 5), 255);
}

/**
 * @description
 * Read the red, green and blue of a word that gives each of them 5 bits:
 * red in bits 10 to 14, green in bits 5 to 9 and blue in bits 0 to 4
 *
 * @param word - The 16 bits of the pixel
 * @param alpha - How opaque the color is, from 0 to 255
 * @returns The color, 0xRRGGBBAA
 */
function unpack15(word: number, alpha: number): number {
  return pack(widenChannel((word >> 10) & 0x1F, 5), widenChannel((word >> 5) & 0x1F, 5), widenChannel(word & 0x1F, 5), alpha);
}

/**
 * @description
 * Read a 555 word as a color: red in bits 10 to 14, green in bits 5 to 9 and blue in bits 0 to 4.
 * Bit 15 is unused, so the color is opaque.
 *
 * @param word - The 16 bits of the pixel
 * @returns The color, 0xRRGGBBAA
 */
export function unpack555(word: number): number {
  return unpack15(word, 255);
}

/**
 * @description
 * Read a 1555 word as a color: alpha in bit 15, red in bits 10 to 14, green in bits 5 to 9 and blue in bits 0 to 4.
 * Its one bit of alpha makes the color invisible or opaque.
 *
 * @param word - The 16 bits of the pixel
 * @returns The color, 0xRRGGBBAA
 */
export function unpack1555(word: number): number {
  return unpack15(word, widenChannel((word >> 15) & 0x1, 1));
}

/**
 * @description
 * Read a 4444 word as a color: alpha in bits 12 to 15, red in bits 8 to 11, green in bits 4 to 7 and blue in bits 0 to 3
 *
 * @param word - The 16 bits of the pixel
 * @returns The color, 0xRRGGBBAA
 */
export function unpack4444(word: number): number {
  return pack(widenChannel((word >> 8) & 0xF, 4), widenChannel((word >> 4) & 0xF, 4), widenChannel(word & 0xF, 4), widenChannel((word >> 12) & 0xF, 4));
}
