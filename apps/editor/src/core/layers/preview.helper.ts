import type { ITextDraw } from "@satd/model";

import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
import { getModelName } from "../model/name.helper.ts";
import { formatModel } from "../model/number.helper.ts";
import { getTextDrawKind } from "../textdraw/kind.helper.ts";



/**
 * @description
 * Tell what a row of the list of layers says of its TextDraw after its name: the text as a script passes it,
 * tokens included, for text and for a sprite, whose text names its texture; the model for a model preview,
 * whose text the game does not read; and nothing for a box, whose text is a blank.
 *
 * @param textdraw - The TextDraw
 * @returns What the row says, which is empty when there is nothing to say
 */
export function getLayerPreview(textdraw: ITextDraw): string {
  const kind = getTextDrawKind(textdraw);

  if (kind === ETextDrawKind.PREVIEW) {
    return formatModel(textdraw.preview.model, getModelName(textdraw.preview.model));
  }

  return kind === ETextDrawKind.BOX ? "" : textdraw.text;
}
