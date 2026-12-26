import type { JSX } from "react";

import { TAB_PANEL_ID } from "../../../core/consts/tab.const.ts";
import { toTabId } from "../../../core/tabs/mark.helper.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import SheetPanel from "../../sheet/sheet-panel/SheetPanel.tsx";
import ToolBox from "../../tools/tool-box/ToolBox.tsx";
import StageBar from "../stage-bar/StageBar.tsx";
import Stage from "../stage/Stage.tsx";



/**
 * @description
 * What lies between the panels: the stage with the toolbox at its left edge, over it the bar with the tabs of the open projects, and at its right the code while that is open.
 * All of it is what the tab that is on shows, and is said to be. It is the same for every tab, which each project is put on as it is gone to.
 *
 * @returns The rendered area
 */
function ProjectArea(): JSX.Element {
  const id = useProjectStore(state => state.id);
  const isAway = useProjectStore(state => state.away !== null);

  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <StageBar />

      <div id={TAB_PANEL_ID} role="tabpanel" aria-labelledby={toTabId(id)} inert={isAway} className="flex min-h-0 min-w-0 flex-1">
        <ToolBox />
        <Stage />
        <SheetPanel />
      </div>
    </div>
  );
}

export default ProjectArea;
