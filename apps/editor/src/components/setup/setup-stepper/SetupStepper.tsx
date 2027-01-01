import type { JSX } from "react";

import { t } from "@satd/language";
import { Check } from "lucide-react";
import { SETUP_ORDER, SETUP_PAGES } from "../../../core/consts/setup.const.ts";
import { cn } from "../../../core/utils/cn.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * The steps of the setup, on top of each of them: one that is behind has a check mark, the one it is on is filled, and one that is ahead has its number.
 * Any of them can be gone to at any time, since all of it is filled in already. Where the window is as narrow as a phone, only the one it is on says its name, and the others have it as their tooltip.
 *
 * @returns The rendered steps
 */
function SetupStepper(): JSX.Element {
  const page = useDialogStore(state => state.setupPage);
  const at = SETUP_ORDER.indexOf(page);

  return (
    <ol aria-label={t("setup.stepsOfTheSetup")} className="flex h-12 shrink-0 items-center gap-3 border-b px-5">
      {SETUP_ORDER.map((step, index) => (
        <li key={step} className={cn("flex items-center gap-3", index > 0 && "flex-1")}>
          {index > 0 && <span aria-hidden="true" className={cn("h-px min-w-4 flex-1", index <= at ? "bg-primary" : "bg-border")} />}

          <Tooltip>
            <TooltipTrigger
              render={(
                <button
                  type="button"
                  tabIndex={0}
                  aria-current={index === at ? "step" : undefined}
                  className={cn(
                    "-mx-1.5 flex h-7 cursor-pointer items-center gap-2 rounded-md px-1.5 whitespace-nowrap hover:text-foreground focus-frame",
                    index === at && "font-medium",
                    index > at && "text-muted-foreground",
                  )}
                  onClick={() => useDialogStore.getState().turnSetup(step)}
                />
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-5 items-center justify-center rounded-full border text-xs tabular-nums",
                  index < at && "border-primary text-primary",
                  index === at && "border-transparent bg-primary-fill bg-clip-border text-primary-foreground forced-colors:border-current forced-colors:bg-transparent",
                  index > at && "border-input",
                )}
              >
                {index < at ? <Check className="size-3" /> : index + 1}
              </span>

              <span className={cn(index !== at && "max-sm:sr-only")}>{SETUP_PAGES[step].name}</span>
            </TooltipTrigger>

            <TooltipContent className={cn(index === at ? "hidden" : "sm:hidden")}>{SETUP_PAGES[step].name}</TooltipContent>
          </Tooltip>
        </li>
      ))}
    </ol>
  );
}

export default SetupStepper;
