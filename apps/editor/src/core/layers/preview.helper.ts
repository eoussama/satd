import type { TNullable } from "@eoussama/core";
import type { TTextKey } from "@satd/language";

import type { ITextDraw, TSeverity } from "@satd/model";

import type { ILayerGroupRow } from "../types/layer.type.ts";
import { t } from "@satd/language";
import { KINDS } from "../consts/kind.const.ts";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
import { getGroupTitle } from "../group/name.helper.ts";
import { formatSeverity } from "../issues/issue.helper.ts";
import { getModelName } from "../model/name.helper.ts";
import { formatModel } from "../model/number.helper.ts";
import { findPrefab } from "../prefab/follow.helper.ts";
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
 * @param here - How many of them are of the scope the row stands under, all of them unless given
 * @returns What the row says, such as "3 TextDraws" or "1 of 3 TextDraws"
 */
export function getGroupPreview(count: number, here: number = count): string {
  return here !== count ? t("layers.preview.hereOfCountTextdraws", { here, count }) : t("common.textdraws", { count });
}

/**
 * @description
 * How much of what is in a group is marked in the editor, as hidden or as locked
 */
export type TGroupMark = "all" | "none" | "some";

/**
 * @description
 * Tell how much of what is in a group is marked
 *
 * @param marked - The ids of the TextDraws that are marked
 * @param ids - The ids of the TextDraws in the group, at least one
 * @returns Whether all of them are, some or none
 */
export function getGroupMark(marked: ReadonlySet<string>, ids: ReadonlyArray<string>): TGroupMark {
  const count = marked.size === 0 ? 0 : ids.reduce((sum, id) => marked.has(id) ? sum + 1 : sum, 0);

  return count === 0 ? "none" : count === ids.length ? "all" : "some";
}

/**
 * @description
 * Say in words everything the row of a group shows, for whoever is read to, in the order the row of a TextDraw does.
 * That it is open or closed is said by the row itself.
 *
 * @param row - The row
 * @param marks - What the editor knows of them
 * @param marks.hidden - How much of it is hidden
 * @param marks.locked - How much of it is locked
 * @param marks.severity - How much the worst issue in it matters, or null when the row shows none
 * @returns The words, such as "Card 5 TextDraws, group, some locked"
 */
export function describeGroup(row: Pick<ILayerGroupRow, "group" | "here" | "textdraws">, { hidden, locked, severity }: { readonly hidden: TGroupMark; readonly locked: TGroupMark; readonly severity: TNullable<TSeverity> }): string {
  const say = (mark: TGroupMark, all: TTextKey, some: TTextKey): string => mark === "none" ? "" : t(mark === "all" ? all : some);

  return [`${getGroupTitle(row.group)} ${getGroupPreview(row.textdraws.length, row.here)}`, t(findPrefab(row.group.copy) === null ? "layers.markGroup" : "layers.markPrefab"), say(hidden, "layers.markHidden", "layers.markSomeHidden"), say(locked, "layers.markLocked", "layers.markSomeLocked"), severity === null ? "" : formatSeverity(severity).toLowerCase()].filter(part => part !== "").join(", ");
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
    textdraw.selectable ? t("layers.playersCanClickIt2") : "",
    hidden ? "hidden" : "",
    locked ? "locked" : "",
    severity === null ? "" : formatSeverity(severity).toLowerCase(),
  ].filter(part => part !== "").join(", ");
}
