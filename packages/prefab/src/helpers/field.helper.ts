import type { IPreview, ITextDraw, TOwnField } from "@satd/model";

import { isObject } from "@eoussama/core";
import { EOwnField } from "@satd/model";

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
 * Check if two TextDraws have the same in a field
 *
 * @param first - A TextDraw
 * @param second - Another one
 * @param field - The field
 * @returns True if they have, false otherwise
 */
export function isSameField(first: ITextDraw, second: ITextDraw, field: TOwnField): boolean {
  return isSameValue(readField(first, field), readField(second, field));
}

/**
 * @description
 * Give a TextDraw what another one has in a field
 *
 * @param textdraw - The TextDraw
 * @param from - The other one
 * @param field - The field
 * @returns The TextDraw, which is the very one it was when it has the same there
 */
export function takeField(textdraw: ITextDraw, from: ITextDraw, field: TOwnField): ITextDraw {
  if (readField(textdraw, field) === readField(from, field)) {
    return textdraw;
  }

  return isPreviewField(field) ? { ...textdraw, preview: { ...textdraw.preview, [field]: from.preview[field] } } : { ...textdraw, [field]: from[field] };
}
