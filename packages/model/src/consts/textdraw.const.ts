import type { ITextDraw } from "../types/index.ts";

import { EAlignment, EFont, EScope } from "../enums/index.ts";



/**
 * @description
 * What a TextDraw starts as: the values open.mp's server gives one before a script sets anything.
 * The server starts with alignment 0, which the game draws as left.
 * The group is the editor's alone. Scope, text and position are not the server's, since a script always passes them:
 * they are what the editor starts from, and an underscore is the text that draws a blank.
 * The server holds its floats in 32 bits, and so do these: the letter size is the float32 nearest to 0.48,
 * and the one nearest to 1.12, which are what a script that passes those numbers hands the server.
 */
export const DEFAULT_TEXTDRAW: Omit<ITextDraw, "id" | "name"> = {
  group: null,
  scope: EScope.GLOBAL,
  text: "_",
  position: { x: 0, y: 0 },
  letterSize: { x: Math.fround(0.48), y: Math.fround(1.12) },
  textSize: { x: 1280, y: 1280 },
  alignment: EAlignment.LEFT,
  color: 0xE1E1E1FF,
  useBox: false,
  boxColor: 0x80808080,
  shadow: 2,
  outline: 0,
  backgroundColor: 0x000000FF,
  font: EFont.SUBTITLES,
  proportional: true,
  selectable: false,
  preview: {
    model: 0,
    rotation: { x: 0, y: 0, z: 0 },
    zoom: 1,
    vehicleColors: [-1, -1],
  },
};
