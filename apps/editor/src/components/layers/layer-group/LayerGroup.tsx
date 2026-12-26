import type { JSX } from "react";

import type { ILayerGroupProps } from "../../../core/types/props/layer-group.props.type.ts";

import { Eye, EyeOff } from "lucide-react";
import { SCOPE_LIMITS, SCOPE_TITLES } from "../../../core/consts/scope.const.ts";
import { isScopeHidden, toggleScopeHidden } from "../../../core/layers/visibility.helper.ts";
import { cn } from "../../../core/utils/cn.ts";
import { useSettledDocument } from "../../../hooks/settled-document.hook.ts";
import { Button } from "../../ui/button.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * The row that heads the TextDraws of one scope in the list of layers: what the scope is called,
 * and how many TextDraws it has of how many a server holds, in the color of an error once it has more.
 * Its button hides all of them in the editor at once, and shows them again. It stands over the ones of the rows,
 * and always shows. With some of them hidden it hides the others too.
 * It is no row to select: it says where a scope starts.
 *
 * @param props - The layer group props
 * @returns The rendered row
 */
function LayerGroup(props: ILayerGroupProps): JSX.Element {
  const { scope, count, top } = props;
  const limit = SCOPE_LIMITS[scope];
  const title = SCOPE_TITLES[scope];
  const hidden = useSettledDocument(state => isScopeHidden(state, scope));

  return (
    <div
      role="presentation"
      data-scope={scope}
      className="absolute inset-x-0 flex h-7 items-center gap-1.5 border-b bg-panel pr-1.5 pl-3 text-xs text-muted-foreground"
      style={{ top }}
    >
      <span className="min-w-0 flex-1 truncate font-medium">{title}</span>
      <span className={cn("shrink-0 tabular-nums", count > limit && "text-destructive")}>{`${count} / ${limit}`}</span>

      <Tooltip>
        <TooltipTrigger
          render={(
            <Button
              variant="ghost"
              size="icon-sm"
              tabIndex={-1}
              data-row-action
              aria-label={`Hide all ${title.toLowerCase()} TextDraws`}
              aria-pressed={hidden}
              disabled={count === 0}
              className="size-5 rounded-sm [&_svg:not([class*='size-'])]:size-3.5"
              onClick={() => toggleScopeHidden(scope)}
            />
          )}
        >
          {hidden ? <EyeOff /> : <Eye />}
        </TooltipTrigger>

        <TooltipContent align="end">{`${hidden ? "Show" : "Hide"} all ${title.toLowerCase()} TextDraws`}</TooltipContent>
      </Tooltip>
    </div>
  );
}

export default LayerGroup;
