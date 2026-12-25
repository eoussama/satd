import type { JSX } from "react";

import { ChevronDown, PencilLine, Type } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { renameDocument } from "../../../core/document/document.helper.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import CommandMenuItem from "../../generic/command-menu-item/CommandMenuItem.tsx";
import { Button } from "../../ui/button.tsx";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "../../ui/dropdown-menu.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";
import DocumentName from "../document-name/DocumentName.tsx";



/**
 * @description
 * The document's name in the top bar, which opens the menu of what can be done with the document:
 * add a TextDraw to it, and rename it. Renaming turns the name into a field, in place.
 *
 * @returns The rendered name and its menu, or the field the document is renamed in
 */
function DocumentMenu(): JSX.Element {
  const name = useDocumentStore(state => state.history.present.state.name);
  const change = useDocumentStore(state => state.change);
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
   * A field closed from the keyboard had the focus, which goes back to the name.
   * A field that was left has given the focus to what was clicked, and it stays there.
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
   * Rename the document, as one step, and close the field
   *
   * @param next - The name as it was typed
   * @param left - Whether the field was left for something else
   */
  const onCommit = (next: string, left: boolean): void => {
    change("Rename document", document => renameDocument(document, next));
    onClose(left);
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
              render={<Button ref={triggerRef} variant="ghost" className="max-w-64 gap-1 px-2 text-foreground" />}
            />
          )}
        >
          <span className="sr-only">Document</span>
          <span className="truncate">{name}</span>
          <ChevronDown className="size-3.5 text-muted-foreground" />
        </TooltipTrigger>

        <TooltipContent>Document menu</TooltipContent>
      </Tooltip>

      <DropdownMenuContent finalFocus={() => !renamesRef.current}>
        <CommandMenuItem command={ECommand.NEW_TEXTDRAW}>
          <Type />
        </CommandMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem onClick={onRename}>
          <PencilLine />
          Rename
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default DocumentMenu;
