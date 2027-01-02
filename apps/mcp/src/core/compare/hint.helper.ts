import type { TNullable } from "@eoussama/core";
import type { IVector2, TColor } from "@satd/model";

import type { IArea, IColorsCompared, TChannels, TEdges } from "../../types/index.ts";

import { formatSheetColor } from "@satd/dsl";
import { toChannels, toColor } from "@satd/model";
import { EXACT } from "../../consts/index.ts";



/**
 * @description
 * Write a length to the half of a unit, which is as exactly as it is known
 *
 * @param units - The length, in units of the canvas
 * @returns The length
 */
function toHalf(units: number): string {
  return String(Math.round(units * 2) / 2);
}

/**
 * @description
 * Write a color as a screen has it, in six digits where nothing shines through it
 *
 * @param channels - Its red, green and blue
 * @param alpha - How solid it is, all of it unless given
 * @returns The color, such as #1A2B3C
 */
function toHex(channels: TChannels, alpha: number = 255): string {
  const [red, green, blue] = channels.map(channel => Math.max(0, Math.min(255, Math.round(channel)))) as unknown as TChannels;
  const color = formatSheetColor(toColor({ red, green, blue, alpha }));

  return alpha === 255 ? color.slice(0, -2) : color;
}

/**
 * @description
 * Say how far something has to be moved
 *
 * @param x - How far to the right it was found, in units of the canvas
 * @param y - How far down
 * @param least - How little of it is not worth telling
 * @returns The sentence, or none where it is right as far as anybody sees
 */
export function describeMove(x: number, y: number, least: number): ReadonlyArray<string> {
  const ways = [
    ...Math.abs(x) < least ? [] : [`${toHalf(Math.abs(x))} to the ${x > 0 ? "right" : "left"}`],
    ...Math.abs(y) < least ? [] : [`${toHalf(Math.abs(y))} ${y > 0 ? "down" : "up"}`],
  ];

  return ways.length === 0 ? [] : [`Move it ${ways.join(" and ")}.`];
}

/**
 * @description
 * Say where the two edges of a rectangle that face one another are in the picture
 *
 * @param way - Across or down
 * @param names - What the two are called
 * @param places - Where the rectangle has them, in units of the canvas
 * @param offs - How far each is from there in the picture
 * @returns The sentence, or none where both are right
 */
function describeWay(way: string, names: readonly [string, string], places: readonly [number, number], offs: readonly [TNullable<number>, TNullable<number>]): ReadonlyArray<string> {
  const [first, second] = offs.map(by => by !== null && Math.abs(by) >= EXACT ? by : null);
  const isFirst = first !== null && first !== undefined;
  const isSecond = second !== null && second !== undefined;

  if (isFirst && isSecond) {
    return [`In the picture it goes from ${toHalf(places[0] + first)} to ${toHalf(places[1] + second)} ${way}, and here from ${toHalf(places[0])} to ${toHalf(places[1])}.`];
  }

  return [
    ...isFirst ? [`Its ${names[0]} edge is at ${toHalf(places[0] + first)} in the picture, and at ${toHalf(places[0])} here.`] : [],
    ...isSecond ? [`Its ${names[1]} edge is at ${toHalf(places[1] + second)} in the picture, and at ${toHalf(places[1])} here.`] : [],
  ];
}

/**
 * @description
 * Say where the edges of a rectangle are in the picture that are not where it has them
 *
 * @param area - Where the rectangle is, in units of the canvas
 * @param edges - How far its edges are from there
 * @returns The sentences
 */
export function describeEdges(area: IArea, edges: TEdges): ReadonlyArray<string> {
  return [
    ...describeWay("across", ["left", "right"], [area.x, area.x + area.width], [edges.left, edges.right]),
    ...describeWay("down", ["top", "bottom"], [area.y, area.y + area.height], [edges.top, edges.bottom]),
  ];
}

/**
 * @description
 * Say which color a rectangle has in the picture
 *
 * @param most - The color it has on the screen, and that one
 * @returns The sentence
 */
export function describeColor(most: NonNullable<IColorsCompared["most"]>): string {
  const [own, there] = most;

  return `Its color is ${toHex(there)} in the picture, and ${toHex(own)} here.`;
}

/**
 * @description
 * Say which color the letters of a text have in the picture
 *
 * @param most - The color they have on the screen, and that one
 * @param color - The color of the text, which its letters are a little darker than
 * @returns The sentence, with what to write
 */
export function describeInk(most: NonNullable<IColorsCompared["most"]>, color: TColor): string {
  const [own, there] = most;
  const { alpha, blue, green, red } = toChannels(color);
  const mended: TChannels = [red + there[0] - own[0], green + there[1] - own[1], blue + there[2] - own[2]];

  return `Its letters look ${toHex(there)} in the picture, and ${toHex(own)} here, where letters are a little darker than their color: color: ${toHex(mended, alpha)};`;
}

/**
 * @description
 * Say how large the letters of a text are in the picture
 *
 * @param size - How large they are on the screen
 * @param factors - How many times as wide and as high they are in the picture
 * @returns The sentence, with what to write
 */
export function describeSize(size: IVector2, factors: readonly [across: number, down: number]): string {
  return `Its letters have another size in the picture: about letter-size: ${[size.x * factors[0], size.y * factors[1]].map(value => Math.round(value * 1000) / 1000).join(" ")};`;
}
