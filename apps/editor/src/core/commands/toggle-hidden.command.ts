import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { useDocumentStore } from "../../state/document.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";



/**
 * @description
 * Check if every selected TextDraw is hidden in the editor
 *
 * @returns True if something is selected and all of it is, false otherwise
 */
function isAllHidden(): boolean {
  const { selection, hidden } = useDocumentStore.getState();

  return selection.length > 0 && selection.every(id => hidden.has(id));
}

/**
 * @description
 * Hide the selected TextDraws in the editor, or show them again when they are all hidden already.
 * It is no step of the history: what is hidden is kept beside the document, which stays as it is.
 */
export const toggleHiddenCommand: ICommand = {
  id: ECommand.TOGGLE_HIDDEN,
  title: t("commands.toggleHidden.hide"),
  words: t("commands.showVisibleVisibilityEye"),
  group: ECommandGroup.EDIT,
  shortcuts: ["mod+shift+h"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => useDocumentStore.getState().selection.length > 0,
  isActive: isAllHidden,
  run: () => {
    const { selection, setHidden } = useDocumentStore.getState();

    setHidden(selection, !isAllHidden());
  },
};
