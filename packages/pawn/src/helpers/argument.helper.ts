import type { ITextDraw } from "@satd/model";

import type { TPawnArgument } from "../enums/index.ts";
import type { TPawnArgumentValue } from "../types/index.ts";

import { EPawnArgument } from "../enums/index.ts";



/**
 * @description
 * How each value a script passes is read from a TextDraw
 */
const ARGUMENT_VALUES: Readonly<Record<TPawnArgument, (textdraw: Omit<ITextDraw, "id" | "name">) => TPawnArgumentValue>> = {
  [EPawnArgument.X]: textdraw => textdraw.position.x,
  [EPawnArgument.Y]: textdraw => textdraw.position.y,
  [EPawnArgument.TEXT]: textdraw => textdraw.text,
  [EPawnArgument.LETTER_WIDTH]: textdraw => textdraw.letterSize.x,
  [EPawnArgument.LETTER_HEIGHT]: textdraw => textdraw.letterSize.y,
  [EPawnArgument.TEXT_WIDTH]: textdraw => textdraw.textSize.x,
  [EPawnArgument.TEXT_HEIGHT]: textdraw => textdraw.textSize.y,
  [EPawnArgument.ALIGNMENT]: textdraw => textdraw.alignment,
  [EPawnArgument.COLOR]: textdraw => textdraw.color,
  [EPawnArgument.USE_BOX]: textdraw => textdraw.useBox,
  [EPawnArgument.BOX_COLOR]: textdraw => textdraw.boxColor,
  [EPawnArgument.SHADOW]: textdraw => textdraw.shadow,
  [EPawnArgument.OUTLINE]: textdraw => textdraw.outline,
  [EPawnArgument.BACKGROUND_COLOR]: textdraw => textdraw.backgroundColor,
  [EPawnArgument.FONT]: textdraw => textdraw.font,
  [EPawnArgument.PROPORTIONAL]: textdraw => textdraw.proportional,
  [EPawnArgument.SELECTABLE]: textdraw => textdraw.selectable,
  [EPawnArgument.PREVIEW_MODEL]: textdraw => textdraw.preview.model,
  [EPawnArgument.PREVIEW_ROTATION_X]: textdraw => textdraw.preview.rotation.x,
  [EPawnArgument.PREVIEW_ROTATION_Y]: textdraw => textdraw.preview.rotation.y,
  [EPawnArgument.PREVIEW_ROTATION_Z]: textdraw => textdraw.preview.rotation.z,
  [EPawnArgument.PREVIEW_ZOOM]: textdraw => textdraw.preview.zoom,
  [EPawnArgument.VEHICLE_COLOR_1]: textdraw => textdraw.preview.vehicleColors[0],
  [EPawnArgument.VEHICLE_COLOR_2]: textdraw => textdraw.preview.vehicleColors[1],
};

/**
 * @description
 * Read the value of a TextDraw that a script passes for an argument
 *
 * @param textdraw - The TextDraw, or what one is made of without its id and its name
 * @param argument - Which value
 * @returns The value as the TextDraw holds it, which is not yet the way a script writes it
 */
export function getArgumentValue(textdraw: Omit<ITextDraw, "id" | "name">, argument: TPawnArgument): TPawnArgumentValue {
  return ARGUMENT_VALUES[argument](textdraw);
}
