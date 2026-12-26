import type { ICommand } from "../types/command.type.ts";

import { useViewStore } from "../../state/view.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";



/**
 * @description
 * Set the zoom to 100%, around the middle of the view: a pixel of the target screen is then a pixel of the display.
 * Its shortcut runs while the user types too, where the browser would reset the zoom of the whole interface with it.
 */
export const zoomActualCommand: ICommand = {
  id: ECommand.ZOOM_ACTUAL,
  title: "Zoom to 100%",
  words: "real size, reset the zoom",
  group: ECommandGroup.VIEW,
  shortcuts: ["mod+0"],
  whileTyping: true,
  repeats: false,
  isAvailable: () => useViewStore.getState().camera.zoom !== 1,
  run: () => useViewStore.getState().zoomTo(1),
};
