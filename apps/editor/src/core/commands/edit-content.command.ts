import type { ITextDraw } from "@satd/model";
import type { ICommand } from "../types/command.type.ts";

import { useDocumentStore } from "../../state/document.state.ts";
import { usePropertiesStore } from "../../state/properties.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { ASKS } from "../consts/ask.const.ts";
import { getSelectedTextDraws } from "../document/selection.helper.ts";
import { EAsk } from "../enums/ask.enum.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { readSelectedGuide } from "../guide/change.helper.ts";
import { getTextDrawKind } from "../textdraw/kind.helper.ts";
import { addDrawn } from "./create.helper.ts";



/**
 * @description
 * Find the TextDraw whose content is edited: the one that is selected alone, and not a group that has no other in it
 *
 * @returns The TextDraw, or nothing when none, several or a group are selected
 */
function readEdited(): ITextDraw | undefined {
  const { selectedGroups } = useDocumentStore.getState();
  const selected = getSelectedTextDraws(useDocumentStore.getState());

  return selected.length === 1 && selectedGroups.length === 0 ? selected[0] : undefined;
}

/**
 * @description
 * Change what the selected TextDraw shows, in the properties, which are opened for it: put the caret in the field of a text,
 * open what picks the texture of a sprite or the model of a preview, or what picks the color of a box.
 * Where nothing is known of the user's game there are no textures to pick from, and the caret goes in the field that names one.
 * With a guide selected the caret goes in the field of where the guide is.
 * While a tool is taken up that draws, one of its kind is put in the middle of what is looked at first, and it is that one that is changed.
 * A prefab that is put there is left as it is.
 */
export const editContentCommand: ICommand = {
  id: ECommand.EDIT_CONTENT,
  title: "Edit content",
  words: "change the text, change the sprite, texture, model",
  group: ECommandGroup.EDIT,
  shortcuts: ["enter"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => readEdited() !== undefined || readSelectedGuide() !== null || useToolStore.getState().tool !== null,
  run: () => {
    const { tool } = useToolStore.getState();

    if (tool !== null) {
      addDrawn(tool);
    }

    const textdraw = readEdited();
    const ask = textdraw !== undefined ? ASKS[getTextDrawKind(textdraw)] : readSelectedGuide() !== null ? EAsk.GUIDE : null;
    const { settings, togglePanel } = useSettingsStore.getState();

    if (ask === null) {
      return;
    }

    if (settings.panels[EPanel.PROPERTIES].collapsed) {
      togglePanel(EPanel.PROPERTIES);
    }

    usePropertiesStore.getState().ask(ask);
  },
};
