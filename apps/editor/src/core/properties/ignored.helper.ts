import type { TNullable } from "@eoussama/core";
import type { ITextDraw } from "@satd/model";

import type { TProperty } from "../enums/property.enum.ts";

import { isPreviewFont, isSpriteFont, isTextFont } from "@satd/model";
import { EProperty } from "../enums/property.enum.ts";



/**
 * @description
 * The first and the last model number the game renders as a vehicle (docs/rendering/previews.md)
 */
const VEHICLE_MODELS = [400, 611] as const;

/**
 * @description
 * What each property is called in the middle of a sentence
 */
const NAMES: Partial<Record<TProperty, string>> = {
  [EProperty.TEXT]: "text",
  [EProperty.LETTER_SIZE]: "letter size",
  [EProperty.ALIGNMENT]: "alignment",
  [EProperty.USE_BOX]: "box",
  [EProperty.BOX_COLOR]: "box color",
  [EProperty.OUTLINE]: "outline",
  [EProperty.SHADOW]: "shadow",
  [EProperty.BACKGROUND_COLOR]: "background color",
  [EProperty.PROPORTIONAL]: "proportional setting",
};

/**
 * @description
 * The properties only text reads: a sprite and a model preview are one textured rectangle, with no letters to scale,
 * to align, to box or to shadow
 */
const TEXT_ONLY: ReadonlyArray<TProperty> = [
  EProperty.LETTER_SIZE,
  EProperty.ALIGNMENT,
  EProperty.USE_BOX,
  EProperty.BOX_COLOR,
  EProperty.OUTLINE,
  EProperty.SHADOW,
  EProperty.PROPORTIONAL,
];

/**
 * @description
 * Tell why the game ignores a property of text, if it does: a value that is there and has nothing to act on
 *
 * @param property - The property
 * @param textdraw - The TextDraw, in a font that draws text
 * @returns Why the property is ignored, or null when the game reads it
 */
function getTextReason(property: TProperty, textdraw: ITextDraw): TNullable<string> {
  if (property === EProperty.PREVIEW || property === EProperty.VEHICLE_COLORS) {
    return "Only a model preview reads it.";
  }

  if (property === EProperty.BOX_COLOR && !textdraw.useBox) {
    return "The box is off.";
  }

  if (property === EProperty.SHADOW && textdraw.outline !== 0) {
    return "The outline replaces the shadow.";
  }

  if (property === EProperty.BACKGROUND_COLOR && textdraw.outline === 0 && textdraw.shadow === 0) {
    return "It colors the outline or the shadow, and there is neither.";
  }

  return null;
}

/**
 * @description
 * Check if a TextDraw is the preview of a vehicle
 *
 * @param textdraw - The TextDraw
 * @returns True if the game shows a vehicle for it, false otherwise
 */
function isVehiclePreview(textdraw: ITextDraw): boolean {
  const { model } = textdraw.preview;
  const [first, last] = VEHICLE_MODELS;

  return isPreviewFont(textdraw.font) && model >= first && model <= last;
}

/**
 * @description
 * Tell what the vehicle colors of the selected TextDraws are waiting for, if one of them is not set.
 * The game reads the two of a vehicle and paints it with neither until both are set. That is no property it ignores:
 * it is one that has yet to be given, so it is not marked as ignored and never hidden.
 *
 * @param textdraws - The TextDraws
 * @returns What to know of the colors, in a sentence, or undefined when every vehicle among the TextDraws has both
 */
export function getVehicleColorsHint(textdraws: ReadonlyArray<ITextDraw>): string | undefined {
  return textdraws.some(textdraw => isVehiclePreview(textdraw) && textdraw.preview.vehicleColors.includes(-1))
    ? "The game paints a vehicle only when both colors are set, and -1 is not set."
    : undefined;
}

/**
 * @description
 * Tell why the game ignores a property of a TextDraw, if it does (docs/rendering/properties.md, "What each kind reads").
 * The font decides most of it: a sprite reads no property of letters, and a model preview no text either,
 * while only a model preview reads a model. The rest is a value with nothing to act on: the color of a box that is off,
 * a shadow an outline replaces, vehicle colors for a model that is no vehicle.
 * A property that is ignored is still kept, and still exported.
 *
 * @param property - The property
 * @param textdraw - The TextDraw
 * @returns Why the game ignores the property, in a sentence, or null when it reads it
 */
export function getIgnoredReason(property: TProperty, textdraw: ITextDraw): TNullable<string> {
  if (isTextFont(textdraw.font)) {
    return getTextReason(property, textdraw);
  }

  const kind = isSpriteFont(textdraw.font) ? "A sprite" : "A model preview";

  if (TEXT_ONLY.includes(property) || (property === EProperty.TEXT && isPreviewFont(textdraw.font))) {
    return `${kind} does not read the ${NAMES[property]}.`;
  }

  if (isSpriteFont(textdraw.font)) {
    const unread: ReadonlyArray<TProperty> = [EProperty.BACKGROUND_COLOR, EProperty.PREVIEW, EProperty.VEHICLE_COLORS];

    return unread.includes(property) ? (property === EProperty.BACKGROUND_COLOR ? "A sprite does not read the background color." : "Only a model preview reads it.") : null;
  }

  return property === EProperty.VEHICLE_COLORS && !isVehiclePreview(textdraw) ? "The model is not a vehicle." : null;
}

/**
 * @description
 * Tell why the game ignores a property of every one of several TextDraws, if it does.
 * A property one of them reads is not ignored: a change of it shows somewhere.
 *
 * @param property - The property
 * @param textdraws - The TextDraws, at least one
 * @returns Why the game ignores the property for all of them, or null when one of them reads it
 */
export function getSharedIgnoredReason(property: TProperty, textdraws: ReadonlyArray<ITextDraw>): TNullable<string> {
  const reasons = textdraws.map(textdraw => getIgnoredReason(property, textdraw));
  const [first = null] = reasons;

  if (reasons.includes(null)) {
    return null;
  }

  return reasons.every(reason => reason === first) ? first : "None of the selected TextDraws reads it.";
}
