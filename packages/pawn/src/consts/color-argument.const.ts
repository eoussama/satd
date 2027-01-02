import type { TColorField } from "@satd/model";

import type { TPawnArgument } from "../enums/index.ts";

import { EColorField } from "@satd/model";
import { EPawnArgument } from "../enums/index.ts";



/**
 * @description
 * The colors of a TextDraw, each with the argument it is passed as
 */
export const COLOR_ARGUMENTS: ReadonlyArray<readonly [TColorField, TPawnArgument]> = [
  [EColorField.COLOR, EPawnArgument.COLOR],
  [EColorField.BOX_COLOR, EPawnArgument.BOX_COLOR],
  [EColorField.BACKGROUND_COLOR, EPawnArgument.BACKGROUND_COLOR],
];
