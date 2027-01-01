import type { JSX } from "react";

import type { TLayersTab } from "../../../core/enums/layers-tab.enum.ts";

import { t } from "@satd/language";
import { useId } from "react";
import { ISSUES_PART } from "../../../core/consts/part.const.ts";
import { EHalf } from "../../../core/enums/half.enum.ts";
import { ELayersTab } from "../../../core/enums/layers-tab.enum.ts";
import { countIssues } from "../../../core/issues/issue.helper.ts";
import { showLayersTab } from "../../../core/panel/half.helper.ts";
import { useCollapsedHalf } from "../../../hooks/collapsed-half.hook.ts";
import { useSettledDocument } from "../../../hooks/settled-document.hook.ts";
import { useIssuesStore } from "../../../state/issues.state.ts";
import { useLayersStore } from "../../../state/layers.state.ts";
import LoadedPart from "../../generic/loaded-part/LoadedPart.tsx";
import LayerList from "../../layers/layer-list/LayerList.tsx";
import { Tabs, TabsList, TabsTrigger } from "../../ui/tabs.tsx";
import SideHalf from "../side-half/SideHalf.tsx";



/**
 * @description
 * The layers, the lower half of the side panel, with two tabs in its header: the list of layers, and the list of issues,
 * whose tab says how many there are, and at the end of it how many TextDraws there are. The tab shown is the one the layers store says, so that a count clicked
 * in the status bar, or a command that renames, can show the one it needs. Collapsed, the header still says all of that, and a press on a tab opens the half on it.
 * A list that is not shown is only hidden: it stays as it was left, scrolled where it was. That of the issues comes with what looks for them.
 *
 * @returns The rendered layers
 */
function LayersPanel(): JSX.Element {
  const tab = useLayersStore(state => state.tab);
  const count = useIssuesStore(state => countIssues(state.issues));
  const total = useSettledDocument(state => state.history.present.state.textdraws.length);
  const isCollapsed = useCollapsedHalf() === EHalf.LAYERS;
  const id = useId();

  return (
    <SideHalf
      half={EHalf.LAYERS}
      actions={(
        <span data-slot="layer-count" className="text-xs text-muted-foreground tabular-nums">
          <span className="sr-only">{`${t("common.textdrawsTitle")}: `}</span>
          {total}
        </span>
      )}
      header={(
        <Tabs value={tab} onValueChange={(value: TLayersTab) => showLayersTab(value)}>
          <TabsList aria-label={t("layout.layersAndIssues")}>
            <TabsTrigger id={`${id}-layers`} aria-controls={isCollapsed ? undefined : `${id}-layers-panel`} value={ELayersTab.LAYERS} onClick={() => showLayersTab(ELayersTab.LAYERS)}>{t("layout.layersPanel.layers")}</TabsTrigger>

            <TabsTrigger id={`${id}-issues`} aria-controls={isCollapsed ? undefined : `${id}-issues-panel`} value={ELayersTab.ISSUES} onClick={() => showLayersTab(ELayersTab.ISSUES)}>
              {t("layout.layersPanel.issues")}
              {count > 0 && <span className="rounded-sm bg-accent px-1 text-[0.6875rem] leading-4 tabular-nums">{count}</span>}
            </TabsTrigger>
          </TabsList>
        </Tabs>
      )}
    >
      <div id={`${id}-layers-panel`} role="tabpanel" aria-labelledby={`${id}-layers`} hidden={tab !== ELayersTab.LAYERS} className="flex min-h-0 flex-1 flex-col">
        <LayerList />
      </div>

      <div id={`${id}-issues-panel`} role="tabpanel" aria-labelledby={`${id}-issues`} hidden={tab !== ELayersTab.ISSUES} className="min-h-0 flex-1">
        <LoadedPart part={ISSUES_PART} what={t("layout.theListOfIssues")} props={{}} />
      </div>
    </SideHalf>
  );
}

export default LayersPanel;
