import { useLayoutEffect } from "react";

import { holdShortcuts } from "../core/ahead/ahead.helper.ts";
import { announceCommand } from "../core/announce/command.helper.ts";
import { isOwnShortcut, runKeyPress, undoesElsewhere } from "../core/commands/shortcut.helper.ts";
import { STAGE_TOOLS } from "../core/consts/tool.const.ts";
import { isCovered } from "../core/dialog/dialog.helper.ts";
import { getKeymap } from "../core/shortcuts/keymap.helper.ts";
import { forgetHeldTool, holdTool, letGoOfTool, readTaken } from "../core/tool/stage-tool.helper.ts";
import { watchAltKey } from "../core/utils/alt-key.ts";
import { pressesItself } from "../core/utils/keyboard.ts";
import { getPlatform } from "../core/utils/platform.ts";
import { useDialogStore } from "../state/dialog.state.ts";
import { useProjectStore } from "../state/project.state.ts";
import { useSettingsStore } from "../state/settings.state.ts";



/**
 * @description
 * Listen for key presses anywhere in the window, and run the command each one stands for in the keymap in force,
 * which is read at each press: a shortcut the user has just changed runs its command at the next one.
 * It is used once, at the top of the editor: the one place keys become commands.
 * The window hears a press after everything it was pressed on, so whatever handles a key itself comes first.
 * A switch comes after the window instead: a click leaves the focus on it, and the shortcut that is pressed next would switch it back.
 * Nothing runs while the editor asks something, and while another window has the project that is on only what goes to another one does.
 * While a dialog is open, what is pressed on a toast beside it does nothing to what lies under it.
 * It listens from before the editor is first painted, so there is no moment when the editor shows and its shortcuts do nothing.
 * What a shortcut does to the view is told to a screen reader, since the control that shows it does not have the focus.
 * A tool that draws nothing is there for as long as its shortcut is held, once something was done with it, and what there was before it comes back then.
 * It also keeps the browser's own undo in the field that has the focus, which a browser otherwise takes on to another field,
 * and the menus of the browser shut when Alt was held for a drag.
 * Whatever holds keys for something that is on its way is told which of them are shortcuts, so that those wait for their turn as well.
 */
export function useShortcuts(): void {
  useLayoutEffect(() => {
    /**
     * @description
     * Run the command a key press stands for
     *
     * @param event - The key press
     */
    const run = (event: KeyboardEvent): void => {
      const keymap = getKeymap(useSettingsStore.getState().settings.shortcuts);
      const taken = readTaken();
      const dialogs = useDialogStore.getState();
      const command = runKeyPress(event, keymap, getPlatform(), dialogs.question !== null, useProjectStore.getState().away !== null, isCovered(dialogs));
      const held = STAGE_TOOLS.find(tool => tool.command === command?.id);

      if (command !== null) {
        announceCommand(command);
      }

      if (held !== undefined) {
        holdTool(held.tool, event.code, taken);
      }
    };

    /**
     * @description
     * Hear of a key before the switch it is pressed on does
     *
     * @param event - The key press, on its way to what it is pressed on
     */
    const onKeyDownFirst = (event: KeyboardEvent): void => {
      if (pressesItself(event.target)) {
        run(event);
      }
    };

    /**
     * @description
     * Hear of a key after everything else that it is pressed on did
     *
     * @param event - The key press
     */
    const onKeyDown = (event: KeyboardEvent): void => {
      if (!pressesItself(event.target)) {
        run(event);
      }
    };

    /**
     * @description
     * Keep the browser from undoing or redoing what was typed in another field than the one that has the focus
     *
     * @param event - What the browser is about to do to a field
     */
    const onBeforeInput = (event: InputEvent): void => {
      if (undoesElsewhere(event)) {
        event.preventDefault();
      }
    };

    window.addEventListener("keydown", onKeyDownFirst, true);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", letGoOfTool, true);
    window.addEventListener("blur", forgetHeldTool);
    window.addEventListener("beforeinput", onBeforeInput, true);

    const unwatch = watchAltKey();
    const forget = holdShortcuts(press => isOwnShortcut(press, getKeymap(useSettingsStore.getState().settings.shortcuts), getPlatform()));

    return () => {
      unwatch();
      forget();
      window.removeEventListener("keydown", onKeyDownFirst, true);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", letGoOfTool, true);
      window.removeEventListener("blur", forgetHeldTool);
      window.removeEventListener("beforeinput", onBeforeInput, true);
    };
  }, []);
}
