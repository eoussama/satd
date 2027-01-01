import type { TNullable } from "@eoussama/core";
import type { ITextDraw } from "@satd/model";

import type { TProperty } from "../enums/property.enum.ts";

import { t } from "@satd/language";
import { isPreviewFont, isSpriteFont, isTextFont } from "@satd/model";
import { EProperty } from "../enums/property.enum.ts";
import { isVehicleNumber } from "../model/number.helper.ts";
import { toModelNumber } from "../preview/command.helper.ts";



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
    return t("properties.onlyAModelPreviewReadsIt");
  }

  if (property === EProperty.BOX_COLOR && !textdraw.useBox) {
    return t("properties.theBoxIsOff");
  }

  if (property === EProperty.SHADOW && textdraw.outline !== 0) {
    return t("properties.theOutlineReplacesTheShadow");
  }

  if (property === EProperty.BACKGROUND_COLOR && textdraw.outline === 0 && textdraw.shadow === 0) {
    return t("properties.itColorsTheOutlineOrTheShadow");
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
  return isVehicleNumber(toModelNumber(textdraw.preview.model)) ? null : t("properties.theModelIsNotAVehicle");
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

  if (TEXT_ONLY.includes(property) || (property === EProperty.TEXT && isPreviewFont(textdraw.font))) {
    return t(isSpriteFont(textdraw.font) ? "properties.aSpriteDoesNotReadThis" : "properties.aModelPreviewDoesNotReadThis");
  }

  if (isSpriteFont(textdraw.font)) {
    const unread: ReadonlyArray<TProperty> = [EProperty.BACKGROUND_COLOR, EProperty.PREVIEW, EProperty.VEHICLE_COLORS];

    return unread.includes(property) ? (property === EProperty.BACKGROUND_COLOR ? t("properties.aSpriteDoesNotReadTheBackground") : t("properties.onlyAModelPreviewReadsIt")) : null;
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

  return reasons.every(reason => reason === first) ? first : t("properties.noneOfTheSelectedTextdrawsReadsIt");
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

  // What is said of one property alone says too little of several.
  const isOfOne = first === t("properties.aSpriteDoesNotReadThis") || first === t("properties.aModelPreviewDoesNotReadThis");

  if (reasons.every(reason => reason === first) && (properties.length === 1 || !isOfOne)) {
    return first;
  }

  if (textdraws.every(textdraw => isSpriteFont(textdraw.font))) {
    return t("properties.aSpriteReadsNoneOfIt");
  }

  return textdraws.every(textdraw => isPreviewFont(textdraw.font)) ? t("properties.aModelPreviewReadsNoneOfIt") : t("properties.noneOfTheSelectedTextdrawsReadsIt");
}
