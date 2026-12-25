import type { JSX } from "react";

import type { TArrangeCommand } from "../../../core/consts/arrange.const.ts";

import { EScope } from "@satd/model";
import { ClipboardPaste, Copy, CopyPlus, Eye, EyeOff, Globe, Layers, Lock, LockOpen, PencilLine, Scissors, TextCursor, Trash2, User } from "lucide-react";
import { useSyncExternalStore } from "react";
import { getNextScope } from "../../../core/commands/toggle-scope.command.ts";
import { ALIGN_IDS, DISTRIBUTE_IDS, FLIP_IDS, ORDER_IDS } from "../../../core/consts/arrange.const.ts";
import { SCOPE_TITLES } from "../../../core/consts/scope.const.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { useCommand } from "../../../hooks/command.hook.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { DropdownMenuSeparator, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger } from "../../ui/dropdown-menu.tsx";
import ArrangeIcon from "../arrange-icon/ArrangeIcon.tsx";
import CommandMenuCheckboxItem from "../command-menu-checkbox-item/CommandMenuCheckboxItem.tsx";
import CommandMenuItem from "../command-menu-item/CommandMenuItem.tsx";



/**
 * @description
 * Render an item for each of some commands, with its icon
 *
 * @param commands - The ids of the commands
 * @returns The rendered items
 */
function toItems(commands: ReadonlyArray<TArrangeCommand>): ReadonlyArray<JSX.Element> {
  return commands.map(command => (
    <CommandMenuItem key={command} command={command}>
      <ArrangeIcon command={command} />
    </CommandMenuItem>
  ));
}

/**
 * @description
 * The items of a menu for what can be done with the selected TextDraws. They are the same in the Edit menu of the top bar,
 * in the menu of the canvas and in the one of the list of layers.
 *
 * - Cut, copy, paste, duplicate and delete.
 * - Edit the text of one, and rename it.
 * - Move them in the order of their scope, align and distribute them, and mirror pictures, each in a menu of its own.
 * - Give the other scope, hide or show and lock or unlock in the editor.
 *
 * Each item runs a command, so it is available when the command is, and says the shortcut of the command.
 * An item that undoes what is on says so: Show for what is hidden, Unlock for what is locked.
 *
 * @returns The rendered items
 */
function EditItems(): JSX.Element {
  const scope = useSyncExternalStore(useDocumentStore.subscribe, getNextScope);
  const hidden = useCommand(ECommand.TOGGLE_HIDDEN).active === true;
  const locked = useCommand(ECommand.TOGGLE_LOCKED).active === true;

  return (
    <>
      <CommandMenuItem command={ECommand.CUT}>
        <Scissors />
      </CommandMenuItem>

      <CommandMenuItem command={ECommand.COPY}>
        <Copy />
      </CommandMenuItem>

      <CommandMenuItem command={ECommand.PASTE}>
        <ClipboardPaste />
      </CommandMenuItem>

      <CommandMenuItem command={ECommand.DUPLICATE}>
        <CopyPlus />
      </CommandMenuItem>

      <CommandMenuItem command={ECommand.DELETE}>
        <Trash2 />
      </CommandMenuItem>

      <DropdownMenuSeparator />

      <CommandMenuItem command={ECommand.EDIT_TEXT}>
        <TextCursor />
      </CommandMenuItem>

      <CommandMenuItem command={ECommand.RENAME}>
        <PencilLine />
      </CommandMenuItem>

      <DropdownMenuSeparator />

      <DropdownMenuSub>
        <DropdownMenuSubTrigger>
          <Layers />
          Order
        </DropdownMenuSubTrigger>

        <DropdownMenuSubContent>
          {toItems(ORDER_IDS)}
        </DropdownMenuSubContent>
      </DropdownMenuSub>

      <DropdownMenuSub>
        <DropdownMenuSubTrigger>
          <ArrangeIcon command={ECommand.ALIGN_LEFT} />
          Align
        </DropdownMenuSubTrigger>

        <DropdownMenuSubContent>
          {toItems(ALIGN_IDS)}
          <DropdownMenuSeparator />
          {toItems(DISTRIBUTE_IDS)}
          <DropdownMenuSeparator />
          <CommandMenuCheckboxItem command={ECommand.TOGGLE_ALIGN_TARGET} />
        </DropdownMenuSubContent>
      </DropdownMenuSub>

      <DropdownMenuSub>
        <DropdownMenuSubTrigger>
          <ArrangeIcon command={ECommand.FLIP_HORIZONTALLY} />
          Flip
        </DropdownMenuSubTrigger>

        <DropdownMenuSubContent>
          {toItems(FLIP_IDS)}
        </DropdownMenuSubContent>
      </DropdownMenuSub>

      <DropdownMenuSeparator />

      <CommandMenuItem command={ECommand.TOGGLE_SCOPE} label={`Make ${SCOPE_TITLES[scope].toLowerCase()}`}>
        {scope === EScope.PLAYER ? <User /> : <Globe />}
      </CommandMenuItem>

      <CommandMenuItem command={ECommand.TOGGLE_HIDDEN} label={hidden ? "Show" : "Hide"}>
        {hidden ? <Eye /> : <EyeOff />}
      </CommandMenuItem>

      <CommandMenuItem command={ECommand.TOGGLE_LOCKED} label={locked ? "Unlock" : "Lock"}>
        {locked ? <LockOpen /> : <Lock />}
      </CommandMenuItem>
    </>
  );
}

export default EditItems;
