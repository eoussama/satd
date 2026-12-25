import type { INamedColor, ITextColor } from "../types/index.ts";



/**
 * @description
 * The colors the open.mp documentation has a name for, on its page Hex Colors.
 * The page writes black without alpha, which a TextDraw would draw as nothing at all. Here it is opaque like the others.
 */
export const NAMED_COLORS: ReadonlyArray<INamedColor> = [
  { name: "White", color: 0xFFFFFFFF },
  { name: "Black", color: 0x000000FF },
  { name: "Bright red", color: 0xFF0000FF },
  { name: "Bright green", color: 0x00FF00FF },
  { name: "Bright blue", color: 0x0000FFFF },
  { name: "Bright yellow", color: 0xFFFF00FF },
  { name: "Bright purple", color: 0xFF00FFFF },
  { name: "Bright cyan", color: 0x00FFFFFF },
];

/**
 * @description
 * The colors a text of a TextDraw can switch to, with the names the open.mp documentation has for them on its page
 * Color List: the seven tokens of a color, and those with one or more tokens behind them that each make it lighter.
 * Two lines of the page are left out, since each gives a name a second time: ~b~~h~ is blue as well, and ~y~~h~~h~ offwhite.
 * What color each comes to in the game is worked out by the layout, not here.
 * See "Colors" in docs/rendering/tokens.md.
 */
export const TEXT_COLORS: ReadonlyArray<ITextColor> = [
  { name: "red", tokens: "~r~" },
  { name: "light red", tokens: "~r~~h~" },
  { name: "red pink", tokens: "~r~~h~~h~" },
  { name: "dark pink", tokens: "~r~~h~~h~~h~" },
  { name: "light red pink", tokens: "~r~~h~~h~~h~~h~" },
  { name: "pink", tokens: "~r~~h~~h~~h~~h~~h~" },
  { name: "green", tokens: "~g~" },
  { name: "light green", tokens: "~g~~h~" },
  { name: "more light green", tokens: "~g~~h~~h~" },
  { name: "sea green", tokens: "~g~~h~~h~~h~" },
  { name: "offwhite", tokens: "~g~~h~~h~~h~~h~" },
  { name: "blue", tokens: "~b~" },
  { name: "light blue", tokens: "~b~~h~~h~~h~" },
  { name: "purplish blue", tokens: "~b~~h~~h~" },
  { name: "purple", tokens: "~p~" },
  { name: "medium pink", tokens: "~p~~h~" },
  { name: "yellow", tokens: "~y~" },
  { name: "white", tokens: "~w~" },
  { name: "black", tokens: "~l~" },
];
