import type { ICommand } from "../types/command.type.ts";

import { ZOOM_MIN } from "@satd/viewport";
import { useViewStore } from "../../state/view.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";



/**
 * @description
 * Step the zoom out to the previous stop, around the middle of the view.
 * Its shortcut runs while the user types too, where the browser would zoom the whole interface with it.
 */
export const zoomOutCommand: ICommand = {
  id: ECommand.ZOOM_OUT,
  title: "Zoom out",
  words: "further, smaller",
  group: ECommandGroup.VIEW,
  shortcuts: ["mod+-"],
  whileTyping: true,
  repeats: true,
  isAvailable: () => useViewStore.getState().camera.zoom > ZOOM_MIN,
  run: () => useViewStore.getState().zoomOut(),
};
