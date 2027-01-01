import type { TNullable } from "@eoussama/core";
import type { IDocument, IGroup, INamedColor, IPalette, ISetting, ITextDraw, TNamedColors } from "@satd/model";

import type { ISheetColor, ISheetDefinition, ISheetOutline, ISheetPalette, TSheetNamer } from "../types/index.ts";

import { isColorName } from "@satd/model";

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
 * List the colors a palette of a text defines, those that cannot be read as well
 *
 * @param palette - The palette as it stands in the text
 * @returns Each once, in the order of the definitions that count
 */
export function listSheetColors(palette: ISheetPalette): Array<ISheetColor> {
  const found = new Map<string, Array<ISheetDefinition>>();

  for (const definition of palette.definitions.filter(({ name }) => isColorName(name.slice(1)))) {
    const key = definition.name.toLowerCase();

    found.set(key, [...found.get(key) ?? [], definition]);
  }

  return [...found.values()].flatMap((definitions) => {
    const main = definitions.findLast(({ holds }) => holds !== null) ?? definitions.at(-1);

    return main === undefined ? [] : [{ name: main.name.slice(1), color: main.holds === null ? null : Number(main.value?.value), main, definitions }];
  }).sort((first, second) => first.main.start - second.main.start);
}

/**
 * @description
 * Tell how a text writes the colors of palettes: by the name alone where nothing else has it, and with the word of the palette in front of it otherwise.
 * A named value of the text itself has its name before any color, and so has a setting of a prefab.
 *
 * @param palettes - The palettes of the text, in its order
 * @param taken - The names the text defines outside every palette, those of the settings among them, dollar sign included. None unless given.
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
 * Tell how a text writes the colors of its own palettes, by what it defines: a color whose definition cannot be read has its name all the same
 *
 * @param outline - What stands where in the text
 * @returns What writes a color of it, which goes by the ids the names give
 */
export function createOutlineNamer(outline: Pick<ISheetOutline, "definitions" | "palettes" | "settings">): TSheetNamer {
  const palettes = outline.palettes.map(({ definitions, id, name }, index): IPalette => ({
    id: id ?? `\0${index}`,
    name: name ?? "",
    colors: [...new Set(id === null ? [] : definitions.map(definition => definition.name.slice(1)))].map(color => ({ id: color, name: color, color: 0 })),
  }));

  return createSheetNamer(palettes, new Set([...outline.definitions, ...outline.settings.flatMap(({ definitions }) => definitions)].map(({ name }) => name)));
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
 * Give the palettes of a document and their colors other ids, and have what follows a color go along
 *
 * @param document - The document
 * @param palettes - Its palettes under the ids they are to have, in the same order, each with the same names in it
 * @returns The document with them. One with no palette is the very one it was.
 */
export function relinkPalettes(document: IDocument, palettes: ReadonlyArray<IPalette>): IDocument {
  if (document.palettes.length === 0) {
    return document;
  }

  const known = new Map(document.palettes.map(({ colors, id }, index) => {
    const ids = new Map(palettes[index]?.colors.map(color => [color.name, color.id]));

    return [id, [palettes[index]?.id, new Map(colors.map(color => [color.id, ids.get(color.name)]))] as const];
  }));

  /**
   * @description
   * Bring what some colors follow to those ids
   *
   * @param named - What they follow
   * @returns What they follow then, or null where none follows anything
   */
  const relink = (named: TNamedColors<string>): TNullable<TNamedColors<string>> => {
    const links = Object.entries(named).flatMap(([field, link]) => {
      const [palette, colors] = known.get(link?.palette ?? "") ?? [];
      const color = colors?.get(link?.color ?? "");

      return palette === undefined || color === undefined ? [] : [[field, { ...link, palette, color }] as const];
    });

    return links.length === 0 ? null : Object.fromEntries(links);
  };

  const textdraws = document.textdraws.map((textdraw): ITextDraw => {
    if (textdraw.named === undefined) {
      return textdraw;
    }

    const { named, ...free } = textdraw;
    const links = relink(named);

    return links === null ? free : { ...free, named: links };
  });

  /**
   * @description
   * Bring what some values among others follow to those ids
   *
   * @param holder - What has the values, as something ready-made has what it is set to, and a copy what it was given
   * @returns The same with that, which is the very same where none follows anything
   */
  const relinkHolder = <T extends { readonly named?: TNamedColors<string> }>(holder: T): T => {
    if (holder.named === undefined) {
      return holder;
    }

    const { named, ...free } = holder;
    const links = relink(named);

    return (links === null ? free : { ...free, named: links }) as T;
  };

  const groups = document.groups.map((group): IGroup => {
    const { copy, piece } = group;

    return copy?.named === undefined && piece?.named === undefined ? group : { ...group, ...copy === undefined ? null : { copy: relinkHolder(copy) }, ...piece === undefined ? null : { piece: relinkHolder(piece) } };
  });

  const settings = document.settings?.map((setting): ISetting => {
    const { named, ...free } = setting;
    const link = named === undefined ? undefined : relink({ value: named })?.value;

    return named === undefined ? setting : { ...free, ...link === undefined ? null : { named: link } };
  });

  return { ...document, palettes, textdraws, groups, ...settings === undefined ? null : { settings } };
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

  return relinkPalettes(document, document.palettes.map(({ colors, name }): IPalette => {
    const id = toDerivedId(name, taken, cursors);

    taken.add(id);

    return { id, name, colors: colors.map(color => ({ ...color, id: color.name })) };
  }));
}
