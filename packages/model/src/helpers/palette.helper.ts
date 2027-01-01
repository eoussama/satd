import type { TNullable } from "@eoussama/core";

import type { TColorField } from "../enums/index.ts";
import type { IColored, ICopy, IDocument, IGroup, INamedChange, INamedColor, INamedPlace, IPalette, IPaletteColor, IPiece, ISetting, ITextDraw, TColor, TNamedColors } from "../types/index.ts";

import { MAX_NAME_LENGTH, MAX_PALETTE_COLORS, MAX_PALETTES } from "../consts/index.ts";
import { EColorField } from "../enums/index.ts";
import { toChannels, withAlpha } from "./color.helper.ts";



/*
 * Colors that follow a color of a palette.
 *
 * A color that follows one is kept as the number it always was, and beside it stands which color of which palette that follows. All that draws, measures
 * and exports reads the number. So whoever changes a color changes the number, as it always did, and has nothing to know of palettes: the document is
 * looked at once it was changed, in settleColors, which brings the numbers and what they follow together again.
 *
 * - A number that was changed by itself follows nothing anymore. One that has the red, green and blue of what it follows goes on, with an alpha of its own.
 * - Where the palette was changed, or what the color follows, the number is what that comes to.
 * - What follows a color that is not there is free, and has the number it had.
 *
 * Whatever in a document has a color that can follow one joins in changeColored, and nowhere else.
 */

/**
 * @description
 * What a color is called that has no name of its own
 */
const NAMELESS = "color";

/**
 * @description
 * The colors of each palette by their ids. A palette is never changed in place.
 */
const colorsOf = new WeakMap<IPalette, ReadonlyMap<string, IPaletteColor>>();

/**
 * @description
 * What had colors that follow one in the document that was changed last, by what tells it from the rest. Every move of a drag asks for it,
 * and each time for the document the drag began at.
 */
let last: TNullable<readonly [document: IDocument, colored: ReadonlyMap<string, IColored>]> = null;

/**
 * @description
 * The fields of a TextDraw that hold a color
 */
const FIELDS: ReadonlyArray<TColorField> = Object.values(EColorField);

/**
 * @description
 * Check if a name is one a color of a palette can have: letters, digits and underscores, a letter or an underscore first, and no longer than
 * the name of a variable. So the text of a document and Pawn code can both use it as it is.
 *
 * @param name - The name
 * @returns True if it is, false otherwise. Whether another color of the palette has it is not known here.
 */
export function isColorName(name: string): boolean {
  return /^[a-z_]\w*$/i.test(name) && name.length <= MAX_NAME_LENGTH;
}

/**
 * @description
 * Take what somebody typed for the name of a color as the name that is meant: accents are dropped, and what stands between two words is an underscore.
 * What is left can still be no name, which isColorName tells.
 *
 * @param text - What was typed
 * @returns The name
 */
export function tidyColorName(text: string): string {
  return text.normalize("NFD").replaceAll(/\p{M}/gu, "").trim().replaceAll(/[\s-]+/g, "_");
}

/**
 * @description
 * Find a name for a color that no other of its palette has, in capitals or not: the name itself, or the name with _2, _3 and so on
 *
 * @param name - The name
 * @param taken - The names of the others
 * @returns The first that is free, which is no longer than a name can be
 */
export function findFreeColorName(name: string, taken: Iterable<string>): string {
  const known = new Set([...taken].map(other => other.toLowerCase()));
  let free = name;

  for (let count = 2; known.has(free.toLowerCase()); count++) {
    const end = `_${count}`;

    free = `${name.slice(0, MAX_NAME_LENGTH - end.length)}${end}`;
  }

  return free;
}

/**
 * @description
 * Make a name for a color of any text: that of the text as far as there is one in it
 *
 * @param text - The text
 * @returns The name
 */
export function toColorName(text: string): string {
  const name = tidyColorName(text).replaceAll(/\W+/g, "_");
  const begun = /^\d/.test(name) ? `_${name}` : name;

  return begun.replaceAll("_", "") === "" ? NAMELESS : begun.slice(0, MAX_NAME_LENGTH);
}

/**
 * @description
 * Check if two palettes are the same: called the same, with the same colors under the same names, in the same order
 *
 * @param first - A palette, or nothing where there is none
 * @param second - Another one
 * @returns True if they are, as two are that are not there, false otherwise
 */
