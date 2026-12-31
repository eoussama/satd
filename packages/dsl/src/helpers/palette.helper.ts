import type { TNullable } from "@eoussama/core";
import type { IDocument, INamedColor, IPalette, ITextDraw, TNamedColors } from "@satd/model";

import type { TSheetNamer } from "../types/index.ts";

import { toDerivedId } from "./id.helper.ts";
import { formatSheetNumber } from "./number.helper.ts";



/*
 * How a text says the colors of palettes.
 *
 * A palette is a block with a name, and each of its colors a definition in it. What is used of them is a name with a dollar sign, as any named value is:
 * $gold, or $Shop.gold where more than one thing is called so. No id is in the text: a palette and each of its colors have the ids their names give.
 * See "Palettes" in docs/dsl.md.
 */

/**
 * @description
 * What stands for a palette whose name has no letter and no digit
 */
const NAMELESS = "palette";

/**
 * @description
 * Give the word a palette goes by in front of the name of one of its colors: its name without accents, with an underscore for whatever is no letter,
 * digit or underscore, and one more in front of a digit
 *
 * @param name - The name of the palette
 * @returns The word, which another palette can come to as well
 */
export function toPaletteWord(name: string): string {
  const word = name.normalize("NFD").replaceAll(/\p{M}/gu, "").trim().replaceAll(/\W+/g, "_");

  if (word.replaceAll("_", "") === "") {
    return NAMELESS;
  }

  return /^\d/.test(word) ? `_${word}` : word;
}

/**
 * @description
 * Give each palette of a text the word it goes by. The second that comes to the same has _2 behind it, the third _3.
 *
 * @param names - The names of the palettes, in the order of the text
 * @returns The word of each
 */
export function listPaletteWords(names: ReadonlyArray<string>): Array<string> {
  const taken = new Set<string>();

  return names.map((name) => {
    const word = toPaletteWord(name);
    let free = word;

    for (let count = 2; taken.has(free); count++) {
      free = `${word}_${count}`;
    }

    taken.add(free);

    return free;
  });
}

/**
 * @description
 * Tell how a text writes the colors of palettes: by the name alone where nothing else has it, and with the word of the palette in front of it otherwise.
 * A named value of the text itself has its name before any color.
 *
 * @param palettes - The palettes of the text, in its order
 * @param taken - The names the text defines outside every palette, dollar sign included. None unless given.
 * @returns What writes a color that is followed, dollar sign included, or gives null for one no palette has
 */
export function createSheetNamer(palettes: ReadonlyArray<IPalette>, taken: ReadonlySet<string> = new Set()): TSheetNamer {
  const words = listPaletteWords(palettes.map(({ name }) => name));
  const counts = new Map<string, number>();
  const known = new Map(palettes.map(({ colors, id }, index) => [id, [words[index] ?? NAMELESS, new Map(colors.map(color => [color.id, color.name]))] as const]));

  palettes.forEach(({ colors }) => colors.forEach(({ name }) => counts.set(name, (counts.get(name) ?? 0) + 1)));

  return ({ color, palette }) => {
    const [word, names] = known.get(palette) ?? [];
    const name = names?.get(color);

    if (name === undefined) {
      return null;
    }

    return counts.get(name) === 1 && !taken.has(`$${name}`) ? `$${name}` : `$${word}.${name}`;
  };
}

/**
 * @description
 * Write what a color follows, with the alpha of its own where it has one
 *
 * @param namer - What writes the colors of the palettes
 * @param named - What it follows
 * @returns The value as a text has it, or null where no palette has the color
 */
export function formatSheetNamed(namer: TSheetNamer, named: INamedColor): TNullable<string> {
  const name = namer(named);

  return name === null || named.alpha === undefined ? name : `${name} ${formatSheetNumber(named.alpha)}`;
}

/**
 * @description
 * Give the palettes of a document, and each of their colors, the ids their names give, as a text that says the document does. What follows a color goes along.
 * Two documents whose palettes have other ids are the same to a text when they are the same after this.
 *
 * @param document - The document
 * @returns The document under those ids. One with no palette is the very one it was.
 */
export function nameSheetPalettes(document: IDocument): IDocument {
  const taken = new Set<string>();
  const cursors = new Map<string, number>();
  const known = new Map<string, readonly [id: string, colors: ReadonlyMap<string, string>]>();

  if (document.palettes.length === 0) {
    return document;
  }

  const palettes = document.palettes.map(({ colors, id: old, name }): IPalette => {
    const id = toDerivedId(name, taken, cursors);

    taken.add(id);
    known.set(old, [id, new Map(colors.map(color => [color.id, color.name]))]);

    return { id, name, colors: colors.map(color => ({ ...color, id: color.name })) };
  });

  const textdraws = document.textdraws.map((textdraw): ITextDraw => {
    if (textdraw.named === undefined) {
      return textdraw;
    }

    const { named, ...free } = textdraw;
    const links = Object.entries(named).flatMap(([field, link]) => {
      const [palette, colors] = known.get(link.palette) ?? [];
      const color = colors?.get(link.color);

      return palette === undefined || color === undefined ? [] : [[field, { ...link, palette, color }] as const];
    });

    return links.length === 0 ? free : { ...free, named: Object.fromEntries(links) as TNamedColors };
  });

  return { ...document, palettes, textdraws };
}
