import type { JSX } from "react";

import type { ILayerGroupProps } from "../../../core/types/props/layer-group.props.type.ts";

import { SCOPE_LIMITS, SCOPE_TITLES } from "../../../core/consts/scope.const.ts";
import { cn } from "../../../core/utils/cn.ts";



/**
 * @description
 * The row that heads the TextDraws of one scope in the list of layers: what the scope is called,
 * and how many TextDraws it has of how many a server holds, in the color of an error once it has more.
 * It is no row to select: it only says where a scope starts.
 *
 * @param props - The layer group props
 * @returns The rendered row
 */
function LayerGroup(props: ILayerGroupProps): JSX.Element {
  const { scope, count, top } = props;
  const limit = SCOPE_LIMITS[scope];

  return (
    <div
      role="presentation"
      data-scope={scope}
      className="absolute inset-x-0 flex h-7 items-center justify-between gap-2 border-b bg-panel pr-2 pl-3 text-xs text-muted-foreground"
      style={{ top }}
    >
      <span className="truncate font-medium">{SCOPE_TITLES[scope]}</span>
      <span className={cn("shrink-0 tabular-nums", count > limit && "text-destructive")}>{`${count} / ${limit}`}</span>
    </div>
  );
}

export default LayerGroup;
