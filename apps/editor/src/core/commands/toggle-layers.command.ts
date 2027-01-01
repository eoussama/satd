import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EHalf } from "../enums/half.enum.ts";
import { isHalfShown, toggleHalf } from "../panel/half.helper.ts";



/**
 * @description
 * Collapse the layers in the side panel when they show, which leaves all of it to the properties, and open them when they do not,
 * with the side panel if that is closed
 */
export const toggleLayersCommand: ICommand = {
  id: ECommand.TOGGLE_LAYERS,
  title: t("commands.toggleLayersPanel"),
  words: t("commands.showHideCloseOpenCollapseListSidebar"),
  group: ECommandGroup.VIEW,
  shortcuts: ["mod+shift+1"],
  whileTyping: true,
  repeats: false,
  isAvailable: () => true,
  isActive: () => isHalfShown(EHalf.LAYERS),
  run: () => toggleHalf(EHalf.LAYERS),
};
