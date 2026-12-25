import type { ICommand } from "../types/command.type.ts";

import { isTextFont } from "@satd/model";
import { useDocumentStore } from "../../state/document.state.ts";
import { usePropertiesStore } from "../../state/properties.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EPanel } from "../enums/panel.enum.ts";



/**
 * @description
 * Type the text of the selected TextDraw: put the caret in the field of its text in the properties, which are opened for it.
 * It takes one text. The text of a sprite is the name of its texture, and is picked or typed in the panel.
 */
export const editTextCommand: ICommand = {
  id: ECommand.EDIT_TEXT,
  title: "Edit text",
  group: ECommandGroup.EDIT,
  shortcuts: ["enter"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => {
    const { history, selection } = useDocumentStore.getState();
    const [id] = selection;

    return selection.length === 1 && history.present.state.textdraws.some(textdraw => textdraw.id === id && isTextFont(textdraw.font));
  },
  run: () => {
    const { settings, togglePanel } = useSettingsStore.getState();

    if (settings.panels[EPanel.PROPERTIES].collapsed) {
      togglePanel(EPanel.PROPERTIES);
    }

    usePropertiesStore.getState().askText();
  },
};
