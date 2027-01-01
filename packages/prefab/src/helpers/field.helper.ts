import type { IPalette, IPreview, ITextDraw, TColorField, TOwnField } from "@satd/model";

import { isObject } from "@eoussama/core";
import { EColorField, EOwnField, findPaletteColor, isSameNamed, withNamedColor } from "@satd/model";

import { PLACE_NOISE } from "../consts/index.ts";



/**
 * @description
 * The fields that are of the model preview of a TextDraw
 */
type TPreviewField = keyof IPreview;

/**
 * @description
 * Check if a field is one of the model preview of a TextDraw
 *
 * @param field - The field
 * @returns True if it is, false otherwise
 */
function isPreviewField(field: TOwnField): field is TPreviewField {
  return field === EOwnField.MODEL || field === EOwnField.ROTATION || field === EOwnField.ZOOM || field === EOwnField.VEHICLE_COLORS;
}

/**
 * @description
 * Check if a field is a color, which can follow one of a palette
 *
 * @param field - The field
 * @returns True if it is, false otherwise
 */
function isColorField(field: TOwnField): field is TColorField {
  return field === EColorField.COLOR || field === EColorField.BOX_COLOR || field === EColorField.BACKGROUND_COLOR;
}

/**
 * @description
 * Check if two values of a field are the same. Numbers that differ by the noise of floats alone are.
 *
 * @param first - A value
 * @param second - Another one
 * @returns True if they are, false otherwise
 */
export function isSameValue(first: unknown, second: unknown): boolean {
  if (first === second) {
    return true;
  }

  if (typeof first === "number" && typeof second === "number") {
    return Math.abs(first - second) < PLACE_NOISE;
  }

  if ((isObject(first) && isObject(second)) || (Array.isArray(first) && Array.isArray(second))) {
    const [values, others] = [Object.values(first), Object.values(second)];

    return values.length === others.length && values.every((value, index) => isSameValue(value, others[index]));
  }

  return false;
}

/**
 * @description
 * Read a field of a TextDraw
 *
 * @param textdraw - The TextDraw
 * @param field - The field
 * @returns What it has there
 */
export function readField(textdraw: ITextDraw, field: TOwnField): unknown {
  return isPreviewField(field) ? textdraw.preview[field] : textdraw[field];
}

/**
 * @description
 * List what a field of a TextDraw goes by: itself, and for how large it is what tells what that number means as well. It is the place its lines end at for some texts,
 * and a width for all else, so it is another number once the font or the alignment is another.
 *
 * @param field - The field
 * @returns The fields
 */
export function listGrounds(field: TOwnField): ReadonlyArray<TOwnField> {
  return field === EOwnField.TEXT_SIZE ? [field, EOwnField.FONT, EOwnField.ALIGNMENT] : [field];
}

/**
 * @description
 * Check if two TextDraws have the same in a field. A color that follows one of a palette is told by that and not by its number,
 * since the same palette can have other colors in another project. One that follows one and one that does not are not the same.
 *
 * @param first - A TextDraw
 * @param second - Another one
 * @param field - The field
 * @returns True if they have, false otherwise
 */
export function isSameField(first: ITextDraw, second: ITextDraw, field: TOwnField): boolean {
  const [named, other] = isColorField(field) ? [first.named?.[field], second.named?.[field]] : [];

  return named !== undefined || other !== undefined ? isSameNamed(named, other) : isSameValue(readField(first, field), readField(second, field));
}

/**
 * @description
 * Check if a color of a TextDraw is only free since the color of the palette it followed is gone. It has the number it had, and nobody gave it one.
 *
 * @param before - The TextDraw before
 * @param after - The TextDraw after
 * @param field - The field
 * @param palettes - The palettes there are after
 * @returns True if it is, false otherwise
 */
export function isReleased(before: ITextDraw, after: ITextDraw, field: TOwnField, palettes: ReadonlyArray<IPalette>): boolean {
  const named = isColorField(field) ? before.named?.[field] : undefined;

  return named !== undefined && isColorField(field) && after.named?.[field] === undefined && before[field] === after[field] && findPaletteColor(palettes, named) === undefined;
}

/**
 * @description
 * Give a TextDraw what another one has in a field, and of a color what it follows as well
 *
 * @param textdraw - The TextDraw
 * @param from - The other one
 * @param field - The field
 * @returns The TextDraw, which is the very one it was when it has the same there
 */
export function takeField(textdraw: ITextDraw, from: ITextDraw, field: TOwnField): ITextDraw {
  const isSame = readField(textdraw, field) === readField(from, field);

  if (isColorField(field)) {
    return withNamedColor(isSame ? textdraw : { ...textdraw, [field]: from[field] }, field, from.named?.[field]);
  }

  if (isSame) {
    return textdraw;
  }

  return isPreviewField(field) ? { ...textdraw, preview: { ...textdraw.preview, [field]: from.preview[field] } } : { ...textdraw, [field]: from[field] };
}

/**
 * @description
 * Have the colors of a TextDraw that follow what those of another one follow have the numbers of that one. So a part of a prefab that comes into a document
 * whose palettes have other colors than the prefab was kept with is as that document has it.
 *
 * @param textdraw - The TextDraw
 * @param from - The other one
 * @returns The TextDraw, which is the very one it was where it has them already
 */
export function takeNumbers(textdraw: ITextDraw, from: ITextDraw): ITextDraw {
  return Object.values(EColorField).reduce((next, field) => next.named?.[field] !== undefined && next[field] !== from[field] && isSameNamed(next.named[field], from.named?.[field]) ? { ...next, [field]: from[field] } : next, textdraw);
}

/**
 * @description
 * Have fields of a TextDraw be its own no longer, so that they go by what it is a part of again. One that took a setting of the prefab it stands in takes none then.
 *
 * @param textdraw - The TextDraw
 * @param isMeant - Tells which fields
 * @returns The TextDraw, which is the very one it was where none of them was its own
 */
export function withoutOwn(textdraw: ITextDraw, isMeant: (field: TOwnField) => boolean): ITextDraw {
  const { own = [], settings = {}, ...rest } = textdraw;
  const kept = own.filter(field => !isMeant(field));
  const links = Object.entries(settings).filter(([field]) => !isMeant(field as TOwnField));

  return kept.length === own.length ? textdraw : { ...rest, ...kept.length === 0 ? null : { own: kept }, ...links.length === 0 ? null : { settings: Object.fromEntries(links) } };
}
