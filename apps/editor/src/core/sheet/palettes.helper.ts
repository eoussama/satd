import type { TNullable } from "@eoussama/core";
import type { ISheetPalette } from "@satd/dsl";
import type { ICopy, INamedColor, IPalette, IPaletteColor, IPiece, ISetting, ITextDraw } from "@satd/model";

import { isDefined, isNil } from "@eoussama/core";
import { listSheetColors, toDerivedId } from "@satd/dsl";
import { isSamePalette } from "@satd/model";
import { usePaletteStore } from "../../state/palette.state.ts";
import { createPaletteId } from "../utils/id.ts";



/*
 * The palettes of the text and the palettes of the document, which are the same ones.
 *
 * No id is in a text (docs/dsl.md, "Palettes"): what is read of one says a palette and a color by the ids their names give. The document knows others,
 * which every tab, every copy of a prefab and the browser go by, and which stay as something is called otherwise. So what a text says of palettes
 * is brought to the ids of the document as it becomes the document (`pairPalettes`), and what the document says to those of the text
 * before it is written into that (`createLink` both ways).
 */

/**
 * @description
 * What tells the palettes of a text apart from those of another one
 */
type TWrittenPalettes = ReadonlyArray<ISheetPalette>;

/**
 * @description
 * For each palette of a text the one of a document it is, or null for one the document has no room for
 */
export type TPairedPalettes = ReadonlyArray<TNullable<IPalette>>;

/**
 * @description
 * What is known of how the palettes of a text, and the settings of a prefab, came to be what they are
 */
export interface IPairing {

  /**
   * @description
   * The palettes and colors the typing took off the document, each palette with all it had. None unless given.
   */
  readonly lost?: ReadonlyArray<IPalette>;

  /**
   * @description
   * Whether the document is a prefab, which has the settings of the text. It is none unless it is said.
   */
  readonly isPrefab?: boolean;

  /**
   * @description
   * Whether a name that stands where another one stood was typed over that, which it was unless given. In a text that was pasted over another it is
   * the name of something else, and what had the other name is gone.
   */
  readonly isTypedOver?: boolean;
}

/**
 * @description
 * Find what each of some things was before they changed: the one that is called the same, and where one is left over on each side at the same place,
 * right behind the same one, that one under another name
 *
 * @param before - What each was called, in their order
 * @param after - What each is called now
 * @param isRenamed - Tells whether one that is left over can be the one at its place under another name, which it can unless given
 * @returns For each its place before, or -1 for one that is new
 */
export function pairNames(before: ReadonlyArray<string>, after: ReadonlyArray<string>, isRenamed: (place: number, index: number) => boolean = () => true): Array<number> {
  const taken = new Set<number>();

  const pairs = after.map((name) => {
    const place = before.findIndex((other, index) => other === name && !taken.has(index));

    if (place !== -1) {
      taken.add(place);
    }

    return place;
  });

  for (const [index, pair] of pairs.entries()) {
    const place = index === 0 ? 0 : (pairs[index - 1] ?? -1) + 1;

    // Behind one that is new itself stands nothing that was there.
    if (pair === -1 && (index === 0 || place > 0) && place < before.length && !taken.has(place) && isRenamed(place, index)) {
      pairs[index] = place;
      taken.add(place);
    }
  }

  return pairs;
}

/**
 * @description
 * Give the colors of a palette of a text the ids they had, and new ones to those that are new
 *
 * @param block - The palette as it stands in the text
 * @param known - The palette it was, or undefined for one that is new
 * @param lost - The palette with the colors the typing took off it, or undefined where it took none
 * @param isTypedOver - Whether a name where another one stood was typed over that. Otherwise it is only another name where the color is the very same.
 * @returns The colors, without one that cannot be read and was not there
 */
