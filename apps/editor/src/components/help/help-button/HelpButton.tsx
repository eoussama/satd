import type { JSX } from "react";

import { t } from "@satd/language";
import { CircleQuestionMark } from "lucide-react";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { useCommand } from "../../../hooks/command.hook.ts";
import CommandKeys from "../../generic/command-keys/CommandKeys.tsx";
import { Button } from "../../ui/button.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * The button at the foot of the toolbox that opens the help beside it, and closes it again. It is no tool: none is put down for it, and it is not blue while the help is open.
 *
 * @returns The rendered button
 */
function HelpButton(): JSX.Element {
  const { active, run } = useCommand(ECommand.HELP);

  return (
    <Tooltip>
      <TooltipTrigger render={<Button variant="ghost" aria-label={t("common.help")} aria-pressed={active === true} data-command={ECommand.HELP} data-tool="" tabIndex={-1} className="mt-auto size-8 rounded-lg px-0 text-foreground low:size-7" onClick={run} />}>
        <CircleQuestionMark className="size-4.5" />
      </TooltipTrigger>

      <TooltipContent side="inline-end" sideOffset={8}>
        {t("common.help")}
        <CommandKeys command={ECommand.HELP} />
      </TooltipContent>
    </Tooltip>
  );
}

export default HelpButton;
