import type { TNullable } from "@eoussama/core";
import type { JSX } from "react";

import { Plus } from "lucide-react";
import { useLayoutEffect, useRef } from "react";
import { followCarried } from "../../../core/tool/carry.helper.ts";
import { useToolStore } from "../../../state/tool.state.ts";
import KindIcon from "../../generic/kind-icon/KindIcon.tsx";



/**
 * @description
 * What says beside the pointer what it carries from the toolbox or out of a picker: the icon of its kind and its name.
 * Over the canvas, where letting go makes one, it has a plus in place of the icon and a violet edge.
 * It is rendered as something is taken along and let go of, and goes with the pointer by itself in between.
 *
 * @returns The rendered words, or null while nothing is carried
 */
function ToolGhost(): TNullable<JSX.Element> {
  const carried = useToolStore(state => state.carried);
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => carried === null ? undefined : followCarried(ref.current), [carried]);

  if (carried === null) {
    return null;
  }

  return (
    <div
      ref={ref}
      aria-hidden="true"
      data-slot="tool-ghost"
      className="group/ghost pointer-events-none fixed top-0 left-0 z-60 flex h-7.5 max-w-60 items-center gap-1.5 rounded-md border border-edge bg-popover pr-3 pl-2 text-xs font-medium text-popover-foreground shadow-md data-over:border-primary [&_svg]:size-3.5 [&_svg]:shrink-0"
    >
      <KindIcon kind={carried.kind} className="group-data-over/ghost:hidden" />
      <Plus className="hidden text-primary group-data-over/ghost:block" />
      <span className="truncate">{carried.name}</span>
    </div>
  );
}

export default ToolGhost;
