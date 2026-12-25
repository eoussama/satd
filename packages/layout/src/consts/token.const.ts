import type { TColor } from "@satd/model";

import type { TButton } from "../enums/index.ts";

import { EButton } from "../enums/index.ts";



/**
 * @description
 * The color each color token gives, under the small letter of the token.
 * They are the colors of the game's own HUD. Each is written here with a full alpha, which a token never uses:
 * the text keeps the alpha it has.
 */
export const TOKEN_COLORS: Readonly<Record<string, TColor>> = {
  r: 0xB4191DFF,
  g: 0x36682CFF,
  b: 0x323C7FFF,
  y: 0xE2C063FF,
  p: 0xA86EFCFF,
  w: 0xE1E1E1FF,
  s: 0xE1E1E1FF,
  l: 0x000000FF,
};

/**
 * @description
 * The button each button token draws, under the small letter or the sign of the token.
 * The letter k is among them: the game reads a ~k~ that was not replaced by the name of a key as the L1 button.
 */
export const TOKEN_BUTTONS: Readonly<Record<string, TButton>> = {
  "u": EButton.UP,
  "d": EButton.DOWN,
  "<": EButton.LEFT,
  ">": EButton.RIGHT,
  "x": EButton.CROSS,
  "o": EButton.CIRCLE,
  "q": EButton.SQUARE,
  "t": EButton.TRIANGLE,
  "k": EButton.L1,
  "m": EButton.L2,
  "a": EButton.L3,
  "j": EButton.R1,
  "v": EButton.R2,
  "c": EButton.R3,
};

/**
 * @description
 * The small letter of the token that makes the color lighter
 */
export const LIGHTER_TOKEN = "h";

/**
 * @description
 * The small letter of the token that ends the line
 */
export const NEW_LINE_TOKEN = "n";

/**
 * @description
 * The one letter whose capital is not read as the token: ~l~ is black, and ~L~ does nothing
 */
export const SMALL_ONLY_TOKEN = "l";

/**
 * @description
 * What the lighter token multiplies the red, the green and the blue of a color by.
 * The game then drops the fraction, and stops at 255.
 */
export const LIGHTER_SCALE = 1.5;
