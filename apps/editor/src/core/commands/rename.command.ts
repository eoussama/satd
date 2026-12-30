import type { ICommand } from "../types/command.type.ts";

import { useDocumentStore } from "../../state/document.state.ts";
import { useLayersStore } from "../../state/layers.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { getSelectedUnits } from "../group/unit.helper.ts";
import { openAroundSelection } from "../layers/fold.helper.ts";
import { findRowKey } from "../layers/rows.helper.ts";



/**
 * @description
 * Rename the selected TextDraw or group: turn its name into a field in the list of layers, which is opened and shown for it.
 * It takes one of them, since a name is given to one.
 */
export const renameCommand: ICommand = {
  id: ECommand.RENAME,
  title: "Rename",
  words: "name, variable",
  group: ECommandGroup.EDIT,
  shortcuts: ["f2"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => getSelectedUnits().length === 1,
  run: () => {
    const [unit] = getSelectedUnits();
    const { settings, togglePanel } = useSettingsStore.getState();

    if (settings.panels[EPanel.LAYERS].collapsed) {
      togglePanel(EPanel.LAYERS);
    }

    if (unit !== undefined) {
      openAroundSelection();
      useLayersStore.getState().rename(findRowKey(useDocumentStore.getState().history.present.state, unit));
    }
  },
};
