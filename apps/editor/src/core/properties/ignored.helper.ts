import type { TNullable } from "@eoussama/core";
import type { ITextDraw } from "@satd/model";

import type { TProperty } from "../enums/property.enum.ts";

import { isPreviewFont, isSpriteFont, isTextFont } from "@satd/model";
import { EProperty } from "../enums/property.enum.ts";
import { isVehicleNumber } from "../model/number.helper.ts";
import { toModelNumber } from "../preview/command.helper.ts";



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
  [EProperty.PROPORTIONAL]: "letter widths",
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
 * Tell why the game ignores the vehicle colors of a model preview, if it does. A vehicle reads them, though it is only painted
 * when both are set: one that is not is a choice to be made, and its field says so.
 *
 * @param textdraw - The TextDraw, in the font of a model preview
 * @returns Why they are ignored, or null when the model is a vehicle
 */
function getVehicleColorsReason(textdraw: ITextDraw): TNullable<string> {
  return isVehicleNumber(toModelNumber(textdraw.preview.model)) ? null : "The model is not a vehicle.";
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

  return property === EProperty.VEHICLE_COLORS ? getVehicleColorsReason(textdraw) : null;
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

/**
 * @description
 * Tell why the game ignores a whole section of properties for every one of several TextDraws, if it does.
 * A section one of whose properties is read is not ignored: the others are marked by themselves.
 *
 * @param properties - The properties of the section
 * @param textdraws - The TextDraws, at least one
 * @returns Why the game ignores the section, or null when it reads some of it
 */
export function getSectionReason(properties: ReadonlyArray<TProperty>, textdraws: ReadonlyArray<ITextDraw>): TNullable<string> {
  const reasons = properties.map(property => getSharedIgnoredReason(property, textdraws));
  const [first = null] = reasons;

  if (reasons.includes(null)) {
    return null;
  }

  if (reasons.every(reason => reason === first)) {
    return first;
  }

  if (textdraws.every(textdraw => isSpriteFont(textdraw.font))) {
    return "A sprite reads none of it.";
  }

  return textdraws.every(textdraw => isPreviewFont(textdraw.font)) ? "A model preview reads none of it." : "None of the selected TextDraws reads it.";
}