export function isSamePalette(first: TNullable<IPalette> | undefined, second: TNullable<IPalette> | undefined): boolean {
  const [one, other] = [first ?? null, second ?? null];

  if (one === null || other === null) {
    return one === other;
  }

  return one === other || (one.id === other.id && one.name === other.name && one.colors.length === other.colors.length && one.colors.every(({ color, id, name }, index) => {
    const against = other.colors[index];

    return id === against?.id && name === against.name && color === against.color;
  }));
}

/**
 * @description
 * Check if two colors follow the same one, with the same alpha of their own or none
 *
 * @param first - What the one follows, or undefined where it is free
 * @param second - What the other follows
 * @returns True if they do, as two that are free, false otherwise
 */
export function isSameNamed(first: INamedColor | undefined, second: INamedColor | undefined): boolean {
  return first === second || (first !== undefined && first.palette === second?.palette && first.color === second.color && first.alpha === second.alpha);
}

/**
 * @description
 * Find the color of a palette that is followed
 *
 * @param palettes - The palettes there are
 * @param named - What is followed
 * @returns The color, or undefined when there is none
 */
export function findPaletteColor(palettes: ReadonlyArray<IPalette>, named: Pick<INamedColor, "color" | "palette">): IPaletteColor | undefined {
  const palette = palettes.find(({ id }) => id === named.palette);

  if (palette === undefined) {
    return undefined;
  }

  const colors = colorsOf.get(palette) ?? new Map(palette.colors.map(color => [color.id, color]));

  colorsOf.set(palette, colors);

  return colors.get(named.color);
}

/**
 * @description
 * Tell what color something that follows a color of a palette has
 *
 * @param followed - The color of the palette
 * @param alpha - The alpha of its own, or undefined where it has none
 * @returns The number
 */
function toNumber(followed: IPaletteColor, alpha: number | undefined): TColor {
  return alpha === undefined ? followed.color : withAlpha(followed.color, alpha);
}

/**
 * @description
 * Read a color of something
 *
 * @param colored - What has it
 * @param field - What it goes by there
 * @returns The number that is drawn
 */
function getColor(colored: IColored, field: string): TColor {
  return Reflect.get(colored.colors, field) as TColor;
}

/**
 * @description
 * Tell what color something has that follows one of a palette
 *
 * @param palettes - The palettes there are
 * @param named - What it follows
 * @returns The color, or null when what it follows is not there
 */
export function getNamedColor(palettes: ReadonlyArray<IPalette>, named: INamedColor): TNullable<TColor> {
  const found = findPaletteColor(palettes, named);

  return found === undefined ? null : toNumber(found, named.alpha);
}

/**
 * @description
 * Say that something follows a color of a palette
 *
 * @param palette - The palette
 * @param color - The color
 * @param alpha - The alpha it is to have, which is none of its own where it is the one the palette has, or where it is not given
 * @returns What it follows
 */
export function toNamedColor(palette: Pick<IPalette, "id">, color: IPaletteColor, alpha: number = toChannels(color.color).alpha): INamedColor {
  return { palette: palette.id, color: color.id, ...alpha === toChannels(color.color).alpha ? null : { alpha } };
}

/**
 * @description
 * Tell what something follows that followed a color of a palette and was given another color since: it goes on with an alpha of its own where nothing but that is other
 *
 * @param palettes - The palettes there are
 * @param named - What it followed
 * @param color - The color it has now
 * @returns What it follows, or undefined where it is free
 */
export function keepNamedColor(palettes: ReadonlyArray<IPalette>, named: INamedColor, color: TColor): INamedColor | undefined {
  const found = findPaletteColor(palettes, named);

  return found !== undefined && withAlpha(color, 0) === withAlpha(found.color, 0) ? toNamedColor({ id: named.palette }, found, toChannels(color).alpha) : undefined;
}

/**
 * @description
 * Bring the colors of something together with the palettes they follow, once the one or the other was changed
 *
 * @param now - The colors as they are, with what they say they follow
 * @param before - The same thing before the change, or undefined where it was not there, or followed nothing
 * @param palettes - The palettes there are now
 * @returns What is other about it then, or null where nothing is
 */
