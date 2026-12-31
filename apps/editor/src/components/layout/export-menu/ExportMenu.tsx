import type { JSX } from "react";

import { Braces, ChevronDown, Copy, FileOutput, ImageDown, MessageSquareText } from "lucide-react";
import { readyCopies } from "../../../core/clipboard/ready.helper.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import CommandMenuItem from "../../generic/command-menu-item/CommandMenuItem.tsx";
import { Button } from "../../ui/button.tsx";
import { DropdownMenu, DropdownMenuContent, DropdownMenuSeparator, DropdownMenuTrigger } from "../../ui/dropdown-menu.tsx";



/**
 * @description
 * What takes the work out of the editor, in a menu of its own at the end of the top bar: as Pawn code, copied at once or with its options in a dialog,
 * as a picture, and as text, and beside that the guide that has an AI chat write such a text.
 * What makes the texts it copies is loaded as it opens, for the click on one of them to copy it at once.
 * It is what everything else leads up to, so its button is the one of the editor that is filled.
 *
 * @returns The rendered button and its menu
 */
function ExportMenu(): JSX.Element {
  return (
    <DropdownMenu onOpenChange={isOpen => isOpen && readyCopies()}>
      <DropdownMenuTrigger render={<Button data-tour="outcome" className="gap-1.5 pr-2 pl-2.5 text-xs font-semibold" />}>
        <FileOutput className="size-3.5" />
        Export
        <ChevronDown className="size-3.5 max-lg:hidden" />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="min-w-56" finalFocus={() => useDialogStore.getState().dialog === null}>
        <CommandMenuItem command={ECommand.COPY_AS_PAWN} label="Copy the Pawn code">
          <Copy />
        </CommandMenuItem>

        <CommandMenuItem command={ECommand.EXPORT_PAWN} label="Export to Pawn…">
          <FileOutput />
        </CommandMenuItem>

        <DropdownMenuSeparator />

        <CommandMenuItem command={ECommand.EXPORT_PICTURE} label="Export as a picture…">
          <ImageDown />
        </CommandMenuItem>

        <CommandMenuItem command={ECommand.SAVE_AS_TEXT} label="Save as text…">
          <Braces />
        </CommandMenuItem>

        <CommandMenuItem command={ECommand.COPY_GUIDE}>
          <MessageSquareText />
        </CommandMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default ExportMenu;
