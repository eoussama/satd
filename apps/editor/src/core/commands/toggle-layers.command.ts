import type { ICommand } from "../types/command.type.ts";

import { useSettingsStore } from "../../state/settings.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EPanel } from "../enums/panel.enum.ts";



/**
 * @description
 * Collapse the layers panel when it is open, and open it when it is collapsed
 */
export const toggleLayersCommand: ICommand = {
  id: ECommand.TOGGLE_LAYERS,
  title: "Toggle layers panel",
  words: "show, hide, close, open, list, left panel, sidebar",
  group: ECommandGroup.VIEW,
  shortcuts: ["mod+shift+1"],
  whileTyping: true,
  repeats: false,
  isAvailable: () => true,
  isActive: () => !useSettingsStore.getState().settings.panels[EPanel.LAYERS].collapsed,
  run: () => useSettingsStore.getState().togglePanel(EPanel.LAYERS),
};
