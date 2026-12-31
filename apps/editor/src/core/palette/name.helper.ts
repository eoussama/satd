import type { TNullable } from "@eoussama/core";
import type { INamedColor, IPalette, IPaletteColor } from "@satd/model";

import { findPaletteColor, toChannels, toNamedColor } from "@satd/model";
import { toPlainText } from "../character/plain.helper.ts";



/*
 * How a color that follows one of a palette is written where a color is typed: gold, gold 50% where it has an alpha of its own,
 * and Los_Santos.gold where another palette has a gold too. The text of a document writes the same words, each behind a $.
 */

/**
 * @description
 * What a palette is called by before a name of it where nothing of its own name can stand there
 */
const NAMELESS = "palette";

/**
 * @description
 * How opaque a color is that hides all of what lies behind it
 */
const SOLID = 255;

/**
 * @description
 * Make the word each palette goes by before the name of one of its colors: its name without accents, with an underscore for whatever is no letter, digit or underscore.
 * A later one that comes to the same word gets a number behind it.
 *
 * @param palettes - The palettes
 * @returns The word of each, by the id of the palette
 */
export function toPaletteWords(palettes: ReadonlyArray<Pick<IPalette, "id" | "name">>): ReadonlyMap<string, string> {
  const words = new Map<string, string>();
  const taken = new Set<string>();

  for (const { id, name } of palettes) {
    const plain = name.normalize("NFD").replaceAll(/\p{M}/gu, "").trim().replaceAll(/\W+/g, "_").replace(/^(?=\d)/, "_");
    const word = /[a-z\d]/i.test(plain) ? plain : NAMELESS;
    let free = word;

    for (let count = 2; taken.has(free.toLowerCase()); count++) {
      free = `${word}_${count}`;
    }

    taken.add(free.toLowerCase());
    words.set(id, free);
  }

  return words;
}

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
 * Write what a color follows, with the palette before it only where another one has a color of that name too
 *
 * @param palettes - The palettes of the project
 * @param named - What the color follows
 * @returns The name, or null where what it follows is not there
 */
export function writeNamed(palettes: ReadonlyArray<IPalette>, named: Pick<INamedColor, "alpha" | "color" | "palette">): TNullable<string> {
  const found = findPaletteColor(palettes, named);

  if (found === undefined) {
    return null;
  }

  const isAlone = palettes.every(({ colors, id }) => id === named.palette || colors.every(({ name }) => !isSameName(name, found.name)));
  const name = isAlone ? found.name : `${toPaletteWords(palettes).get(named.palette)}.${found.name}`;

  return named.alpha === undefined ? name : `${name} ${Math.round(named.alpha / SOLID * 100)}%`;
}

/**
 * @description
 * Read the name of a color of a palette from what is typed: gold, $gold, Los_Santos.gold or gold 50%, in capitals or not
 *
 * @param text - What is typed
 * @param palettes - The palettes there are, in the order they are listed
 * @param now - What the color follows as it is typed, whose palette is meant first where several have a color of that name
 * @returns What is to be followed, or null where it is no name of any
 */
export function readNamed(text: string, palettes: ReadonlyArray<IPalette>, now: TNullable<INamedColor> = null): TNullable<INamedColor> {
  const [isWritten, word, name = "", share] = /^\$?(?:(\w+)\.)?([a-z_]\w*)(?:\s+(\d{1,3})\s*%)?$/i.exec(toPlainText(text).trim()) ?? [];
  const alpha = share === undefined ? undefined : Math.round(Number(share) / 100 * SOLID);

  if (isWritten === undefined || (alpha !== undefined && alpha > SOLID)) {
    return null;
  }

  const words = word === undefined ? null : toPaletteWords(palettes);
  const isMeant = ({ id }: IPalette): boolean => word === undefined || isSameName(words?.get(id) ?? "", word);
  const find = ({ colors }: IPalette): IPaletteColor | undefined => colors.find(color => isSameName(color.name, name));
  const holders = palettes.filter(palette => isMeant(palette) && find(palette) !== undefined);
  const palette = holders.find(({ id }) => id === now?.palette) ?? holders[0];
  const color = palette === undefined ? undefined : find(palette);

  return palette === undefined || color === undefined ? null : toNamedColor(palette, color, alpha ?? toChannels(color.color).alpha);
}
