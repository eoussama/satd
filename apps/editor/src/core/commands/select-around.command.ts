import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EShortcutContext } from "../enums/shortcut-context.enum.ts";
import { isSelectionInGroup, selectAround } from "../group/change.helper.ts";



/**
 * @description
 * Select the group around what is selected, in its place. The key that selects nothing goes out one group at a time first, for as long as there is one around.
 */
export const selectAroundCommand: ICommand = {
  id: ECommand.SELECT_AROUND,
  title: t("commands.selectTheGroupAround"),
  words: t("commands.leaveGoOutUpParentClose"),
  group: ECommandGroup.EDIT,
  shortcuts: ["shift+enter", "escape"],
  context: EShortcutContext.INSIDE,
  whileTyping: false,
  repeats: false,
  isAvailable: isSelectionInGroup,
  run: selectAround,
};
