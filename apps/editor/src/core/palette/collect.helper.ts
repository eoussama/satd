import type { IDocument, INamedColor, IPalette, IPaletteColor, ITextDraw, TColor } from "@satd/model";

import type { IColorField } from "../types/property.type.ts";

import { toDerivedId } from "@satd/dsl";
import { DEFAULT_TEXTDRAW, findFreeColorName, toChannels, toNamedColor, withAlpha, withNamedColor, withNamedSetting } from "@satd/model";
import { isPiece } from "@satd/prefab";
import { COLOR_FIELDS } from "../consts/fields.const.ts";
import { KINDS } from "../consts/kind.const.ts";
import { createLaid, listColorSettings, listSetColors } from "../piece/laid.helper.ts";
import { getIgnoredReason } from "../properties/ignored.helper.ts";
import { getTextDrawKind } from "../textdraw/kind.helper.ts";
import { createPaletteId } from "../utils/id.ts";
import { nameColor, readTextNames } from "./look.helper.ts";



/*
 * A palette made of the colors a project has already. The picture does not change with it: whatever has one of them follows it from then on,
 * with an alpha of its own where that is another. What is ready-made has the colors it is set to, and its parts have none of their own,
 * and a setting of a prefab is one color, whatever takes it.
 */

/**
 * @description
 * The most colors a palette is made of. What is used less than so many others is no color anybody would look for by its name.
 */
const COLORS_TAKEN = 24;

/**
 * @description
 * The colors of a TextDraw
 */
const FIELDS: ReadonlyArray<IColorField> = Object.values(COLOR_FIELDS);

/**
 * @description
 * A color that is used, with any alpha
 */
interface IUsedColor {

  /**
   * @description
   * How often it is used
   */
  count: number;

  /**
   * @description
   * How often it is used with each alpha
   */
  readonly alphas: Map<number, number>;
}

/**
 * @description
 * Check if somebody gave a TextDraw a color: it follows no palette yet, and is not what a new TextDraw of the kind has
 *
 * @param textdraw - The TextDraw
 * @param field - Which of its colors
 * @returns True if somebody did, false otherwise
 */
function isGiven(textdraw: ITextDraw, field: IColorField): boolean {
  const color = field.read(textdraw);

  return textdraw.named?.[field.key] === undefined && color !== DEFAULT_TEXTDRAW[field.key] && color !== KINDS[getTextDrawKind(textdraw)].init[field.key];
}

/**
 * @description
 * Tell a color from the others whatever its alpha is
 *
 * @param color - The color
 * @returns Its red, green and blue
 */
function toSolid(color: TColor): TColor {
  return withAlpha(color, 255);
}

/**
 * @description
 * List the colors somebody gave to something in a document that show: those of its TextDraws that the game reads, and what is ready-made is set to,
 * where that is not what it starts as, and the settings of a prefab
 *
 * @param document - The document
 * @returns The colors, each as often as it was given
 */
function listGiven(document: IDocument): ReadonlyArray<TColor> {
  const isLaid = createLaid(document);

  return [
    ...listColorSettings(document).filter(({ named }) => named === undefined).map(({ value }) => value),
    ...document.textdraws.flatMap(textdraw => FIELDS.filter(field => isGiven(textdraw, field) && !isLaid(textdraw, field.key) && getIgnoredReason(field.property, textdraw) === null).map(field => field.read(textdraw))),
    ...document.groups.filter(isPiece).flatMap(group => listSetColors(group).filter(([{ initial, key }, color]) => color !== initial && group.piece.named?.[key] === undefined).map(([, color]) => color)),
  ];
}

/**
 * @description
 * Collect the colors somebody gave to the TextDraws of a document that the game reads: the one that is used most first, each with the alpha it is used with most,
 * or the more solid one of two. Colors that differ by their alpha alone are one.
 *
 * @param document - The document
 * @returns The colors, each once
 */