export function settleNamed(now: IColored, before: IColored | undefined, palettes: ReadonlyArray<IPalette>): TNullable<INamedChange> {
  const { named: links = {} } = now;
  const colors: Record<string, TColor> = {};
  const others = new Map<string, INamedColor | undefined>();
  let isChanged = false;

  for (const field in links) {
    const link = links[field];
    const found = link === undefined ? undefined : findPaletteColor(palettes, link);

    if (link === undefined || found === undefined) {
      others.set(field, undefined);

      continue;
    }

    const color = getColor(now, field);
    const meant = toNumber(found, link.alpha);

    if (color === meant) {
      continue;
    }

    if (before === undefined || getColor(before, field) === color || !isSameNamed(before.named?.[field], link)) {
      isChanged = true;
      colors[field] = meant;
    }
    else {
      others.set(field, keepNamedColor(palettes, link, color));
    }
  }

  if (others.size === 0) {
    return isChanged ? { colors, named: links } : null;
  }

  const named = Object.entries(links).flatMap(([field, link]) => {
    const kept = others.has(field) ? others.get(field) : link;

    return kept === undefined ? [] : [[field, kept] as const];
  });

  return { colors, named: named.length === 0 ? null : Object.fromEntries(named) };
}

/**
 * @description
 * Name something ready-made among what has colors. No TextDraw goes by an id that begins like that.
 *
 * @param id - The id of its group
 * @returns What tells it from everything else in the document that has colors
 */
function toPieceKey(id: string): string {
  return `\0piece ${id}`;
}

/**
 * @description
 * Name a copy of a prefab among what has colors, by what it was given for the settings of that
 *
 * @param id - The id of its group
 * @returns What tells it from everything else in the document that has colors
 */
function toCopyKey(id: string): string {
  return `\0copy ${id}`;
}

/**
 * @description
 * Name a setting of a prefab among what has colors
 *
 * @param id - The id of the setting
 * @returns What tells it from everything else in the document that has colors
 */
function toSettingKey(id: string): string {
  return `\0setting ${id}`;
}

/**
 * @description
 * Take what is other about colors that are kept among values
 *
 * @param holder - What has the values, and says what they follow
 * @param changed - What is other
 * @returns The same with that
 */
function takeColors<T extends Pick<ICopy, "named" | "values"> | Pick<IPiece, "named" | "values">>(holder: T, changed: INamedChange): T {
  const { named: _named, ...free } = holder;

  return { ...free, values: { ...holder.values, ...changed.colors }, ...changed.named === null ? null : { named: changed.named } } as T;
}

/**
 * @description
 * Go through what in a document has colors that follow one of a palette, and change them. This is the one place that says what in a document has such colors:
 * whatever else comes to have some, beside its number and in the same way, is gone through here, and is right everywhere with that.
 * They are the TextDraws, what is set on what is ready-made, the settings of a prefab and what a copy was given for them.
 * What tells a TextDraw from the rest is its id, as it is, since thousands are looked up with every move of a drag.
 *
 * @param document - The document
 * @param change - Tells of something, with what tells it from the rest of the document, what is to be other about its colors, or null for nothing
 * @param isAny - Whether what follows nothing is gone through as well, which it is not unless given
 * @returns The document, which is the very one it was where nothing changes
 */
function changeColored(document: IDocument, change: (colored: IColored, key: string) => TNullable<INamedChange>, isAny: boolean = false): IDocument {
  let [isChanged, isShaped, isSet] = [false, false, false];

  const textdraws = document.textdraws.map((textdraw): ITextDraw => {
    if (textdraw.named === undefined && !isAny) {
      return textdraw;
    }

    const changed = change({ colors: textdraw, named: textdraw.named }, textdraw.id);

    if (changed === null) {
      return textdraw;
    }

    isChanged = true;

    if (changed.named === textdraw.named) {
      return { ...textdraw, ...changed.colors };
    }

    const { named: _named, ...free } = textdraw;

    return { ...free, ...changed.colors, ...changed.named === null ? null : { named: changed.named } };
  });

  const groups = document.groups.map((group): IGroup => {
    const { copy, id, piece } = group;
    const held = piece ?? copy;

    if (held === undefined || (held.named === undefined && !isAny)) {
      return group;
    }

    const changed = change({ colors: held.values ?? {}, named: held.named }, piece === undefined ? toCopyKey(id) : toPieceKey(id));

    if (changed === null) {
      return group;
    }

    isShaped = true;

    return piece === undefined ? { ...group, copy: takeColors(held as ICopy, changed) } : { ...group, piece: takeColors(piece, changed) };
  });

  const settings = document.settings?.map((setting): ISetting => {
    const { named, ...free } = setting;
    const changed = named === undefined && !isAny ? null : change({ colors: setting, named: named === undefined ? undefined : { value: named } }, toSettingKey(setting.id));

    if (changed === null) {
      return setting;
    }

    isSet = true;

    return { ...free, ...changed.colors, ...changed.named?.value === undefined ? null : { named: changed.named.value } };
  });

  return isChanged || isShaped || isSet
    ? { ...document, textdraws: isChanged ? textdraws : document.textdraws, groups: isShaped ? groups : document.groups, ...isSet && settings !== undefined ? { settings } : null }
    : document;
}

