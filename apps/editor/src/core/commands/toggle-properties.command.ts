import type { ICommand } from "../types/command.type.ts";

import { useSettingsStore } from "../../state/settings.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EPanel } from "../enums/panel.enum.ts";



/**
 * @description
 * Collapse the properties panel when it is open, and open it when it is collapsed
 */
export const togglePropertiesCommand: ICommand = {
  id: ECommand.TOGGLE_PROPERTIES,
  title: "Toggle properties panel",
  words: "show, hide, close, open, inspector, right panel, sidebar",
  group: ECommandGroup.VIEW,
  shortcuts: ["mod+shift+2"],
  whileTyping: true,
  repeats: false,
  isAvailable: () => true,
  isActive: () => !useSettingsStore.getState().settings.panels[EPanel.PROPERTIES].collapsed,
  run: () => useSettingsStore.getState().togglePanel(EPanel.PROPERTIES),
};
