import { useEffect, useState } from "react";

import { isField } from "../core/commands/shortcut.helper.ts";
import { takeGameDrop } from "../core/game/game.helper.ts";
import { isGameDrop, isGameFile } from "../core/game/listing.helper.ts";
import { openDroppedFiles } from "../core/project/handed.helper.ts";
import { useDialogStore } from "../state/dialog.state.ts";



/**
 * @description
 * Check if what is dragged over the window is a file, which is all a browser tells of it before it is dropped
 *
 * @param event - The drag, as the browser tells of it
 * @returns True if a file is dragged, false for a text, a link or anything else
 */
function dragsFile(event: DragEvent): boolean {
  return event.dataTransfer?.types.includes("Files") ?? false;
}

/**
 * @description
 * Check if what is dragged is no file and is over nothing that takes it. A browser opens a link that is dropped there in place of the page.
 *
 * @param event - The drag, as the browser tells of it
 * @returns True if it is, false for a file, and for a text or a link that is over a field
 */
function isAstray(event: DragEvent): boolean {
  return !dragsFile(event) && !isField(event.target);
}

/**
 * @description
 * Take what is dropped anywhere on the window, and tell while a file is dragged over it.
 * Project files are opened, a Pawn script is shown in the dialog that imports, and a picture is laid behind the TextDraws.
 * A folder is taken for the game's, and so is a file with the extension of one the editor reads of the game:
 * it is read as the game's files are, in the worker. What is dropped can be some of each.
 * A file dropped on a page is otherwise opened by the browser in place of the page, which would leave the editor.
 * While the custom models of the project are open a file is dropped on their form, and nothing is taken here.
 * What is dragged and is no file lands in a field and nowhere else: a link dropped beside one would be opened in place of the editor too.
 * It is used once, at the top of the editor.
 *
 * @returns Whether a file is being dragged over the window
 */
export function useFileDrop(): boolean {
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    // A drag enters and leaves every element it crosses: it is over the window for as long as it entered more than it left.
    let depth = 0;

    /**
     * @description
     * Take note that a file came over the window, or over one more element of it
     *
     * @param event - The drag coming in
     */
    const onEnter = (event: DragEvent): void => {
      if (dragsFile(event)) {
        event.preventDefault();
        depth++;
        setDragging(!useDialogStore.getState().customs);
      }
    };

    /**
     * @description
     * Tell the browser the file can be dropped here, which it takes from the drag being handled. So is that of anything else
     * where nothing takes it: a page is told of a drop only where it handled the drag, and what it is not told of it cannot keep from being opened.
     *
     * @param event - The drag moving on
     */
    const onOver = (event: DragEvent): void => {
      if (dragsFile(event) || isAstray(event)) {
        event.preventDefault();
      }
    };

    /**
     * @description
     * Take note that the file left an element, and the window when that was the last it was over
     *
     * @param event - The drag going out
     */
    const onLeave = (event: DragEvent): void => {
      if (dragsFile(event)) {
        depth = Math.max(0, depth - 1);
        setDragging(depth > 0 && !useDialogStore.getState().customs);
      }
    };

    /**
     * @description
     * Take what was dropped, each file for what it is, and keep the browser from opening it in place of the editor. A link that was dropped beside a field is let go.
     *
     * @param event - The drop
     */
    const onDrop = (event: DragEvent): void => {
      if (dragsFile(event) && event.dataTransfer !== null) {
        event.preventDefault();
        depth = 0;
        setDragging(false);
        // While the custom models are open a file is for them, and lands where they say it does or nowhere.
        if (useDialogStore.getState().customs) {
          return;
        }

        // Both ask for what was dropped at once: it is only there while the drop is being told of.
        if (isGameDrop(event.dataTransfer)) {
          void takeGameDrop(event.dataTransfer);
        }

        void openDroppedFiles(event.dataTransfer, isGameFile);
      }
      else if (isAstray(event)) {
        event.preventDefault();
      }
    };

    window.addEventListener("dragenter", onEnter);
    window.addEventListener("dragover", onOver);
    window.addEventListener("dragleave", onLeave);
    window.addEventListener("drop", onDrop);

    return () => {
      window.removeEventListener("dragenter", onEnter);
      window.removeEventListener("dragover", onOver);
      window.removeEventListener("dragleave", onLeave);
      window.removeEventListener("drop", onDrop);
    };
  }, []);

  return dragging;
}
