import type { JSX } from "react";

import type { IIgnoredMarkProps } from "../../../core/types/props/ignored-mark.props.type.ts";

import { t } from "@satd/language";
import { EyeOff } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * The mark of a property the game ignores for the selected TextDraws: a small button beside the name of the property,
 * which says in its name and in its tooltip that the property is ignored, and why.
 * The property stays there to edit, since it is kept and exported all the same.
 *
 * @param props - The ignored mark props
 * @returns The rendered mark
 */
function IgnoredMark(props: IIgnoredMarkProps): JSX.Element {
  const { subject, reason } = props;

  return (
    <Tooltip>
      <TooltipTrigger
        render={(
          <button
            type="button"
            tabIndex={0}
            data-slot="ignored-mark"
            aria-label={t("properties.subjectIgnoredByTheGameReason", { subject, reason })}
            className="relative flex size-3.5 shrink-0 cursor-help items-center justify-center rounded-sm text-muted-foreground hover:text-foreground focus-frame after:absolute after:-inset-[5px]"
          />
        )}
      >
        <EyeOff aria-hidden="true" className="size-3" />
      </TooltipTrigger>

      <TooltipContent align="start" className="h-auto max-w-56 flex-col items-start gap-0.5 py-1 whitespace-normal">
        <span>{t("properties.ignoredByTheGame")}</span>
        <span className="text-muted-foreground">{reason}</span>
      </TooltipContent>
    </Tooltip>
  );
}

export default IgnoredMark;
