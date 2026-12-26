import type { JSX } from "react";

import { CircleCheck } from "lucide-react";
import { ELayersTab } from "../../../core/enums/layers-tab.enum.ts";
import { EPanel } from "../../../core/enums/panel.enum.ts";
import { countIssues, formatIssueCount, getWorstSeverity } from "../../../core/issues/issue.helper.ts";
import { useIssuesStore } from "../../../state/issues.state.ts";
import { useLayersStore } from "../../../state/layers.state.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import IssueMark from "../../layers/issue-mark/IssueMark.tsx";
import { Button } from "../../ui/button.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * The count of issues in the status bar: how many things the game or the server would refuse, drop or distort
 * in the document, with the mark of the worst of them, or a check when there is none.
 * A click on it shows the list of issues, in the layers panel, which is opened for it.
 *
 * @returns The rendered count
 */
function IssueCount(): JSX.Element {
  const count = useIssuesStore(state => countIssues(state.issues));
  const severity = useIssuesStore(state => getWorstSeverity(state.issues));

  /**
   * @description
   * Show the list of issues, and open the panel it is in when that is collapsed
   */
  const onShow = (): void => {
    const { settings, togglePanel } = useSettingsStore.getState();

    if (settings.panels[EPanel.LAYERS].collapsed) {
      togglePanel(EPanel.LAYERS);
    }

    useLayersStore.getState().showTab(ELayersTab.ISSUES);
  };

  return (
    <Tooltip>
      <TooltipTrigger
        render={<Button variant="ghost" size="sm" className="gap-1 px-1.5 font-normal tabular-nums" onClick={onShow} />}
      >
        {severity === null ? <CircleCheck className="size-3.5" /> : <IssueMark severity={severity} />}
        {formatIssueCount(count)}
      </TooltipTrigger>

      <TooltipContent side="top">Show the issues</TooltipContent>
    </Tooltip>
  );
}

export default IssueCount;
