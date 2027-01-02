import type { TNullable } from "@eoussama/core";
import type { ITextDraw } from "@satd/model";
import type { IReadPicture } from "@satd/picture";

import type { IArea, ICompared, IComparison, IGameSource, IReadScreen } from "../types/index.ts";

import { CANVAS_HEIGHT, CANVAS_WIDTH, createDocument, isTextFont } from "@satd/model";
import { cutPicture, paintScreen } from "./paint.helper.ts";
import { listSurfaces, placeAll } from "./place.helper.ts";



/*
 * How a screen is held against a picture of one.
 *
 * Only what the TextDraws cover counts, and not the world behind them. What a see-through panel looks like depends on that world, so the screen is painted twice:
 * over black and over white. Whatever lies behind, a pixel of the game is somewhere between the two, and where both are the same it is known for certain.
 * A pixel of the picture that is between them is right, and one that is not is off by how far it is from the nearer.
 *
 * A rectangle of one color is found by its four edges. Anything else on the screen is looked for around its place by the pattern of light and dark it makes there, which is what a text, an edge or an icon is seen by,
 * however light or dark the picture is as a whole. Where it is found a little beside, that is how far it has to be moved.
 */

/**
 * @description
 * How many pixels wide the pictures are at most while they are held against one another. A unit of the canvas is two of them then.
 */
const WIDTH = 1280;

/**
 * @description
 * How far around its place something is looked for, in pixels
 */
const REACH = 28;

/**
 * @description
 * How far around its place the edge of a rectangle is looked for, in pixels
 */
const EDGE_REACH = 64;

/**
 * @description
 * How much alike two patterns are, from -1 to 1, for one to count as the other, the same for a text whose letters only stand in for those of the game, and how much more alike it has to be elsewhere for it to be said that it is there
 */
const ALIKE = 0.5;
const ALIKE_ROUGH = 0.3;
const BETTER = 0.04;

/**
 * @description
 * How many texts may not be found in any size or font before no more are looked for so: the picture is of something else then
 */
const MOST_MISSED = 4;

/**
 * @description
 * What share of the colors of something has to be right for it to count as the same, whatever is around it
 */
const SAME = 0.93;

/**
 * @description
 * How many times larger or smaller the letters of a text are looked for where it is not found as it is, and how much wider or higher than that by themselves
 */
const FACTORS: ReadonlyArray<number> = [0.5, 0.57, 0.65, 0.72, 0.8, 0.88, 0.94, 1.06, 1.13, 1.25, 1.4, 1.55, 1.75, 2];
const SHARES: ReadonlyArray<number> = [0.86, 0.91, 0.96, 1, 1.04, 1.09, 1.15];

/**
 * @description
 * How much more a text has to be like the picture in another size or another font for that to be said
 */
const CLEARLY = 0.1;

/**
 * @description
 * How far a color may be off, of 255, before it is said
 */
const OFF_COLOR = 14;

/**
 * @description
 * How little something may be out of its place for it to count as in it, in units of the canvas, and the same for a text whose letters only stand in for those of the game
 */
const EXACT = 0.7;
const ROUGH = 2;

/**
 * @description
 * A picture of how light each pixel is
 */
interface ILights {

  /**
   * @description
   * How many pixels wide it is
   */
  readonly width: number;

  /**
   * @description
   * How many pixels high it is
   */
  readonly height: number;

  /**
   * @description
   * How light each is, from 0 to 255
   */
  readonly values: Float32Array;
}

/**
 * @description
 * Something on the screen that is looked at by itself
 */
interface IThing {

  /**
   * @description
   * What it is called
   */
  readonly name: string;

  /**
   * @description
   * Where it is on the canvas
   */
  readonly area: IArea;

  /**
   * @description
   * Where it stands in the order of drawing
   */
  readonly order: number;

  /**
   * @description
   * What it is where it is a text, or null for anything else
   */
  readonly text: TNullable<ITextDraw>;

  /**
   * @description
   * Whether it is a rectangle of one color, as a panel, a bar and a button are
   */
  readonly isPlain: boolean;
}

/**
 * @description
 * Where a part of the screen was found in the picture
 */
interface IFound {

