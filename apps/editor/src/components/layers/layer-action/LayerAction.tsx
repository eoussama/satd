import type { JSX } from "react";

import type { ILayerActionProps } from "../../../core/types/props/layer-action.props.type.ts";

import { cn } from "../../../core/utils/cn.ts";
import CommandKeys from "../../generic/command-keys/CommandKeys.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * A mark at the end of a row of the list of layers, which can be clicked. It stands in every row, and one that says something of the TextDraw
 * is brighter than the others. In the row of a group it has a dot beside it where it is true of some of what is in there alone. Its tooltip says what a click on it does, with the shortcut of the command that does that to what is selected.
 *
 * It is a shortcut for the pointer, and no button: a row of a list can hold none, and a screen reader is told in the name of the row
 * what the mark shows. What it does is a command as well, with a shortcut and an item in the menu of the row, or a tab of the panel.
 *
 * @param props - The layer action props
 * @returns The rendered mark
 */
function LayerAction(props: ILayerActionProps): JSX.Element {
  const { action, hint, command, shown, partial = false, children, onClick } = props;

  return (
    <Tooltip>
      <TooltipTrigger
        render={(
          <span
            aria-hidden="true"
            data-row-action={action}
            data-shown={shown || undefined}
            data-partial={partial || undefined}
            className={cn(
              "relative flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md transition-colors hover:bg-foreground/10 hover:text-foreground active:bg-foreground/15 [&_svg]:size-3.5",
              shown ? "text-foreground" : "text-muted-foreground",
            )}
            onClick={onClick}
          />
        )}
      >
        {children}
        {partial && <span className="absolute right-0.5 bottom-0.5 rounded-full border-[2.5px] border-current" />}
      </TooltipTrigger>

      <TooltipContent align="end">
        {hint}
        {command !== undefined && <CommandKeys command={command} />}
      </TooltipContent>
    </Tooltip>
  );
}

export default LayerAction;
