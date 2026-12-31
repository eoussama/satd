import type { JSX } from "react";

import { EHalf } from "../../../core/enums/half.enum.ts";
import { cn } from "../../../core/utils/cn.ts";
import { useCollapsedHalf } from "../../../hooks/collapsed-half.hook.ts";
import { useHalfHeights } from "../../../hooks/half-heights.hook.ts";
import LayersPanel from "../layers-panel/LayersPanel.tsx";
import PropertiesPanel from "../properties-panel/PropertiesPanel.tsx";



/**
 * @description
 * What the side panel holds: the properties of what is selected, and under them the layers with what is wrong with the document, each as tall as the line between them says.
 * One that is collapsed is as tall as its header, and the other has the rest.
 *
 * @returns The rendered halves
 */
function SideHalves(): JSX.Element {
  const collapsed = useCollapsedHalf();
  const ref = useHalfHeights();

  return (
    <div
      ref={ref}
      data-slot="halves"
      data-tour="panel"
      className={cn(
        "grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] *:last:border-t",
        collapsed === null && "grid-rows-[var(--properties,1fr)_minmax(0,1fr)]",
        collapsed === EHalf.PROPERTIES && "grid-rows-[auto_minmax(0,1fr)]",
        collapsed === EHalf.LAYERS && "grid-rows-[minmax(0,1fr)_auto]",
      )}
    >
      <PropertiesPanel />
      <LayersPanel />
    </div>
  );
}

export default SideHalves;
