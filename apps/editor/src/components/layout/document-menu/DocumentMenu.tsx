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
  const renamedRef = useRef(false);

  // The focus goes back to the name once the field it was renamed in is gone.
  useEffect(() => {
    if (!renaming && renamedRef.current) {
      renamedRef.current = false;
      triggerRef.current?.focus();
    }
  }, [renaming]);

  /**
   * @description
   * Open the field the document is renamed in
   */
  const onRename = (): void => {
    renamedRef.current = true;
    setRenaming(true);
  };

  /**
   * @description
   * Rename the document, as one step, and close the field
   *
   * @param next - The name as it was typed
   */
  const onCommit = (next: string): void => {
    change("Rename document", document => renameDocument(document, next));
    setRenaming(false);
  };

  if (renaming) {
    return <DocumentName name={name} onCommit={onCommit} onCancel={() => setRenaming(false)} />;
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

      <DropdownMenuContent>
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
