import type { ICommand } from "../types/command.type.ts";

import { useDialogStore } from "../../state/dialog.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";



/**
 * @description
 * Open the preview, which has the game's screen as a player sees it over all of the window, or close it when it is open.
 * It opens something that takes the focus, as a dialog does, and is no switch: the command menu closes for it, and a screen reader is told of what opens.
 * Nothing opens over a drag that goes on, such as that of a TextDraw or of a number over its field.
 * Its shortcut runs while typing: it is one no field has a use for but that of code, which takes it first.
 */
export const previewCommand: ICommand = {
  id: ECommand.PREVIEW,
  title: "Preview",
  words: "play, try out, test, as in the game, full screen",
  group: ECommandGroup.VIEW,
  shortcuts: ["mod+enter"],
  whileTyping: true,
  repeats: false,
  isAvailable: () => true,
  run: () => {
    const { preview, openPreview, closePreview } = useDialogStore.getState();

    if (preview) {
      closePreview();
    }
    else if (useDocumentStore.getState().history.gesture === null && useToolStore.getState().held === null) {
      openPreview();
    }
  },
};
