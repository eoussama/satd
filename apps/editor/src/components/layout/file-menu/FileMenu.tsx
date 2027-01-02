import type { JSX } from "react";

import { t } from "@satd/language";
import { ChevronDown, Copy, FileInput, FilePlus, FolderOpen, LayoutTemplate, MonitorDown, PencilLine, Save, SaveAll, Trash2, X } from "lucide-react";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { duplicateProject, removeProject } from "../../../core/project/manage.helper.ts";
import { toProjectWord } from "../../../core/project/rename.helper.ts";
import { useAtStart } from "../../../hooks/at-start.hook.ts";
import { useAppStore } from "../../../state/app.state.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import { useTabsStore } from "../../../state/tabs.state.ts";
import CommandMenuItem from "../../generic/command-menu-item/CommandMenuItem.tsx";
import RecentMenu from "../../project/recent-menu/RecentMenu.tsx";
import { Button } from "../../ui/button.tsx";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "../../ui/dropdown-menu.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";
import SupportMenu from "../support-menu/SupportMenu.tsx";



/**
 * @description
 * The File menu of the top bar.
 *
 * - What a project comes from: a new one, or a file.
 * - What it is saved to: its file, or a new one.
 * - Work that comes in from Pawn code. What goes out has a menu of its own, the one of Export.
 * - The projects the browser keeps, and the one that was closed last.
 * - The project or the prefab that is on: rename it, which turns its name into a field on its tab, make a copy of it, close it or delete it.
 * - The editor itself: install it as an app, only where the browser offers to, and support its author.
 *
 * What has a command runs it, and shows its shortcut.
 *
 * @returns The rendered button and its menu
 */
function FileMenu(): JSX.Element {
  const installable = useAppStore(state => state.installable);
  const word = useProjectStore(toProjectWord);

  /**
   * @description
   * Tell the menu as it closes whether to give the focus back to its button. It is not to when what was picked opened
   * the field the project is renamed in, or a dialog, which has the focus then.
   *
   * @returns True if the focus is to go back, false if it stays where it went
   */
  const onFinalFocus = (): boolean => !useTabsStore.getState().renaming && useDialogStore.getState().dialog === null;

  const isStart = useAtStart();

  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger render={<DropdownMenuTrigger render={<Button variant="ghost" className="gap-1 px-2 text-foreground" />} />}>
          {t("common.file")}
          <ChevronDown className="size-3.5 text-muted-foreground max-lg:hidden" />
        </TooltipTrigger>

        <TooltipContent>{t("common.fileMenu")}</TooltipContent>
      </Tooltip>

      <DropdownMenuContent className="min-w-56" finalFocus={onFinalFocus}>
        <CommandMenuItem command={ECommand.NEW_PROJECT}>
          <FilePlus />
        </CommandMenuItem>

        <CommandMenuItem command={ECommand.OPEN_FILE} label={`${t("common.openFile")}…`}>
          <FolderOpen />
        </CommandMenuItem>

        <DropdownMenuSeparator />

        <CommandMenuItem command={ECommand.SAVE_FILE}>
          <Save />
        </CommandMenuItem>

        <CommandMenuItem command={ECommand.SAVE_FILE_AS} label={`${t("commands.saveFileAs")}…`}>
          <SaveAll />
        </CommandMenuItem>

        <CommandMenuItem command={ECommand.SAVE_AS_TEMPLATE}>
          <LayoutTemplate />
        </CommandMenuItem>

        <DropdownMenuSeparator />

        <CommandMenuItem command={ECommand.IMPORT_PAWN} label={`${t("common.importFromPawn")}…`}>
          <FileInput />
        </CommandMenuItem>

        <DropdownMenuSeparator />

        <RecentMenu />

        <CommandMenuItem command={ECommand.REOPEN_PROJECT}>
          <span className="size-4" />
        </CommandMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem disabled={isStart} onClick={() => useTabsStore.getState().rename(true)}>
          <PencilLine />
          {t(word === "prefab" ? "project.renamePrefab" : "project.renameProject")}
        </DropdownMenuItem>

        <DropdownMenuItem disabled={isStart} onClick={() => void duplicateProject()}>
          <Copy />
          {t(word === "prefab" ? "project.duplicatePrefab" : "project.duplicateProject")}
        </DropdownMenuItem>

        <CommandMenuItem command={ECommand.CLOSE_PROJECT}>
          <X />
        </CommandMenuItem>

        <DropdownMenuItem variant="destructive" disabled={isStart} onClick={() => void removeProject()}>
          <Trash2 />
          {t(word === "prefab" ? "project.deletePrefab" : "project.deleteProject")}
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        {installable && (
          <CommandMenuItem command={ECommand.INSTALL}>
            <MonitorDown />
          </CommandMenuItem>
        )}

        <SupportMenu />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default FileMenu;
