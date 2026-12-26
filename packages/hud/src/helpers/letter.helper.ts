import type { TNullable } from "@eoussama/core";
import type { TColor } from "@satd/model";
import type { ISurface } from "@satd/raster";

import type { IInterfaceFont, ILetter, IPlacedLine, TLetterSize } from "../types/index.ts";

import { isNil } from "@eoussama/core";
import { toChannels } from "@satd/model";
import { COVERAGE_ALPHAS, FIRST_LETTER, LETTER_OFFSETS, LETTERS, OUTLINE_COPIES } from "../consts/index.ts";



/**
 * @description
 * What the digits of a letter count in
 */
const RADIX = 36;

/**
 * @description
 * How many digits of a letter say where it is, before its pixels
 */
const PLACE_DIGITS = 3;

/**
 * @description
 * How many bytes a pixel of a surface takes
 */
const PIXEL_BYTES = 4;

/**
 * @description
 * The highest value a channel has
 */
const CHANNEL_MAX = 255;

/**
 * @description
 * The letters that were read so far, each once
 */
const READ = new Map<string, TNullable<ILetter>>();

/**
 * @description
 * Read the picture of a letter
 *
 * @param character - The character
 * @param size - How many pixels the letters have to the em
 * @returns The letter, or null for a blank and for a character there is no letter for
 */
export function readLetter(character: string, size: TLetterSize): TNullable<ILetter> {
  const key = `${size} ${character}`;
  const known = READ.get(key);

  if (known !== undefined) {
    return known;
  }

  const digits = Array.from(LETTERS[size][character.charCodeAt(0) - FIRST_LETTER] ?? "-", digit => Number.parseInt(digit, RADIX));
  const [left = 0, width = 0, rise = 0] = digits;
  const letter = digits.length <= PLACE_DIGITS ? null : { left: left - LETTER_OFFSETS.left, rise: rise - LETTER_OFFSETS.rise, width, coverage: digits.slice(PLACE_DIGITS) };

  READ.set(key, letter);

  return letter;
}

/**
 * @description
 * Write lines of text on a surface the way the client does: letters on whole pixels, over black copies of them that make the outline.
 * The client writes both into a picture that starts empty and lays that over the screen, which leaves an edge its own look:
 * a pixel hides what lies behind by the sum of the squares of what the letters and all their copies cover of it.
 * See "The letters" in docs/rendering/hud.md.
 *
 * @param surface - The surface, which is written over and holds nothing where the lines are
 * @param lines - The lines, counted from the corner of the screen
 * @param font - The font
 * @param outline - How thick the outline is, in pixels
 * @param left - The column of the screen the surface starts at
 * @param top - The row of the screen the surface starts at
 */
export function writeLines(surface: ISurface, lines: ReadonlyArray<IPlacedLine>, font: IInterfaceFont, outline: number, left: number, top: number): void {
  const { width, height, pixels } = surface;
  const alphas = new Float32Array(width * height);
  const colors = new Map<number, TColor>();
  const hidden = new Float32Array(width * height);
  const copies = [[0, 0], ...OUTLINE_COPIES[outline] ?? []] as const;

  for (const line of lines) {
    for (const { character, color, x } of line.letters) {
      const letter = readLetter(character, font.size);

      letter?.coverage.forEach((covered, index) => {
        const column = x + letter.left + index % letter.width - left;
        const row = line.top + font.ascent - letter.rise + Math.floor(index / letter.width) - top;
        const place = row * width + column;
        const alpha = (COVERAGE_ALPHAS[covered] ?? 0) / CHANNEL_MAX;

        // Two letters that touch share a pixel, which is of the one that covers more of it.
        if (column >= 0 && row >= 0 && column < width && row < height && alpha > (alphas[place] ?? 0)) {
          alphas[place] = alpha;
          colors.set(place, color);
        }
      });
    }
  }

  for (const place of colors.keys()) {
    const [column, row] = [place % width, Math.floor(place / width)];
    const alpha = alphas[place] ?? 0;

    for (const [across, down] of copies) {
      const [x, y] = [column + across, row + down];

      if (x >= 0 && y >= 0 && x < width && y < height) {
        hidden[y * width + x] = (hidden[y * width + x] ?? 0) + alpha * alpha;
      }
    }
  }

  hidden.forEach((sum, place) => {
    if (sum === 0) {
      return;
    }

    const hides = Math.min(sum, 1);
    const color = colors.get(place);
    const { red, green, blue } = toChannels(isNil(color) ? 0 : color);

    [red, green, blue].forEach((channel, index) => {
      pixels[place * PIXEL_BYTES + index] = Math.round(channel * (alphas[place] ?? 0) * hides);
    });
    pixels[place * PIXEL_BYTES + 3] = Math.round(hides * CHANNEL_MAX);
  });
}
