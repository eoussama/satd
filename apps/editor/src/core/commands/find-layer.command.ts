import type { ICommand } from "../types/command.type.ts";

import { useDocumentStore } from "../../state/document.state.ts";
import { useLayersStore } from "../../state/layers.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { readLayerSearch } from "../layers/search.helper.ts";



/**
 * @description
 * Search the list of layers: put the caret in the field over it, whose panel is opened and shown for it, with what was searched for before selected.
 * The shortcut is the one a browser searches the page with, which would find nothing: only the rows in view are on the page.
 * In a field of code that shortcut is the search of the code.
 */
export const findLayerCommand: ICommand = {
  id: ECommand.FIND_LAYER,
  title: "Find a layer",
  words: "search the layers, filter the layers, look for a TextDraw",
  group: ECommandGroup.EDIT,
  shortcuts: ["mod+f"],
  whileTyping: true,
  repeats: false,
  isAvailable: () => useDocumentStore.getState().history.present.state.textdraws.length > 0 || readLayerSearch() !== "",
  run: () => {
    const { settings, togglePanel } = useSettingsStore.getState();

    if (settings.panels[EPanel.LAYERS].collapsed) {
      togglePanel(EPanel.LAYERS);
    }

    useLayersStore.getState().seek();
  },
};
