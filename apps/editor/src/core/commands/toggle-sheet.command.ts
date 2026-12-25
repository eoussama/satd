import type { TPanel } from "../enums/panel.enum.ts";
import type { ICommand } from "../types/command.type.ts";

import { useSettingsStore } from "../../state/settings.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { findCrowding } from "../panel/panel.helper.ts";
import { fitView, isSameCamera } from "../view/camera.helper.ts";
import { getScreenRect } from "../view/units.helper.ts";



/**
 * @description
 * The panels that made room for the text as it opened, which come back once it closes
 */
let displaced: ReadonlyArray<TPanel> = [];

/**
 * @description
 * Keep the game's screen whole in view as the panel takes room from the stage or gives it back, when all of it was in view:
 * the panel is as wide as half of a screen that is fitted to the stage. A view the user moved stays where it is.
 */
function keepFitted(): void {
  const { camera, options, screen, stage } = useViewStore.getState();

  if (stage.width > 0 && stage.height > 0 && isSameCamera(camera, fitView(getScreenRect(screen), stage, options))) {
    const stop = useViewStore.subscribe((state) => {
      if (state.stage !== stage) {
        stop();
        state.fitScreen();
      }
    });
  }
}

/**
 * @description
 * Collapse the panel that shows the document as text when it is open, and open it when it is collapsed.
 * In a window that has no room for it beside the others it takes the place of the layers, and of the properties too where that is not enough,
 * and gives it back as it closes.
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
    const { settings, togglePanel } = useSettingsStore.getState();

    keepFitted();

    const opens = settings.panels[EPanel.SHEET].collapsed;
    const others = opens ? findCrowding(settings, window.innerWidth) : displaced.filter(panel => settings.panels[panel].collapsed);

    displaced = opens ? others : [];
    others.forEach(togglePanel);
    togglePanel(EPanel.SHEET);
  },
};
