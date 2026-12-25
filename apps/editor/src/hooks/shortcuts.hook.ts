import { useLayoutEffect } from "react";

import { runKeyPress } from "../core/commands/shortcut.helper.ts";
import { KEYMAP } from "../core/consts/keymap.const.ts";
import { getPlatform } from "../core/utils/platform.ts";



/**
 * @description
 * Listen for key presses anywhere in the window, and run the command each one stands for.
 * It is used once, at the top of the editor: the one place keys become commands.
 * The window hears a press after everything it was pressed on, so whatever handles a key itself comes first.
 * It listens from before the editor is first painted, so there is no moment when the editor shows and its shortcuts do nothing.
 */
export function useShortcuts(): void {
  useLayoutEffect(() => {
    /**
     * @description
     * Run the command a key press stands for
     *
     * @param event - The key press
     */
    const onKeyDown = (event: KeyboardEvent): void => {
      runKeyPress(event, KEYMAP, getPlatform());
    };

    window.addEventListener("keydown", onKeyDown);

    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
}
