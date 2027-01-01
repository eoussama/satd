import type { JSX } from "react";

import { t } from "@satd/language";
import { CircleCheck } from "lucide-react";
import { ELayersTab } from "../../../core/enums/layers-tab.enum.ts";
import { countIssues, formatIssueCount, getWorstSeverity } from "../../../core/issues/issue.helper.ts";
import { showLayersTab } from "../../../core/panel/half.helper.ts";
import { useIssuesStore } from "../../../state/issues.state.ts";
import IssueMark from "../../layers/issue-mark/IssueMark.tsx";
import { Button } from "../../ui/button.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * The count of issues in the status bar: how many things the game or the server would refuse, drop or distort
 * in the document, with the mark of the worst of them, or a check when there is none.
 * A click on it shows the list of issues, beside that of the layers in the side panel, which is opened for it.
 *
 * @returns The rendered count
 */
function IssueCount(): JSX.Element {
  const count = useIssuesStore(state => countIssues(state.issues));
  const severity = useIssuesStore(state => getWorstSeverity(state.issues));

  return (
    <Tooltip>
      <TooltipTrigger
        render={<Button variant="ghost" size="sm" className="gap-1 px-1.5 font-normal tabular-nums" onClick={() => showLayersTab(ELayersTab.ISSUES)} />}
      >
        {severity === null ? <CircleCheck className="size-3.5" /> : <IssueMark severity={severity} />}
        {formatIssueCount(count)}
      </TooltipTrigger>

      <TooltipContent side="top">{t("common.showTheIssues")}</TooltipContent>
    </Tooltip>
  );
}

export default IssueCount;
