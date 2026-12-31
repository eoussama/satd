import type { TNullable } from "@eoussama/core";
import type { INamedColor, IPalette } from "@satd/model";

import { createSheetNamer, listPaletteWords } from "@satd/dsl";
import { toChannels, toNamedColor } from "@satd/model";
import { useSheetStore } from "../../state/sheet.state.ts";
import { toPlainText } from "../character/plain.helper.ts";



/*
 * How a color that follows one of a palette is written where a color is typed: gold, gold 50% where it has an alpha of its own,
 * and Los_Santos.gold where gold alone would be something else. The text of a document writes the same words, each behind a $, and it is the text that says them:
 * what a field shows is what the text has, and what is copied from the text is understood in a field.
 */

/**
 * @description
 * How opaque a color is that hides all of what lies behind it
 */
const SOLID = 255;

/**
 * @description
 * What a name is typed as: with a dollar sign or without one, with the word of a palette before it, and with how opaque it is behind it, in percent or as a text counts it
 */
const NAME = /^(\$?)(?:(\w+)\.)?([a-z_]\w*)(?:\s+(\d{1,3})\s*(%?))?$/i;

/**
 * @description
 * Check if two names are the same to whoever types them, which they are in capitals or not
 *
 * @param first - A name
 * @param second - Another one
 * @returns True if they are, false otherwise
 */
function isSameName(first: string, second: string): boolean {
  return first.toLowerCase() === second.toLowerCase();
}

/**
 * @description
 * Read the names the text of the document defines outside every palette. Such a name is its own there, and a color of a palette that is called so has the palette before it.
 *
 * @returns The names, dollar sign included, none where nobody wrote the document as a text
 */
export function readPlainNames(): ReadonlySet<string> {
  return new Set(useSheetStore.getState().said?.reading.variables.keys());
}

/**
 * @description
 * Write the name of a color of a palette by itself, as where the palette stands beside it, with how opaque it is where that is another alpha than the color has there
 *
 * @param name - The name of the color
 * @param named - What follows it
 * @returns The name
 */
export function writeAlone(name: string, named: Pick<INamedColor, "alpha">): string {
  return named.alpha === undefined ? name : `${name} ${Math.round(named.alpha / SOLID * 100)}%`;
}

/**
 * @description
 * Write what a color follows, with the palette before it only where the text of the document has it so too: another palette has a color of that very name,
 * or the text a value
 *
 * @param palettes - The palettes of the project
 * @param named - What the color follows
 * @param plain - The names the text defines outside every palette, dollar sign included. None unless given.
 * @returns The name, or null where what it follows is not there
 */
export function writeNamed(palettes: ReadonlyArray<IPalette>, named: INamedColor, plain?: ReadonlySet<string>): TNullable<string> {
  const name = createSheetNamer(palettes, plain)(named);

  return name === null ? null : writeAlone(name.slice(1), named);
}

/**
 * @description
 * Read the name of a color of a palette from what is typed: gold, $gold, Los_Santos.gold, gold 50%, or $gold 128 as a text has it.
 * Capitals tell two names apart where both are there, and are the same as small letters otherwise.
 *
 * @param text - What is typed
 * @param palettes - The palettes there are, in the order they are listed, those of the project first
 * @param now - What the color follows as it is typed, whose palette is meant first where several have a color of that name
 * @returns What is to be followed, or null where it is no name of any
 */
export function readNamed(text: string, palettes: ReadonlyArray<IPalette>, now: TNullable<INamedColor> = null): TNullable<INamedColor> {
  const [isWritten, sign, word, name = "", share, percent] = NAME.exec(toPlainText(text).trim()) ?? [];
  const alpha = share === undefined ? undefined : percent === "%" ? Math.round(Number(share) / 100 * SOLID) : Number(share);

  if (isWritten === undefined || (alpha !== undefined && (alpha > SOLID || (percent === "" && sign === "")))) {
    return null;
  }

  const words = listPaletteWords(palettes.map(palette => palette.name));

  // One that is written in the very same letters is meant before one that is not, and the letters of its palette count before its own.
  const holders = palettes.flatMap((palette, index) => {
    const own = word === undefined ? word : words[index];
    const color = isSameName(own ?? "", word ?? "") ? palette.colors.find(other => isSameName(other.name, name)) : undefined;

    return color === undefined ? [] : [{ palette, color, distance: (own === word ? 0 : 2) + (color.name === name ? 0 : 1) }];
  });
  const least = Math.min(...holders.map(({ distance }) => distance));
  const meant = holders.filter(({ distance }) => distance === least);
  const { color, palette } = meant.find(holder => holder.palette.id === now?.palette) ?? meant[0] ?? {};

  return palette === undefined || color === undefined ? null : toNamedColor(palette, color, alpha ?? toChannels(color.color).alpha);
}
