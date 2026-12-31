import type { TColorRole } from "../enums/color-role.enum.ts";
import type { TSampleKind } from "../enums/sample-kind.enum.ts";

import { EColorRole } from "../enums/color-role.enum.ts";
import { ESampleKind } from "../enums/sample-kind.enum.ts";



/**
 * @description
 * How many pixels of the game's screen the magnifier of the color picker shows. There is one in the middle.
 */
export const LENS_PIXELS = { width: 11, height: 9 } as const;

/**
 * @description
 * How far the magnifier is from the pointer, across and down, and how far it is over a finger, which covers what is under it, in CSS pixels
 */
export const LENS_OFFSETS = { pointer: 16, finger: 40 } as const;

/**
 * @description
 * How many pixels of the game's screen an arrow key moves the color picker, and how many with Shift
 */
export const SAMPLE_STEPS = { small: 1, large: 10 } as const;

/**
 * @description
 * How near the edge of the view the color picker comes with the arrow keys before the canvas follows it, in CSS pixels
 */
export const SAMPLE_MARGIN = 24;

/**
 * @description
 * How large what shows where the arrow keys have the color picker is at least, in CSS pixels
 */
export const SAMPLE_MARK = 9;

/**
 * @description
 * What each thing is called that a color can be of, by its name: under the magnifier, and as it is said to a screen reader after the color
 */
export const SAMPLE_WORDS: Readonly<Record<TSampleKind, { readonly title: (name: string) => string; readonly said: (name: string) => string }>> = {
  [ESampleKind.TEXT]: { title: name => `Text of ${name}`, said: name => `text of ${name}` },
  [ESampleKind.OUTLINE]: { title: name => `Outline of ${name}`, said: name => `outline of ${name}` },
  [ESampleKind.SHADOW]: { title: name => `Shadow of ${name}`, said: name => `shadow of ${name}` },
  [ESampleKind.BOX]: { title: name => `Box of ${name}`, said: name => `box of ${name}` },
  [ESampleKind.PICTURE]: { title: name => `Picture of ${name}`, said: name => `picture of ${name}` },
  [ESampleKind.MODEL]: { title: name => `Model of ${name}`, said: name => `model of ${name}` },
  [ESampleKind.HUD]: { title: name => name, said: name => name },
  [ESampleKind.BACKGROUND]: { title: () => "Background", said: () => "background" },
  [ESampleKind.NOTHING]: { title: () => "Nothing here", said: () => "nothing here" },
};

/**
 * @description
 * What a click with the color picker does for what is selected, by what the color is to it: for one TextDraw by its name, and for several by how many they are
 */
export const COLOR_HINTS: Readonly<Record<TColorRole, { readonly one: (name: string) => string; readonly several: (count: number) => string }>> = {
  [EColorRole.TEXT]: { one: name => `Click to take a text color for ${name}`, several: count => `Click to take a text color for ${count} TextDraws` },
  [EColorRole.BOX]: { one: name => `Click to take a box color for ${name}`, several: count => `Click to take a box color for ${count} TextDraws` },
  [EColorRole.TINT]: { one: name => `Click to take a tint for ${name}`, several: count => `Click to take a tint for ${count} TextDraws` },
  [EColorRole.BACKGROUND]: { one: name => `Click to take a background color for ${name}`, several: count => `Click to take a background color for ${count} TextDraws` },
  [EColorRole.ANY]: { one: name => `Click to take a color for ${name}`, several: count => `Click to take a color for ${count} TextDraws` },
};

/**
 * @description
 * What a click with the color picker does with nothing selected
 */
export const COPY_HINT = "Click to copy a color";

/**
 * @description
 * What a click does while a color is taken for what the screen of the project shows behind the TextDraws
 */
export const SCREEN_HINT = "Click to take a background color for the screen";

/**
 * @description
 * What else there is to do with the color picker
 */
export const SAMPLE_KEYS_HINT = "The arrow keys go by a pixel, Enter takes it";

/**
 * @description
 * What is said where the browser keeps what a picture shows to itself
 */
export const KEPT_MESSAGE = "This browser is set to keep sites from reading pictures, so no color can be taken from one. Allow it for this site.";
