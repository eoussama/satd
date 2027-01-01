import type { TNullable } from "@eoussama/core";
import type { IGamePart, IGameProblem, TGamePart } from "@satd/game";

import type { TGamePartState } from "../enums/game-part-state.enum.ts";
import type { IGameReport } from "../types/game.type.ts";

import { EFontDictionaryKind } from "@satd/assets";
import { EGamePart, GAME_DICTIONARIES, GAME_PART_PATHS, isLibraryPlace, PREVIEW_PATHS, toPathKey } from "@satd/game";
import { t } from "@satd/language";
import { EArchiveReach } from "../enums/archive-reach.enum.ts";
import { EGamePartState } from "../enums/game-part-state.enum.ts";
import { formatFiles } from "./format.helper.ts";



/**
 * @description
 * The place of each dictionary the game makes itself, in the form paths are compared in.
 * A sprite reaches each of them as a library, so what is wrong with one is told with the sprite libraries.
 */
const GAME_DICTIONARY_PLACES: ReadonlySet<string> = new Set(Array.from(GAME_DICTIONARIES.values(), toPathKey));

/**
 * @description
 * The place of each file model previews are made from that is known by its name, in the form paths are compared in
 */
const PREVIEW_PLACES: ReadonlySet<string> = new Set(PREVIEW_PATHS.map(toPathKey));

/**
 * @description
 * What the files end with that say which model each number is, whatever a player's lists call them
 */
const DEFINITION_EXTENSION = ".ide";

/**
 * @description
 * The place of the archive most models are in, without which nothing of a preview can be shown
 */
const MAIN_ARCHIVE_PLACE = "models/gta3.img";

/**
 * @description
 * Find which thing the editor reads a file of the game is a part of, by its place in the game's folder.
 * A file that is of several, as the font sheets are both the fonts and a library a sprite can name, is of the first.
 *
 * @param path - The place of the file in the game's folder, in any letter case
 * @returns The thing it is a part of, or null when it is of none
 */
export function findGamePart(path: string): TNullable<TGamePart> {
  const place = toPathKey(path);
  const named = Object.values(EGamePart).find(part => GAME_PART_PATHS[part].some(file => toPathKey(file) === place));

  if (named !== undefined) {
    return named;
  }

  if (isLibraryPlace(place) || GAME_DICTIONARY_PLACES.has(place)) {
    return EGamePart.SPRITES;
  }

  return PREVIEW_PLACES.has(place) || place.endsWith(DEFINITION_EXTENSION) ? EGamePart.MODELS : null;
}

/**
 * @description
 * Pick the problems that are with the files of one thing the editor reads
 *
 * @param part - The thing
 * @param problems - Every problem with the game's files
 * @returns The ones with a file of that thing, in the order they were found
 */
export function findPartProblems(part: TGamePart, problems: ReadonlyArray<IGameProblem>): Array<IGameProblem> {
  return problems.filter(problem => problem.path !== null && findGamePart(problem.path) === part);
}

/**
 * @description
 * Tell how much the editor has of one thing it reads of a game folder: whether its files were found,
 * and for the two font files whether what they hold can be used.
 * Of the models nothing can be shown without the archive most of them are in, so without it they are missing.
 *
 * @param part - What the folder has of the thing
 * @param game - What is known of the game
 * @returns Whether it was found whole, in part, not at all, or found and of no use
 */
export function getGamePartState(part: IGamePart, game: IGameReport): TGamePartState {
  const isWithout = part.part === EGamePart.MODELS && !part.found.some(path => toPathKey(path) === MAIN_ARCHIVE_PLACE);

  if (part.found.length === 0 || isWithout) {
    return EGamePartState.MISSING;
  }

  const isBroken = (part.part === EGamePart.FONT_DATA && game.data === null)
    || (part.part === EGamePart.FONT_SHEETS && (game.sheets === null || game.sheets === EFontDictionaryKind.NOT_FONTS));

  if (isBroken) {
    return EGamePartState.BROKEN;
  }

  return part.missing.length === 0 ? EGamePartState.FOUND : EGamePartState.PARTIAL;
}

/**
 * @description
 * Say how much the editor has of one thing it reads of a game folder, in a word or two.
 * The two font files say whether they are the stock ones or modified ones: with modified fonts the editor matches
 * the user's own game, and other players' games lay the same text out otherwise.
 *
 * @param part - What the folder has of the thing
 * @param game - What is known of the game
 * @returns What to say of it, such as "Stock", "Modified", "23 libraries" or "Missing"
 */
export function describeGamePart(part: IGamePart, game: IGameReport): string {
  const state = getGamePartState(part, game);
  const count = part.found.length;

  if (part.part === EGamePart.MODELS && game.archives === EArchiveReach.UNREAD) {
    return t("game.notReadYet");
  }

  if (state === EGamePartState.MISSING) {
    return t("game.part.missing");
  }

  if (state === EGamePartState.BROKEN) {
    return t("game.part.notUsable");
  }

  switch (part.part) {
    case EGamePart.FONT_DATA:
      return game.isStock ? t("game.part.stock") : t("game.part.modified");

    case EGamePart.FONT_SHEETS:
      return game.sheets === EFontDictionaryKind.STOCK ? t("game.part.stock") : t("game.part.modified");

    case EGamePart.SPRITES:
      return formatFiles(count);

    case EGamePart.SAMP_SPRITES:
      return t("common.countOfAll", { count, all: count + part.missing.length });

    case EGamePart.MODELS:
      return state === EGamePartState.FOUND ? t("game.part.found") : t("game.part.inPart");

    default:
      return t("game.part.found");
  }
}