/**
 * @description
 * Find what in a document has colors that follow one of a palette
 *
 * @param document - The document
 * @returns Each, by what tells it from the rest
 */
function findColored(document: IDocument): ReadonlyMap<string, IColored> {
  const found = new Map<string, IColored>();

  changeColored(document, (colored, key) => {
    found.set(key, colored);

    return null;
  });

  return found;
}

/**
 * @description
 * Check if something has the numbers it had, and says it follows what it did, as nearly all of what a drag moves does
 *
 * @param now - The colors as they are
 * @param before - The colors as they were
 * @returns True if it does, false otherwise
 */
function isUntouched(now: IColored, before: IColored): boolean {
  // What is ready-made holds its colors apart from what they follow, and can have the very same ones and follow others.
  if (now.named !== before.named) {
    return false;
  }

  if (now.colors === before.colors) {
    return true;
  }

  for (const field in now.named) {
    if (getColor(now, field) !== getColor(before, field)) {
      return false;
    }
  }

  return true;
}

/**
 * @description
 * Bring the colors of a document together with the palettes they follow, once it was changed, whatever changed it
 *
 * @param before - The document before
 * @param after - The document after
 * @returns The document after with that, which is the very one it was where there is nothing to bring together
 */
export function settleColors(before: IDocument, after: IDocument): IDocument {
  if (before === after) {
    return after;
  }

  const isSamePalettes = before.palettes === after.palettes;
  const known = last?.[0] === before ? last[1] : findColored(before);

  last = [before, known];

  return changeColored(after, (colored, key) => {
    const was = known.get(key);

    return isSamePalettes && was !== undefined && isUntouched(colored, was) ? null : settleNamed(colored, was, after.palettes);
  });
}

/**
 * @description
 * Leave out of a document that was read what of its colors is not so: that one follows a color that is not there, or that comes to another number.
 * The number counts, so that nothing ever looks other than it was saved.
 *
 * @param document - The document
 * @returns The document, which is the very one it was where all of it is so
 */
export function dropLooseColors(document: IDocument): IDocument {
  return changeColored(document, (colored) => {
    const { named = {} } = colored;
    const kept = Object.entries(named).filter(([field, link]) => link !== undefined && getNamedColor(document.palettes, link) === getColor(colored, field));

    return kept.length === Object.keys(named).length ? null : { colors: {}, named: kept.length === 0 ? null : Object.fromEntries(kept) };
  });
}

/**
 * @description
 * List every color in a document that follows one of a palette
 *
 * @param document - The document
 * @returns Each, and where it is, in the order of the document
 */
export function listNamed(document: IDocument): Array<INamedPlace> {
  return [...findColored(document)].flatMap(([holder, colored]) => Object.entries(colored.named ?? {}).flatMap(([field, named]) => named === undefined ? [] : [{ holder, field, named, color: getColor(colored, field) }]));
}

/**
 * @description
 * Have colors that followed one of a palette follow it again, as where that was gone for a while. One that is another color by now, or follows
 * something else, stays as it is, and so does one that would be another color then.
 *
 * @param document - The document
 * @param places - What they followed, and the number each had
 * @returns The document, which is the very one it was where none does
 */