export function collectColors(document: IDocument): ReadonlyArray<TColor> {
  const used = new Map<TColor, IUsedColor>();

  for (const color of listGiven(document)) {
    const { alpha } = toChannels(color);
    const known = used.get(toSolid(color)) ?? { count: 0, alphas: new Map<number, number>() };

    known.count++;
    known.alphas.set(alpha, (known.alphas.get(alpha) ?? 0) + 1);
    used.set(toSolid(color), known);
  }

  return [...used].sort(([, first], [, second]) => second.count - first.count).slice(0, COLORS_TAKEN).map(([color, { alphas }]) => {
    const [[alpha = 255] = []] = [...alphas].sort(([one, count], [other, against]) => against - count || other - one);

    return withAlpha(color, alpha);
  });
}

/**
 * @description
 * Check if a document has any color a palette could be made of
 *
 * @param document - The document
 * @returns True if it has, false otherwise
 */
export function hasColors(document: IDocument): boolean {
  return listGiven(document).length > 0;
}

/**
 * @description
 * Make a palette of the colors of a document, under the names its text has for them, or by how they look
 *
 * @param document - The document
 * @param name - What the palette is called
 * @returns The palette, which has no color where the document has none of its own
 */
export function collectPalette(document: IDocument, name: string): IPalette {
  const colors: Array<IPaletteColor> = [];
  const names = readTextNames();

  for (const color of collectColors(document)) {
    const free = findFreeColorName(nameColor(color, names), colors.map(other => other.name));

    colors.push({ id: toDerivedId(free, new Set(colors.map(({ id }) => id))), name: free, color });
  }

  return { id: createPaletteId(), name, colors };
}

/**
 * @description
 * Have whatever has one of the colors of a palette follow it, with an alpha of its own where that is another. A color the game does not read does as well,
 * and one that is still what a new TextDraw has does not. What is ready-made is set to follow it, and has its parts do so, and so has a setting what takes it.
 *
 * @param document - The document
 * @param palette - The palette
 * @returns The document, which has the palette to be put in, and is the very one it was where nothing has any
 */
export function followColors(document: IDocument, palette: IPalette): IDocument {
  const colors = new Map(palette.colors.map(color => [toSolid(color.color), color]));
  const isLaid = createLaid(document);

  /**
   * @description
   * Tell what a color is to follow
   *
   * @param color - The color
   * @returns What it is to follow, or undefined where the palette has no such color
   */
  const find = (color: TColor): INamedColor | undefined => {
    const followed = colors.get(toSolid(color));

    return followed === undefined ? undefined : toNamedColor(palette, followed, toChannels(color).alpha);
  };

  const textdraws = document.textdraws.map(textdraw => FIELDS.reduce((next, field) => {
    const named = isGiven(textdraw, field) && !isLaid(textdraw, field.key) ? find(field.read(textdraw)) : undefined;

    return named === undefined ? next : withNamedColor(next, field.key, named);
  }, textdraw));
  const groups = document.groups.map((group) => {
    const piece = isPiece(group)
      ? listSetColors(group).reduce((next, [{ initial, key }, color]) => {
          const named = color === initial || next.named?.[key] !== undefined ? undefined : find(color);

          return named === undefined ? next : withNamedSetting(next, key, named);
        }, group.piece)
      : group.piece;

    return piece === group.piece ? group : { ...group, ...piece === undefined ? null : { piece } };
  });

  const named = new Map(listColorSettings(document).flatMap(({ id, named, value }) => {
    const found = named === undefined ? find(value) : undefined;

    return found === undefined ? [] : [[id, found] as const];
  }));

  return named.size === 0 && [...textdraws.map((textdraw, index) => textdraw === document.textdraws[index]), ...groups.map((group, index) => group === document.groups[index])].every(Boolean)
    ? document
    : { ...document, textdraws, groups, ...named.size === 0 ? null : { settings: document.settings?.map(setting => named.has(setting.id) ? { ...setting, named: named.get(setting.id) } : setting) } };
}
