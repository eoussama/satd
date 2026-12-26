import { useEffect } from "react";

import { pasteText, readPastePlace } from "../core/clipboard/clipboard.helper.ts";
import { takesKeys } from "../core/commands/shortcut.helper.ts";
import { useDialogStore } from "../state/dialog.state.ts";
import { useProjectStore } from "../state/project.state.ts";



/**
 * @description
 * Take what is pasted anywhere in the window that is not a field, a menu or a dialog: the TextDraws it holds are added to the document.
 * The browser tells of a paste with what the clipboard holds, which it hands over because the user asked for it with the keys.
 * Where it goes is told by what has the focus. With the focus nowhere, the browser tells of it on whatever text the caret was left in,
 * such as the one of a toast after a dialog closed, which has nothing to do with it.
 * It is used once, at the top of the editor.
 */
export function useClipboard(): void {
  useEffect(() => {
    /**
     * @description
     * Paste the TextDraws the clipboard holds, where the pointer is or where they were copied
     *
     * @param event - The paste, as the browser tells of it
     */
    const onPaste = (event: ClipboardEvent): void => {
      const { question, settings, customs, dialog } = useDialogStore.getState();

      if (event.clipboardData === null || takesKeys(document.activeElement) || question !== null || settings || customs || dialog !== null || useProjectStore.getState().away !== null) {
        return;
      }

      event.preventDefault();
      pasteText(event.clipboardData.getData("text/plain"), readPastePlace());
    };

    window.addEventListener("paste", onPaste);

    return () => window.removeEventListener("paste", onPaste);
  }, []);
}
