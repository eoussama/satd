import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { useDocumentStore } from "../../state/document.state.ts";
import { copySelection } from "../clipboard/clipboard.helper.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";



/**
 * @description
 * Copy the selected TextDraws to the clipboard, in the format projects are saved in
 */
export const copyCommand: ICommand = {
  id: ECommand.COPY,
  title: t("commands.copy.copy"),
  words: t("commands.copy.clipboard"),
  group: ECommandGroup.EDIT,
  shortcuts: ["mod+c"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => useDocumentStore.getState().selection.length > 0,
  run: () => void copySelection(),
};
