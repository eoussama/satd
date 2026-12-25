import type { JSX } from "react";

import { EScope } from "@satd/model";
import { BringToFront, Copy, Eye, EyeOff, Globe, Lock, LockOpen, PencilLine, SendToBack, Trash2, User } from "lucide-react";
import { useSyncExternalStore } from "react";
import { getNextScope } from "../../../core/commands/toggle-scope.command.ts";
import { SCOPE_TITLES } from "../../../core/consts/scope.const.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { useCommand } from "../../../hooks/command.hook.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useLayersStore } from "../../../state/layers.state.ts";
import CommandMenuItem from "../../generic/command-menu-item/CommandMenuItem.tsx";
import { ContextMenuContent, ContextMenuSeparator } from "../../ui/context-menu.tsx";



/**
 * @description
 * The menu of the list of layers, which a right click on a row opens: what can be done with the selected TextDraws.
 * Rename, duplicate and delete; bring to the front and send to the back; give the other scope;
 * hide or show and lock or unlock in the editor. Each item runs a command, so it is available when the command is,
 * and says the shortcut of the command. An item that undoes what is on says so: Show for what is hidden, Unlock for what is locked.
 * When the menu closes to rename, it leaves the focus to the field, which giving it back to the list would close.
 *
 * @returns The rendered menu
 */
function LayerMenu(): JSX.Element {
  const scope = useSyncExternalStore(useDocumentStore.subscribe, getNextScope);
  const hidden = useCommand(ECommand.TOGGLE_HIDDEN).active === true;
  const locked = useCommand(ECommand.TOGGLE_LOCKED).active === true;

  return (
    <ContextMenuContent finalFocus={() => useLayersStore.getState().renaming === null}>
      <CommandMenuItem command={ECommand.RENAME}>
        <PencilLine />
      </CommandMenuItem>

      <CommandMenuItem command={ECommand.DUPLICATE}>
        <Copy />
      </CommandMenuItem>

      <CommandMenuItem command={ECommand.DELETE}>
        <Trash2 />
      </CommandMenuItem>

      <ContextMenuSeparator />

      <CommandMenuItem command={ECommand.BRING_TO_FRONT}>
        <BringToFront />
      </CommandMenuItem>

      <CommandMenuItem command={ECommand.SEND_TO_BACK}>
        <SendToBack />
      </CommandMenuItem>

      <CommandMenuItem command={ECommand.TOGGLE_SCOPE} label={`Make ${SCOPE_TITLES[scope].toLowerCase()}`}>
        {scope === EScope.PLAYER ? <User /> : <Globe />}
      </CommandMenuItem>

      <ContextMenuSeparator />

      <CommandMenuItem command={ECommand.TOGGLE_HIDDEN} label={hidden ? "Show" : "Hide"}>
        {hidden ? <Eye /> : <EyeOff />}
      </CommandMenuItem>

      <CommandMenuItem command={ECommand.TOGGLE_LOCKED} label={locked ? "Unlock" : "Lock"}>
        {locked ? <LockOpen /> : <Lock />}
      </CommandMenuItem>
    </ContextMenuContent>
  );
}

export default LayerMenu;
