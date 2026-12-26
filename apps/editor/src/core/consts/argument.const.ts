import type { TPawnArgument } from "@satd/pawn";

import { EPawnArgument } from "@satd/pawn";
import { ALIGNMENT_FIELD, COLOR_FIELDS, FONT_FIELD, NUMBER_FIELDS, TEXT_FIELD, TOGGLE_FIELDS } from "./fields.const.ts";



/**
 * @description
 * What the value an argument of a script gives a TextDraw is called: as the field that sets it is
 */
export const ARGUMENT_TITLES: Readonly<Record<TPawnArgument, string>> = {
  [EPawnArgument.X]: NUMBER_FIELDS.positionX.title,
  [EPawnArgument.Y]: NUMBER_FIELDS.positionY.title,
  [EPawnArgument.TEXT]: TEXT_FIELD.title,
  [EPawnArgument.LETTER_WIDTH]: NUMBER_FIELDS.letterX.title,
  [EPawnArgument.LETTER_HEIGHT]: NUMBER_FIELDS.letterY.title,
  [EPawnArgument.TEXT_WIDTH]: NUMBER_FIELDS.sizeX.title,
  [EPawnArgument.TEXT_HEIGHT]: NUMBER_FIELDS.sizeY.title,
  [EPawnArgument.ALIGNMENT]: ALIGNMENT_FIELD.title,
  [EPawnArgument.COLOR]: COLOR_FIELDS.color.title,
  [EPawnArgument.USE_BOX]: TOGGLE_FIELDS.useBox.title,
  [EPawnArgument.BOX_COLOR]: COLOR_FIELDS.boxColor.title,
  [EPawnArgument.SHADOW]: NUMBER_FIELDS.shadow.title,
  [EPawnArgument.OUTLINE]: NUMBER_FIELDS.outline.title,
  [EPawnArgument.BACKGROUND_COLOR]: COLOR_FIELDS.backgroundColor.title,
  [EPawnArgument.FONT]: FONT_FIELD.title,
  [EPawnArgument.PROPORTIONAL]: TOGGLE_FIELDS.proportional.title,
  [EPawnArgument.SELECTABLE]: TOGGLE_FIELDS.selectable.title,
  [EPawnArgument.PREVIEW_MODEL]: NUMBER_FIELDS.model.title,
  [EPawnArgument.PREVIEW_ROTATION_X]: NUMBER_FIELDS.rotationX.title,
  [EPawnArgument.PREVIEW_ROTATION_Y]: NUMBER_FIELDS.rotationY.title,
  [EPawnArgument.PREVIEW_ROTATION_Z]: NUMBER_FIELDS.rotationZ.title,
  [EPawnArgument.PREVIEW_ZOOM]: NUMBER_FIELDS.zoom.title,
  [EPawnArgument.VEHICLE_COLOR_1]: NUMBER_FIELDS.vehicleColor1.title,
  [EPawnArgument.VEHICLE_COLOR_2]: NUMBER_FIELDS.vehicleColor2.title,
};
