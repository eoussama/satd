import type { TWordColor } from "../enums/word-color.enum.ts";

import { ETextColor } from "@satd/layout";
import { EWordColor } from "../enums/word-color.enum.ts";



/*
 * What the row of dots is made of and says. Each is a whole sentence by itself, however alike they are: no language builds one out of the same pieces as another.
 */

/**
 * @description
 * The dots, in the order they stand in: the color of the text, and those of the game
 */
export const WORD_DOTS: ReadonlyArray<TWordColor> = [EWordColor.OWN, ...Object.values(ETextColor)];

/**
 * @description
 * What the row is called
 */
export const WORD_DOTS_TITLE = "Color of the selected words";

/**
 * @description
 * What each dot is called
 */
export const WORD_COLOR_TITLES: Readonly<Record<TWordColor, string>> = {
  [EWordColor.OWN]: "The text's own color",
  [EWordColor.RED]: "Red",
  [EWordColor.GREEN]: "Green",
  [EWordColor.BLUE]: "Blue",
  [EWordColor.YELLOW]: "Yellow",
  [EWordColor.PURPLE]: "Purple",
  [EWordColor.WHITE]: "White",
  [EWordColor.BLACK]: "Black",
};

/**
 * @description
 * What a dot is called while the words have its color and another press makes that lighter. Black stays black.
 */
export const LIGHTER_TITLES: Readonly<Record<TWordColor, string>> = {
  ...WORD_COLOR_TITLES,
  [EWordColor.RED]: "Red, lighter with each click",
  [EWordColor.GREEN]: "Green, lighter with each click",
  [EWordColor.BLUE]: "Blue, lighter with each click",
  [EWordColor.YELLOW]: "Yellow, lighter with each click",
  [EWordColor.PURPLE]: "Purple, lighter with each click",
  [EWordColor.WHITE]: "White, lighter with each click",
};

/**
 * @description
 * What the dot of the text's own color is called where the words cannot have that
 */
export const NO_OWN_TITLE = "The text's own color, which the game has no way back to here";

/**
 * @description
 * What is said once the words have a color: first as it is, then where it was made lighter
 */
export const GIVEN_WORDS: Readonly<Record<TWordColor, readonly [plain: string, lighter: string]>> = {
  [EWordColor.OWN]: ["The words have the text's own color.", "The words have the text's own color."],
  [EWordColor.RED]: ["The words are red.", "The words are a lighter red."],
  [EWordColor.GREEN]: ["The words are green.", "The words are a lighter green."],
  [EWordColor.BLUE]: ["The words are blue.", "The words are a lighter blue."],
  [EWordColor.YELLOW]: ["The words are yellow.", "The words are a lighter yellow."],
  [EWordColor.PURPLE]: ["The words are purple.", "The words are a lighter purple."],
  [EWordColor.WHITE]: ["The words are white.", "The words are pure white."],
  [EWordColor.BLACK]: ["The words are black.", "The words are black."],
};

/**
 * @description
 * What is said of what comes after the words where it cannot have its color back, by the color it turns to: first as that is, then where it is a lighter one
 */
export const REST_NOTES: Readonly<Record<Exclude<TWordColor, "own">, readonly [plain: string, lighter: string]>> = {
  [EWordColor.RED]: ["The rest turns red: the game has no way back to this text's own color.", "The rest turns light red: the game has no way back to this text's own color."],
  [EWordColor.GREEN]: ["The rest turns green: the game has no way back to this text's own color.", "The rest turns light green: the game has no way back to this text's own color."],
  [EWordColor.BLUE]: ["The rest turns blue: the game has no way back to this text's own color.", "The rest turns light blue: the game has no way back to this text's own color."],
  [EWordColor.YELLOW]: ["The rest turns yellow: the game has no way back to this text's own color.", "The rest turns light yellow: the game has no way back to this text's own color."],
  [EWordColor.PURPLE]: ["The rest turns purple: the game has no way back to this text's own color.", "The rest turns light purple: the game has no way back to this text's own color."],
  [EWordColor.WHITE]: ["The rest turns white: the game has no way back to this text's own color.", "The rest turns pure white: the game has no way back to this text's own color."],
  [EWordColor.BLACK]: ["The rest turns black: the game has no way back to this text's own color.", "The rest turns black: the game has no way back to this text's own color."],
};

/**
 * @description
 * What is said where a letter outside of the words can lose its shade with a dot, for the line it is on
 */
export const STRAY_NOTE = "A word that starts a line can turn another shade: the game has not every one there.";

/**
 * @description
 * How far the row of dots on the canvas stands from the words, in CSS pixels. The marks of codes hang between the two.
 */
export const DOTS_GAP = 10;

/**
 * @description
 * How far it stays from the edge of what is seen of the stage, in CSS pixels
 */
export const DOTS_MARGIN = 6;
