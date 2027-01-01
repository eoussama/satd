import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { useDocumentStore } from "../../state/document.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EShortcutContext } from "../enums/shortcut-context.enum.ts";
import { selectInside } from "../group/change.helper.ts";



/**
 * @description
 * Select what is right in the selected groups, in their place. Its shortcut is the one that edits a TextDraw, and counts while a group is selected,
 * whatever is selected beside it: one TextDraw alone is edited.
 */
export const selectInsideCommand: ICommand = {
  id: ECommand.SELECT_INSIDE,
  title: t("commands.selectWhatIsInTheGroup"),
  words: t("commands.enterGoIntoOpenChildrenContent"),
  group: ECommandGroup.EDIT,
  shortcuts: ["enter"],
  context: EShortcutContext.GROUPS,
  whileTyping: false,
  repeats: false,
  isAvailable: () => useDocumentStore.getState().selectedGroups.length > 0,
  run: selectInside,
};
