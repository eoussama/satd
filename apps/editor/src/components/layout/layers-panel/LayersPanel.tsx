import type { JSX } from "react";

import type { TLayersTab } from "../../../core/enums/layers-tab.enum.ts";

import { useId } from "react";
import { ELayersTab } from "../../../core/enums/layers-tab.enum.ts";
import { EPanel } from "../../../core/enums/panel.enum.ts";
import { countIssues } from "../../../core/issues/issue.helper.ts";
import { useSettledDocument } from "../../../hooks/settled-document.hook.ts";
import { useIssuesStore } from "../../../state/issues.state.ts";
import { useLayersStore } from "../../../state/layers.state.ts";
import IssueList from "../../issues/issue-list/IssueList.tsx";
import LayerList from "../../layers/layer-list/LayerList.tsx";
import { Tabs, TabsList, TabsTrigger } from "../../ui/tabs.tsx";
import Panel from "../panel/Panel.tsx";



/**
 * @description
 * The layers panel, at the left of the stage, with two tabs in its header: the list of layers, and the list of issues,
 * whose tab says how many there are, and at the end of it how many TextDraws there are. The tab shown is the one the layers store says, so that a count clicked
 * in the status bar, or a command that renames, can show the one it needs.
 * A list that is not shown is only hidden: it stays as it was left, scrolled where it was.
 *
 * @returns The rendered panel
 */
function LayersPanel(): JSX.Element {
  const tab = useLayersStore(state => state.tab);
  const count = useIssuesStore(state => countIssues(state.issues));
  const total = useSettledDocument(state => state.history.present.state.textdraws.length);
  const id = useId();

  return (
    <Panel
      panel={EPanel.LAYERS}
      bare
      actions={(
        <span data-slot="layer-count" className="pr-1 text-xs text-muted-foreground tabular-nums">
          <span className="sr-only">TextDraws: </span>
          {total}
        </span>
      )}
      header={(
        <Tabs value={tab} onValueChange={(value: TLayersTab) => useLayersStore.getState().showTab(value)}>
          <TabsList aria-label="Layers and issues">
            <TabsTrigger id={`${id}-layers`} aria-controls={`${id}-layers-panel`} value={ELayersTab.LAYERS}>Layers</TabsTrigger>

            <TabsTrigger id={`${id}-issues`} aria-controls={`${id}-issues-panel`} value={ELayersTab.ISSUES}>
              Issues
              {count > 0 && <span className="rounded-full bg-accent px-1.5 text-[0.6875rem] leading-4 tabular-nums">{count}</span>}
            </TabsTrigger>
          </TabsList>
        </Tabs>
      )}
    >
      <div id={`${id}-layers-panel`} role="tabpanel" aria-labelledby={`${id}-layers`} hidden={tab !== ELayersTab.LAYERS} className="flex min-h-0 flex-1 flex-col">
        <LayerList />
      </div>

      <div id={`${id}-issues-panel`} role="tabpanel" aria-labelledby={`${id}-issues`} hidden={tab !== ELayersTab.ISSUES} className="min-h-0 flex-1">
        <IssueList />
      </div>
    </Panel>
  );
}

export default LayersPanel;
