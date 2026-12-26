import type { ITextDraw } from "@satd/model";
import type { ICommand } from "../types/command.type.ts";

import { useDocumentStore } from "../../state/document.state.ts";
import { usePropertiesStore } from "../../state/properties.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { ASKS } from "../consts/ask.const.ts";
import { getSelectedTextDraws } from "../document/selection.helper.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { getTextDrawKind } from "../textdraw/kind.helper.ts";



/**
 * @description
 * Find the TextDraw whose content is edited: the one that is selected alone
 *
 * @returns The TextDraw, or nothing when none or several are selected
 */
export function readEdited(): ITextDraw | undefined {
  const selected = getSelectedTextDraws(useDocumentStore.getState());

  return selected.length === 1 ? selected[0] : undefined;
}

/**
 * @description
 * Change what the selected TextDraw shows, in the properties, which are opened for it: put the caret in the field of a text,
 * open what picks the texture of a sprite or the model of a preview, or what picks the color of a box.
 * Where nothing is known of the user's game there are no textures to pick from, and the caret goes in the field that names one.
 */
export const editContentCommand: ICommand = {
  id: ECommand.EDIT_CONTENT,
  title: "Edit content",
  words: "change the text, change the sprite, texture, model",
  group: ECommandGroup.EDIT,
  shortcuts: ["enter"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => useDocumentStore.getState().selection.length === 1,
  run: () => {
    const textdraw = readEdited();
    const { settings, togglePanel } = useSettingsStore.getState();

    if (textdraw === undefined) {
      return;
    }

    if (settings.panels[EPanel.PROPERTIES].collapsed) {
      togglePanel(EPanel.PROPERTIES);
    }

    usePropertiesStore.getState().ask(ASKS[getTextDrawKind(textdraw)]);
  },
};
