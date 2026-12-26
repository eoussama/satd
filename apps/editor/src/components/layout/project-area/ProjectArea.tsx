import type { JSX } from "react";

import { TAB_PANEL_ID } from "../../../core/consts/tab.const.ts";
import { toTabId } from "../../../core/tabs/mark.helper.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import { useTabsStore } from "../../../state/tabs.state.ts";
import TabStrip from "../../tabs/tab-strip/TabStrip.tsx";
import Stage from "../stage/Stage.tsx";



/**
 * @description
 * What lies between the panels: the stage, and over it the strip of tabs while several projects are open. The stage is what the tab that is on shows,
 * and is said to be. It is the same one for every tab, which each project is put on as it is gone to.
 *
 * @returns The rendered area
 */
function ProjectArea(): JSX.Element {
  const isTabbed = useTabsStore(state => state.tabs.length > 1);
  const id = useProjectStore(state => state.id);
  const isAway = useProjectStore(state => state.away !== null);

  return (
    <div className="flex min-w-0 flex-1 flex-col">
      {isTabbed && <TabStrip />}
      <div
        id={TAB_PANEL_ID}
        role={isTabbed ? "tabpanel" : undefined}
        aria-labelledby={isTabbed ? toTabId(id) : undefined}
        inert={isAway}
        className="flex min-h-0 min-w-0 flex-1"
      >
        <Stage />
      </div>
    </div>
  );
}

export default ProjectArea;
