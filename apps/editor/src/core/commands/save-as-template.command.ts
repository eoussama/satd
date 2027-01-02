import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { useProjectStore } from "../../state/project.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { saveAsTemplate } from "../start/own.helper.ts";



/**
 * @description
 * Save the project as a template, for new projects to begin with. A prefab is none: it is put into projects, and none begins with it.
 */
export const saveAsTemplateCommand: ICommand = {
  id: ECommand.SAVE_AS_TEMPLATE,
  title: t("start.saveAsATemplate"),
  words: t("start.startFromReuseBoilerplate"),
  group: ECommandGroup.FILE,
  shortcuts: [],
  whileTyping: false,
  repeats: false,
  isAvailable: () => useProjectStore.getState().prefab === null,
  run: () => void saveAsTemplate(),
};
