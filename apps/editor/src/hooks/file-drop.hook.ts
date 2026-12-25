import { useEffect, useState } from "react";

import { takeGameDrop } from "../core/game/game.helper.ts";
import { isGameDrop } from "../core/game/listing.helper.ts";
import { findDroppedScript, openDroppedScript } from "../core/import/source.helper.ts";
import { openDroppedProject } from "../core/project/session.helper.ts";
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
 * Take what is dropped anywhere on the window, and tell while a file is dragged over it.
 * A project file is opened, and a Pawn script is shown in the dialog that imports. A folder is taken for the game's, and so is a file with the extension of one the editor
 * reads of the game: it is read as the game's files are, in the worker.
 * A file dropped on a page is otherwise opened by the browser in place of the page, which would leave the editor.
 * While the custom models of the project are open a file is dropped on their form, and nothing is taken here.
 * What is dragged and is no file is left alone: a text dragged into a field still lands in it.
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
     * Tell the browser the file can be dropped here, which it takes from the drag being handled
     *
     * @param event - The drag moving on
     */
    const onOver = (event: DragEvent): void => {
      if (dragsFile(event)) {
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
     * Take what was dropped, as code, for the game or as a project, and keep the browser from opening it in place of the editor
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

        // What was dropped is only there to be asked about while the drop is being told of.
        const isGame = isGameDrop(event.dataTransfer);
        const script = isGame ? null : findDroppedScript(event.dataTransfer);

        if (isGame) {
          void takeGameDrop(event.dataTransfer);
        }
        else {
          void (script === null ? openDroppedProject(event.dataTransfer) : openDroppedScript(script));
        }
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