  /**
   * @description
   * How much alike the two are in the place of the part, from -1 to 1
   */
  readonly here: number;

  /**
   * @description
   * How much alike they are where they are most
   */
  readonly best: number;

  /**
   * @description
   * How many pixels that is to the right
   */
  readonly x: number;

  /**
   * @description
   * How many it is down
   */
  readonly y: number;

  /**
   * @description
   * How far it is to the right, with the part of a pixel
   */
  readonly exactX: number;

  /**
   * @description
   * How far it is down, with the part of a pixel
   */
  readonly exactY: number;
}

/**
 * @description
 * A rectangle of whole pixels
 */
interface ISpot {

  /**
   * @description
   * Its left edge
   */
  readonly left: number;

  /**
   * @description
   * Its top edge
   */
  readonly top: number;

  /**
   * @description
   * How wide it is
   */
  readonly width: number;

  /**
   * @description
   * How high it is
   */
  readonly height: number;
}

/**
 * @description
 * Make a picture one that is no wider than is looked at, each pixel the mean of those it is made of
 *
 * @param picture - The picture
 * @returns The picture, which is the very one that was given where it is small enough
 */
function makeSmaller(picture: IReadPicture): IReadPicture {
  const factor = Math.ceil(picture.width / WIDTH);

  if (factor <= 1) {
    return picture;
  }

  const [width, height] = [Math.floor(picture.width / factor), Math.floor(picture.height / factor)];
  const pixels = new Uint8Array(width * height * 4);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      for (let channel = 0; channel < 4; channel++) {
        let sum = 0;

        for (let row = 0; row < factor; row++) {
          for (let column = 0; column < factor; column++) {
            sum += picture.pixels[((y * factor + row) * picture.width + x * factor + column) * 4 + channel] ?? 0;
          }
        }

        pixels[(y * width + x) * 4 + channel] = Math.round(sum / factor ** 2);
      }
    }
  }

  return { width, height, pixels };
}

/**
 * @description
 * Tell how light each pixel of a picture is
 *
 * @param picture - The picture
 * @returns That
 */
function toLights(picture: IReadPicture): ILights {
  const { height, pixels, width } = picture;

  return { width, height, values: Float32Array.from({ length: width * height }, (_, index) => 0.299 * (pixels[index * 4] ?? 0) + 0.587 * (pixels[index * 4 + 1] ?? 0) + 0.114 * (pixels[index * 4 + 2] ?? 0)) };
}

/**
 * @description
 * Cut a part out of the screen as it looks over what lies behind it in the picture, which shines through wherever the screen is not solid
 *
 * @param dark - The screen over black
 * @param light - The screen over white
 * @param spot - The part
 * @param other - The picture
 * @returns How light each pixel of the part is
 */
