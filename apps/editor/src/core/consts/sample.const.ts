import type { TColorRole } from "../enums/color-role.enum.ts";

import { EColorRole } from "../enums/color-role.enum.ts";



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
