import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { useDialogStore } from "../../state/dialog.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";



/**
 * @description
 * Open the preview, which has the game's screen as a player sees it over all of the window, or close it when it is open.
 * It opens something that takes the focus, as a dialog does, and is no switch: the command menu closes for it, and a screen reader is told of what opens.
 * Nothing opens over a drag that goes on, such as that of a TextDraw or of a number over its field, nor over a dialog: closing the preview
 * leads back to where one was, and a dialog would have made room for it, with what was typed in it.
 * From what lies over the preview, as the settings and the command menu do, it leads back to the preview.
 * Its shortcut runs while typing: it is one no field has a use for but that of code, which takes it first.
 */
export const previewCommand: ICommand = {
  id: ECommand.PREVIEW,
  title: t("commands.preview.preview"),
  words: t("commands.playTryOutTestAsInThe"),
  group: ECommandGroup.VIEW,
  shortcuts: ["mod+enter"],
  whileTyping: true,
  repeats: false,
  isAvailable: () => true,
  run: () => {
    const { preview, settings, customs, dialog, menu, openPreview, closePreview } = useDialogStore.getState();
    const isInDialog = settings || customs || dialog !== null;

    if (preview && !isInDialog && !menu) {
      const field = document.activeElement;

      // A field that goes away with the preview does not hear that it was left, which is when it keeps what is typed in it.
      if (field instanceof HTMLElement) {
        field.blur();
      }

      closePreview();
    }
    else if (preview || (!isInDialog && useDocumentStore.getState().history.gesture === null && useToolStore.getState().held === null)) {
      openPreview();
    }
  },
};
