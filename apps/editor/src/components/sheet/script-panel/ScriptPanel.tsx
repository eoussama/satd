import type { JSX } from "react";

import { t } from "@satd/language";
import { TARGET_CHOICES } from "../../../core/consts/target.const.ts";
import { EReach } from "../../../core/enums/reach.enum.ts";
import { ESheetTab } from "../../../core/enums/sheet-tab.enum.ts";
import { useSettledDocument } from "../../../hooks/settled-document.hook.ts";
import { useExportStore } from "../../../state/export.state.ts";
import { useScriptStore } from "../../../state/script.state.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import ScriptView from "../../export/script-view/ScriptView.tsx";
import { Button } from "../../ui/button.tsx";
import { ToggleGroup, ToggleGroupItem } from "../../ui/toggle-group.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * The Pawn code beside the canvas: over it the server it is written for, which is changed most, and whether it is of what is selected alone.
 * That stays on while nothing is selected and all of the code shows. The button says so and turns it off then too.
 * The code follows every change of the document and shares its selection with the canvas. Behind the other tab of the panel it is not written.
 *
 * @returns The rendered options and code
 */
function ScriptPanel(): JSX.Element {
  const shown = useSettingsStore(state => state.settings.editor.sheetTab === ESheetTab.PAWN);
  const target = useExportStore(state => state.settings.pawn.target);
  const reach = useScriptStore(state => state.reach);
  const isPicked = useSettledDocument(state => state.selection.length > 0);
  const isPart = reach === EReach.SELECTED;

  return (
    <>
      <div className="flex h-9 shrink-0 items-center justify-between gap-2 border-b px-3">
        <ToggleGroup
          aria-label={t("sheet.scriptPanel.server")}
          value={[target]}
          onValueChange={(pressed: Array<string>) => {
            const picked = TARGET_CHOICES.find(choice => choice.value === pressed[0]);

            if (picked !== undefined) {
              useExportStore.getState().setPawn({ target: picked.value });
            }
          }}
        >
          {TARGET_CHOICES.map(({ hint, label, value }) => (
            <Tooltip key={value}>
              <TooltipTrigger render={<ToggleGroupItem value={value} className="px-2" />}>{label}</TooltipTrigger>
              <TooltipContent align="start">{hint}</TooltipContent>
            </Tooltip>
          ))}
        </ToggleGroup>

        <Tooltip>
          <TooltipTrigger
            render={(
              <Button
                variant="outline"
                size="sm"
                aria-pressed={isPart}
                disabled={!isPicked && !isPart}
                focusableWhenDisabled
                className="text-muted-foreground not-data-disabled:hover:text-foreground aria-pressed:bg-accent aria-pressed:text-accent-foreground"
                onClick={() => useScriptStore.getState().setReach(isPart ? EReach.ALL : EReach.SELECTED)}
              />
            )}
          >
            {t("sheet.scriptPanel.selectedOnly")}
          </TooltipTrigger>

          <TooltipContent align="end">
            {isPart && !isPicked ? t("sheet.nothingIsSelectedSoAllOfThe") : t("sheet.onlyWhatIsSelectedInTheOrder")}
          </TooltipContent>
        </Tooltip>
      </div>

      <ScriptView shown={shown} selects />
    </>
  );
}

export default ScriptPanel;
