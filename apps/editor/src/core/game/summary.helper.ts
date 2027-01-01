import type { TNullable } from "@eoussama/core";
import type { TGamePart } from "@satd/game";

import type { IGameReport } from "../types/game.type.ts";

import { EGamePart } from "@satd/game";
import { joinParts, t } from "@satd/language";
import { EGamePartState } from "../enums/game-part-state.enum.ts";
import { formatAge } from "../project/time.helper.ts";
import { formatBytes, formatFiles } from "./format.helper.ts";
import { getGamePartState } from "./part.helper.ts";



/**
 * @description
 * The parts of a game every text is drawn with
 */
const FONTS: ReadonlyArray<TGamePart> = [EGamePart.FONT_DATA, EGamePart.FONT_SHEETS];

/**
 * @description
 * Check if the editor has both font files of the game, without which its letters are stand-ins. A folder that lies inside that of the game,
 * such as models, gives one of them, and is read without anything being wrong with it.
 *
 * @param game - What is known of the game, or null while nothing is
 * @returns True if it has both and each can be used, false otherwise
 */
export function hasFonts(game: TNullable<IGameReport>): boolean {
  return game !== null && FONTS.every(font => game.parts.some(part => part.part === font && getGamePartState(part, game) === EGamePartState.FOUND));
}

/**
 * @description
 * Say where what is known of the game was read from and how long ago, how much it is, and whether the browser keeps it
 *
 * @param game - What is known of the game
 * @param now - The time it is, in milliseconds since the first of January 1970
 * @returns The two sentences, as in "Read from GTA San Andreas just now. 5 files, 1.2 MB, kept in this browser."
 */
export function describeReading(game: IGameReport, now: number): string {
  const { bytes, files, readAt, root, unkept } = game;
  const from = root === null || root === "" ? t("game.summary.readAt", { at: formatAge(readAt, now) }) : t("game.readFromRootAt", { root, at: formatAge(readAt, now) });
  const size = joinParts([formatFiles(files), formatBytes(bytes)]);

  return unkept === null ? `${from} ${t("game.sizeKeptInThisBrowser", { size })}` : `${from} ${t("game.sizeKnownUntilThisWindowIs", { size })}`;
}
