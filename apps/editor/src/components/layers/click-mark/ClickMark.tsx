import type { JSX } from "react";

import { t } from "@satd/language";
import { MousePointerClick } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * The mark of a TextDraw that players can click, in its row of the list of layers. It is on, so it has the blue of what is.
 * It does nothing itself: a press on it is a press on the row. A screen reader is told in the name of the row what it says.
 *
 * @returns The rendered mark
 */
function ClickMark(): JSX.Element {
  return (
    <Tooltip>
      <TooltipTrigger
        render={<span aria-hidden="true" data-slot="click-mark" className="flex size-5 shrink-0 items-center justify-center rounded-sm bg-primary/15 text-primary" />}
      >
        <MousePointerClick className="size-3" />
      </TooltipTrigger>

      <TooltipContent align="end">{t("layers.playersCanClickIt")}</TooltipContent>
    </Tooltip>
  );
}

export default ClickMark;
