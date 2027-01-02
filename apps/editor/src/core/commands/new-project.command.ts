import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { showStart } from "../project/session.helper.ts";



/**
 * @description
 * Show the start page on a tab of its own, where a new project is begun: an empty one, one from a template, or a file. The project that was on stays open, unless it was a new one nobody touched.
 * Its shortcut is not the one of every desktop editor, which a browser keeps for a new window.
 */
export const newProjectCommand: ICommand = {
  id: ECommand.NEW_PROJECT,
  title: t("common.newProject"),
  words: t("commands.createStartBlankEmpty"),
  group: ECommandGroup.FILE,
  shortcuts: ["mod+alt+n"],
  whileTyping: false,
  whileAway: true,
  repeats: false,
  isAvailable: () => true,
  run: () => showStart(),
};
