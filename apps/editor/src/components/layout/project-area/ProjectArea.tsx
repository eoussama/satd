import type { JSX } from "react";

import { TAB_PANEL_ID } from "../../../core/consts/tab.const.ts";
import { toTabId } from "../../../core/tabs/mark.helper.ts";
import { useAtStart } from "../../../hooks/at-start.hook.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import HelpPanel from "../../help/help-panel/HelpPanel.tsx";
import SheetPanel from "../../sheet/sheet-panel/SheetPanel.tsx";
import StartPage from "../../start/start-page/StartPage.tsx";
import ToolBox from "../../tools/tool-box/ToolBox.tsx";
import StageBar from "../stage-bar/StageBar.tsx";
import Stage from "../stage/Stage.tsx";



/**
 * @description
 * What lies at the left of the side panel: the toolbox, as tall as that is, beside it the help while that is open, and then the bar with the tabs of the open projects over the stage, which has the code at its right while that is open.
 * A tab on which no project was begun yet shows the start page there, and no toolbox.
 * What is under the bar is what the tab that is on shows, and is said to be. It is the same for every tab, which each project is put on as it is gone to.
 *
 * @returns The rendered area
 */
function ProjectArea(): JSX.Element {
  const id = useProjectStore(state => state.id);
  const isAway = useProjectStore(state => state.away !== null);
  const isStart = useAtStart();

  return (
    <div className="relative flex min-w-0 flex-1">
      {!isStart && (
        <div inert={isAway} className="contents">
          <ToolBox />
        </div>
      )}

      <HelpPanel />

      <div className="flex min-w-0 flex-1 flex-col">
        <StageBar />

        <div id={TAB_PANEL_ID} role="tabpanel" aria-labelledby={toTabId(id)} inert={isAway} className="flex min-h-0 min-w-0 flex-1">
          {isStart
            ? <StartPage />
            : (
                <>
                  <Stage />
                  <SheetPanel />
                </>
              )}
        </div>
      </div>
    </div>
  );
}

export default ProjectArea;
