import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { useDocumentStore } from "../../state/document.state.ts";
import { useGuideStore } from "../../state/guide.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";



/**
 * @description
 * Select nothing, no guide either. While a tool is taken up it is put down, and what is selected stays so until the next time. While what is selected is in a group, its shortcut goes out of that first.
 */
export const deselectCommand: ICommand = {
  id: ECommand.DESELECT,
  title: t("commands.deselect.deselectAll"),
  words: t("commands.selectNoneClearTheSelectionUnselect"),
  group: ECommandGroup.EDIT,
  shortcuts: ["escape"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => useDocumentStore.getState().selection.length > 0 || useGuideStore.getState().selected !== null || useToolStore.getState().tool !== null,
  run: () => {
    const { tool, take } = useToolStore.getState();

    if (tool === null) {
      useDocumentStore.getState().select([]);
      useGuideStore.getState().select(null);
    }
    else {
      take(null);
    }
  },
};
