import type { JSX } from "react";

import { Braces, ChevronDown, Copy, FileInput, FileOutput, FilePlus, FolderOpen, History, ImageDown, MonitorDown, PencilLine, Save, SaveAll, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { renameDocument } from "../../../core/document/document.helper.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { duplicateProject, removeProject } from "../../../core/project/manage.helper.ts";
import { findCanvas } from "../../../core/utils/focus.ts";
import { useSettledDocument } from "../../../hooks/settled-document.hook.ts";
import { useAppStore } from "../../../state/app.state.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import CommandMenuItem from "../../generic/command-menu-item/CommandMenuItem.tsx";
import RecentMenu from "../../project/recent-menu/RecentMenu.tsx";
import { Button } from "../../ui/button.tsx";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "../../ui/dropdown-menu.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";
import DocumentName from "../document-name/DocumentName.tsx";
import SupportMenu from "../support-menu/SupportMenu.tsx";



/**
 * @description
 * The document's name in the top bar, which opens the menu of what can be done with the project the document is of.
 *
 * - Projects: start a new one, open another the browser keeps, close the one that is on, or open the one again that was closed last.
 * - Files: open a project from a file, save the project to its file, or to a new one.
 * - Its work, into the editor and out of it: from Pawn code, as Pawn code, as a picture, and as text.
 * - The project being edited: rename it, which turns the name into a field in place, make a copy of it, or delete it.
 * - The editor itself: install it as an app, only where the browser offers to, and support its author.
 *
 * What has a command runs it, and shows its shortcut.
 *
 * @returns The rendered name and its menu, or the field the document is renamed in
 */
function DocumentMenu(): JSX.Element {
  const name = useSettledDocument(state => state.history.present.state.name);
  const change = useDocumentStore(state => state.change);
  const installable = useAppStore(state => state.installable);
  const [renaming, setRenaming] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const refocusRef = useRef(false);
  const renamesRef = useRef(false);

  // The focus goes back to the name once the field that had it is gone.
  useEffect(() => {
    if (!renaming && refocusRef.current) {
      refocusRef.current = false;
      triggerRef.current?.focus();
    }
  }, [renaming]);

  /**
   * @description
   * Close the field the document is renamed in.
   * A field that was given up on had the focus, which goes back to the name.
   * A field that was left has given the focus to what was clicked, or to the canvas, and it stays there.
   *
   * @param left - Whether the field was left for something else
   */
  const onClose = (left: boolean): void => {
    refocusRef.current = !left;
    renamesRef.current = false;
    setRenaming(false);
  };

  /**
   * @description
   * Open the field the document is renamed in.
   * The menu is told that it closes for the field, so that it leaves the focus to it:
   * a menu gives the focus back to what had it before, which would close the field as it opens.
   */
  const onRename = (): void => {
    renamesRef.current = true;
    setRenaming(true);
  };

  /**
   * @description
   * Tell the menu as it closes whether to give the focus back to the name. It is not to when what was picked opened
   * the field the document is renamed in, or a dialog, which has the focus then.
   *
   * @returns True if the focus is to go back, false if it stays where it went
   */
  const onFinalFocus = (): boolean => !renamesRef.current && useDialogStore.getState().dialog === null;

  /**
   * @description
   * Rename the document, as one step, and close the field. A name taken with Enter gives the keys back to the canvas.
   *
   * @param next - The name as it was typed
   * @param left - Whether the field was left for something else
   */
  const onCommit = (next: string, left: boolean): void => {
    change("Rename document", document => renameDocument(document, next));

    if (!left) {
      findCanvas()?.focus({ preventScroll: true });
    }

    onClose(true);
  };

  if (renaming) {
    return <DocumentName name={name} onCommit={onCommit} onCancel={() => onClose(false)} />;
  }

  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger
          render={(
            <DropdownMenuTrigger
              render={<Button ref={triggerRef} variant="ghost" className="max-w-64 min-w-12 shrink gap-1 px-2 text-foreground" />}
            />
          )}
        >
          <span className="sr-only">Document</span>
          <span className="truncate">{name}</span>
          <ChevronDown className="size-3.5 text-muted-foreground" />
        </TooltipTrigger>

        <TooltipContent>Document menu</TooltipContent>
      </Tooltip>

      <DropdownMenuContent className="min-w-56" finalFocus={onFinalFocus}>
        <CommandMenuItem command={ECommand.NEW_PROJECT}>
          <FilePlus />
        </CommandMenuItem>

        <RecentMenu />

        <CommandMenuItem command={ECommand.CLOSE_PROJECT}>
          <X />
        </CommandMenuItem>

        <CommandMenuItem command={ECommand.REOPEN_PROJECT}>
          <History />
        </CommandMenuItem>

        <DropdownMenuSeparator />

        <CommandMenuItem command={ECommand.OPEN_FILE} label="Open file…">
          <FolderOpen />
        </CommandMenuItem>

        <CommandMenuItem command={ECommand.SAVE_FILE}>
          <Save />
        </CommandMenuItem>

        <CommandMenuItem command={ECommand.SAVE_FILE_AS} label="Save file as…">
          <SaveAll />
        </CommandMenuItem>

        <DropdownMenuSeparator />

        <CommandMenuItem command={ECommand.IMPORT_PAWN} label="Import from Pawn…">
          <FileInput />
        </CommandMenuItem>

        <CommandMenuItem command={ECommand.EXPORT_PAWN} label="Export to Pawn…">
          <FileOutput />
        </CommandMenuItem>

        <CommandMenuItem command={ECommand.EXPORT_PICTURE} label="Export as a picture…">
          <ImageDown />
        </CommandMenuItem>

        <CommandMenuItem command={ECommand.SAVE_AS_TEXT} label="Save as text…">
          <Braces />
        </CommandMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem onClick={onRename}>
          <PencilLine />
          Rename
        </DropdownMenuItem>

        <DropdownMenuItem onClick={() => void duplicateProject()}>
          <Copy />
          Duplicate
        </DropdownMenuItem>

        <DropdownMenuItem variant="destructive" onClick={() => void removeProject()}>
          <Trash2 />
          Delete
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

export default DocumentMenu;
