import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { useViewStore } from "../../state/view.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EOutlineReason } from "../enums/outline-reason.enum.ts";
import { EViewMode } from "../enums/view-mode.enum.ts";
import { EViewOption } from "../enums/view-option.enum.ts";
import { readOutlineReason, readViewMode } from "../view/mode.helper.ts";



/**
 * @description
 * Switch the stage between its two views: the outline view when it shows the document as the game draws it,
 * and the game view when it shows it in outline. There is nothing to switch to while the game view cannot be shown,
 * for want of the game's files, of WebGL2 or of a graphics card that paints: the stage is in outline then,
 * and the command is not available.
 */
export const toggleOutlineCommand: ICommand = {
  id: ECommand.TOGGLE_OUTLINE,
  title: t("commands.toggleOutline.outlineView"),
  words: t("commands.wireframeGameViewReal"),
  group: ECommandGroup.VIEW,
  shortcuts: ["shift+o"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => {
    const reason = readOutlineReason();

    return reason === null || reason === EOutlineReason.CHOSEN;
  },
  isActive: () => readViewMode() === EViewMode.OUTLINE,
  run: () => useViewStore.getState().toggleOption(EViewOption.OUTLINE),
};
