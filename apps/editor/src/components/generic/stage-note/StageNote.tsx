import type { JSX } from "react";

import type { IStageNoteProps } from "../../../core/types/props/stage-note.props.type.ts";

import { t } from "@satd/language";
import { X } from "lucide-react";
import { findCanvas } from "../../../core/utils/focus.ts";
import { Button } from "../../ui/button.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * What stands over the top of the stage of something the project is behind of: a sentence, the button that does something about it, and a cross.
 * The canvas has the keys once it is done.
 *
 * @param props - The stage note props
 * @returns The rendered note
 */
function StageNote(props: IStageNoteProps): JSX.Element {
  const { label, slot, icon, text, action, leave, onAct, onDismiss } = props;

  return (
    <div data-slot={slot} role="note" aria-label={label} className="pointer-events-auto flex max-w-full items-center gap-2 rounded-md border border-edge bg-popover py-1.5 pe-1.5 ps-3 text-xs shadow-md low:gap-1 low:py-0.5 low:pe-0.5 low:ps-2">
      {icon}
      <p className="max-w-80 min-w-0 text-pretty wrap-anywhere low:truncate">{text}</p>

      <Button
        size="sm"
        onClick={() => {
          findCanvas()?.focus({ preventScroll: true });
          onAct();
        }}
      >
        {action}
      </Button>

      <Tooltip>
        <TooltipTrigger render={<Button variant="ghost" size="icon-sm" aria-label={t("generic.stageNote.dismiss")} onClick={onDismiss} />}>
          <X className="size-3.5" />
        </TooltipTrigger>

        <TooltipContent side="top">{leave}</TooltipContent>
      </Tooltip>
    </div>
  );
}

export default StageNote;
