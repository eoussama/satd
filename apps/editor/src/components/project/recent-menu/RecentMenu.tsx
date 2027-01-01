import type { JSX } from "react";

import { t } from "@satd/language";
import { History } from "lucide-react";
import { useState } from "react";
import { listPlain } from "../../../core/prefab/plain.helper.ts";
import { switchProject } from "../../../core/project/manage.helper.ts";
import { formatAge, formatCount } from "../../../core/project/time.helper.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import { useTabsStore } from "../../../state/tabs.state.ts";
import { DropdownMenuItem, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger } from "../../ui/dropdown-menu.tsx";



/**
 * @description
 * The projects the browser keeps, as a submenu of the File menu: every project but the one being edited, and no prefab,
 * the one edited last first, each with how many TextDraws it has and how long ago it was edited, or that it is open.
 * Picking one opens it on a tab of its own, or goes to the one it has. With no other project the submenu says so.
 * How long ago is counted from when the menu opens, which is when the submenu is made.
 *
 * @returns The rendered submenu
 */
function RecentMenu(): JSX.Element {
  const id = useProjectStore(state => state.id);
  const projects = useProjectStore(state => state.projects);
  const tabs = useTabsStore(state => state.tabs);
  const others = listPlain(projects).filter(project => project.id !== id);
  const [now] = useState(() => Date.now());

  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>
        <History />
        {t("project.recentMenu.openRecent")}
      </DropdownMenuSubTrigger>

      <DropdownMenuSubContent className="max-h-80 w-64">
        {others.map(project => (
          <DropdownMenuItem key={project.id} className="h-auto flex-col items-start gap-0 py-1" onClick={() => void switchProject(project.id)}>
            <span className="max-w-full truncate">{project.name}</span>
            <span className="text-xs text-muted-foreground tabular-nums group-data-highlighted/dropdown-menu-item:text-accent-foreground/80">
              {`${formatCount(project.count)} · ${tabs.some(tab => tab.id === project.id) ? t("project.recentMenu.open") : formatAge(project.updatedAt, now)}`}
            </span>
          </DropdownMenuItem>
        ))}

        {others.length === 0 && <DropdownMenuItem disabled>{t("project.noOtherProject")}</DropdownMenuItem>}
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}

export default RecentMenu;
