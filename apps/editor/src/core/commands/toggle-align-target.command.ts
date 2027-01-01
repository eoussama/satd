import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { useSettingsStore } from "../../state/settings.state.ts";
import { EAlignTarget } from "../enums/align-target.enum.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { readAlignTarget } from "./arrange.helper.ts";



/**
 * @description
 * Align and spread the selected TextDraws against the game's screen, or against the rectangle around them all again.
 * It is a setting, and stays as it was left.
 */
export const toggleAlignTargetCommand: ICommand = {
  id: ECommand.TOGGLE_ALIGN_TARGET,
  title: t("commands.alignToTheScreen"),
  words: t("commands.arrangeAlignToTheSelectionToEach"),
  group: ECommandGroup.ARRANGE,
  shortcuts: [],
  whileTyping: false,
  repeats: false,
  isAvailable: () => true,
  isActive: () => readAlignTarget() === EAlignTarget.SCREEN,
  run: () => useSettingsStore.getState().setCanvas({ alignTo: readAlignTarget() === EAlignTarget.SCREEN ? EAlignTarget.SELECTION : EAlignTarget.SCREEN }),
};
