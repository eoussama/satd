import type { JSX } from "react";

import { t } from "@satd/language";
import { Braces, ChevronDown, Copy, FileOutput, ImageDown, Link, LockKeyhole, MessageSquareText } from "lucide-react";
import { readyCopies } from "../../../core/clipboard/ready.helper.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { useAtStart } from "../../../hooks/at-start.hook.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import CommandMenuItem from "../../generic/command-menu-item/CommandMenuItem.tsx";
import { Button } from "../../ui/button.tsx";
import { DropdownMenu, DropdownMenuContent, DropdownMenuSeparator, DropdownMenuTrigger } from "../../ui/dropdown-menu.tsx";



/**
 * @description
 * What takes the work out of the editor, in a menu of its own at the end of the top bar: as Pawn code, copied at once or with its options in a dialog,
 * as a link that opens the screen elsewhere, as a picture, and as text, and beside that the guide that has an AI chat write such a text.
 * What makes the texts it copies is loaded as it opens, for the click on one of them to copy it at once.
 * It is what everything else leads up to, so its button is the one of the editor that is filled.
 *
 * @returns The rendered button and its menu
 */
function ExportMenu(): JSX.Element {
  const isStart = useAtStart();

  return (
    <DropdownMenu onOpenChange={isOpen => isOpen && readyCopies()}>
      <DropdownMenuTrigger disabled={isStart} render={<Button data-tour="outcome" className="gap-1.5 pe-2 ps-2.5 text-xs font-semibold" />}>
        <FileOutput className="size-3.5" />
        {t("layout.exportMenu.export")}
        <ChevronDown className="size-3.5 max-lg:hidden" />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="min-w-56" finalFocus={() => useDialogStore.getState().dialog === null}>
        <CommandMenuItem command={ECommand.COPY_AS_PAWN}>
          <Copy />
        </CommandMenuItem>

        <CommandMenuItem command={ECommand.EXPORT_PAWN} label={`${t("common.exportToPawn")}…`}>
          <FileOutput />
        </CommandMenuItem>

        <DropdownMenuSeparator />

        <CommandMenuItem command={ECommand.COPY_LINK}>
          <Link />
        </CommandMenuItem>

        <CommandMenuItem command={ECommand.COPY_LOCKED_LINK} label={`${t("link.copyLinkWithAPassword")}…`}>
          <LockKeyhole />
        </CommandMenuItem>

        <DropdownMenuSeparator />

        <CommandMenuItem command={ECommand.EXPORT_PICTURE} label={`${t("common.exportAsAPicture")}…`}>
          <ImageDown />
        </CommandMenuItem>

        <CommandMenuItem command={ECommand.SAVE_AS_TEXT} label={`${t("commands.saveAsText")}…`}>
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