function toColors(block: ISheetPalette, known: IPalette | undefined, lost: IPalette | undefined, isTypedOver: boolean): Array<IPaletteColor> {
  const said = listSheetColors(block);
  const isRenamed = (place: number, index: number): boolean => isTypedOver || known?.colors[place]?.color === said[index]?.color;
  const pairs = pairNames(known?.colors.map(({ name }) => name.toLowerCase()) ?? [], said.map(({ name }) => name.toLowerCase()), isRenamed);
  // The id of a color that is gone with this very change is none for another one either.
  const taken = new Set(known?.colors.map(({ id }) => id));

  return said.flatMap(({ color, name }, index) => {
    const old = known?.colors[pairs[index] ?? -1] ?? lost?.colors.find(other => other.name.toLowerCase() === name.toLowerCase() && !taken.has(other.id));
    const id = old?.id ?? toDerivedId(name, taken);
    const value = color ?? old?.color;

    if (value === undefined) {
      return [];
    }

    taken.add(id);

    return [old?.name === name && old.color === value ? old : { id, name, color: value }];
  });
}

/**
 * @description
 * Make the palettes a text says: each is the one of the document that is called so, or the one that stood there under another name,
 * or one the typing took off the document a moment ago, or the one of the browser that is the very same, or else a new one.
 * A color whose line cannot be read is what it was.
 *
 * @param written - The palettes of the text
 * @param known - The palettes the document has so far
 * @param pairing - What is known of how the text came to say them
 * @returns For each palette of the text the one it is, which is the very one it was where nothing of it is another
 */
export function pairPalettes(written: TWrittenPalettes, known: ReadonlyArray<IPalette>, pairing: IPairing = {}): TPairedPalettes {
  const { isTypedOver = true, lost = [] } = pairing;
  const pairs = pairNames(known.map(({ name }) => name), written.map(({ name }) => name ?? ""), () => isTypedOver);
  const taken = new Set(pairs.flatMap(place => known[place]?.id ?? []));
  const { palettes: shared } = usePaletteStore.getState();

  return written.map((block, index) => {
    const name = block.name ?? "";
    const own = known[pairs[index] ?? -1];
    const old = own ?? lost.find(palette => palette.name === name && !taken.has(palette.id));

    if (block.id === null) {
      return null;
    }

    if (old !== undefined) {
      const palette: IPalette = { id: old.id, name, colors: toColors(block, old, lost.find(({ id }) => id === old.id), isTypedOver) };

      taken.add(old.id);

      return isSamePalette(palette, old) ? old : palette;
    }

    const palette: IPalette = { id: createPaletteId(), name, colors: toColors(block, undefined, undefined, isTypedOver) };
    const same = shared.find(other => !taken.has(other.id) && known.every(({ id }) => id !== other.id)
      && other.name === name
      && other.colors.length === palette.colors.length
      && other.colors.every((color, place) => palette.colors[place]?.name === color.name && palette.colors[place].color === color.color));

    taken.add(same?.id ?? palette.id);

    return same ?? palette;
  });
}

/**
 * @description
 * Tell which palette of a document each of a text is that says it, by their names alone
 *
 * @param written - The palettes of the text
 * @param palettes - The palettes of the document
 * @returns For each palette of the text the one it is, or null for one the document does not have
 */
export function matchPalettes(written: TWrittenPalettes, palettes: ReadonlyArray<IPalette>): TPairedPalettes {
  const taken = new Set<IPalette>();

  return written.map(({ id, name }) => {
    const found = id === null ? undefined : palettes.find(palette => palette.name === (name ?? "") && !taken.has(palette));

    if (found !== undefined) {
      taken.add(found);
    }

    return found ?? null;
  });
}

/**
 * @description
 * Check if a text has the palettes of a document: the same names with the same colors under them, in the same order in each. Which stands before which
 * is for the text alone, and a color whose line cannot be read is not held against it.
 *
 * @param written - The palettes of the text
 * @param palettes - The palettes of the document
 * @returns True if it does, false otherwise
 */
export function isSaidPalettes(written: TWrittenPalettes, palettes: ReadonlyArray<IPalette>): boolean {
  const matched = matchPalettes(written, palettes);

  return matched.filter(isDefined).length === palettes.length && written.every((block, index) => {
    const palette = matched[index] ?? null;

    if (palette === null) {
      return block.id === null;
    }

    // One that cannot be read and that the document does not know of is a line that is wrong, and no color.
    const said = listSheetColors(block).filter(({ color, name }) => color !== null || palette.colors.some(other => other.name === name));

    return said.length === palette.colors.length && said.every(({ color, name }, place) => palette.colors[place]?.name === name && (color === null || palette.colors[place].color === color));
  });
}

