import type { LucideIcon } from "lucide-react";
import type { JSX } from "react";

import type { TSaveTone } from "../../../core/enums/save-tone.enum.ts";

import { t } from "@satd/language";
import { CircleAlert, CircleCheck, CircleDot, LoaderCircle } from "lucide-react";
import { runCommand } from "../../../core/commands/command.helper.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { ESaveTone } from "../../../core/enums/save-tone.enum.ts";
import { cn } from "../../../core/utils/cn.ts";
import { useSaveReport } from "../../../hooks/save-report.hook.ts";
import { Button } from "../../ui/button.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * The mark and the color of each way the saving can be
 */
const TONES: Readonly<Record<TSaveTone, readonly [icon: LucideIcon, color: string]>> = {
  [ESaveTone.DONE]: [CircleCheck, ""],
  [ESaveTone.BUSY]: [LoaderCircle, ""],
  [ESaveTone.BEHIND]: [CircleDot, "text-warning"],
  [ESaveTone.FAILED]: [CircleAlert, "text-destructive"],
};

/**
 * @description
 * The saving of the project in the status bar: whether everything is saved, with a mark that says it at a glance.
 * It says that the project is being saved while it is, names the file the project is saved to,
 * says when that file is behind, and says why when the browser could not keep the project at all.
 * Its tooltip says what that means for the work. When saving to a file is what there is to do about it,
 * it is a button that does: the file is brought up to date, or the work the browser does not keep is put somewhere safe.
 * Whoever does not see it is told each time it comes to say that the project is not kept, and of nothing else:
 * a toast says so the first time alone, and being told that it is saved after every change would say nothing, over and over.
 *
 * @returns The rendered saving
 */
function SaveStatus(): JSX.Element {
  const { tone, text, hint, actionable } = useSaveReport();
  const [Icon, color] = TONES[tone];

  return (
    <>
      <span aria-live="polite" className="sr-only">{tone === ESaveTone.FAILED ? text : ""}</span>

      {/* The tooltip is made anew with what it is on: one that went on following the paragraph it was on never showed over the button. */}
      <Tooltip key={actionable ? "button" : "text"}>
        <TooltipTrigger
          render={actionable
            ? <Button variant="ghost" size="sm" aria-description={t("project.hintClickToSaveAFile", { hint })} className={cn("gap-1 px-1.5 font-normal", color)} onClick={() => void runCommand(ECommand.SAVE_FILE)} />
            : <span role="note" tabIndex={0} aria-label={text} aria-description={hint} className="flex h-6 items-center gap-1 rounded-md px-1.5 focus-frame" />}
        >
          <Icon className={cn("size-3.5 shrink-0", tone === ESaveTone.BUSY && "animate-spin")} />
          <span data-slot="save-status" data-tone={tone} className="max-w-72 truncate">{text}</span>
        </TooltipTrigger>

        <TooltipContent side="top" align="start" className="h-auto max-w-64 py-1 whitespace-normal">
          {actionable ? t("project.hintClickToSaveAFile", { hint }) : hint}
        </TooltipContent>
      </Tooltip>
    </>
  );
}

export default SaveStatus;
