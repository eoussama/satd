import type { JSX } from "react";

import { t } from "@satd/language";
import { ArrowLeftToLine, ArrowRightToLine, Copy, History, PencilLine, Pin, PinOff, X } from "lucide-react";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { duplicateProject } from "../../../core/project/manage.helper.ts";
import { useAtStart } from "../../../hooks/at-start.hook.ts";
import { useCommand } from "../../../hooks/command.hook.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import { useTabsStore } from "../../../state/tabs.state.ts";
import CommandMenuItem from "../../generic/command-menu-item/CommandMenuItem.tsx";
import { ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuShortcut } from "../../ui/context-menu.tsx";



/**
 * @description
 * The menu of the strip of tabs, which a right click on a tab opens once its project is on: pinning it, what can be done with its project,
 * where it stands, and what closes it or the others: all of them, those on either side and those that are saved. The pinned ones stay whatever is picked.
 * When it closes to rename the project it leaves the focus to the field.
 *
 * @returns The rendered menu
 */
function TabMenu(): JSX.Element {
  const isStart = useAtStart();
  const isAway = useProjectStore(state => state.away !== null) || isStart;
  const isPinned = useCommand(ECommand.PIN_TAB).active === true;

  return (
    <ContextMenuContent aria-label={t("common.openProjects")} className="min-w-56" finalFocus={() => !useTabsStore.getState().renaming}>
      <CommandMenuItem command={ECommand.PIN_TAB} label={isPinned ? t("tabs.tabMenu.unpin") : t("tabs.tabMenu.pin")}>
        {isPinned ? <PinOff /> : <Pin />}
      </CommandMenuItem>

      <ContextMenuItem disabled={isAway} onClick={() => useTabsStore.getState().rename(true)}>
        <PencilLine />
        {t("common.rename")}
        <ContextMenuShortcut>F2</ContextMenuShortcut>
      </ContextMenuItem>

      <ContextMenuItem disabled={isAway} onClick={() => void duplicateProject()}>
        <Copy />
        {t("common.duplicate")}
      </ContextMenuItem>

      <ContextMenuSeparator />

      <CommandMenuItem command={ECommand.MOVE_TAB_LEFT} label={t("tabs.tabMenu.moveLeft")}>
        <ArrowLeftToLine className="rtl:-scale-x-100" />
      </CommandMenuItem>

      <CommandMenuItem command={ECommand.MOVE_TAB_RIGHT} label={t("tabs.tabMenu.moveRight")}>
        <ArrowRightToLine className="rtl:-scale-x-100" />
      </CommandMenuItem>

      <ContextMenuSeparator />

      <CommandMenuItem command={ECommand.CLOSE_PROJECT} label={t("common.close")}>
        <X />
      </CommandMenuItem>

      <CommandMenuItem command={ECommand.CLOSE_OTHERS} label={t("tabs.closeAllOthers")}>
        <span className="size-4" />
      </CommandMenuItem>

      <CommandMenuItem command={ECommand.CLOSE_LEFT} label={t("tabs.closeAllToTheLeft")}>
        <span className="size-4" />
      </CommandMenuItem>

      <CommandMenuItem command={ECommand.CLOSE_RIGHT} label={t("tabs.closeAllToTheRight")}>
        <span className="size-4" />
      </CommandMenuItem>

      <CommandMenuItem command={ECommand.CLOSE_SAVED} label={t("tabs.closeAllSaved")}>
        <span className="size-4" />
      </CommandMenuItem>

      <ContextMenuSeparator />

      <CommandMenuItem command={ECommand.REOPEN_PROJECT} label={t("tabs.tabMenu.reopenClosed")}>
        <History />
      </CommandMenuItem>
    </ContextMenuContent>
  );
}

export default TabMenu;
