import type { ICommand } from "../types/command.type.ts";

import { useSettingsStore } from "../../state/settings.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { fitView, isSameCamera } from "../view/camera.helper.ts";
import { getScreenRect } from "../view/units.helper.ts";



/**
 * @description
 * Keep the game's screen whole in view as the panel takes room from the stage or gives it back, when all of it was in view:
 * the panel is as wide as half of a screen that is fitted to the stage. A view the user moved stays where it is.
 * The stage is as wide as it was where the panel takes the place of another, and what makes it change later is none of the panel's.
 */
function keepFitted(): void {
  const { camera, options, screen, stage } = useViewStore.getState();

  if (stage.width > 0 && stage.height > 0 && isSameCamera(camera, fitView(getScreenRect(screen), stage, options))) {
    const stop = useViewStore.subscribe((state, before) => {
      if (state.stage === stage) {
        return;
      }

      stop();

      if (before.camera === camera) {
        state.fitScreen();
      }
    });

    // The stage is told its size in the frame the panel shows in.
    requestAnimationFrame(() => requestAnimationFrame(stop));
  }
}

/**
 * @description
 * Collapse the panel that shows the document as text when it is open, and open it when it is collapsed.
 */
export const toggleSheetCommand: ICommand = {
  id: ECommand.TOGGLE_SHEET,
  title: "Toggle text panel",
  group: ECommandGroup.VIEW,
  shortcuts: ["mod+j"],
  whileTyping: true,
  repeats: false,
  isAvailable: () => true,
  isActive: () => !useSettingsStore.getState().settings.panels[EPanel.SHEET].collapsed,
  run: () => {
    keepFitted();
    useSettingsStore.getState().togglePanel(EPanel.SHEET);
  },
};
