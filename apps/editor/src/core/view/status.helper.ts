import type { TNullable } from "@eoussama/core";

import type { TOutlineReason } from "../enums/outline-reason.enum.ts";
import type { IGameReport } from "../types/game.type.ts";

import { EFontDictionaryKind } from "@satd/assets";
import { t } from "@satd/language";
import { EOutlineReason } from "../enums/outline-reason.enum.ts";



/**
 * @description
 * What the status bar says of the outline view, by why the stage is in it
 */
const OUTLINE_TEXTS: Readonly<Record<TOutlineReason, string>> = {
  [EOutlineReason.CHOSEN]: t("view.status.outline"),
  [EOutlineReason.NO_GAME]: t("view.outlineNoGameFiles"),
  [EOutlineReason.NO_WEBGL]: t("view.outlineNoWebgl2"),
  [EOutlineReason.NOT_PAINTED]: t("view.outlineGraphicsLost"),
};

/**
 * @description
 * Say which fonts the game view draws with, in a word or two: the stock ones of an unmodified game,
 * modified ones, which match the user's own game and not other players', or what it has none of the game's for:
 * the sheets the glyphs are cut from, without which text is drawn in outline, or the widths it is laid out with.
 *
 * @param game - What is known of the game
 * @returns What to say of its fonts
 */
function describeFonts(game: IGameReport): string {
  if (game.sheets === null || game.sheets === EFontDictionaryKind.NOT_FONTS) {
    return game.data === null ? t("view.status.noFonts") : t("view.noFontSheets");
  }

  if (game.data === null) {
    return t("view.status.standInWidths");
  }

  return game.isStock && game.sheets === EFontDictionaryKind.STOCK ? t("view.status.stockFonts") : t("view.status.modifiedFonts");
}

/**
 * @description
 * Say which view the stage shows, the way the status bar says it, by the name the View menu has for it.
 * The outline view says why when the user did not choose it,
 * and the game view says which fonts it draws with: wherever the editor names the loaded fonts, it says whether they are
 * the stock ones or modified ones.
 *
 * @param reason - Why the stage shows the document in outline, or null when it shows it as the game draws it
 * @param game - What is known of the game, or null when nothing is
 * @returns What to say of the view
 */
export function describeView(reason: TNullable<TOutlineReason>, game: TNullable<IGameReport>): string {
  if (reason !== null) {
    return OUTLINE_TEXTS[reason];
  }

  return game === null ? t("view.status.game") : t("view.status.gameGame", { game: describeFonts(game) });
}