/**
 * @description
 * Something whose colors can follow one of a palette, as a TextDraw does, what is ready-made with the colors it is set to, and a copy of a prefab with those it was given
 */
type TFollowing = Pick<ICopy, "named"> | Pick<IPiece, "named"> | Pick<ITextDraw, "named">;

/**
 * @description
 * Bring what the colors of something follow to other ids
 *
 * @param thing - The thing
 * @param link - Tells what each goes by there, or gives null for one that is not there
 * @returns The thing, which is the very one it was where it follows nothing
 */
function relink<T extends TFollowing>(thing: T, link: (named: INamedColor) => TNullable<INamedColor>): T {
  if (thing.named === undefined) {
    return thing;
  }

  const { named, ...free } = thing;
  const links: Record<string, INamedColor> = {};
  let isFree = true;

  for (const [field, followed] of Object.entries(named)) {
    const other = followed === undefined ? null : link(followed);

    if (other !== null) {
      links[field] = other;
      isFree = false;
    }
  }

  return (isFree ? free : { ...free, named: links }) as T;
}

/**
 * @description
 * Two ways between a text and its document, for what has colors that follow one of a palette
 */
export interface ISheetLink {

  /**
   * @description
   * Take a TextDraw, or what is ready-made, as the text says it for the one of the document
   */
  readonly toDocument: <T extends TFollowing>(thing: T) => T;

  /**
   * @description
   * Take a TextDraw of the document, or what is ready-made there, for what the text is to say
   */
  readonly toText: <T extends TFollowing>(thing: T) => T;
}

/**
 * @description
 * Make what brings what has colors from a text to its document and back. One whose colors are all free is the same on both sides.
 *
 * @param written - The palettes of the text
 * @param paired - The one of the document each is
 * @returns The two ways
 */
export function createLink(written: TWrittenPalettes, paired: TPairedPalettes): ISheetLink {
  const own = new Map(written.map(({ id }, index) => [id, paired[index] ?? null]));
  const said = new Map(paired.flatMap((palette, index) => isNil(palette) ? [] : [[palette.id, [written[index]?.id ?? null, new Map(palette.colors.map(({ id, name }) => [id, name]))]] as const]));

  return {
    toDocument: thing => relink(thing, (named) => {
      const palette = own.get(named.palette) ?? null;
      const color = palette?.colors.find(({ name }) => name === named.color);

      return palette === null || color === undefined ? null : { ...named, palette: palette.id, color: color.id };
    }),
    toText: thing => relink(thing, (named) => {
      const [palette = null, names] = said.get(named.palette) ?? [];
      const color = names?.get(named.color);

      return palette === null || color === undefined ? null : { ...named, palette, color };
    }),
  };
}

/**
 * @description
 * Remember what a step of the typing took off the palettes of the document, for when it is typed or pasted again: whatever follows it anywhere knows it by its id
 *
 * @param lost - What was taken off before
 * @param before - The palettes before the step
 * @param after - The palettes after it
 * @returns What was taken off by now, each palette with all it had
 */
export function loseColors(lost: ReadonlyArray<IPalette>, before: ReadonlyArray<IPalette>, after: ReadonlyArray<IPalette>): ReadonlyArray<IPalette> {
  return before.reduce((all, palette) => {
    const now = after.find(({ id }) => id === palette.id);
    const gone = palette.colors.filter(({ id }) => now?.colors.every(color => color.id !== id) !== false);
    const known = all.find(({ id }) => id === palette.id);

    if (now !== undefined && gone.length === 0) {
      return all;
    }

    const others = known?.colors.filter(({ id }) => gone.every(color => color.id !== id)) ?? [];

    return [...all.filter(other => other !== known), { ...palette, colors: [...gone, ...others] }];
  }, lost);
}

/**
 * @description
 * Bring a setting of a prefab from a text to its document, or back
 *
 * @param setting - The setting
 * @param bring - The way to go, as what brings a TextDraw there
 * @returns The setting, which is the very one it was where it follows nothing
 */
export function linkSetting(setting: ISetting, bring: ISheetLink["toDocument"]): ISetting {
  const { named, ...free } = setting;

  if (named === undefined) {
    return setting;
  }

  const link = bring<Pick<ICopy, "named">>({ named: { value: named } }).named?.value;

  return { ...free, ...link === undefined ? null : { named: link } };
}
