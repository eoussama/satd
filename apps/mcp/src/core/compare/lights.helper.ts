import type { TNullable } from "@eoussama/core";
import type { IPart, IReadPicture } from "@satd/picture";

import type { ILights, IView } from "../../types/index.ts";



/**
 * @description
 * Tell how light each pixel of a picture is
 *
 * @param picture - The picture
 * @returns That
 */
export function toLights(picture: IReadPicture): ILights {
  const { height, pixels, width } = picture;
  const values = new Float32Array(width * height);

  for (let index = 0, at = 0; index < values.length; index++, at += 4) {
    values[index] = 0.299 * (pixels[at] ?? 0) + 0.587 * (pixels[at + 1] ?? 0) + 0.114 * (pixels[at + 2] ?? 0);
  }

  return { width, height, values };
}

/**
 * @description
 * Cut a part out of a picture of lights
 *
 * @param lights - The picture
 * @param spot - The part, all of it in the picture
 * @returns The part
 */
export function cutLights(lights: ILights, spot: IPart): ILights {
  const { height, width, x, y } = spot;
  const values = new Float32Array(width * height);

  for (let row = 0; row < height; row++) {
    const from = (y + row) * lights.width + x;

    values.set(lights.values.subarray(from, from + width), row * width);
  }

  return { width, height, values };
}

/**
 * @description
 * Tell how a part of the screen looks over what lies behind it in the picture, which shines through wherever the screen is not solid
 *
 * @param dark - The part over black
 * @param light - The same over white
 * @param other - The same part of the picture
 * @returns How light each pixel of the part is
 */
export function layLights(dark: ILights, light: ILights, other: ILights): ILights {
  // What is black over black and white over white is not there at all: the world shows.
  const around = other.values.filter((_, index) => (light.values[index] ?? 0) - (dark.values[index] ?? 0) > 250).sort();
  const behind = around.length === 0 ? 0.5 : (around[around.length >> 1] ?? 0) / 255;

  return { ...dark, values: dark.values.map((low, index) => low + ((light.values[index] ?? 0) - low) * behind) };
}

/**
 * @description
 * Cut a part out of the screen as it looks over what lies behind it in the picture
 *
 * @param view - The screen and the picture
 * @param spot - The part
 * @returns How light each pixel of the part is
 */
export function cutView(view: IView, spot: IPart): ILights {
  const { dark, light, other } = view.lights;

  return layLights(cutLights(dark, spot), cutLights(light, spot), cutLights(other, spot));
}

/**
 * @description
 * Tell how much a part of the screen is like a part of the picture of the same size, by how the light goes up and down in them
 *
 * @param own - The part of the screen
 * @param other - The picture
 * @param x - Where its part starts across
 * @param y - Where it starts down
 * @param step - How many pixels are gone over for each that is looked at
 * @returns From -1 to 1, or null where one of the two is all of one light, or the part is not all in the picture
 */
export function getLikeness(own: ILights, other: ILights, x: number, y: number, step: number): TNullable<number> {
  // This is gone through millions of times for a picture, so nothing in it makes an array.
  let [count, sumOwn, sumOther, squareOwn, squareOther, product] = [0, 0, 0, 0, 0, 0];

  if (x < 0 || y < 0 || x + own.width > other.width || y + own.height > other.height) {
    return null;
  }

  for (let row = 0; row < own.height; row += step) {
    const from = row * own.width;
    const to = (y + row) * other.width + x;

    for (let column = 0; column < own.width; column += step) {
      const a = own.values[from + column] ?? 0;
      const b = other.values[to + column] ?? 0;

      count++;
      sumOwn += a;
      sumOther += b;
      squareOwn += a * a;
      squareOther += b * b;
      product += a * b;
    }
  }

  const [spreadOwn, spreadOther] = [squareOwn - sumOwn ** 2 / count, squareOther - sumOther ** 2 / count];

  // Less than four steps of light from one pixel to the next is no pattern, and a picture that was saved as a JPEG has as much of its own.
  return spreadOwn < count * 16 || spreadOther < count * 16 ? null : (product - sumOwn * sumOther / count) / Math.sqrt(spreadOwn * spreadOther);
}

/**
 * @description
 * Make a part of the screen larger or smaller
 *
 * @param own - The part
 * @param across - How many times as wide it becomes
 * @param down - How many times as high
 * @returns The part in that size
 */
export function stretch(own: ILights, across: number, down: number): ILights {
  const [width, height] = [Math.max(3, Math.round(own.width * across)), Math.max(3, Math.round(own.height * down))];
  const values = new Float32Array(width * height);

  for (let y = 0; y < height; y++) {
    const from = Math.min(own.height - 1, Math.floor((y + 0.5) * own.height / height)) * own.width;

    for (let x = 0; x < width; x++) {
      values[y * width + x] = own.values[from + Math.min(own.width - 1, Math.floor((x + 0.5) * own.width / width))] ?? 0;
    }
  }

  return { width, height, values };
}
