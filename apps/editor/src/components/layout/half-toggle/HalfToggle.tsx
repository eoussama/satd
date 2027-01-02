import type { JSX } from "react";

import type { IHalfToggleProps } from "../../../core/types/props/half-toggle.props.type.ts";

import { t } from "@satd/language";
import { ChevronDown, ChevronRight } from "lucide-react";
import { HALVES } from "../../../core/consts/panel.const.ts";
import { isTooLow } from "../../../core/panel/half.helper.ts";
import { useCollapsedHalf } from "../../../hooks/collapsed-half.hook.ts";
import { useCommand } from "../../../hooks/command.hook.ts";
import { useHalvesStore } from "../../../state/halves.state.ts";
import { Button } from "../../ui/button.tsx";
import { Kbd } from "../../ui/kbd.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * What is said of a half that is collapsed since the window is too low for both
 */
const NO_ROOM = t("layout.thisWindowHasRoomForOneOf");

/**
 * @description
 * The button at the end of the header of a half of the side panel, which collapses it to that header and opens it again: an arrow that points down
 * while the half is open and to the side while it is not, as that of a group in the list of layers does.
 * Its tooltip has the shortcut, and says so where the half is collapsed for want of room.
 *
 * @param props - The half toggle props
 * @returns The rendered button
 */
function HalfToggle(props: IHalfToggleProps): JSX.Element {
  const { half } = props;
  const { command } = HALVES[half];
  const { title, shortcut, run } = useCommand(command);
  const isOpen = useCollapsedHalf() !== half;
  const isCramped = useHalvesStore(state => isTooLow(state.height)) && !isOpen;

  return (
    <Tooltip>
      <TooltipTrigger
        render={(
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={title}
            aria-expanded={isOpen}
            aria-description={isCramped ? NO_ROOM : undefined}
            data-command={command}
            className="aria-expanded:bg-transparent aria-expanded:text-muted-foreground"
            onClick={run}
          />
        )}
      >
        {isOpen ? <ChevronDown /> : <ChevronRight className="rtl:-scale-x-100" />}
      </TooltipTrigger>

      <TooltipContent align="end" className={isCramped ? "h-auto flex-col items-start gap-1 py-1" : undefined}>
        <span className="flex items-center gap-2">
          {title}
          {shortcut !== null && <Kbd>{shortcut}</Kbd>}
        </span>

        {isCramped && <span className="text-muted-foreground">{NO_ROOM}</span>}
      </TooltipContent>
    </Tooltip>
  );
}

export default HalfToggle;
