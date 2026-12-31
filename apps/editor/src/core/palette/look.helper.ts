import type { TColor } from "@satd/model";

import { toColorName } from "@satd/model";
import { useSheetStore } from "../../state/sheet.state.ts";
import { toHsv } from "../color/color.helper.ts";
import { readMenuColor } from "../command-menu/value.helper.ts";



/*
 * What a color is called as it goes into a palette, until somebody gives it a name.
 */

/**
 * @description
 * How bright a color is at least that is not black, and one with next to no hue that is white
 */
const BRIGHTNESS = { black: 0.2, white: 0.85 } as const;

/**
 * @description
 * How saturated a color is at least that has a hue to speak of
 */
const FAINT = 0.2;

/**
 * @description
 * The word for each hue, with the angle it goes up to. What is red goes on at 0.
 */
const HUES: ReadonlyArray<readonly [end: number, word: string]> = [[15, "red"], [40, "orange"], [70, "yellow"], [165, "green"], [195, "cyan"], [255, "blue"], [310, "purple"], [345, "pink"], [360, "red"]];

/**
 * @description
 * What stands in the text of a document: a comment and a text, which hold no definition, and the definition of a named value
 */
const DEFINITION = /\/\/.*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\\n])*"|\$([a-z_]\w*)\s*:\s*([^;{}"\n]+)/gi;

/**
 * @description
 * Tell in one plain word how a color looks, whatever its alpha is
 *
 * @param color - The color
 * @returns The word, such as yellow or gray
 */
export function describeLook(color: TColor): string {
  const { hue, saturation, value } = toHsv(color);

  if (value < BRIGHTNESS.black) {
    return "black";
  }

  if (saturation < FAINT) {
    return value >= BRIGHTNESS.white ? "white" : "gray";
  }

  const word = HUES.find(([end]) => hue < end)?.[1] ?? "red";

  if (word === "red" && saturation < 0.55 && value > 0.8) {
    return "pink";
  }

  // A dark orange is brown, and so is a dark yellow that is nearly orange.
  return (word === "orange" && value < 0.65) || (word === "yellow" && hue < 50 && value < 0.5) ? "brown" : word;
}

/**
 * @description
 * Read what the text of the document calls its colors, each by the first name that is given to it
 *
 * @returns The names, by their colors, none where nobody wrote the document as a text
 */
export function readTextNames(): ReadonlyMap<TColor, string> {
  const { kept, said, typed } = useSheetStore.getState();
  const names = new Map<TColor, string>();

  for (const [, name, value] of (typed?.source ?? said?.reading.source ?? kept ?? "").matchAll(DEFINITION)) {
    const color = value === undefined ? null : readMenuColor(value);

    if (name !== undefined && color !== null && !names.has(color)) {
      names.set(color, name);
    }
  }

  return names;
}

/**
 * @description
 * Name a color that has no name yet: as the text of the document calls that very color, or by how it looks
 *
 * @param color - The color
 * @param names - What the text calls its colors, which is read unless given
 * @returns The name, which another color of the palette can have
 */
export function nameColor(color: TColor, names: ReadonlyMap<TColor, string> = readTextNames()): string {
  const known = names.get(color);

  return known === undefined ? describeLook(color) : toColorName(known);
}