function cutLights(dark: ILights, light: ILights, spot: ISpot, other: ILights): ILights {
  const at = (row: number, column: number): number => (spot.top + row) * dark.width + spot.left + column;
  const around: Array<number> = [];

  for (let row = 0; row < spot.height; row++) {
    for (let column = 0; column < spot.width; column++) {
      // What is black over black and white over white is not there at all: the world shows.
      if ((light.values[at(row, column)] ?? 0) - (dark.values[at(row, column)] ?? 0) > 250) {
        around.push(other.values[at(row, column)] ?? 0);
      }
    }
  }

  const behind = around.length === 0 ? 0.5 : getMedian(around) / 255;

  return {
    width: spot.width,
    height: spot.height,
    values: Float32Array.from({ length: spot.width * spot.height }, (_, index) => {
      const from = at(Math.floor(index / spot.width), index % spot.width);
      const low = dark.values[from] ?? 0;

      return low + ((light.values[from] ?? 0) - low) * behind;
    }),
  };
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
function getLikeness(own: ILights, other: ILights, x: number, y: number, step: number): TNullable<number> {
  let [count, sumOwn, sumOther, squareOwn, squareOther, product] = [0, 0, 0, 0, 0, 0];

  if (x < 0 || y < 0 || x + own.width > other.width || y + own.height > other.height) {
    return null;
  }

  for (let row = 0; row < own.height; row += step) {
    const [from, to] = [row * own.width, (y + row) * other.width + x];

    for (let column = 0; column < own.width; column += step) {
      const [a, b] = [own.values[from + column] ?? 0, other.values[to + column] ?? 0];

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
 * Look for a part of the screen around its place in the picture, by every second pixel at first and then right around the best of those
 *
 * @param own - The part of the screen
 * @param spot - Where it is
 * @param other - The picture
 * @returns How much alike the two are in its place, and where they are most alike, or null where the part has no pattern to go by
 */
function lookAround(own: ILights, spot: ISpot, other: ILights): TNullable<IFound> {
  const step = spot.width * spot.height > 4000 ? 2 : 1;
  const here = getLikeness(own, other, spot.left, spot.top, 1);
  let [best, x, y] = [here ?? -1, 0, 0];

  const look = (left: number, top: number, reach: number, stride: number, skip: number): void => {
    for (let down = -reach; down <= reach; down += stride) {
      for (let across = -reach; across <= reach; across += stride) {
        const likeness = getLikeness(own, other, spot.left + left + across, spot.top + top + down, skip);

        if (likeness !== null && likeness > best + 0.001) {
          [best, x, y] = [likeness, left + across, top + down];
        }
      }
    }
  };

  // Nothing is looked for elsewhere that is right where it is.
  if (here === null || here < 0.97) {
    look(0, 0, REACH, 2, step);
    look(x, y, 2, 1, 1);
  }

  if (here === null && best === -1) {
    return null;
  }

  // Between two pixels it is where a curve through the best and the two beside it is highest.
  const settle = (before: TNullable<number>, after: TNullable<number>): number => {
    const bend = before === null || after === null ? 0 : before - 2 * best + after;

    return before === null || after === null || bend >= 0 ? 0 : Math.max(-0.5, Math.min(0.5, (before - after) / (2 * bend)));
  };
  const beside = (across: number, down: number): TNullable<number> => getLikeness(own, other, spot.left + x + across, spot.top + y + down, 1);

  return { here: here ?? 0, best, x, y, exactX: x + settle(beside(-1, 0), beside(1, 0)), exactY: y + settle(beside(0, -1), beside(0, 1)) };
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
function stretch(own: ILights, across: number, down: number): ILights {
  const [width, height] = [Math.max(3, Math.round(own.width * across)), Math.max(3, Math.round(own.height * down))];

  return { width, height, values: Float32Array.from({ length: width * height }, (_, index) => own.values[Math.min(own.height - 1, Math.floor((Math.floor(index / width) + 0.5) * own.height / height)) * own.width + Math.min(own.width - 1, Math.floor((index % width + 0.5) * own.width / width))] ?? 0) };
}

/**
 * @description
 * Look for a text in the picture with letters of other sizes
 *
 * @param own - The text as it is on the screen
 * @param spot - Where it is
 * @param other - The picture
 * @param least - How much alike the two have to be at least
 * @returns How many times as wide and as high the letters are there, or null where the text is not found in any size that is so much alike
 */
function findFactors(own: ILights, spot: ISpot, other: ILights, least: number): TNullable<readonly [across: number, down: number]> {
  let [across, down, best] = [1, 1, least];
  const seek = (width: number, height: number, stride: number): void => {
    const size = stretch(own, width, height);
    const step = size.width * size.height > 1500 ? 2 : 1;

    // Its left end, its middle or its right end is where it was, as it is aligned, and its top is.
    for (let y = -10; y <= 10; y += stride) {
      for (let x = Math.min(0, spot.width - size.width) - 8; x <= Math.max(0, spot.width - size.width) + 8; x += stride) {
        const likeness = getLikeness(size, other, spot.left + x, spot.top + y, step);

        if (likeness !== null && likeness > best) {
          [across, down, best] = [width, height, likeness];
        }
      }
    }
  };

  FACTORS.forEach(factor => seek(factor, factor, 2));

  if (best === least) {
    return null;
  }

  // Letters can be wider than they are high, or the other way around: each is settled by itself around what was found.
  const factor = across;

  SHARES.forEach(share => seek(factor * share, factor, 2));

  const width = across;

  SHARES.forEach(share => seek(width, factor * share, 2));

  return [across, down];
}

/**
 * @description
 * Tell the middle one of many numbers
 *
 * @param values - The numbers
 * @returns The one that is larger than half of them
 */
function getMedian(values: Array<number>): number {
  return values.sort((first, second) => first - second)[values.length >> 1] ?? 0;
}

/**
 * @description
 * Write a color as a screen has it
 *
 * @param channels - Its red, green and blue
 * @returns The color, such as #1A2B3C
 */
function toHex(channels: ReadonlyArray<number>): string {
  return `#${channels.map(channel => Math.round(channel).toString(16).padStart(2, "0")).join("")}`.toUpperCase();
}

/**
 * @description
 * Tell where a part of the canvas is in a picture of it
 *
 * @param area - The part, in units of the canvas
 * @param shown - What of the canvas the picture is of
 * @param picture - The picture
 * @param room - How many pixels are added all around it
 * @returns The part in whole pixels, as far as it is in the picture, or null where nothing of it is
 */
function toSpot(area: IArea, shown: IArea, picture: Pick<IReadPicture, "height" | "width">, room: number): TNullable<ISpot> {
  const [across, down] = [picture.width / shown.width, picture.height / shown.height];
  const left = Math.max(0, Math.floor((area.x - shown.x) * across) - room);
  const top = Math.max(0, Math.floor((area.y - shown.y) * down) - room);
  const width = Math.min(picture.width, Math.ceil((area.x + area.width - shown.x) * across) + room) - left;
  const height = Math.min(picture.height, Math.ceil((area.y + area.height - shown.y) * down) + room) - top;

  return width < 3 || height < 3 ? null : { left, top, width, height };
}

/**
 * @description
 * Hold the colors of a part of the screen against those of the picture, moved to where the part was found
 *
 * @param pictures - The screen over black, over white, and the picture
 * @param spot - The part
 * @param moved - How far the part is from its place in the picture
 * @param isMeant - Tells of a pixel of the screen whether it is of what is looked at
 * @returns What share of them is right, from 0 to 1, and the color most of them have on the screen and in the picture where that is known for certain
 */
function compareColors(pictures: readonly [dark: IReadPicture, light: IReadPicture, other: IReadPicture], spot: ISpot, moved: readonly [x: number, y: number], isMeant: (index: number) => boolean): { readonly share: number; readonly own: TNullable<ReadonlyArray<number>>; readonly there: TNullable<ReadonlyArray<number>> } {
  const [dark, light, other] = pictures;
  const [owns, theres]: [Array<Array<number>>, Array<Array<number>>] = [[[], [], []], [[], [], []]];
  let [right, count] = [0, 0];

  for (let row = 0; row < spot.height; row++) {
    for (let column = 0; column < spot.width; column++) {
      const index = (spot.top + row) * dark.width + spot.left + column;
      const [x, y] = [spot.left + column + moved[0], spot.top + row + moved[1]];

      if (!isMeant(index) || x < 0 || y < 0 || x >= other.width || y >= other.height) {
        continue;
      }

      const to = (y * other.width + x) * 4;
      const channels = [0, 1, 2].map(channel => [dark.pixels[index * 4 + channel] ?? 0, light.pixels[index * 4 + channel] ?? 0, other.pixels[to + channel] ?? 0] as const);
      // What shines through is known to be between the two, and no more.
      const isCertain = channels.every(([low, high]) => high - low < 12);
      const off = Math.max(...channels.map(([low, high, there]) => Math.max(low - there, there - high, 0)));

      count++;
      right += Math.max(0, 1 - off / 90);

      if (isCertain) {
        channels.forEach(([low, high, there], channel) => {
          owns[channel]?.push((low + high) / 2);
          theres[channel]?.push(there);
        });
      }
    }
  }

  const isKnown = (owns[0]?.length ?? 0) >= Math.max(6, count * 0.3);

  return { share: count === 0 ? 1 : right / count, own: isKnown ? owns.map(getMedian) : null, there: isKnown ? theres.map(getMedian) : null };
}

/**
 * @description
 * Say how far something has to be moved
 *
 * @param x - How far to the right it was found, in units of the canvas
 * @param y - How far down
 * @param least - How little of it is not worth telling
 * @returns The sentence, or null where it is right as far as anybody sees
 */
function describeMove(x: number, y: number, least: number): TNullable<string> {
  const write = (units: number): string => String(Math.round(Math.abs(units) * 2) / 2);
  const ways = [...Math.abs(x) < least ? [] : [`${write(x)} to the ${x > 0 ? "right" : "left"}`], ...Math.abs(y) < least ? [] : [`${write(y)} ${y > 0 ? "down" : "up"}`]];

  return ways.length === 0 ? null : `Move it ${ways.join(" and ")}.`;
}

/**
 * @description
 * Tell where the four edges of a rectangle are in the picture. An edge is a line along which the light goes up or down all at once, which shows over any world,
 * and through a panel that is see-through as well.
 *
 * @param dark - The screen over black
 * @param light - The screen over white
 * @param area - Where the rectangle is, in pixels, with the parts of them
 * @param other - The picture
 * @returns How many pixels the left, the top, the right and the bottom edge are farther right or down there, each null where that cannot be told
 */
function findEdges(dark: ILights, light: ILights, area: IArea, other: ILights): ReadonlyArray<TNullable<number>> {
  return ([[true, area.x, false], [false, area.y, false], [true, area.x + area.width, true], [false, area.y + area.height, true]] as const).map(([isUpright, where, isEnd]) => {
    // Round corners and what else is at the ends of an edge is left out.
    const [start, length] = isUpright ? [area.y + area.height * 0.25, area.height * 0.5] : [area.x + area.width * 0.25, area.width * 0.5];
    const mean = (lights: ILights, line: number): TNullable<number> => {
      let [sum, count] = [0, 0];

      for (let along = Math.round(start); along < Math.round(start + length); along++) {
        const [x, y] = isUpright ? [line, along] : [along, line];

        if (x >= 0 && y >= 0 && x < lights.width && y < lights.height) {
          sum += lights.values[y * lights.width + x] ?? 0;
          count++;
        }
      }

      return count < 3 ? null : sum / count;
    };
    const edge = Math.round(where);
    const [inside, outside] = isEnd ? [edge - 2, edge + 1] : [edge + 1, edge - 2];
    const getOwnStep = (place: number): number => {
      // What lies behind the screen is told from what is seen of it there, through as much of the screen as there is.
      const [seen, darkest, lightest] = [mean(other, place), mean(dark, place), mean(light, place)];
      const world = seen === null || darkest === null || lightest === null || lightest - darkest < 12 ? 128 : Math.max(0, Math.min(255, (seen - darkest) * 255 / (lightest - darkest)));
      const look = (line: number): number => (mean(dark, line) ?? 0) + ((mean(light, line) ?? 0) - (mean(dark, line) ?? 0)) * world / 255;

      return look(inside) - look(outside);
    };
    // Right beside the edge lies the panel of the picture where that is the larger one. What is farther away is the world then.
    const near = getOwnStep(outside);
    const step = Math.abs(near) >= 6 ? near : getOwnStep(outside + (isEnd ? EDGE_REACH : -EDGE_REACH));

    // Where what is drawn later hides the edge, or it has the light of what is beside it, it is not to be seen.
    if (Math.abs(step) < 6) {
      return null;
    }

    const getStep = (by: number): number => {
      const [first, second] = [mean(other, inside + by), mean(other, outside + by)];

      return first === null || second === null ? 0 : (first - second) * Math.sign(step);
    };
    const most = Math.abs(step) * 0.55;

    if ([-1, 0, 1].some(by => getStep(by) >= most)) {
      return 0;
    }

    const [by, best] = Array.from({ length: EDGE_REACH * 2 + 1 }, (_, index) => index - EDGE_REACH).map(one => [one, getStep(one)] as const).reduce((first, second) => second[1] > first[1] ? second : first);

    return best >= most ? by : null;
  });
}

/**
 * @description
 * Say where the edges of a rectangle are in the picture that are not where it has them
 *
 * @param area - Where the rectangle is, in units of the canvas
 * @param edges - How far its left, its top, its right and its bottom edge are from there, in those units
 * @returns The sentences
 */
function describeEdges(area: IArea, edges: ReadonlyArray<TNullable<number>>): Array<string> {
  const write = (units: number): string => String(Math.round(units * 2) / 2);
  const [left, top, right, bottom] = edges;

  return ([["across", "left", "right", area.x, area.x + area.width, left, right], ["down", "top", "bottom", area.y, area.y + area.height, top, bottom]] as const).flatMap(([way, one, two, start, end, first, second]) => {
    const isOff = (by: TNullable<number> | undefined): by is number => by !== null && by !== undefined && Math.abs(by) >= EXACT;

    if (!isOff(first) && !isOff(second)) {
      return [];
    }

    if (isOff(first) && isOff(second)) {
      return [`In the picture it goes from ${write(start + first)} to ${write(end + second)} ${way}, and here from ${write(start)} to ${write(end)}.`];
    }

    return [isOff(first) ? `Its ${one} edge is at ${write(start + first)} in the picture, and at ${write(start)} here.` : `Its ${two} edge is at ${write(end + (second ?? 0))} in the picture, and at ${write(end)} here.`];
  });
}

/**
 * @description
 * Draw a frame into a picture
 *
 * @param picture - The picture, which is changed
 * @param spot - Where the frame goes
 * @param color - Its color
 */
function drawFrame(picture: IReadPicture, spot: ISpot, color: readonly [number, number, number]): void {
  const { height, left, top, width } = spot;

  for (let y = top; y < top + height; y++) {
    for (let x = left; x < left + width; x++) {
      if ((y < top + 2 || y >= top + height - 2 || x < left + 2 || x >= left + width - 2) && x < picture.width && y < picture.height) {
        picture.pixels.set(color, (y * picture.width + x) * 4);
      }
    }
  }
}

/**
 * @description
 * Lay two pictures of one size side by side, or one over the other where they are wide
 *
 * @param first - The one
 * @param second - The other
 * @param isWide - Whether they are wide, so that the other goes under the one
 * @returns Both, with a strip between them
 */
function layTogether(first: IReadPicture, second: IReadPicture, isWide: boolean): IReadPicture {
  const [width, height] = isWide ? [first.width, first.height * 2 + 8] : [first.width * 2 + 8, first.height];
  const pixels = new Uint8Array(width * height * 4).fill(255);

  for (const [picture, left, top] of [[first, 0, 0], [second, isWide ? 0 : first.width + 8, isWide ? first.height + 8 : 0]] as const) {
    for (let row = 0; row < picture.height; row++) {
      pixels.set(picture.pixels.subarray(row * picture.width * 4, (row + 1) * picture.width * 4), ((top + row) * width + left) * 4);
    }
  }

  return { width, height, pixels };
}

/**
 * @description
 * Hold a screen against a picture of one, such as a screenshot it is to be rebuilt from. Only what its TextDraws cover counts.
 *
 * @param screen - The screen
 * @param reference - The picture
 * @param game - What the server draws with
 * @param shown - What of the canvas the picture is of, all of it unless given
 * @returns A promise that settles with how close the two are, what to change, and both beside one another
 */
export async function compareScreen(screen: IReadScreen, reference: IReadPicture, game: IGameSource, shown: IArea = { x: 0, y: 0, width: CANVAS_WIDTH, height: CANVAS_HEIGHT }): Promise<IComparison> {
  const { document } = screen;
  const isReal = game.folder !== null;
  const other = makeSmaller(reference);
  const size = { width: Math.round(reference.width * CANVAS_WIDTH / shown.width), height: Math.round(reference.height * CANVAS_HEIGHT / shown.height) };
  const gray = (value: number): IReadPicture => ({ width: 1, height: 1, pixels: Uint8Array.of(value, value, value, 255) });
  const [left, top] = [Math.round(shown.x * size.width / CANVAS_WIDTH), Math.round(shown.y * size.height / CANVAS_HEIGHT)];
  const paint = async (behind?: IReadPicture): Promise<IReadPicture> => makeSmaller(cutPicture(await paintScreen(document, game, { ...size, behind }), Math.min(left, size.width - reference.width), Math.min(top, size.height - reference.height), reference.width, reference.height));
  const [dark, light] = [await paint(gray(0)), await paint(gray(255))];
  const [darkLights, lightLights, otherLights] = [toLights(dark), toLights(light), toLights(other)];
  const placed = placeAll(document, game, size);
  const surfaces = listSurfaces(document, placed);
  const perUnit = { x: other.width / shown.width, y: other.height / shown.height };
  // Which thing each pixel is of: the one that was drawn there last.
  const owners = new Int32Array(other.width * other.height).fill(-1);
  const made = new Set(surfaces.flatMap(({ parts }) => parts.size > 1 ? [...parts] : []));
  const things: ReadonlyArray<IThing> = [
    ...surfaces.map(({ area, name, order }): IThing => ({ name, area, order, text: null, isPlain: true })),
    ...placed.flatMap(({ bounds, letters, surface, textdraw }, order): Array<IThing> => {
      if (letters !== null && isTextFont(textdraw.font)) {
        return [{ name: textdraw.name, area: letters, order: order + 0.5, text: textdraw, isPlain: false }];
      }

      return surface !== null || bounds === null || made.has(textdraw.id) ? [] : [{ name: textdraw.name, area: bounds, order, text: null, isPlain: false }];
    }),
  ].toSorted((first, second) => first.order - second.order);

  things.forEach(({ area }, index) => {
    const spot = toSpot(area, shown, other, 0);

    if (spot === null) {
      return;
    }

    for (let row = 0; row < spot.height; row++) {
      owners.fill(index, (spot.top + row) * other.width + spot.left, (spot.top + row) * other.width + spot.left + spot.width);
    }
  });

  const isLost = (found: TNullable<IFound>): boolean => found === null || found.best < 0.8;

  /**
   * @description
   * Find which other font a text is more like the picture in
   *
   * @param textdraw - The text
   * @param spot - Where it is
   * @param best - How much like the picture it is in its own
   * @returns A promise that settles with the font, or null where it is none
   */
  const findFont = async (textdraw: ITextDraw, spot: ISpot, best: number): Promise<TNullable<number>> => {
    const likes = await Promise.all(([0, 1, 2, 3] as const).filter(font => font !== textdraw.font).map(async (font) => {
      const lone = createDocument({ name: "font", textdraws: [{ ...textdraw, font }] });
      const paintLone = async (value: number): Promise<ILights> => toLights(makeSmaller(cutPicture(await paintScreen(lone, game, { ...size, behind: gray(value) }), Math.min(left, size.width - reference.width), Math.min(top, size.height - reference.height), reference.width, reference.height)));
      const wide = toSpot(placeAll(lone, game, size)[0]?.letters ?? { x: 0, y: 0, width: 0, height: 0 }, shown, other, 2) ?? spot;
      const found = lookAround(cutLights(await paintLone(0), await paintLone(255), wide, otherLights), wide, otherLights);

      return [font, found?.best ?? 0] as const;
    }));
    const [font, like] = likes.reduce((first, second) => second[1] > first[1] ? second : first);

    return like > Math.max(best, ALIKE) + CLEARLY ? font : null;
  };
  const compared: Array<ICompared> = [];
  let missed = 0;

  for (const [index, { area, isPlain, name, text }] of things.entries()) {
    const isText = text !== null;
    const spot = toSpot(area, shown, other, isText ? 2 : 4);

    if (spot === null) {
      continue;
    }

    const part = isPlain ? null : cutLights(darkLights, lightLights, spot, otherLights);
    const found = part === null ? null : lookAround(part, spot, otherLights);
    const edges = isPlain ? findEdges(darkLights, lightLights, { x: (area.x - shown.x) * perUnit.x, y: (area.y - shown.y) * perUnit.y, width: area.width * perUnit.x, height: area.height * perUnit.y }, otherLights).map((by, at) => by === null ? null : by / (at % 2 === 0 ? perUnit.x : perUnit.y)) : [];
    const isThere = isPlain || (found !== null && found.best >= (isText && !isReal ? ALIKE_ROUGH : ALIKE));
    const isElsewhere = found !== null && isThere && found.best > found.here + BETTER;
    const moved = isElsewhere ? [found.x, found.y] as const : [0, 0] as const;
    const channels = text === null ? null : [text.color >>> 24, (text.color >>> 16) & 0xFF, (text.color >>> 8) & 0xFF];
    const factors = text === null || part === null || !isLost(found) || missed >= MOST_MISSED ? null : findFactors(part, spot, otherLights, Math.max(found?.best ?? 0, ALIKE) + CLEARLY);
    // Another font is only looked for where the size is not what is wrong, for it takes a while.
    const font = text === null || factors !== null || !isLost(found) || !isReal || missed >= MOST_MISSED ? null : await findFont(text, spot, found?.best ?? 0);
    // Of a text the pixels count that are whole letters, which have its color, and of anything else those nothing lies over.
    const isMeant = (pixel: number): boolean => channels === null
      ? owners[pixel] === index
      : channels.every((channel, at) => Math.abs((dark.pixels[pixel * 4 + at] ?? 0) - channel) < 40 && Math.abs((light.pixels[pixel * 4 + at] ?? 0) - channel) < 40);
    const { own, share, there } = compareColors([dark, light, other], spot, moved, isMeant);
    const isOff = own !== null && there !== null && own.some((channel, at) => Math.abs(channel - (there[at] ?? 0)) > OFF_COLOR);
    // Over a world with much in it the letters are the same, though what is around them is not.
    const isSame = found !== null && isThere && share >= SAME;
    // An edge is known by how light the rectangle is beside it, so one of another color has none to go by.
    const told = isOff ? [] : edges.filter(by => by !== null);
    const pattern = isPlain
      ? told.length === 0 ? share : told.filter(by => Math.abs(by) < EXACT).length / told.length
      : found === null ? share : isSame && !isElsewhere ? share : Math.max(0, Math.min(1, (found.here - 0.1) / 0.8));
    const move = isElsewhere ? describeMove(found.exactX / perUnit.x, found.exactY / perUnit.y, isText && !isReal ? ROUGH : EXACT) : null;

    missed += text !== null && factors === null && font === null && !isThere ? 1 : 0;
    compared.push({
      name,
      area,
      score: isText ? pattern * 0.65 + share * 0.35 : pattern * 0.35 + share * 0.65,
      hints: [
        ...move === null ? [] : [move],
        ...isOff ? [] : describeEdges(area, edges),
        ...isOff && (isPlain || (isText && isReal && (found?.best ?? 0) >= 0.7)) ? [isText ? `Its letters look ${toHex(there)} in the picture, and ${toHex(own)} here, where letters are a little darker than their color: color: ${toHex(channels?.map((channel, at) => Math.max(0, Math.min(255, channel + (there[at] ?? 0) - (own[at] ?? 0)))) ?? there)};` : `Its color is ${toHex(there)} in the picture, and ${toHex(own)} here.`] : [],
        ...text !== null && factors !== null ? [`Its letters have another size in the picture: about letter-size: ${[text.letterSize.x * factors[0], text.letterSize.y * factors[1]].map(value => Math.round(value * 1000) / 1000).join(" ")};`] : [],
        ...font === null ? [] : [`It looks more like font: ${font}; in the picture.`],
        ...!isPlain && !isThere && factors === null && font === null && share < SAME ? [isText ? "Nothing like it is there in the picture: another text, another size or another font, or it is farther away than it was looked for." : "The picture shows something else there, or it is farther away than it was looked for."] : [],
        ...isText && isReal && isThere && !isSame && isLost(found) && factors === null && font === null ? ["It is there, but does not look the same: hold the words, the letter-size and the font against the picture."] : [],
      ],
    });
  }

  const weights = compared.map(({ area }) => Math.sqrt(Math.max(1, area.width * area.height)));
  const score = Math.round(100 * compared.reduce((sum, one, index) => sum + one.score * (weights[index] ?? 0), 0) / Math.max(1, weights.reduce((sum, weight) => sum + weight, 0)));
  const own = await paint();
  const isStacked = other.width > other.height * 1.1;
  const marked = { ...own, pixels: own.pixels.slice() };

  for (const { area, hints, score: one } of compared) {
    const spot = hints.length === 0 ? null : toSpot(area, shown, other, 3);

    if (spot !== null) {
      drawFrame(marked, spot, one < 0.5 ? [255, 60, 60] : [255, 190, 40]);
    }
  }

  return { score, compared: compared.toSorted((first, second) => first.score - second.score), picture: layTogether(other, marked, isStacked), isStacked };
}
