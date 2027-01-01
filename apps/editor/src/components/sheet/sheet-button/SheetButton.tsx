import type { JSX } from "react";

import { t } from "@satd/language";
import { Braces } from "lucide-react";
import { EPanel } from "../../../core/enums/panel.enum.ts";
import { getPanelCommand } from "../../../core/panel/panel.helper.ts";
import { useCommand } from "../../../hooks/command.hook.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import CommandKeys from "../../generic/command-keys/CommandKeys.tsx";
import { Button } from "../../ui/button.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * The button over the stage that shows the document as code, and hides it again: the text and the Pawn code, in the panel beside the canvas.
 * It opens the panel on the tab it was left on, so it runs the command of that one, whose shortcut its tooltip tells. It is called what it says. Where the bar has little room it is an icon, and its tooltip says the rest.
 *
 * @returns The rendered button
 */
function SheetButton(): JSX.Element {
  const command = useSettingsStore(state => getPanelCommand(state.settings, EPanel.SHEET));
  const { active, run } = useCommand(command);

  return (
    <Tooltip>
      <TooltipTrigger
        render={<Button variant="ghost" size="sm" aria-pressed={active === true} data-command={command} data-tour="extras" className="gap-1.5 px-1.5 font-normal @max-[36rem]/bar:w-6 @max-[36rem]/bar:px-0" onClick={run} />}
      >
        <Braces className="size-3.5" />
        <span className="@max-[36rem]/bar:sr-only">{t("sheet.sheetButton.code")}</span>
      </TooltipTrigger>

      <TooltipContent>
        {t("sheet.textAndPawnCode")}
        <CommandKeys command={command} />
      </TooltipContent>
    </Tooltip>
  );
}

export default SheetButton;
