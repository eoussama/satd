import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { useDocumentStore } from "../../state/document.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";



/**
 * @description
 * Check if every selected TextDraw is locked in the editor
 *
 * @returns True if something is selected and all of it is, false otherwise
 */
function isAllLocked(): boolean {
  const { selection, locked } = useDocumentStore.getState();

  return selection.length > 0 && selection.every(id => locked.has(id));
}

/**
 * @description
 * Lock the selected TextDraws in the editor, or unlock them when they are all locked already.
 * It is no step of the history: what is locked is kept beside the document, which stays as it is.
 */
export const toggleLockedCommand: ICommand = {
  id: ECommand.TOGGLE_LOCKED,
  title: t("commands.toggleLocked.lock"),
  words: t("commands.unlockProtectFreeze"),
  group: ECommandGroup.EDIT,
  shortcuts: ["mod+shift+l"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => useDocumentStore.getState().selection.length > 0,
  isActive: isAllLocked,
  run: () => {
    const { selection, setLocked } = useDocumentStore.getState();

    setLocked(selection, !isAllLocked());
  },
};
