import type { JSX, MouseEvent } from "react";

import { Grid2x2Plus } from "lucide-react";
import { REPEAT_PART } from "../../../core/consts/part.const.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { useCommand } from "../../../hooks/command.hook.ts";
import { useRepeatStore } from "../../../state/repeat.state.ts";
import { Button } from "../../ui/button.tsx";
import { Kbd } from "../../ui/kbd.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * The button that repeats what is selected in a grid, with what the command is called and its shortcut in a tooltip. While the numbers of a grid are asked for
 * it says so, and keeps that grid in place of beginning another, as a press anywhere else does.
 * The second click of a double click does nothing: the first has opened what it would close.
 *
 * @returns The rendered button
 */
function RepeatButton(): JSX.Element {
  const { title, detail, shortcut, available, run } = useCommand(ECommand.REPEAT_IN_GRID);
  const isOpen = useRepeatStore(state => state.repeated !== null);

  /**
   * @description
   * Begin a grid, or keep the one that is open
   *
   * @param event - The click, which counts how many came one right after the other, and none where a key made it
   */
  const onClick = (event: MouseEvent): void => {
    if (event.detail > 1) {
      return;
    }

    if (isOpen) {
      REPEAT_PART.get()?.settleGrid();
    }
    else {
      run();
    }
  };

  return (
    <Tooltip>
      <TooltipTrigger
        render={(
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={title}
            aria-haspopup="dialog"
            aria-expanded={isOpen}
            data-command={ECommand.REPEAT_IN_GRID}
            disabled={!available}
            focusableWhenDisabled
            // The numbers have the keys since the first click of a double click, and go on having them.
            onMouseDown={event => event.detail > 1 && event.preventDefault()}
            onClick={onClick}
          />
        )}
      >
        <Grid2x2Plus />
      </TooltipTrigger>

      <TooltipContent align="end">
        {detail === null ? title : `${title} ${detail}`}
        {shortcut !== null && <Kbd>{shortcut}</Kbd>}
      </TooltipContent>
    </Tooltip>
  );
}

export default RepeatButton;
