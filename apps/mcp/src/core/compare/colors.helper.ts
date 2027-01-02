import type { TNullable } from "@eoussama/core";
import type { IPart } from "@satd/picture";

import type { IColorsCompared, IView, TChannels, TColorPair } from "../../types/index.ts";



/**
 * @description
 * How far a color may be off, of 255, before it is said
 */
const OFF_COLOR = 14;

/**
 * @description
 * How much of white may shine through a pixel, of 255, for its color to be known for certain
 */
const SHINE = 12;

/**
 * @description
 * How far from every color the screen can have there a pixel of the picture is for none of it to be right
 */
const ALL_WRONG = 90;

/**
 * @description
 * Tell the middle one of many whole numbers
 *
 * @param counts - How many of them are 0, how many are 1, and so on
 * @param count - How many there are
 * @returns The first that is larger than half of them
 */
function getMiddle(counts: Uint32Array, count: number): number {
  let left = count >> 1;

  return counts.findIndex((many) => {
    left -= many;

    return left < 0;
  });
}

/**
 * @description
 * Hold the colors of a part of the screen against those of the picture, moved to where the part was found.
 * What shines through a pixel is known to be between what it is over black and over white, and no more, so anything between the two is right.
 *
 * @param view - The screen and the picture
 * @param spot - The part
 * @param moved - How far the part is from its place in the picture
 * @param isMeant - Tells of a pixel of the screen whether it is of what is looked at
 * @returns How much of it is right, and the color most of it has
 */
export function compareColors(view: IView, spot: IPart, moved: Readonly<Record<"x" | "y", number>>, isMeant: (pixel: number) => boolean): IColorsCompared {
  const { dark, light, other } = view;
  // How often each color was seen, of each channel: on the screen, where it is half of what black and white come to, and in the picture.
  const owns = [0, 1, 2].map(() => new Uint32Array(511));
  const theres = [0, 1, 2].map(() => new Uint32Array(256));
  let [right, count, certain] = [0, 0, 0];

  // This is gone through for every pixel, so nothing in it makes an array.
  for (let y = spot.y; y < spot.y + spot.height; y++) {
    for (let x = spot.x; x < spot.x + spot.width; x++) {
      const pixel = y * dark.width + x;
      const toX = x + moved.x;
      const toY = y + moved.y;

      if (!isMeant(pixel) || toX < 0 || toY < 0 || toX >= other.width || toY >= other.height) {
        continue;
      }

      const from = pixel * 4;
      const to = (toY * other.width + toX) * 4;
      let off = 0;
      let shine = 0;

      for (let channel = 0; channel < 3; channel++) {
        const low = dark.pixels[from + channel] ?? 0;
        const high = light.pixels[from + channel] ?? 0;
        const there = other.pixels[to + channel] ?? 0;

        off = Math.max(off, low - there, there - high);
        shine = Math.max(shine, high - low);
      }

      count++;
      right += Math.max(0, 1 - off / ALL_WRONG);

      if (shine >= SHINE) {
        continue;
      }

      certain++;

      for (let channel = 0; channel < 3; channel++) {
        const own = owns[channel];
        const there = theres[channel];
        const both = (dark.pixels[from + channel] ?? 0) + (light.pixels[from + channel] ?? 0);
        const seen = other.pixels[to + channel] ?? 0;

        if (own !== undefined && there !== undefined) {
          own[both] = (own[both] ?? 0) + 1;
          there[seen] = (there[seen] ?? 0) + 1;
        }
      }
    }
  }

  const isKnown = certain >= Math.max(6, count * 0.3);

  return {
    share: count === 0 ? null : right / count,
    most: isKnown ? [owns.map(counts => getMiddle(counts, certain) / 2) as unknown as TChannels, theres.map(counts => getMiddle(counts, certain)) as unknown as TChannels] : null,
  };
}

/**
 * @description
 * Check if something has another color in the picture, as far as anybody sees
 *
 * @param most - The color it has on the screen and the one it has in the picture, or null where that is not known
 * @returns True if it has, false otherwise
 */
export function isOffColor(most: TNullable<TColorPair>): most is TColorPair {
  return most !== null && most[0].some((channel, index) => Math.abs(channel - (most[1][index] ?? 0)) > OFF_COLOR);
}
