import type { TAxis } from "@satd/snap";

import type { TCommand } from "../enums/command.enum.ts";
import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { EAxis } from "@satd/snap";
import { openMenuOn } from "../command-menu/toggle.helper.ts";
import { GUIDE_LEVELS } from "../consts/guide.const.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";



/**
 * @description
 * Make the command that makes a guide of one way at a place that is typed. The place is typed in the command menu, on a level of its own.
 *
 * @param id - The id of the command
 * @param title - What it is called
 * @param words - What else people call it
 * @param axis - The axis the guide is on
 * @returns The command
 */
function createNewGuide(id: TCommand, title: string, words: string, axis: TAxis): ICommand {
  return {
    id,
    title,
    words,
    group: ECommandGroup.VIEW,
    shortcuts: [],
    whileTyping: false,
    repeats: false,
    isAvailable: () => true,
    run: () => openMenuOn(GUIDE_LEVELS[axis]),
  };
}

/**
 * @description
 * The commands that make a guide at a place that is typed, for whoever drags none out of a ruler: a level one and an upright one
 */
export const NEW_GUIDE_COMMANDS: ReadonlyArray<ICommand> = [
  createNewGuide(ECommand.NEW_HORIZONTAL_GUIDE, t("commands.newHorizontalGuide"), t("commands.addAGuideGuideLineLevelLine"), EAxis.Y),
  createNewGuide(ECommand.NEW_VERTICAL_GUIDE, t("commands.newVerticalGuide"), t("commands.addAGuideGuideLineUprightLine"), EAxis.X),
];
