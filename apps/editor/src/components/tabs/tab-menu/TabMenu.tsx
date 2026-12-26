import type { JSX } from "react";

import { ArrowLeftToLine, ArrowRightToLine, Copy, History, PencilLine, X } from "lucide-react";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { duplicateProject } from "../../../core/project/manage.helper.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import { useTabsStore } from "../../../state/tabs.state.ts";
import CommandMenuItem from "../../generic/command-menu-item/CommandMenuItem.tsx";
import { ContextMenuContent, ContextMenuItem, ContextMenuSeparator } from "../../ui/context-menu.tsx";



/**
 * @description
 * The menu of the strip of tabs, which a right click on a tab opens once its project is on: what can be done with the tab and its project.
 * When it closes to rename the project it leaves the focus to the field.
 *
 * @returns The rendered menu
 */
function TabMenu(): JSX.Element {
  const isAway = useProjectStore(state => state.away !== null);

  return (
    <ContextMenuContent aria-label="Open projects" finalFocus={() => !useTabsStore.getState().renaming}>
      <ContextMenuItem disabled={isAway} onClick={() => useTabsStore.getState().rename(true)}>
        <PencilLine />
        Rename
      </ContextMenuItem>
      <ContextMenuItem disabled={isAway} onClick={() => void duplicateProject()}>
        <Copy />
        Duplicate
      </ContextMenuItem>
      <ContextMenuSeparator />
      <CommandMenuItem command={ECommand.MOVE_TAB_LEFT}>
        <ArrowLeftToLine />
      </CommandMenuItem>
      <CommandMenuItem command={ECommand.MOVE_TAB_RIGHT}>
        <ArrowRightToLine />
      </CommandMenuItem>
      <ContextMenuSeparator />
      <CommandMenuItem command={ECommand.CLOSE_PROJECT}>
        <X />
      </CommandMenuItem>
      <CommandMenuItem command={ECommand.CLOSE_OTHERS}>
        <span className="size-4" />
      </CommandMenuItem>
      <CommandMenuItem command={ECommand.REOPEN_PROJECT}>
        <History />
      </CommandMenuItem>
    </ContextMenuContent>
  );
}

export default TabMenu;
