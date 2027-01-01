import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { useDocumentStore } from "../../state/document.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { ungroupSelection } from "../group/change.helper.ts";



/**
 * @description
 * Take the selected groups apart, as one step, and leave what is in them where it is and selected
 */
export const ungroupCommand: ICommand = {
  id: ECommand.UNGROUP,
  title: t("commands.ungroup.ungroup"),
  words: t("commands.takeApartSplitBreakDissolveRelease"),
  group: ECommandGroup.EDIT,
  shortcuts: ["mod+shift+g"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => useDocumentStore.getState().selectedGroups.length > 0,
  run: ungroupSelection,
};
