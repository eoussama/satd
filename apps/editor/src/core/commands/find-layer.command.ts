import type { ICommand } from "../types/command.type.ts";

import { useLayersStore } from "../../state/layers.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { hasLayers } from "../layers/search.helper.ts";



/**
 * @description
 * A dialog that is open and stands over the list, which has the keys until it is closed. The command menu is the one this is run from.
 */
const DIALOG = "[data-slot=dialog-content][data-open]:not([data-command-menu])";

/**
 * @description
 * Search the list of layers: put the caret in the field over it, whose panel is opened and shown for it, with what was searched for before selected.
 * The shortcut is the one a browser searches the page with, which would find nothing: only the rows in view are on the page.
 * In a field of code that shortcut is the search of the code, and over a dialog it does nothing.
 */
export const findLayerCommand: ICommand = {
  id: ECommand.FIND_LAYER,
  title: "Find a layer",
  words: "search the layers, filter the layers, look for a TextDraw",
  group: ECommandGroup.EDIT,
  shortcuts: ["mod+f"],
  whileTyping: true,
  repeats: false,
  isAvailable: () => hasLayers() && document.querySelector(DIALOG) === null,
  run: () => {
    const { settings, togglePanel } = useSettingsStore.getState();

    if (settings.panels[EPanel.LAYERS].collapsed) {
      togglePanel(EPanel.LAYERS);
    }

    useLayersStore.getState().seek();
  },
};
