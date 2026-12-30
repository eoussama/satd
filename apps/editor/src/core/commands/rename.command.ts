import type { ICommand } from "../types/command.type.ts";

import { useDocumentStore } from "../../state/document.state.ts";
import { useLayersStore } from "../../state/layers.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EPanel } from "../enums/panel.enum.ts";



/**
 * @description
 * Rename the selected TextDraw: turn its name into a field in the list of layers, which is opened and shown for it.
 * It takes one TextDraw, since a name is given to one.
 */
export const renameCommand: ICommand = {
  id: ECommand.RENAME,
  title: "Rename",
  words: "name, variable",
  group: ECommandGroup.EDIT,
  shortcuts: ["f2"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => useDocumentStore.getState().selection.length === 1,
  run: () => {
    const [id = null] = useDocumentStore.getState().selection;
    const { settings, togglePanel } = useSettingsStore.getState();

    if (settings.panels[EPanel.LAYERS].collapsed) {
      togglePanel(EPanel.LAYERS);
    }

    useLayersStore.getState().rename(id);
  },
};
