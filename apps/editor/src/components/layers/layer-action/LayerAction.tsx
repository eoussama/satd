import type { JSX } from "react";

import type { ILayerActionProps } from "../../../core/types/props/layer-action.props.type.ts";

import { cn } from "../../../core/utils/cn.ts";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * A mark at the end of a row of the list of layers, which can be clicked. One that says something of the TextDraw always shows,
 * and the others show while the row is pointed at or the keyboard is on it, but for those that are asked to stay.
 *
 * It is a shortcut for the pointer, and no button: a row of a list can hold none, and a screen reader is told in the name of the row
 * what the mark shows. What it does is a command as well, with a shortcut and an item in the menu of the row, or a tab of the panel.
 *
 * @param props - The layer action props
 * @returns The rendered mark
 */
function LayerAction(props: ILayerActionProps): JSX.Element {
  const { action, hint, shown, constant = false, children, onClick } = props;

  return (
    <Tooltip>
      <TooltipTrigger
        render={(
          <span
            aria-hidden="true"
            data-row-action={action}
            data-shown={shown || undefined}
            className={cn(
              "flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:bg-accent [&_svg]:size-3.5",
              shown ? "text-foreground" : !constant && "opacity-0 group-hover/row:opacity-100 group-data-active/row:opacity-100",
            )}
            onClick={onClick}
          />
        )}
      >
        {children}
      </TooltipTrigger>

      <TooltipContent align="end">{hint}</TooltipContent>
    </Tooltip>
  );
}

export default LayerAction;
