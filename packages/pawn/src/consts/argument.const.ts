import type { TPawnArgument } from "../enums/index.ts";

import { EPawnArgument } from "../enums/index.ts";



/**
 * @description
 * What each value a script passes is called where something is said of it, in the words an editor has beside the field that sets it
 */
export const ARGUMENT_NAMES: Readonly<Record<TPawnArgument, string>> = {
  [EPawnArgument.X]: "position x",
  [EPawnArgument.Y]: "position y",
  [EPawnArgument.TEXT]: "text",
  [EPawnArgument.LETTER_WIDTH]: "letter size x",
  [EPawnArgument.LETTER_HEIGHT]: "letter size y",
  [EPawnArgument.TEXT_WIDTH]: "text size x",
  [EPawnArgument.TEXT_HEIGHT]: "text size y",
  [EPawnArgument.ALIGNMENT]: "alignment",
  [EPawnArgument.COLOR]: "color",
  [EPawnArgument.USE_BOX]: "use box",
  [EPawnArgument.BOX_COLOR]: "box color",
  [EPawnArgument.SHADOW]: "shadow",
  [EPawnArgument.OUTLINE]: "outline",
  [EPawnArgument.BACKGROUND_COLOR]: "background color",
  [EPawnArgument.FONT]: "font",
  [EPawnArgument.PROPORTIONAL]: "proportional",
  [EPawnArgument.SELECTABLE]: "selectable",
  [EPawnArgument.PREVIEW_MODEL]: "model number",
  [EPawnArgument.PREVIEW_ROTATION_X]: "rotation x",
  [EPawnArgument.PREVIEW_ROTATION_Y]: "rotation y",
  [EPawnArgument.PREVIEW_ROTATION_Z]: "rotation z",
  [EPawnArgument.PREVIEW_ZOOM]: "zoom",
  [EPawnArgument.VEHICLE_COLOR_1]: "vehicle color 1",
  [EPawnArgument.VEHICLE_COLOR_2]: "vehicle color 2",
};
