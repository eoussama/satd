import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { ZOOM_MAX } from "@satd/viewport";
import { useViewStore } from "../../state/view.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";



/**
 * @description
 * Step the zoom in to the next stop, around the middle of the view.
 * Its shortcuts run while the user types too, where the browser would zoom the whole interface with them.
 */
export const zoomInCommand: ICommand = {
  id: ECommand.ZOOM_IN,
  title: t("commands.zoomIn.zoomIn"),
  words: t("commands.closerMagnifyBiggerLarger"),
  group: ECommandGroup.VIEW,
  shortcuts: ["mod+plus", "mod+="],
  whileTyping: true,
  repeats: true,
  isAvailable: () => useViewStore.getState().camera.zoom < ZOOM_MAX,
  run: () => useViewStore.getState().zoomIn(),
};
