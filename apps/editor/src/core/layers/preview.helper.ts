import type { TNullable } from "@eoussama/core";
import type { ITextDraw, TSeverity } from "@satd/model";

import { KINDS } from "../consts/kind.const.ts";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
import { formatSeverity } from "../issues/issue.helper.ts";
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

/**
 * @description
 * Tell what a row of the list of layers says of a group after its name
 *
 * @param count - How many TextDraws are in it, at any depth
 * @returns What the row says, such as "3 TextDraws"
 */
export function getGroupPreview(count: number): string {
  return count === 1 ? "1 TextDraw" : `${count} TextDraws`;
}

/**
 * @description
 * What the editor knows of a TextDraw that its row in the list of layers shows with an icon
 */
export interface ILayerMarks {

  /**
   * @description
   * Whether it is hidden in the editor
   */
  readonly hidden: boolean;

  /**
   * @description
   * Whether it is locked in the editor
   */
  readonly locked: boolean;

  /**
   * @description
   * How much its worst issue matters, or null when it has none
   */
  readonly severity: TNullable<TSeverity>;
}

/**
 * @description
 * Say in words everything a row of the list of layers shows, for whoever is read to: the name and what the TextDraw shows first,
 * just as the row has them, for whoever calls a row by what it says to a computer,
 * and then what the row says with icons, which is its kind, that players can click it, that it is hidden or locked, and that something is wrong with it
 *
 * @param textdraw - The TextDraw of the row
 * @param marks - What the editor knows of it
 * @returns The words, such as "Score ~y~Score: 100, Text, locked, warning"
 */
export function describeLayer(textdraw: ITextDraw, marks: ILayerMarks): string {
  const { hidden, locked, severity } = marks;

  return [
    `${textdraw.name} ${getLayerPreview(textdraw)}`.trim(),
    KINDS[getTextDrawKind(textdraw)].title,
    textdraw.selectable ? "players can click it" : "",
    hidden ? "hidden" : "",
    locked ? "locked" : "",
    severity === null ? "" : formatSeverity(severity).toLowerCase(),
  ].filter(part => part !== "").join(", ");
}