export function followAgain(document: IDocument, places: ReadonlyArray<INamedPlace>): IDocument {
  const meant = new Map<string, Array<INamedPlace>>();

  for (const place of places) {
    if (getNamedColor(document.palettes, place.named) === place.color) {
      meant.set(place.holder, [...meant.get(place.holder) ?? [], place]);
    }
  }

  return meant.size === 0
    ? document
    : changeColored(document, (colored, key) => {
        const { named = {} } = colored;
        const again = (meant.get(key) ?? []).filter(({ color, field }) => getColor(colored, field) === color && named[field] === undefined);

        return again.length === 0 ? null : { colors: {}, named: { ...named, ...Object.fromEntries(again.map(place => [place.field, place.named])) } };
      }, true);
}

/**
 * @description
 * Tell which palettes something in a document follows
 *
 * @param document - The document
 * @returns Their ids
 */
export function readUsedPalettes(document: IDocument): ReadonlySet<string> {
  const used = new Set<string>();

  changeColored(document, ({ named }) => {
    for (const field in named) {
      used.add(named[field]?.palette ?? "");
    }

    return null;
  });

  return used;
}

/**
 * @description
 * Leave the palettes out of a document that nothing in it follows, as for a part of a document that is to stand by itself
 *
 * @param document - The document
 * @returns The document, which is the very one it was where all of them are used
 */
export function dropUnusedPalettes(document: IDocument): IDocument {
  const used = readUsedPalettes(document);
  const palettes = document.palettes.filter(({ id }) => used.has(id));

  return palettes.length === document.palettes.length ? document : { ...document, palettes };
}

/**
 * @description
 * Give a document the palettes that something in it follows and that it does not have, as for what comes in from another document.
 * The numbers are as they came, and settleColors brings them to those of the palettes.
 *
 * @param document - The document
 * @param palettes - Where they are taken from. Of two with one id it is the first.
 * @returns The document, which is the very one it was where it has them, or nobody has those it lacks
 */
export function bringPalettes(document: IDocument, palettes: ReadonlyArray<IPalette>): IDocument {
  const lacking = new Set(readUsedPalettes(document));

  document.palettes.forEach(({ id }) => lacking.delete(id));

  const brought = palettes.filter(({ id }) => lacking.delete(id)).slice(0, Math.max(0, MAX_PALETTES - document.palettes.length));

  return brought.length === 0 ? document : { ...document, palettes: [...document.palettes, ...brought] };
}

/**
 * @description
 * Put a palette into a list of them, in the place of the one that has its id, or behind all where none has
 *
 * @param palettes - The list
 * @param palette - The palette
 * @returns The list with it
 */
export function withPalette(palettes: ReadonlyArray<IPalette>, palette: IPalette): ReadonlyArray<IPalette> {
  return palettes.some(({ id }) => id === palette.id) ? palettes.map(other => other.id === palette.id ? palette : other) : [...palettes, palette];
}

/**
 * @description
 * Put a color into a palette, in the place of the one that has its id, or behind all where none has
 *
 * @param palette - The palette
 * @param color - The color
 * @returns The palette with it, which is the very one it was where it is full
 */
export function withPaletteColor(palette: IPalette, color: IPaletteColor): IPalette {
  // Whatever number is given, what is held is one a file can hold.
  const held = { ...color, color: color.color >>> 0 };

  if (palette.colors.some(({ id }) => id === color.id)) {
    return { ...palette, colors: palette.colors.map(other => other.id === color.id ? held : other) };
  }

  return palette.colors.length < MAX_PALETTE_COLORS ? { ...palette, colors: [...palette.colors, held] } : palette;
}

/**
 * @description
 * Have a color of a TextDraw follow one of a palette, or nothing. The number stays as it is until the document it is in is settled, which brings it to that.
 *
 * @param textdraw - The TextDraw
 * @param field - Which of its colors
 * @param named - What it is to follow, or undefined for nothing
 * @returns The TextDraw, which is the very one it was where it follows that already
 */
export function withNamedColor(textdraw: ITextDraw, field: TColorField, named: INamedColor | undefined): ITextDraw {
  if (isSameNamed(textdraw.named?.[field], named)) {
    return textdraw;
  }

  const { named: known = {}, ...free } = textdraw;
  const links = FIELDS.flatMap((other) => {
    const link = other === field ? named : known[other];

    return link === undefined ? [] : [[other, link] as const];
  });

  return links.length === 0 ? free : { ...free, named: Object.fromEntries(links) as TNamedColors };
}
