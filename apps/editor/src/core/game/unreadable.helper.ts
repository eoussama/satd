import type { TNullable } from "@eoussama/core";
import type { IGameProblem } from "@satd/game";

import type { IGameReport } from "../types/game.type.ts";

import { EGameProblemCode, toPathKey } from "@satd/game";
import { t } from "@satd/language";
import { useDialogStore } from "../../state/dialog.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { ESettingsSection } from "../enums/settings-section.enum.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { dismissToast, notify } from "../toast/toast.helper.ts";



/**
 * @description
 * The toast that says that files of the game can no longer be read, by its id, or null when none was shown
 * since the game was last read
 */
let shown: TNullable<string> = null;

/**
 * @description
 * Say in a toast that files of the game can no longer be read, and offer the way to hand them over again
 *
 * @param problems - What is wrong with each of them
 */
function announce(problems: ReadonlyArray<IGameProblem>): void {
  const [first] = problems;

  if (first !== undefined) {
    shown = notify(`${problems.length === 1 ? first.message : t("game.someFilesOfTheGameCouldNot")} ${t("game.readYourGameFolderAgainToHave", { count: problems.length })}`, {
      tone: EToastTone.ERROR,
      action: { label: t("game.unreadable.gameFiles"), run: () => useDialogStore.getState().openSettings(ESettingsSection.GAME) },
    });
  }
}

/**
 * @description
 * Take note of files of the game that turned out to be unreadable as something first needed them.
 * What the browser keeps of the game is a cache: it may delete a file, or damage it, and says nothing.
 * Each such file is listed with what was found of the game from then on, and the first of them is said in a toast.
 * One toast is enough: a browser that let go of one file let go of the others too, and each would say the same.
 * A file or a texture the game never had is no news, and is not told here.
 *
 * @param problems - What was wrong with what was read of the game
 */
export function noteUnreadable(problems: ReadonlyArray<IGameProblem>): void {
  const { game, complain } = useGameStore.getState();

  if (game === null) {
    return;
  }

  const known = game.problems.filter(problem => problem.code === EGameProblemCode.UNREADABLE_FILE);
  const found = problems.filter(problem => problem.code === EGameProblemCode.UNREADABLE_FILE && !known.some(other => other.path === problem.path));

  if (found.length > 0) {
    complain(found);
  }

  if (known.length === 0) {
    announce(found);
  }
}

/**
 * @description
 * Take the toast that says that files of the game can no longer be read away, once the game was read again or forgotten:
 * what it asks for was done
 */
export function withdrawUnreadable(): void {
  if (shown !== null) {
    dismissToast(shown);
    shown = null;
  }
}

/**
 * @description
 * Say of the files the browser kept of the game on an earlier visit which can no longer be read, if any cannot.
 * Only a file that is listed as kept counts: one the user's own disk did not give was told as the folder was read.
 *
 * @param game - What is known of the game from what the browser kept
 */
export function announceUnreadable(game: IGameReport): void {
  const kept = new Set(game.parts.flatMap(part => part.found.map(toPathKey)));

  announce(game.problems.filter(problem => problem.code === EGameProblemCode.UNREADABLE_FILE && problem.path !== null && kept.has(toPathKey(problem.path))));
}

/**
 * @description
 * Check if files of the game turned out to be unreadable, so that the folder has to be read again to have them back,
 * and not only be brought within reach
 *
 * @param game - What is known of the game, or null
 * @returns True if some are, false otherwise
 */
export function hasUnreadable(game: TNullable<IGameReport>): boolean {
  return game?.problems.some(problem => problem.code === EGameProblemCode.UNREADABLE_FILE) === true;
}
