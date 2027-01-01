import type { TDirection } from "@satd/snap";

import type { TCommand } from "../enums/command.enum.ts";
import type { TNudge } from "../enums/nudge.enum.ts";
import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { EDirection } from "@satd/snap";
import { readUnlocked } from "../document/locked.helper.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { ENudge } from "../enums/nudge.enum.ts";
import { findNudged, nudgeGuide } from "./nudge-guide.helper.ts";
import { nudgeSelection } from "./nudge.helper.ts";



/**
 * @description
 * Make the command that nudges the selected TextDraws, or the selected guide, one way by one amount.
 * It runs again and again while its key is held, and only while something is selected that is not locked, or a guide that goes that way.
 *
 * @param id - The id of the command
 * @param title - What it is called
 * @param shortcut - The shortcut it starts with
 * @param direction - Which way it moves them
 * @param amount - How far
 * @returns The command
 */
function createNudge(id: TCommand, title: string, shortcut: string, direction: TDirection, amount: TNudge): ICommand {
  return {
    id,
    title,
    words: t("commands.moveShiftArrowKey"),
    group: ECommandGroup.ARRANGE,
    shortcuts: [shortcut],
    whileTyping: false,
    repeats: true,
    isAvailable: () => readUnlocked().length > 0 || findNudged(direction) !== null,
    run: () => {
      if (findNudged(direction) === null) {
        nudgeSelection(direction, amount);
      }
      else {
        nudgeGuide(direction, amount);
      }
    },
  };
}

/**
 * @description
 * The commands of the arrow keys, which move the selected TextDraws a little: each way by the nudge of the settings,
 * by the big nudge with Shift, and by a pixel of the target screen with Alt
 */
export const NUDGE_COMMANDS: ReadonlyArray<ICommand> = [
  createNudge(ECommand.NUDGE_LEFT, t("commands.nudge.nudgeLeft"), "arrowleft", EDirection.LEFT, ENudge.SMALL),
  createNudge(ECommand.NUDGE_RIGHT, t("commands.nudge.nudgeRight"), "arrowright", EDirection.RIGHT, ENudge.SMALL),
  createNudge(ECommand.NUDGE_UP, t("commands.nudge.nudgeUp"), "arrowup", EDirection.UP, ENudge.SMALL),
  createNudge(ECommand.NUDGE_DOWN, t("commands.nudge.nudgeDown"), "arrowdown", EDirection.DOWN, ENudge.SMALL),
  createNudge(ECommand.BIG_NUDGE_LEFT, t("commands.bigNudgeLeft"), "shift+arrowleft", EDirection.LEFT, ENudge.BIG),
  createNudge(ECommand.BIG_NUDGE_RIGHT, t("commands.bigNudgeRight"), "shift+arrowright", EDirection.RIGHT, ENudge.BIG),
  createNudge(ECommand.BIG_NUDGE_UP, t("commands.bigNudgeUp"), "shift+arrowup", EDirection.UP, ENudge.BIG),
  createNudge(ECommand.BIG_NUDGE_DOWN, t("commands.bigNudgeDown"), "shift+arrowdown", EDirection.DOWN, ENudge.BIG),
  createNudge(ECommand.PIXEL_NUDGE_LEFT, t("commands.nudgeLeftByAPixel"), "alt+arrowleft", EDirection.LEFT, ENudge.PIXEL),
  createNudge(ECommand.PIXEL_NUDGE_RIGHT, t("commands.nudgeRightByAPixel"), "alt+arrowright", EDirection.RIGHT, ENudge.PIXEL),
  createNudge(ECommand.PIXEL_NUDGE_UP, t("commands.nudgeUpByAPixel"), "alt+arrowup", EDirection.UP, ENudge.PIXEL),
  createNudge(ECommand.PIXEL_NUDGE_DOWN, t("commands.nudgeDownByAPixel"), "alt+arrowdown", EDirection.DOWN, ENudge.PIXEL),
];
