import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EHalf } from "../enums/half.enum.ts";
import { isHalfShown, toggleHalf } from "../panel/half.helper.ts";



/**
 * @description
 * Collapse the properties in the side panel when they show, which leaves all of it to the layers, and open them when they do not,
 * with the side panel if that is closed
 */
export const togglePropertiesCommand: ICommand = {
  id: ECommand.TOGGLE_PROPERTIES,
  title: t("commands.togglePropertiesPanel"),
  words: t("commands.showHideCloseOpenCollapseInspectorSidebar"),
  group: ECommandGroup.VIEW,
  shortcuts: ["mod+shift+2"],
  whileTyping: true,
  repeats: false,
  isAvailable: () => true,
  isActive: () => isHalfShown(EHalf.PROPERTIES),
  run: () => toggleHalf(EHalf.PROPERTIES),
};
