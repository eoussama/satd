import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EStageTool } from "../enums/stage-tool.enum.ts";
import { toggleStageTool } from "../tool/stage-tool.helper.ts";



/**
 * @description
 * Take up the tool that zooms where it is clicked and to what it frames, or put it down where it is taken up already.
 * While its shortcut is held it is there for as long as that, once it zoomed.
 */
export const zoomToolCommand: ICommand = {
  id: ECommand.ZOOM_TOOL,
  title: t("commands.zoomTool.zoomTool"),
  words: t("commands.magnifierMagnifyLoupeZoomInThereZoom"),
  group: ECommandGroup.TOOL,
  shortcuts: ["z"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => true,
  run: () => toggleStageTool(EStageTool.ZOOM),
};
